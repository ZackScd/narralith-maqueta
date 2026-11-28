// Maqueta de la timeline nueva (tareas 4d.2 a 4d.4, docs/BRIEF-TIMELINE.md). Va dentro de la maqueta del códice y se
// carga después de modelo.js. Dos partes:
// - `window.TL`, el modelo, puro (sin pantalla; se prueba en Node con `vm`, `pruebas-timeline.cjs`): las sumas de datos de
//   la 4d, los calendarios, el índice de historias y rutas, la escala con cortes, las filas, la disposición de la
//   Cronológica (niveles de detalle, racimos y rótulos sin choques), la regla y el Flujo.
// - `window.TL_VISTA`, la pantalla: la arma codice.js con sus utilidades (`TL_VISTA(api)`).
// Desechable: fuera de la app y de las reglas de lint.

(function () {
  'use strict';

  const C = window.CODICE;
  const M = window.MODELO;
  const S = C.sumasTimeline;

  // ── El proyecto con las sumas de la 4d (BRIEF-TIMELINE 5.1) ──────────────────────────────────────────────────────

  // Se suman archivos, fichas, carpetas y campos: nada de lo que ya existe cambia (una clave escrita no se pisa).
  function proyectoConSumas(base) {
    const p = structuredClone(base);
    p.manuscrito = [...p.manuscrito, ...structuredClone(S.manuscrito)];
    for (const [archivo, cab] of Object.entries(S.archivos)) {
      const a = p.manuscrito.find((x) => x.archivo === archivo);
      if (!a) continue;
      for (const [k, v] of Object.entries(cab)) if (!(k in a)) a[k] = structuredClone(v);
    }
    for (const [carpeta, meta] of Object.entries(S.carpetas)) if (!p.carpetas[carpeta]) p.carpetas[carpeta] = structuredClone(meta);
    for (const [ruta, f] of Object.entries(S.fichas)) if (!p.fichas[ruta]) p.fichas[ruta] = structuredClone(f);
    for (const [ruta, cab] of Object.entries(S.campos)) {
      const f = p.fichas[ruta];
      if (!f) continue;
      for (const [k, v] of Object.entries(cab)) if (!(k in f.cab)) f.cab[k] = structuredClone(v);
    }
    p.camposAlt = { ...structuredClone(S.camposAlt), ...(p.camposAlt || {}) };
    p.historias = [...C.historias, ...S.historias.filter((h) => !C.historias.includes(h))];
    p.historiasCarpeta = { ...structuredClone(C.historiasCarpeta), ...structuredClone(S.historiasCarpeta) };
    p.carpetasManuscrito = structuredClone(S.carpetasManuscrito);
    p.ordenDeLectura = [...S.ordenDeLectura];
    p.conSumasTimeline = true;
    return p;
  }

  // ── Calendarios (5.5) ────────────────────────────────────────────────────────────────────────────────────────────

  const CALS = {};
  for (const c of C.calendarios) {
    const d = S.calendarios[c.code] || {};
    const meses = (d.meses || []).map(([nombre, corto, dias]) => ({ nombre, corto, dias }));
    const antes = [];
    let suma = 0;
    for (const m of meses) {
      antes.push(suma);
      suma += m.dias;
    }
    CALS[c.code] = {
      codigo: c.code,
      nombre: c.name,
      meses,
      antes,
      diasAnio: suma,
      semana: d.semana || null,
      horas: d.horas || 0,
      eras: d.eras || [],
      estaciones: d.estaciones || [],
      anuales: d.anuales || [],
      vinculo: d.vinculo || null,
    };
  }
  const calendario = (codigo) => CALS[codigo] || null;

  // `d.m.a`, `d.m.a hh:mm` y `@código` al final (§4.3: una fecha de otro calendario lo dice). Un `d.m` sin año es la
  // fecha de un evento anual.
  function leerFecha(texto, calPorDefecto) {
    if (typeof texto !== 'string') return null;
    const m = texto.trim().match(/^(\d+)\.(\d+)(?:\.(-?\d+))?(?:\s+(\d{1,2}):(\d{2}))?(?:@([\w-]+))?$/);
    if (!m) return null;
    return {
      d: Number(m[1]),
      m: Number(m[2]),
      a: m[3] === undefined ? null : Number(m[3]),
      h: m[4] === undefined ? null : Number(m[4]),
      min: m[5] === undefined ? 0 : Number(m[5]),
      cal: m[6] || calPorDefecto,
    };
  }

  // Día absoluto en su calendario (el 1.1.1 es el 0), con la fracción de la hora. Un día que el mes no tiene se ubica en
  // el último del mes y la fecha queda obsoleta (§5.4, §7.6); un mes que no existe no se ubica.
  function absDe(f) {
    const cal = f && CALS[f.cal];
    if (!cal || f.a === null) return { abs: null, motivo: cal ? 'sin-anio' : 'calendario' };
    const mes = cal.meses[f.m - 1];
    if (!mes) return { abs: null, motivo: 'mes' };
    const obsoleta = f.d < 1 || f.d > mes.dias;
    const d = Math.min(Math.max(f.d, 1), mes.dias);
    let abs = (f.a - 1) * cal.diasAnio + cal.antes[f.m - 1] + (d - 1);
    if (f.h !== null && cal.horas) abs += (f.h * 60 + f.min) / (cal.horas * 60);
    return { abs, obsoleta };
  }

  function deAbs(abs, codigo) {
    const cal = CALS[codigo];
    const n = Math.floor(abs);
    const a = Math.floor(n / cal.diasAnio) + 1;
    const r = n - (a - 1) * cal.diasAnio;
    let m = 0;
    while (m < cal.meses.length - 1 && r >= cal.antes[m + 1]) m++;
    const minutos = Math.round((abs - n) * (cal.horas || 24) * 60);
    return { a, m: m + 1, d: r - cal.antes[m] + 1, h: Math.floor(minutos / 60), min: minutos % 60 };
  }

  // Una fecha de otro calendario pasa al del eje con el vínculo directo del par (§7.6); sin vínculo, no se dibuja.
  function aEje(abs, codigo, eje, ctx = {}) {
    if (abs === null || abs === undefined) return null;
    if (codigo === eje) return abs;
    if (ctx.sinVinculo) return null;
    const cal = CALS[codigo];
    const ce = CALS[eje];
    if (cal && cal.vinculo && cal.vinculo.con === eje) return absDe(leerFecha(cal.vinculo.desde, eje)).abs + abs;
    if (ce && ce.vinculo && ce.vinculo.con === codigo) return abs - absDe(leerFecha(ce.vinculo.desde, codigo)).abs;
    return null;
  }

  // Una fecha escrita → su lugar en el eje: { abs, obsoleta, motivo, cal }.
  function fechaEnEje(texto, calPorDefecto, eje, ctx) {
    const f = leerFecha(texto, calPorDefecto);
    if (!f) return { abs: null, motivo: 'invalida' };
    const r = absDe(f);
    if (r.abs === null) return { abs: null, motivo: r.motivo, cal: f.cal };
    const enEje = aEje(r.abs, f.cal, eje, ctx);
    if (enEje === null) return { abs: null, motivo: 'sin-vinculo', cal: f.cal, obsoleta: r.obsoleta };
    return { abs: enEje, obsoleta: r.obsoleta, cal: f.cal, conHora: f.h !== null };
  }

  // El nombre de un mes: completo, la abreviatura del calendario, las tres primeras letras o el número (3.5).
  function nombreMes(cal, m, forma) {
    const mes = cal.meses[m - 1];
    if (!mes) return String(m);
    if (forma === 'largo') return mes.nombre;
    if (forma === 'corto') return mes.corto || mes.nombre.slice(0, 3).toLowerCase();
    if (forma === 'tres') return mes.nombre.slice(0, 3).toLowerCase();
    return String(m);
  }

  const diaSemana = (abs, cal) => (cal.semana ? cal.semana[((Math.floor(abs) % cal.semana.length) + cal.semana.length) % cal.semana.length] : null);

  function eraDe(anio, cal) {
    let era = null;
    for (const e of cal.eras) if (anio >= e.desde) era = e.nombre;
    return era;
  }

  const dos = (n) => String(n).padStart(2, '0');

  // «6 mar 530», «6 de marzo de 530», con la hora si se pide.
  function textoFecha(abs, codigo, { largo = false, hora = false, anio = true } = {}) {
    if (abs === null || abs === undefined) return 'sin fecha';
    const cal = CALS[codigo];
    const f = deAbs(abs, codigo);
    const h = hora && cal.horas ? `, ${dos(f.h)}:${dos(f.min)}` : '';
    if (largo) return `${f.d} de ${nombreMes(cal, f.m, 'largo').toLowerCase()}${anio ? ` de ${f.a}` : ''}${h}`;
    return `${f.d} ${nombreMes(cal, f.m, 'corto')}${anio ? ` ${f.a}` : ''}${h}`;
  }

  // La distancia entre dos días en las unidades del calendario: «2 meses y 5 días · 65 días» (3.5, medidor).
  function duracion(a, b, codigo) {
    const cal = CALS[codigo];
    const [x, y] = a <= b ? [a, b] : [b, a];
    const fx = deAbs(x, codigo);
    const fy = deAbs(y, codigo);
    const n = cal.meses.length;
    let meses = (fy.a - fx.a) * n + (fy.m - fx.m);
    let dias = fy.d - fx.d;
    if (dias < 0) {
      meses -= 1;
      dias += cal.meses[(fy.m - 2 + n) % n].dias;
    }
    const anios = Math.floor(meses / n);
    meses %= n;
    const total = Math.round(y - x);
    const partes = [];
    if (anios) partes.push(`${anios} ${anios === 1 ? 'año' : 'años'}`);
    if (meses) partes.push(`${meses} ${meses === 1 ? 'mes' : 'meses'}`);
    if (dias || partes.length === 0) partes.push(`${dias} ${dias === 1 ? 'día' : 'días'}`);
    const frase = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : partes[0];
    return { anios, meses, dias, total, texto: total >= 1 && (anios || meses) ? `${frase} · ${total} días` : frase };
  }

  // «3 días después de ‹X›», «el mismo día que ‹X›» (3.5, 3.13).
  function distanciaTexto(dias) {
    const d = Math.round(Math.abs(dias));
    if (d === 0) return 'el mismo día';
    if (d < 7) return `${d} ${d === 1 ? 'día' : 'días'}`;
    if (d < 60 && d % 7 === 0) return `${d / 7} ${d === 7 ? 'semana' : 'semanas'}`;
    if (d < 60) return `${d} días`;
    if (d < 730) return `${Math.round(d / 30)} meses`;
    return `${Math.round(d / 365)} años`;
  }

  // ── Índice: historias, rutas, elementos (§7.4, §7.5, §7.6) ───────────────────────────────────────────────────────

  const clave = (nombre) => String(nombre).trim().toLowerCase();
  const comoLista = (v) => (v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v : [v]);
  const nombreArchivo = (archivo) => archivo.replace(/^.*\//, '').replace(/\.md$/, '');

  // La ruta que declara un archivo: la suya o la de la carpeta más cercana, sin salir de la carpeta de su historia.
  function rutaDeArchivo(proyecto, arch) {
    if (arch.route !== undefined) return comoLista(arch.route);
    const tope = `Manuscrito/${arch.historia}`;
    let dir = arch.archivo.replace(/\/[^/]*$/, '');
    while (dir && dir.length > tope.length) {
      const meta = (proyecto.carpetasManuscrito || {})[dir];
      if (meta && meta.route !== undefined) return comoLista(meta.route);
      dir = dir.replace(/\/[^/]*$/, '');
    }
    return [];
  }

  function fichaDeEvento(proyecto, id) {
    if (!id) return null;
    return Object.keys(proyecto.fichas).find((r) => proyecto.fichas[r].cab.id === id) || null;
  }

  function nuevaRuta(nombre) {
    return {
      clave: clave(nombre),
      nombre,
      madre: null,
      nivel: 1,
      nace: null,
      une: null,
      sigue: null,
      hijas: [],
      decisiones: [],
      eventos: [],
      indice: 0,
      sinDecision: false,
      final: null,
      terminaEnDecision: false,
      esperas: [],
      desde: null,
      hasta: null,
      ficha: null,
      estado: '',
      color: null,
    };
  }

  // Todo lo del manuscrito de cada historia, con sus rutas calculadas, en el calendario del eje.
  function indice(proyecto, ctx = {}) {
    const eje = ctx.eje || 'principal';
    const orden = new Map((proyecto.ordenDeLectura || []).map((a, i) => [a, i]));
    const ordenDe = (a) => (orden.has(a.archivo) ? orden.get(a.archivo) : 1e6);
    const archivos = [...proyecto.manuscrito].sort((x, y) => ordenDe(x) - ordenDe(y) || x.archivo.localeCompare(y.archivo, 'es', { numeric: true }));
    const carpetasHist = proyecto.historiasCarpeta || C.historiasCarpeta;
    const historias = (proyecto.historias || C.historias).map((nombre) => ({
      nombre,
      calendario: (carpetasHist[`Manuscrito/${nombre}`] || {}).calendar || 'principal',
      archivos: [],
      eventos: [],
      sueltas: [],
      rutas: new Map(),
      problemas: [],
      inicio: null,
    }));
    const porNombre = new Map(historias.map((h) => [h.nombre, h]));
    const sinUbicar = [];
    let pos = 0;
    for (const arch of archivos) {
      const h = porNombre.get(arch.historia);
      if (!h) continue;
      const rutaArchivo = rutaDeArchivo(proyecto, arch);
      const parrafos = String(arch.texto || '').split(/\n+/).filter((l) => l.trim());
      const a = { archivo: arch.archivo, nombre: nombreArchivo(arch.archivo), historia: h.nombre, rutas: rutaArchivo.length ? rutaArchivo.map(clave) : ['principal'], orden: pos++, eventos: [], sueltas: [] };
      h.archivos.push(a);
      arch.eventos.forEach((e, i) => {
        const declarada = e.route !== undefined ? comoLista(e.route) : rutaArchivo;
        // La hora va antes del `@código`: «6.3.530 18:00», «3.1.1@abajo».
        const conHora = (t) => (e.hora ? t.replace(/^([^@]*)(@.*)?$/, (_, f, cal) => `${f} ${e.hora}${cal || ''}`) : t);
        const textos = e.fechas ? e.fechas : e.fecha ? [conHora(e.fecha)] : [];
        const fechas = textos.map((t) => ({ texto: t, ...fechaEnEje(t, h.calendario, eje, ctx) }));
        const ubicables = fechas.filter((f) => f.abs !== null);
        const ficha = fichaDeEvento(proyecto, e.id);
        const cab = ficha ? proyecto.fichas[ficha].cab : {};
        const ev = {
          tipo: 'evento',
          id: e.id || `${arch.archivo}#${i}`,
          nombre: e.nombre,
          archivo: arch.archivo,
          archivoNombre: a.nombre,
          historia: h.nombre,
          orden: pos++,
          global: e.global === true,
          rutas: e.global === true ? [] : declarada.length ? declarada.map(clave) : ['principal'],
          // La ruta de su archivo: en una escena compartida, la de su lugar en el libro (las demás la ven por fecha).
          rutasArchivo: rutaArchivo.length ? rutaArchivo.map(clave) : ['principal'],
          branches: e.branches ? comoLista(e.branches) : null,
          joins: e.joins ? comoLista(e.joins) : null,
          fechas,
          ancla: ubicables.length ? ubicables[0].abs : null,
          paradas: ubicables.slice(1).map((f) => f.abs),
          conHora: ubicables.length ? Boolean(ubicables[0].conHora) : false,
          obsoleta: ubicables.some((f) => f.obsoleta),
          sinFecha: fechas.length === 0,
          lugar: e.lugar || null,
          presentes: e.presentes || [],
          ficha,
          imagen: cab.image || null,
          estado: cab.status || '',
          parteDe: cab['part-of'] ? M.enlaceA(cab['part-of']) : null,
          primeraLinea: parrafos[0] || '',
          decision: null,
          union: null,
        };
        ev.compartida = ev.rutas.length > 1;
        if (fechas.length && !ubicables.length) sinUbicar.push({ elemento: ev, motivo: fechas[0].motivo, cal: fechas[0].cal });
        h.eventos.push(ev);
        a.eventos.push(ev);
      });
      (arch.sueltas || []).forEach((s, i) => {
        const f = fechaEnEje(s.fecha, h.calendario, eje, ctx);
        const su = { tipo: 'suelta', id: `${arch.archivo}@${i}`, nombre: a.nombre, linea: s.linea, archivo: arch.archivo, historia: h.nombre, orden: pos++, ancla: f.abs, rutas: a.rutas, texto: s.fecha };
        h.sueltas.push(su);
        a.sueltas.push(su);
      });
    }
    for (const h of historias) calcularRutas(proyecto, h);
    return { eje, historias, sinUbicar, ctx };
  }

  // El árbol de rutas de una historia (§7.4 «Cómo se calcula»), con lo que la timeline necesita de cada una.
  function calcularRutas(proyecto, h) {
    const rutas = h.rutas;
    const asegurar = (k, nombre) => {
      if (!rutas.has(k)) rutas.set(k, nuevaRuta(nombre || k));
      return rutas.get(k);
    };
    asegurar('principal', 'Principal');
    let nacidas = 0;
    for (const ev of h.eventos) {
      if (!ev.branches) continue;
      if (ev.global || ev.compartida) {
        h.problemas.push({ tipo: 'decision-ambigua', ev });
        continue;
      }
      const madre = asegurar(ev.rutas[0], ev.rutas[0]);
      ev.decision = [];
      for (const nombre of ev.branches) {
        const k = clave(nombre);
        if (k === 'principal') continue;
        const r = asegurar(k, nombre);
        r.nombre = nombre;
        if (r.nace) {
          h.problemas.push({ tipo: 'dos-decisiones', ev, ruta: k });
          continue;
        }
        r.madre = madre.clave;
        r.nace = ev;
        r.indice = ++nacidas;
        madre.hijas.push(k);
        ev.decision.push(k);
      }
      madre.decisiones.push(ev);
      if (ev.decision.length < 2) h.problemas.push({ tipo: 'una-rama', ev });
    }
    for (const ev of h.eventos) {
      for (const k of ev.rutas) {
        const r = asegurar(k, k);
        if (k !== 'principal' && !r.nace && !r.sinDecision) {
          r.sinDecision = true;
          r.indice = ++nacidas;
          h.problemas.push({ tipo: 'ruta-sin-decision', ruta: k, ev });
        }
        r.eventos.push(ev);
      }
    }
    for (const ev of h.eventos) {
      if (!ev.joins) continue;
      const sigue = ev.rutas[0];
      ev.union = [];
      for (const nombre of ev.joins) {
        const k = clave(nombre);
        const r = rutas.get(k);
        if (!r || k === 'principal' || k === sigue) {
          h.problemas.push({ tipo: 'union-desconocida', ev, ruta: k });
          continue;
        }
        if (r.une) {
          h.problemas.push({ tipo: 'se-une-dos-veces', ev, ruta: k });
          continue;
        }
        r.une = ev;
        r.sigue = sigue;
        ev.union.push(k);
      }
      if (ev.union.length < 1) h.problemas.push({ tipo: 'union-sola', ev });
    }
    const nivelDe = (r) => (r.madre ? nivelDe(rutas.get(r.madre)) + 1 : r.sinDecision ? 2 : 1);
    for (const r of rutas.values()) {
      r.nivel = nivelDe(r);
      const propios = r.eventos;
      const anclas = propios.flatMap((e) => (e.ancla === null ? [] : [e.ancla, ...e.paradas]));
      const ultimo = propios.at(-1) || null;
      r.terminaEnDecision = Boolean(ultimo && ultimo.decision && ultimo.decision.length && ultimo.rutas[0] === r.clave);
      r.final = !r.une && ultimo && !r.terminaEnDecision ? ultimo : null;
      r.desde = r.nace && r.nace.ancla !== null ? r.nace.ancla : anclas.length ? Math.min(...anclas) : null;
      r.hasta = r.une && r.une.ancla !== null ? r.une.ancla : anclas.length ? Math.max(...anclas) : r.desde;
      // La ficha de la ruta (§7.5): en Rutas/<Historia>/; su color o, si está vacío, el de fábrica por orden de nacimiento.
      const ficha = Object.keys(proyecto.fichas).find((p) => p.startsWith(`Worldbuilding/Rutas/${h.nombre}/`) && clave(M.nombreDe(p)) === r.clave) || null;
      r.ficha = ficha;
      const cab = ficha ? proyecto.fichas[ficha].cab : {};
      r.estado = cab.status || '';
      r.color = /^#[0-9a-f]{6}$/i.test(cab.color || '') ? cab.color : r.clave === 'principal' ? 'var(--color-route-main)' : `var(--color-route-${((r.indice - 1) % 8) + 1})`;
    }
    // Tramo en espera (3.3): la madre sigue después de la unión de las hijas de una de sus decisiones.
    for (const r of rutas.values()) {
      for (const d of r.decisiones) {
        const u = h.eventos.find((e) => e.union && e.rutas[0] === r.clave && e.union.some((k) => d.decision.includes(k)));
        if (u && d.ancla !== null && u.ancla !== null) r.esperas.push({ desde: d.ancla, hasta: u.ancla, decision: d, union: u });
      }
    }
    const conFecha = h.eventos.filter((e) => e.ancla !== null);
    h.inicio = conFecha.length ? conFecha[0].ancla : null;
    h.finales = [...rutas.values()].filter((r) => r.final).map((r) => r.final);
  }

  // ¿La ruta existe ese día? Desde su decisión (o su primera marca) hasta su unión (o su última marca), con la espera.
  const existe = (r, t) => r.desde !== null && t >= r.desde - 1e-9 && t <= r.hasta + 1e-9;

  // El recorrido de una ruta (§7.4): lo de su madre hasta la decisión, lo suyo hasta la unión y lo de la que sigue.
  function recorrido(h, k) {
    const r = h.rutas.get(k);
    if (!r) return [];
    const antes = r.madre && r.nace ? recorrido(h, r.madre).filter((t) => t.desde < r.nace.ancla).map((t) => ({ ...t, hasta: Math.min(t.hasta, r.nace.ancla) })) : [];
    const propio = { ruta: k, desde: r.nace ? r.nace.ancla : -Infinity, hasta: r.une ? r.une.ancla : Infinity };
    const despues = r.une ? tramosDesde(h, r.sigue, r.une.ancla) : [];
    return [...antes, propio, ...despues];
  }
  function tramosDesde(h, k, t) {
    const r = h.rutas.get(k);
    if (!r) return [];
    const propio = { ruta: k, desde: t, hasta: r.une ? r.une.ancla : Infinity };
    return [propio, ...(r.une ? tramosDesde(h, r.sigue, r.une.ancla) : [])];
  }
  const enRecorrido = (tramos, k, t) => tramos.some((x) => x.ruta === k && t >= x.desde - 1e-9 && t <= x.hasta + 1e-9);

  // Los eventos de un recorrido, en orden de fecha (para ← → y las distancias, 3.5 y 3.9).
  function eventosDelRecorrido(h, k) {
    const tramos = recorrido(h, k);
    return h.eventos
      .filter((e) => e.ancla !== null && (e.global ? tramos.some((t) => e.ancla >= t.desde && e.ancla <= t.hasta && existe(h.rutas.get(t.ruta), e.ancla)) : e.rutas.some((r) => enRecorrido(tramos, r, e.ancla))))
      .sort((a, b) => a.ancla - b.ancla || a.orden - b.orden);
  }

  // ── Lo de fuera del manuscrito: el contexto (3.6) ───────────────────────────────────────────────────────────────

  const CAMPOS_FECHA = { birth: 'Nacimiento', death: 'Muerte', founded: 'Fundación', when: 'Cuándo', date: 'Fecha' };

  // Un valor de fecha o un rango [desde, hasta] → { desde, hasta } en el eje (null si no se ubica).
  function rangoEnEje(valor, eje, ctx) {
    const xs = comoLista(valor);
    const a = xs[0] !== undefined ? fechaEnEje(String(xs[0]), 'principal', eje, ctx) : { abs: null };
    const b = xs[1] !== undefined ? fechaEnEje(String(xs[1]), 'principal', eje, ctx) : null;
    return { desde: a.abs, hasta: b ? b.abs : null, rango: xs.length > 1, motivo: a.motivo };
  }

  // Todas las fichas con fecha: eras, sucesos (con sus partes), vidas y otras fechas; y lo anual del calendario del eje.
  function contexto(proyecto, ix) {
    const eje = ix.eje;
    const lista = [];
    const nombres = new Map(Object.keys(proyecto.fichas).map((r) => [M.nombreDe(r), r]));
    for (const [ruta, f] of Object.entries(proyecto.fichas)) {
      const cab = f.cab;
      if (cab.id || ruta.startsWith('Worldbuilding/Rutas/')) continue;
      const nombre = M.nombreDe(ruta);
      const amb = M.ambitoDe(proyecto, ruta);
      const base = { ruta, nombre, estado: cab.status || '', historias: amb ? amb.historias : null, categoria: M.categoriaDe(proyecto, ruta), tipoFicha: M.tipoDe(proyecto, ruta) };
      if (cab.date !== undefined && base.tipoFicha === 'era') {
        const r = rangoEnEje(cab.date, eje, ix.ctx);
        lista.push({ ...base, id: `era:${ruta}`, tipo: 'era', clase: 'dated', ...r, siguiente: M.enlaceA(comoLista(cab['followed-by'])[0] || '') });
      }
      if (cab.when !== undefined && base.categoria === 'events') {
        const r = rangoEnEje(cab.when, eje, ix.ctx);
        lista.push({ ...base, id: `suceso:${ruta}`, tipo: 'suceso', clase: 'dated', ...r, madre: cab['part-of'] ? nombres.get(M.enlaceA(cab['part-of'])) || null : null });
      }
      if (cab.birth !== undefined) {
        const n = rangoEnEje(cab.birth, eje, ix.ctx);
        const m = cab.death !== undefined ? rangoEnEje(cab.death, eje, ix.ctx) : { desde: null };
        lista.push({ ...base, id: `vida:${ruta}`, tipo: 'vida', clase: 'dated', desde: n.desde, hasta: m.desde, abierta: m.desde === null, motivo: n.motivo });
      }
      for (const [k, v] of Object.entries(cab)) {
        if (k in { birth: 1, death: 1, when: 1, date: 1 } || !CAMPOS_FECHA[k]) continue;
        const r = rangoEnEje(v, eje, ix.ctx);
        lista.push({ ...base, id: `otra:${ruta}:${k}`, tipo: 'otra', clase: 'dated', campo: CAMPOS_FECHA[k], nombre: `${nombre} · ${CAMPOS_FECHA[k]}`, ficha: nombre, ...r });
      }
    }
    // Una era sin «hasta» termina donde empieza la siguiente de su línea (3.6).
    for (const e of lista.filter((x) => x.tipo === 'era' && x.hasta === null)) {
      const sig = lista.find((x) => x.tipo === 'era' && (x.nombre === e.siguiente || (lista.find((y) => y.ruta === x.ruta) && proyecto.fichas[x.ruta].cab['preceded-by'] && M.enlaceA(proyecto.fichas[x.ruta].cab['preceded-by']) === e.nombre)));
      if (sig && sig.desde !== null) e.hasta = sig.desde;
      else e.abierta = true;
    }
    // Las partes de un suceso (3.6): el nivel de cada una y lo que incluye del manuscrito.
    const porRuta = new Map(lista.filter((x) => x.tipo === 'suceso').map((x) => [x.ruta, x]));
    for (const s of porRuta.values()) {
      let n = 0;
      let m = s.madre;
      while (m && porRuta.has(m) && n < 8) {
        n++;
        m = porRuta.get(m).madre;
      }
      s.nivel = n;
      s.hijas = [...porRuta.values()].filter((x) => x.madre === s.ruta).map((x) => x.ruta);
      s.incluye = ix.historias.flatMap((h) => h.eventos.filter((e) => e.parteDe === s.nombre).map((e) => e.id));
    }
    return lista;
  }

  // Lo anual del calendario del eje, solo en los años en que el manuscrito que se ve tiene fechas (§7.6).
  function anuales(ix, historias) {
    const cal = CALS[ix.eje];
    const anios = new Set();
    for (const h of historias) for (const e of h.eventos) if (e.ancla !== null) anios.add(deAbs(e.ancla, ix.eje).a);
    const lista = [];
    for (const a of [...anios].sort((x, y) => x - y)) {
      for (const an of cal.anuales) {
        const f = leerFecha(`${an.fecha}.${a}`, ix.eje);
        const r = absDe(f);
        if (r.abs !== null) lista.push({ id: `anual:${an.nombre}:${a}`, tipo: 'anual', nombre: an.nombre, clase: an.clase, desde: r.abs, hasta: null, anio: a, estado: '' });
      }
    }
    return lista;
  }

  // Las estaciones que tocan un tramo de días (para teñir la pista del calendario).
  function estaciones(desde, hasta, codigo) {
    const cal = CALS[codigo];
    if (!cal || !cal.estaciones.length || desde === null || hasta === null) return [];
    const a0 = deAbs(desde, codigo).a - 1;
    const a1 = deAbs(hasta, codigo).a + 1;
    const inicios = [];
    for (let a = a0; a <= a1; a++) {
      for (const e of cal.estaciones) {
        const r = absDe(leerFecha(`${e.desde}.${a}`, codigo));
        if (r.abs !== null) inicios.push({ nombre: e.nombre, color: e.color, desde: r.abs });
      }
    }
    inicios.sort((x, y) => x.desde - y.desde);
    return inicios
      .map((e, i) => ({ ...e, hasta: inicios[i + 1] ? inicios[i + 1].desde : e.desde + 91 }))
      .filter((e) => e.hasta > desde && e.desde < hasta);
  }

  // ── Escala: el tiempo proporcional y los cortes de tiempo muerto (§7.6, 3.5) ───────────────────────────────────

  // Los tramos que se ven: alrededor de cada día con algo, `margen` días a cada lado; entre dos tramos, si quedan más de
  // `umbral` días libres, un corte de ancho fijo.
  function tramos(dias, { margen = 12, umbral = 90, cortar = true } = {}) {
    const xs = [...new Set(dias.filter(Number.isFinite).map((d) => Math.floor(d)))].sort((a, b) => a - b);
    if (!xs.length) return [];
    if (!cortar) return [{ desde: xs[0] - margen, hasta: xs.at(-1) + 1 + margen }];
    const out = [];
    for (const d of xs) {
      const t = { desde: d - margen, hasta: d + 1 + margen };
      const ult = out.at(-1);
      if (ult && t.desde - ult.hasta <= umbral) ult.hasta = Math.max(ult.hasta, t.hasta);
      else out.push(t);
    }
    return out;
  }

  // De días a px en el contenido (u) y de vuelta. Un día dentro de un corte se ubica en proporción dentro del corte.
  function mapeo(trs, pxPorDia, anchoCorte) {
    const segs = [];
    let u = 0;
    trs.forEach((t, i) => {
      if (i) u += anchoCorte;
      segs.push({ ...t, u0: u, u1: u + (t.hasta - t.desde) * pxPorDia });
      u = segs.at(-1).u1;
    });
    const aU = (abs) => {
      if (!segs.length) return abs * pxPorDia;
      if (abs <= segs[0].desde) return segs[0].u0 + (abs - segs[0].desde) * pxPorDia;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (abs <= s.hasta) return s.u0 + (abs - s.desde) * pxPorDia;
        const sig = segs[i + 1];
        if (sig && abs < sig.desde) return s.u1 + ((abs - s.hasta) / (sig.desde - s.hasta)) * anchoCorte;
      }
      const s = segs.at(-1);
      return s.u0 + (abs - s.desde) * pxPorDia;
    };
    const deU = (x) => {
      if (!segs.length) return x / pxPorDia;
      if (x <= segs[0].u0) return segs[0].desde + (x - segs[0].u0) / pxPorDia;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (x <= s.u1) return s.desde + (x - s.u0) / pxPorDia;
        const sig = segs[i + 1];
        if (sig && x < sig.u0) return s.hasta + ((x - s.u1) / anchoCorte) * (sig.desde - s.hasta);
      }
      const s = segs.at(-1);
      return s.desde + (x - s.u0) / pxPorDia;
    };
    const cortes = segs.slice(1).map((s, i) => ({ u0: segs[i].u1, u1: s.u0, desde: segs[i].hasta, hasta: s.desde }));
    return { segs, total: u, aU, deU, cortes, pxPorDia, anchoCorte };
  }

  // ── Filas de la Cronológica (3.3, 3.7; pregunta 3) ──────────────────────────────────────────────────────────────

  // 'arriba' (🔧 propuesto): la Principal arriba y cada ruta bajo su madre, en el orden de `branches`; la primera opción
  // sigue en la fila de su madre cuando la madre termina en la decisión. 'medio' (como hoy, §7.4): una fila por ruta, cada
  // una junto a su madre del lado con menos filas (abajo si empatan), así la Principal queda al medio.
  function filasCrono(h, modo = 'arriba', ocultas = new Set()) {
    const visibles = (k) => !ocultas.has(k) && h.rutas.get(k) && h.rutas.get(k).desde !== null;
    const raices = ['principal', ...[...h.rutas.values()].filter((r) => r.sinDecision).map((r) => r.clave)];
    const fila = new Map();
    if (modo === 'medio') {
      const bloque = (k) => {
        const arriba = [];
        const abajo = [];
        const filas = (xs) => xs.reduce((n, b) => n + b.length, 0);
        for (const hk of h.rutas.get(k).hijas) {
          if (!visibles(hk)) continue;
          const b = bloque(hk);
          if (filas(abajo) <= filas(arriba)) abajo.push(b);
          else arriba.push(b);
        }
        return [...arriba.reverse().flat(), k, ...abajo.flat()];
      };
      const orden = raices.filter(visibles).flatMap(bloque);
      orden.forEach((k, i) => fila.set(k, i));
      return { fila, n: orden.length };
    }
    let n = 0;
    const colocar = (k, f) => {
      fila.set(k, f);
      const r = h.rutas.get(k);
      r.decisiones.forEach((d, gi) => {
        const comparte = r.terminaEnDecision && gi === r.decisiones.length - 1;
        let primera = true;
        for (const hk of d.decision) {
          if (!visibles(hk)) continue;
          colocar(hk, primera && comparte ? f : n++);
          primera = false;
        }
      });
    };
    for (const k of raices) if (visibles(k)) colocar(k, n++);
    return { fila, n };
  }

  // ── Disposición de la Cronológica: niveles, racimos y rótulos (3.4) ─────────────────────────────────────────────

  const NIVELES = ['panorama', 'estructura', 'titulos', 'tarjetas'];
  const PRIORIDAD = { final: 0, decision: 1, union: 2, global: 3, destacado: 4, normal: 5, suelta: 6, contexto: 7 };
  const ESTRUCTURAL = new Set(['final', 'decision', 'union', 'global']);

  // Medidas por defecto (las de la pantalla salen de los tokens `--size-lt-*` de codice.css).
  const MET = {
    nodo: 10,
    nodoEstructura: 14,
    separacion: 13,
    filaRotulo: 17,
    gapRotulo: 5,
    carril: 26,
    cabecera: 26,
    racimoDist: 16,
    minRotulo: 46,
    filasTitulos: 2,
    filasTarjetas: 2,
    tarjetaAncho: 188,
    tarjetaAlto: 168,
    tarjetaAltoTexto: 72,
    tarjetaGap: 8,
    anchoCorte: 44,
    lodRatio: 0.6,
    pistaFila: 18,
    regla: 46,
    minimapa: 20,
    codo: 8,
    medir: (texto, estilo) => String(texto).length * (estilo === 'chico' ? 6 : 7),
  };

  // Qué forma lleva un evento en una fila: decisión en la fila de su madre, unión en la de la ruta que sigue, final, global.
  function formaDe(ev, h, k) {
    if (ev.global) return 'global';
    if (ev.decision && ev.decision.length && ev.rutas[0] === k) return 'decision';
    if (ev.union && ev.union.length && ev.rutas[0] === k) return 'union';
    const r = h.rutas.get(k);
    if (r && r.final === ev) return 'final';
    return 'normal';
  }

  // Rótulos de una fila sin choques (principio 2): por prioridad y después por posición; un rótulo que no cabe entero en
  // ninguna fila se acorta con «…» si queda sitio, y si no se queda sin rótulo.
  function colocarRotulos(items, filas, met, { recortar = true, ancho = (it) => it.anchoNombre } = {}) {
    const ocupado = Array.from({ length: filas }, () => []);
    const gap = met.gapRotulo;
    const libre = (f, a, b) => ocupado[f].every(([c, d]) => b + gap <= c || a >= d + gap);
    const orden = [...items].sort((a, b) => a.prioridad - b.prioridad || a.x - b.x);
    let usadas = 0;
    for (const it of orden) {
      const a = it.x + it.radio + gap;
      const w = ancho(it);
      it.rotulo = null;
      for (let f = 0; f < filas; f++) {
        if (libre(f, a, a + w)) {
          it.rotulo = { fila: f, x0: a, x1: a + w, recortado: false };
          break;
        }
      }
      if (!it.rotulo && recortar) {
        for (let f = 0; f < filas && !it.rotulo; f++) {
          const siguiente = Math.min(...ocupado[f].filter(([c]) => c >= a).map(([c]) => c), Infinity);
          const disponible = Math.min(w, siguiente - gap - a);
          if (disponible >= met.minRotulo && libre(f, a, a + disponible)) it.rotulo = { fila: f, x0: a, x1: a + disponible, recortado: true };
        }
      }
      if (it.rotulo) {
        ocupado[it.rotulo.fila].push([it.rotulo.x0, it.rotulo.x1]);
        usadas = Math.max(usadas, it.rotulo.fila + 1);
      }
    }
    return usadas;
  }

  // Racimos (3.4): los elementos que no se separan (o que se quedaron sin rótulo, en Títulos y Tarjetas) se juntan en una
  // pastilla con su número; una decisión, una unión, un final, un global o un destacado parten el racimo.
  function juntarRacimos(items, met, nivel) {
    const ordenados = [...items].sort((a, b) => a.x - b.x);
    const racimos = [];
    let actual = [];
    const cerrar = () => {
      if (actual.length >= 2) racimos.push(actual);
      actual = [];
    };
    for (const it of ordenados) {
      if (it.estructural || it.destacado) {
        cerrar();
        continue;
      }
      const junta = nivel === 'panorama' || nivel === 'estructura' ? actual.length && it.x - actual.at(-1).x < (nivel === 'panorama' ? met.racimoDist : met.separacion) : !it.rotulo;
      if (nivel === 'titulos' || nivel === 'tarjetas') {
        if (!it.rotulo) actual.push(it);
        else cerrar();
        continue;
      }
      if (junta) actual.push(it);
      else {
        cerrar();
        actual = [it];
      }
    }
    cerrar();
    return racimos.map((xs) => ({
      id: `racimo:${xs[0].clave}`,
      items: xs,
      x0: xs[0].x,
      x1: xs.at(-1).x,
      desde: xs[0].abs,
      hasta: xs.at(-1).abs,
    }));
  }

  // Cuánto cabe en un nivel: la fracción de los elementos a la vista que caben sin chocar (3.4).
  function ajuste(filasItems, nivel, met, ventana) {
    let total = 0;
    let caben = 0;
    for (const items of filasItems) {
      const vista = items.filter((it) => it.x >= ventana[0] - 40 && it.x <= ventana[1] + 40);
      if (!vista.length) continue;
      const copia = vista.map((it) => ({ ...it }));
      if (nivel === 'estructura') {
        const xs = copia.map((it) => it.x).sort((a, b) => a - b);
        xs.forEach((x, i) => {
          total++;
          if ((i === 0 || x - xs[i - 1] >= met.separacion) && (i === xs.length - 1 || xs[i + 1] - x >= met.separacion)) caben++;
        });
      } else if (nivel === 'titulos') {
        colocarRotulos(copia, met.filasTitulos, met, { recortar: false });
        total += copia.length;
        caben += copia.filter((it) => it.rotulo).length;
      } else if (nivel === 'tarjetas') {
        colocarRotulos(copia, 1, met, { recortar: false, ancho: () => met.tarjetaAncho });
        total += copia.length;
        caben += copia.filter((it) => it.rotulo).length;
      }
    }
    return total ? caben / total : 1;
  }

  // Las pistas de contexto (3.6): filas de cada pista, con lo que se ve según Mostrar, el estado y el ámbito.
  function contextoVisible(proyecto, ix, historias, est) {
    const mostrar = est.mostrar || {};
    const nombresH = new Set(historias.map((h) => h.nombre));
    const presentes = new Set(historias.flatMap((h) => h.eventos.flatMap((e) => e.presentes)));
    return (est.contextoTodo || contexto(proyecto, ix)).filter((c) => {
      if (c.desde === null) return false;
      if (c.estado === 'discarded' && !mostrar.descartadas) return false;
      if (c.historias && !c.historias.some((x) => nombresH.has(x))) return false;
      if (c.tipo === 'era') return mostrar.eras !== false;
      if (c.tipo === 'suceso') return mostrar.sucesos !== false;
      if (c.tipo === 'vida') return mostrar.vidas !== false && (mostrar.todasLasVidas || presentes.has(c.nombre));
      if (c.tipo === 'otra') return mostrar.otras !== false;
      return true;
    });
  }

  // Encuadre (F, «Todo»): el zoom y el centro que muestran de `desde` a `hasta` con un margen.
  function encuadrar(dias, ancho, met, { cortar = true, margenPx = 80 } = {}) {
    const trs = tramos(dias, { cortar });
    if (!trs.length) return { centro: 0, pxPorDia: 20 };
    const diasTotal = trs.reduce((n, t) => n + (t.hasta - t.desde), 0);
    const px = Math.max(0.02, (ancho - 2 * margenPx - (trs.length - 1) * met.anchoCorte) / diasTotal);
    const map = mapeo(trs, px, met.anchoCorte);
    return { centro: map.deU(map.total / 2), pxPorDia: px };
  }

  // La Cronológica entera para una vista: devuelve todo lo que la pantalla dibuja, en px del lienzo (sin la columna de
  // nombres). `est`: historia, pxPorDia, centro, ancho, alto, panY, detalle, preguntas, mostrar, plegadas, rutaActual,
  // lasDemas, ocultas y destacados.
  function disponerCrono(proyecto, ix, est, met0) {
    const met = { ...MET, ...(met0 || {}) };
    const P = est.preguntas || {};
    const mostrar = est.mostrar || {};
    const historias = est.historia === 'todas' ? ix.historias.filter((h) => h.eventos.some((e) => e.ancla !== null)) : ix.historias.filter((h) => h.nombre === est.historia);
    const pistasPropias = P[2] !== 'b';
    const ctxItems = contextoVisible(proyecto, ix, historias, est);
    const anu = mostrar.calendario === false ? [] : anuales(ix, historias);
    // 1. La escala, con los días que tienen algo.
    const dias = [];
    for (const h of historias) {
      for (const e of h.eventos) if (e.ancla !== null) dias.push(e.ancla, ...e.paradas);
      for (const s of h.sueltas) if (s.ancla !== null) dias.push(s.ancla);
    }
    for (const c of [...ctxItems, ...anu]) {
      dias.push(c.desde);
      if (c.hasta !== null && c.hasta !== undefined) dias.push(c.hasta);
    }
    const trs = tramos(dias, { cortar: mostrar.tiempoMuerto !== false });
    const map = mapeo(trs, est.pxPorDia, met.anchoCorte);
    const u0 = map.aU(est.centro) - est.ancho / 2;
    const X = (abs) => map.aU(abs) - u0;
    const ventana = [0, est.ancho];
    const absVentana = [map.deU(u0), map.deU(u0 + est.ancho)];
    const destacados = new Set(est.destacados || []);
    // 2. Filas e ítems de cada historia.
    const bloques = historias.map((h) => {
      const { fila, n } = filasCrono(h, P[3] === 'b' ? 'medio' : 'arriba', est.ocultas || new Set());
      const filas = Array.from({ length: n }, (_, i) => ({ i, rutas: [], items: [] }));
      for (const [k, f] of fila) filas[f].rutas.push(k);
      const tramosActual = est.rutaActual && h.rutas.has(est.rutaActual) ? recorrido(h, est.rutaActual) : recorrido(h, 'principal');
      const sumar = (f, it) => {
        if (!filas[f].items.some((x) => x.clave === it.clave)) filas[f].items.push(it);
      };
      const nuevoItem = (ev, k, f, forma) => {
        const nombre = ev.nombre;
        const estructural = ESTRUCTURAL.has(forma);
        const enActual = ev.global ? true : enRecorrido(tramosActual, k, ev.ancla);
        return {
          clave: `${f}:${ev.id}`,
          ev,
          ruta: k,
          fila: f,
          forma,
          abs: ev.ancla,
          x: X(ev.ancla),
          paradas: (ev.paradas || []).map(X),
          radio: (estructural ? met.nodoEstructura : ev.tipo === 'suelta' ? met.nodo * 0.6 : met.nodo) / 2,
          estructural,
          destacado: destacados.has(ev.id),
          prioridad: destacados.has(ev.id) && !estructural ? PRIORIDAD.destacado : PRIORIDAD[forma === 'normal' && ev.tipo === 'suelta' ? 'suelta' : forma] ?? 5,
          nombre,
          anchoNombre: met.medir(nombre, 'titulo'),
          enActual,
        };
      };
      for (const ev of h.eventos) {
        if (ev.ancla === null) continue;
        if (ev.global) {
          for (const [k, f] of fila) if (existe(h.rutas.get(k), ev.ancla)) sumar(f, nuevoItem(ev, k, f, 'global'));
          continue;
        }
        for (const k of ev.rutas) if (fila.has(k)) sumar(fila.get(k), nuevoItem(ev, k, fila.get(k), formaDe(ev, h, k)));
      }
      for (const s of h.sueltas) {
        if (s.ancla === null) continue;
        for (const k of s.rutas) if (fila.has(k)) sumar(fila.get(k), { ...nuevoItem(s, k, fila.get(k), 'normal'), prioridad: PRIORIDAD.suelta, suelta: true, radio: met.nodo * 0.3 });
      }
      return { h, fila, filas, tramosActual };
    });
    // Pregunta 2, camino «como hoy»: lo de fuera del manuscrito cae en el carril de más arriba que exista ese día (o en
    // la Principal de la historia, que se alarga hasta ahí).
    const enCarriles = [];
    if (!pistasPropias && bloques.length) {
      for (const c of [...ctxItems, ...anu]) {
        let destino = null;
        for (const b of bloques) {
          for (const fl of b.filas) {
            if (fl.rutas.some((k) => existe(b.h.rutas.get(k), c.desde))) {
              destino = { b, fl };
              break;
            }
          }
          if (destino) break;
        }
        if (!destino) destino = { b: bloques[0], fl: bloques[0].filas[bloques[0].fila.get('principal')] || bloques[0].filas[0] };
        if (!destino.fl) continue;
        const ev = { id: c.id, nombre: c.tipo === 'vida' ? `${c.nombre} · Nacimiento` : c.nombre, ancla: c.desde, paradas: [], tipo: 'contexto' };
        const it = {
          clave: `${destino.fl.i}:${c.id}`,
          ev,
          ctx: c,
          ruta: destino.fl.rutas[0],
          fila: destino.fl.i,
          forma: 'contexto',
          abs: c.desde,
          x: X(c.desde),
          x1: c.hasta !== null && c.hasta !== undefined ? X(c.hasta) : null,
          paradas: [],
          radio: met.nodo / 2,
          estructural: false,
          prioridad: PRIORIDAD.contexto,
          nombre: ev.nombre,
          anchoNombre: met.medir(ev.nombre, 'titulo'),
          enActual: true,
        };
        destino.fl.items.push(it);
        enCarriles.push(it);
      }
    }
    // 3. El nivel de detalle: el más rico en el que caben la mayoría de los elementos a la vista.
    const todasLasFilas = bloques.flatMap((b) => b.filas.map((f) => f.items));
    let nivel = est.detalle && est.detalle !== 'auto' ? est.detalle : null;
    const ajustes = {};
    for (const L of ['tarjetas', 'titulos', 'estructura']) ajustes[L] = ajuste(todasLasFilas, L, met, ventana);
    if (!nivel) nivel = ajustes.tarjetas >= met.lodRatio ? 'tarjetas' : ajustes.titulos >= met.lodRatio ? 'titulos' : ajustes.estructura >= met.lodRatio ? 'estructura' : 'panorama';
    if (est.detalleMax && NIVELES.indexOf(nivel) > NIVELES.indexOf(est.detalleMax)) nivel = est.detalleMax;
    // 4. Rótulos, tarjetas y racimos de cada fila; con eso, el alto de cada fila.
    for (const b of bloques) {
      for (const fl of b.filas) {
        let usadas = 0;
        if (nivel === 'estructura') {
          const conNombre = fl.items.filter((it) => it.estructural || it.destacado);
          usadas = colocarRotulos(conNombre, 1, met);
        } else if (nivel === 'titulos') {
          usadas = colocarRotulos(fl.items, met.filasTitulos, met);
        } else if (nivel === 'tarjetas') {
          usadas = colocarRotulos(fl.items, met.filasTarjetas, met, { recortar: false, ancho: () => met.tarjetaAncho });
          for (const it of fl.items) if (it.rotulo) it.tarjeta = it.rotulo;
          // Lo que no cabe como tarjeta prueba con su rótulo en una fila de rótulos, debajo de las tarjetas.
        } else {
          for (const it of fl.items) it.rotulo = null;
        }
        fl.racimos = juntarRacimos(fl.items, met, nivel);
        const enRacimo = new Set(fl.racimos.flatMap((r) => r.items.map((it) => it.clave)));
        for (const it of fl.items) it.enRacimo = enRacimo.has(it.clave);
        fl.filasUsadas = usadas;
        const area = nivel === 'tarjetas' ? usadas * (met.tarjetaAlto + met.tarjetaGap) : usadas * met.filaRotulo;
        fl.alto = met.carril + area + (area ? met.gapRotulo : 0);
      }
    }
    // 5. Alto de las pistas de contexto y de cada historia; y de ahí la y de todo.
    const altoArriba = met.regla + (mostrar.minimapa === false ? 0 : met.minimapa);
    const pistas = pistasPropias ? disponerPistas(ctxItems, anu, est, met, X, ix, historias) : [];
    let y = altoArriba;
    for (const p of pistas) {
      p.y = y;
      y += p.alto;
    }
    const altoPistas = y - altoArriba;
    const yCarriles = y + (pistas.length ? 6 : 0);
    let yc = 0;
    for (const b of bloques) {
      b.yCabecera = yc;
      yc += met.cabecera;
      for (const fl of b.filas) {
        fl.y = yc;
        fl.yLinea = yc + fl.alto - met.carril / 2;
        yc += fl.alto;
      }
      b.yFin = yc;
      yc += 10;
    }
    const altoCarriles = yc;
    const panY = Math.max(0, Math.min(est.panY || 0, Math.max(0, altoCarriles - (est.alto - yCarriles) + 40)));
    const Y = (yy) => yCarriles + yy - panY;
    // 6. Líneas de cada ruta, troncos y codos, esperas, globales y compartidas.
    const lineas = [];
    const codos = [];
    const globales = [];
    const compartidas = [];
    const cabeceras = [];
    const contadores = [];
    for (const b of bloques) {
      const { h, fila, filas } = b;
      const yDe = (k) => Y(filas[fila.get(k)].yLinea);
      for (const r of h.rutas.values()) {
        if (!fila.has(r.clave) || r.desde === null) continue;
        const yL = yDe(r.clave);
        const comparteFila = r.madre && fila.get(r.madre) === fila.get(r.clave);
        const tramosR = b.tramosActual.filter((t) => t.ruta === r.clave);
        const esActual = (a0, a1) => tramosR.some((t) => t.desde < a1 - 1e-6 && t.hasta > a0 + 1e-6) || (a0 === a1 && tramosR.length > 0);
        const atenuar = est.lasDemas === 'atenuar' && !tramosR.length;
        const base = { ruta: r.clave, historia: h.nombre, color: r.color, nivel: r.nivel, y: yL, propuesta: r.estado === 'proposal', sinEventos: r.eventos.length === 0 };
        // Partes, en días: lo propio y la espera (tenue y punteada, o nada: pregunta 13). La que va dentro del recorrido de
        // la ruta actual se dibuja más gruesa (3.7, «Mostrar»).
        const partes = [];
        let cursor = r.desde;
        for (const e of r.esperas) {
          if (e.desde > cursor) partes.push({ a0: cursor, a1: e.desde });
          partes.push({ a0: e.desde, a1: e.hasta, espera: true });
          cursor = e.hasta;
        }
        if (r.hasta > cursor || !partes.length) partes.push({ a0: cursor, a1: r.hasta });
        for (const p of partes) {
          if (p.espera && P[13] === 'b') continue;
          let x0 = X(p.a0);
          let x1 = X(p.a1);
          if (p.a0 === r.desde && r.nace && !comparteFila) x0 += met.codo;
          if (p.a1 === r.hasta && r.une) x1 -= met.codo;
          if (x1 < x0) x1 = x0;
          const actual = !p.espera && esActual(p.a0, p.a1);
          lineas.push({ ...base, x0, x1, a0: p.a0, a1: p.a1, espera: Boolean(p.espera), actual, atenuada: est.lasDemas === 'atenuar' && !actual });
        }
        // Separarse: el tronco baja del ◆ de la madre; cada hija sale con un codo de su color (3.3).
        if (r.nace && !comparteFila && fila.has(r.madre)) {
          const xd = X(r.nace.ancla);
          codos.push({ tipo: 'separa', ruta: r.clave, madre: r.madre, colorMadre: h.rutas.get(r.madre).color, color: r.color, x: xd, y0: yDe(r.madre), y1: yL, r: met.codo, atenuada: atenuar });
        }
        // Unirse: el carril sube o baja con un codo hasta la ruta que sigue, donde está la unión ▼.
        if (r.une && fila.has(r.sigue)) {
          const xu = X(r.une.ancla);
          codos.push({ tipo: 'une', ruta: r.clave, color: r.color, x: xu, y0: yL, y1: yDe(r.sigue), r: met.codo, atenuada: atenuar });
        }
      }
      // La cabecera de la historia: su nombre, ⚑ en su inicio y los nombres de sus globales (3.2).
      const cab = { historia: h.nombre, y: Y(b.yCabecera), alto: met.cabecera, inicio: h.inicio !== null ? X(h.inicio) : null, globales: [] };
      for (const ev of h.eventos) {
        if (!ev.global || ev.ancla === null) continue;
        const enFilas = [...fila.entries()].filter(([k]) => existe(h.rutas.get(k), ev.ancla)).map(([, f]) => filas[f].yLinea);
        if (!enFilas.length) continue;
        globales.push({ ev, x: X(ev.ancla), y0: Y(Math.min(...enFilas)), y1: Y(Math.max(...enFilas)), historia: h.nombre });
        cab.globales.push({ ev, x: X(ev.ancla), nombre: ev.nombre, anchoNombre: met.medir(ev.nombre, 'titulo') });
      }
      colocarRotulos(cab.globales.map((g) => Object.assign(g, { radio: 6, prioridad: 0 })), 1, met);
      cabeceras.push(cab);
      // Escenas compartidas: un nodo en cada carril, unidos por un trazo punteado solo entre ellos (3.7).
      for (const ev of h.eventos) {
        if (!ev.compartida || ev.ancla === null) continue;
        const ys = ev.rutas.filter((k) => fila.has(k)).map((k) => filas[fila.get(k)].yLinea);
        if (new Set(ys).size > 1) compartidas.push({ ev, x: X(ev.ancla), y0: Y(Math.min(...ys)), y1: Y(Math.max(...ys)) });
      }
      // Avisos de lo que queda fuera, en el borde de cada fila (3.5).
      for (const fl of filas) {
        const izq = fl.items.filter((it) => it.x < ventana[0] - 2 && it.forma !== 'contexto');
        const der = fl.items.filter((it) => it.x > ventana[1] + 2 && it.forma !== 'contexto');
        if (izq.length || der.length) contadores.push({ y: Y(fl.yLinea), izq: izq.length, der: der.length, sigIzq: izq.sort((a, b) => b.x - a.x)[0] || null, sigDer: der.sort((a, b) => a.x - b.x)[0] || null, fila: fl.i, historia: h.nombre });
      }
    }
    // 7. Columna de nombres: cada pista, cada historia y cada fila con su camino (3.2).
    const nombres = [];
    for (const p of pistas) nombres.push({ tipo: 'pista', id: p.id, texto: p.nombre, cuenta: p.cuenta, plegada: p.plegada, y: p.y, alto: p.alto, fijo: true });
    for (const b of bloques) {
      nombres.push({ tipo: 'historia', texto: b.h.nombre, y: Y(b.yCabecera), alto: met.cabecera });
      for (const fl of b.filas) {
        const rutas = fl.rutas.map((k) => b.h.rutas.get(k));
        const camino = rutas.map((r) => r.nombre);
        const ultima = rutas.at(-1);
        const sinEventos = rutas.every((r) => r.eventos.length === 0);
        nombres.push({
          tipo: 'ruta',
          historia: b.h.nombre,
          fila: fl.i,
          rutas: fl.rutas,
          texto: camino.length > 2 ? `${camino[0]} › … › ${camino.at(-1)}` : camino.join(' › '),
          completo: camino.join(' › '),
          color: ultima.color,
          colores: rutas.map((r) => r.color),
          sangria: Math.max(0, (rutas[0].nivel || 1) - 2),
          nivel: rutas[0].nivel,
          sinEventos,
          propuesta: rutas.some((r) => r.estado === 'proposal'),
          y: Y(fl.y),
          alto: fl.alto,
          yLinea: Y(fl.yLinea),
        });
      }
    }
    const items = bloques.flatMap((b) => b.filas.flatMap((f) => f.items.map((it) => Object.assign(it, { y: Y(f.yLinea), historia: b.h.nombre }))));
    const racimos = bloques.flatMap((b) => b.filas.flatMap((f) => f.racimos.map((r) => ({ ...r, y: Y(f.yLinea), fila: f.i, historia: b.h.nombre }))));
    return {
      nivel,
      ajustes,
      map,
      u0,
      X,
      absVentana,
      altoArriba,
      yCarriles,
      altoPistas,
      altoCarriles,
      panY,
      pistas,
      bloques: bloques.map((b) => ({ historia: b.h.nombre, filas: b.filas.map((f) => ({ i: f.i, y: Y(f.y), alto: f.alto, yLinea: Y(f.yLinea), rutas: f.rutas, filasUsadas: f.filasUsadas })) })),
      items,
      racimos,
      lineas,
      codos,
      globales,
      compartidas,
      cabeceras,
      contadores,
      nombres,
      enCarriles,
      cortes: map.cortes.map((c) => ({ x0: c.u0 - u0, x1: c.u1 - u0, desde: c.desde, hasta: c.hasta })),
      tramos: trs,
      met,
    };
  }

  // Las pistas: eras (una fila por tipo), sucesos (cada madre con sus partes debajo), vidas (una por persona), otras
  // fechas y el calendario (lo anual y las estaciones). Una pista plegada va en una sola fila.
  function disponerPistas(ctxItems, anu, est, met, X, ix, historias) {
    const plegadas = est.plegadas || new Set();
    const cerradas = est.partesCerradas || new Set();
    const mostrar = est.mostrar || {};
    const out = [];
    const empacar = (els, w = (e) => (e.x1 !== null ? e.x1 - e.x0 : 0) + met.medir(e.nombre, 'chico') + 24) => {
      const filas = [];
      for (const e of els.sort((a, b) => a.x0 - b.x0)) {
        let f = filas.findIndex((fin) => fin <= e.x0);
        if (f < 0) {
          filas.push(0);
          f = filas.length - 1;
        }
        filas[f] = e.x0 + w(e);
        e.fila = f;
      }
      return Math.max(1, filas.length);
    };
    const el = (c, extra = {}) => ({
      id: c.id,
      c,
      nombre: c.nombre,
      tipo: c.tipo,
      x0: X(c.desde),
      x1: c.hasta !== null && c.hasta !== undefined ? X(c.hasta) : c.abierta ? Infinity : null,
      estado: c.estado,
      clase: c.clase,
      fila: 0,
      ...extra,
    });
    const pista = (id, nombre, els, filas, extra = {}) => {
      const plegada = plegadas.has(id);
      if (plegada) for (const e of els) e.fila = 0;
      out.push({ id, nombre, elementos: els, filas: plegada ? 1 : filas, alto: (plegada ? 1 : filas) * met.pistaFila + 4, plegada, cuenta: els.length, ...extra });
    };
    if (mostrar.eras !== false) {
      const eras = ctxItems.filter((c) => c.tipo === 'era').map((c) => el(c));
      if (eras.length) pista('eras', 'Eras', eras, 1);
    }
    if (mostrar.sucesos !== false) {
      // Cada nivel de partes va en las filas de debajo de sus madres; las hermanas comparten fila si no se pisan.
      const sucesos = ctxItems.filter((c) => c.tipo === 'suceso');
      const visibles = new Set(sucesos.map((s) => s.ruta));
      const els = [];
      let fila = 0;
      const fin = (e) => (e.x1 !== null && e.x1 !== Infinity ? Math.max(e.x1, e.x0 + met.medir(e.nombre, 'chico') + 20) : e.x0 + met.medir(e.nombre, 'chico') + 24);
      const bajar = (lista, nivel) => {
        const finFilas = [];
        const puestas = [];
        for (const s of [...lista].sort((a, b) => a.desde - b.desde)) {
          const hijas = sucesos.filter((x) => x.madre === s.ruta);
          const e = el(s, { nivel, hijas: hijas.length, abierta: !cerradas.has(s.ruta), madre: s.madre });
          let f = finFilas.findIndex((v) => v + 8 <= e.x0);
          if (f < 0) {
            finFilas.push(-Infinity);
            f = finFilas.length - 1;
          }
          finFilas[f] = fin(e);
          e.fila = fila + f;
          els.push(e);
          puestas.push([s, e, hijas]);
        }
        fila += Math.max(1, finFilas.length);
        const siguientes = puestas.filter(([, e]) => e.abierta).flatMap(([, , hijas]) => hijas);
        if (siguientes.length) bajar(siguientes, nivel + 1);
      };
      bajar(
        sucesos.filter((s) => !s.madre || !visibles.has(s.madre)),
        0,
      );
      if (els.length) pista('sucesos', 'Sucesos', els, fila);
    }
    if (mostrar.vidas !== false) {
      const vidas = ctxItems.filter((c) => c.tipo === 'vida').sort((a, b) => a.desde - b.desde);
      const els = vidas.map((c, i) => el(c, { fila: i }));
      if (els.length) pista('vidas', 'Vidas', els, els.length);
    }
    if (mostrar.otras !== false) {
      const otras = ctxItems.filter((c) => c.tipo === 'otra').map((c) => el(c));
      if (otras.length) pista('otras', 'Otras fechas', otras, empacar(otras));
    }
    if (mostrar.calendario !== false) {
      const els = anu.map((c) => el(c));
      const a = historias.length ? ix.eje : 'principal';
      pista('calendario', 'Calendario', els, 1, { calendario: a });
    }
    return out;
  }

  // ── Regla de dos pisos (3.5) ────────────────────────────────────────────────────────────────────────────────────

  // Las marcas de la regla para lo que se ve: el piso de abajo con la unidad menor que cabe y el de arriba con la mayor.
  function regla(d, codigo, ancho, medir) {
    const cal = CALS[codigo];
    const px = d.map.pxPorDia;
    const [a0, a1] = [d.absVentana[0] - 2, d.absVentana[1] + 2];
    const X = d.X;
    const enCorte = (abs) => d.cortes.some((c) => abs > c.desde && abs < c.hasta);
    const abajo = [];
    const arriba = [];
    const aire = 14;
    let unidad;
    // Horas, si el calendario las tiene y caben.
    const pasosHora = [1, 2, 3, 6, 12];
    const pasoHora = cal.horas ? pasosHora.find((p) => (px / cal.horas) * p >= medir('00:00', 'chico') + aire) : null;
    const pasosDia = [1, 2, 7];
    const pasoDia = pasosDia.find((p) => px * p >= medir('X 30', 'chico') + aire);
    const formas = ['largo', 'corto', 'tres', 'numero'];
    const mesW = (forma) => Math.max(...cal.meses.map((_, i) => medir(nombreMes(cal, i + 1, forma), 'chico')));
    const mesMin = Math.min(...cal.meses.map((m) => m.dias));
    const formaMes = formas.find((f) => px * mesMin >= mesW(f) + aire);
    const pasosMes = [1, 3, 6].filter((p) => cal.meses.length % p === 0);
    const pasoMes = formaMes ? 1 : pasosMes.find((p) => px * mesMin * p >= mesW('numero') + aire);
    const pasosAnio = [1, 2, 5, 10, 20, 50, 100, 200, 500];
    const pasoAnio = pasosAnio.find((p) => px * cal.diasAnio * p >= medir('0000', 'chico') + aire) || 1000;
    // Las horas salen cuando caben al menos cada 6 (si no, el día con la inicial de la semana dice más).
    if (pasoHora && pasoHora <= 6) unidad = 'hora';
    else if (pasoDia) unidad = 'dia';
    else if (pasoMes) unidad = 'mes';
    else unidad = 'anio';
    const f0 = deAbs(a0, codigo);
    if (unidad === 'hora') {
      for (let dd = Math.floor(a0); dd <= a1; dd++) {
        for (let hh = 0; hh < cal.horas; hh += pasoHora) {
          const abs = dd + hh / cal.horas;
          if (abs < a0 || abs > a1 || enCorte(abs)) continue;
          abajo.push({ x: X(abs), texto: `${dos(hh)}:00`, mayor: hh === 0 });
        }
      }
      for (let dd = Math.floor(a0); dd <= a1; dd++) {
        if (enCorte(dd + 0.5)) continue;
        const f = deAbs(dd, codigo);
        const sem = diaSemana(dd, cal);
        arriba.push({ x: X(dd), x1: X(dd + 1), texto: `${sem ? `${sem[0].toLowerCase()} ` : ''}${f.d} de ${nombreMes(cal, f.m, 'largo').toLowerCase()} de ${f.a}` });
      }
    } else if (unidad === 'dia') {
      for (let dd = Math.floor(a0); dd <= a1; dd++) {
        if (enCorte(dd + 0.5)) continue;
        const f = deAbs(dd, codigo);
        if (pasoDia === 7 ? (dd % 7 !== 0) : (f.d - 1) % pasoDia !== 0) continue;
        const sem = diaSemana(dd, cal);
        abajo.push({ x: X(dd), texto: pasoDia === 1 && sem && px >= medir('X 30', 'chico') + aire ? `${sem[1]} ${f.d}` : String(f.d), mayor: f.d === 1 });
      }
      mesesArriba();
    } else if (unidad === 'mes') {
      recorrerMeses((abs, f) => abajo.push({ x: X(abs), texto: f.m === 1 && pasoMes === 1 ? nombreMes(cal, f.m, formaMes || 'numero') : nombreMes(cal, f.m, formaMes || 'numero'), mayor: f.m === 1 }), pasoMes);
      aniosArriba(1);
    } else {
      for (let a = Math.ceil(f0.a / pasoAnio) * pasoAnio; ; a += pasoAnio) {
        const abs = (a - 1) * cal.diasAnio;
        if (abs > a1) break;
        if (abs < a0 || enCorte(abs + 0.5)) continue;
        abajo.push({ x: X(abs), texto: String(a), mayor: a % (pasoAnio * 10) === 0 });
      }
      // Arriba: la era del calendario, si tiene; si no, el siglo.
      if (cal.eras.length) {
        for (const e of cal.eras) {
          const abs = (e.desde - 1) * cal.diasAnio;
          arriba.push({ x: Math.max(X(abs), -1e6), x1: Infinity, texto: e.nombre });
        }
      } else {
        for (let s = Math.floor((f0.a - 1) / 100); (s * 100) * cal.diasAnio <= a1; s++) arriba.push({ x: X(s * 100 * cal.diasAnio), x1: X((s + 1) * 100 * cal.diasAnio), texto: `siglo ${s + 1}` });
      }
    }
    function recorrerMeses(fn, paso = 1) {
      let a = f0.a;
      let m = f0.m;
      for (let i = 0; i < 2000; i++) {
        const abs = (a - 1) * cal.diasAnio + cal.antes[m - 1];
        if (abs > a1) break;
        if (abs + cal.meses[m - 1].dias >= a0 && (m - 1) % paso === 0 && !enCorte(abs + 0.5)) fn(abs, { a, m });
        m++;
        if (m > cal.meses.length) {
          m = 1;
          a++;
        }
      }
    }
    function mesesArriba() {
      recorrerMeses((abs, f) => {
        const era = eraDe(f.a, cal);
        arriba.push({ x: X(abs), x1: X(abs + cal.meses[f.m - 1].dias), texto: `${nombreMes(cal, f.m, 'largo').toLowerCase()} ${f.a}${era ? ` · ${era}` : ''}` });
      });
    }
    function aniosArriba() {
      for (let a = f0.a; ; a++) {
        const abs = (a - 1) * cal.diasAnio;
        if (abs > a1) break;
        if (enCorte(abs + cal.diasAnio / 2) && enCorte(abs + 1)) continue;
        const era = eraDe(a, cal);
        arriba.push({ x: X(abs), x1: X(abs + cal.diasAnio), texto: `${a}${era ? ` · ${era}` : ''}` });
      }
    }
    // Nunca se encima un rótulo: el de abajo que choca con el anterior no se escribe (su raya sí).
    let fin = -Infinity;
    for (const t of abajo) {
      const w = medir(t.texto, 'chico');
      t.mostrar = t.x - w / 2 >= fin + 6 || t.x >= fin + 6;
      if (t.mostrar) fin = t.x + w;
    }
    return { unidad, abajo, arriba, paso: { hora: pasoHora, dia: pasoDia, mes: pasoMes, anio: pasoAnio, formaMes } };
  }

  // ── Flujo: el orden en que se cuenta (3.3) ──────────────────────────────────────────────────────────────────────

  // Filas en abanico (como Detroit): la opción del medio (en una par, la primera de las dos del medio) sigue en la fila de
  // la madre si la madre termina ahí; las demás se reparten arriba y abajo, cada una con el alto de sus propias ramas.
  // Si la madre sigue después (tramo en espera), todas las hijas van a filas nuevas, la mitad arriba y la mitad abajo.
  function filasAbanico(h, ocultas = new Set()) {
    const armar = (k) => {
      const r = h.rutas.get(k);
      const filas = new Map([[k, 0]]);
      let min = 0;
      let max = 0;
      const pegar = (sub, off) => {
        for (const [x, f] of sub.filas) filas.set(x, f + off);
        min = Math.min(min, sub.min + off);
        max = Math.max(max, sub.max + off);
      };
      r.decisiones.forEach((d, gi) => {
        const hijas = d.decision.filter((x) => !ocultas.has(x) && h.rutas.get(x));
        const subs = hijas.map(armar);
        const n = subs.length;
        const comparte = r.terminaEnDecision && gi === r.decisiones.length - 1;
        let centro = -1;
        let arriba = [];
        let abajo = [];
        if (comparte && n) {
          centro = n % 2 ? (n - 1) / 2 : n / 2 - 1;
          arriba = subs.slice(0, centro);
          abajo = subs.slice(centro + 1);
          pegar(subs[centro], 0);
        } else {
          const mitad = Math.floor(n / 2);
          arriba = subs.slice(0, mitad);
          abajo = subs.slice(mitad);
        }
        let techo = min;
        for (let i = arriba.length - 1; i >= 0; i--) {
          const s = arriba[i];
          const off = techo - 1 - s.max;
          pegar(s, off);
          techo = off + s.min;
        }
        let piso = max;
        for (const s of abajo) {
          const off = piso + 1 - s.min;
          pegar(s, off);
          piso = off + s.max;
        }
      });
      return { filas, min, max };
    };
    const raiz = armar('principal');
    let max = raiz.max;
    for (const r of h.rutas.values()) {
      if (!r.sinDecision || ocultas.has(r.clave)) continue;
      const s = armar(r.clave);
      const off = max + 1 - s.min;
      for (const [x, f] of s.filas) raiz.filas.set(x, f + off);
      max = off + s.max;
    }
    return { fila: raiz.filas, min: raiz.min, max };
  }

  // Las columnas del Flujo: cada carril en orden de lectura (o de fechas, pregunta 1); una decisión abre las columnas de
  // sus hijas, una unión espera a la más larga y un global alinea los carriles que existen en su fecha. Los finales van
  // en una columna aparte, a la derecha.
  function columnasFlujo(h, { porFecha = false, ocultas = new Set() } = {}) {
    const rutas = [...h.rutas.values()].filter((r) => !ocultas.has(r.clave) && (r.desde !== null || r.eventos.length || r.nace));
    const nodos = new Map();
    const nodo = (id, datos) => {
      if (!nodos.has(id)) nodos.set(id, { id, preds: new Set(), carriles: [], col: 0, ...datos });
      return nodos.get(id);
    };
    const finales = new Set(h.finales.map((e) => e.id));
    const carriles = new Map();
    // Una escena compartida está en el libro una vez, en el archivo de una de sus rutas: en esa ruta va por orden de
    // lectura y en las demás por fecha, como un global.
    const casa = (e) => e.rutas.find((k) => e.rutasArchivo.includes(k)) || e.rutas[0];
    const porFechaEn = (items, e) => {
      let i = items.findIndex((it) => it.abs !== null && it.abs > e.ancla);
      if (i < 0) i = items.length;
      items.splice(i, 0, { tipo: 'evento', ev: e, orden: e.orden, abs: e.ancla });
    };
    for (const r of rutas) {
      let evs = r.eventos.filter((e) => (!finales.has(e.id) || r.final !== e) && (porFecha || !e.compartida || casa(e) === r.clave));
      if (porFecha) evs = evs.filter((e) => e.ancla !== null).sort((a, b) => a.ancla - b.ancla || a.orden - b.orden);
      const items = evs.map((e) => ({ tipo: 'evento', ev: e, orden: e.orden, abs: e.ancla }));
      // Un capítulo sin eventos se ve igual, como un recuadro con su nombre (en el orden de lectura).
      if (!porFecha) {
        for (const a of h.archivos) {
          if (a.eventos.length || !a.rutas.includes(r.clave)) continue;
          items.push({ tipo: 'capitulo', archivo: a, orden: a.orden, abs: null });
        }
        items.sort((x, y) => x.orden - y.orden);
        for (const e of r.eventos) if (e.compartida && casa(e) !== r.clave && e.ancla !== null) porFechaEn(items, e);
      }
      // Los globales, en cada carril que existe en su fecha, antes de lo primero que pasa después.
      for (const g of h.eventos.filter((e) => e.global && e.ancla !== null && existe(r, e.ancla))) {
        let i = items.findIndex((it) => it.abs !== null && it.abs > g.ancla);
        if (i < 0) i = items.length;
        items.splice(i, 0, { tipo: 'evento', ev: g, orden: g.orden, abs: g.ancla, global: true });
      }
      carriles.set(r.clave, items);
    }
    const idDe = (it) => (it.tipo === 'capitulo' ? `c:${it.archivo.archivo}` : `e:${it.ev.id}`);
    for (const [k, items] of carriles) {
      let prev = null;
      const r = h.rutas.get(k);
      items.forEach((it) => {
        const n = nodo(idDe(it), { item: it });
        n.carriles.push(k);
        if (prev) n.preds.add(prev);
        else if (r.nace && nodos.has(`e:${r.nace.id}`)) n.preds.add(`e:${r.nace.id}`);
        else if (r.nace) n.predPendiente = `e:${r.nace.id}`;
        prev = n.id;
      });
      if (!items.length && r.nace) r.vacia = true;
    }
    for (const n of nodos.values()) if (n.predPendiente && nodos.has(n.predPendiente)) n.preds.add(n.predPendiente);
    // La unión espera a lo último de cada carril que termina en ella.
    for (const r of rutas) {
      if (!r.une) continue;
      const items = carriles.get(r.clave) || [];
      const u = nodos.get(`e:${r.une.id}`);
      if (!u) continue;
      if (items.length) u.preds.add(idDe(items.at(-1)));
      else if (r.nace) u.preds.add(`e:${r.nace.id}`);
    }
    // Camino más largo (el grafo no tiene ciclos salvo datos rotos: se corta a las 500 vueltas).
    const lista = [...nodos.values()];
    for (let vuelta = 0; vuelta < 500; vuelta++) {
      let cambio = false;
      for (const n of lista) {
        let c = 0;
        for (const p of n.preds) if (nodos.has(p)) c = Math.max(c, nodos.get(p).col + 1);
        if (c !== n.col) {
          n.col = c;
          cambio = true;
        }
      }
      if (!cambio) break;
    }
    // Una ruta sin eventos (la Ruta B) ocupa la columna que sigue a su decisión hasta su unión.
    const maxCol = lista.reduce((m, n) => Math.max(m, n.col), 0);
    return { nodos, carriles, maxCol, colFinales: maxCol + 1, idDe };
  }

  // El Flujo entero para una vista. `est`: historia, anchoCol, panX, panY, ancho, alto, detalle, preguntas.
  function disponerFlujo(proyecto, ix, est, met0) {
    const met = { ...MET, ...(met0 || {}) };
    const P = est.preguntas || {};
    const h = ix.historias.find((x) => x.nombre === est.historia) || ix.historias[0];
    const porFecha = P[1] === 'b';
    const { fila, min, max } = filasAbanico(h, est.ocultas || new Set());
    const cols = columnasFlujo(h, { porFecha, ocultas: est.ocultas || new Set() });
    const anchoCol = est.anchoCol;
    const nivel = est.detalle && est.detalle !== 'auto' ? est.detalle : anchoCol >= met.tarjetaAncho + 18 ? 'tarjetas' : anchoCol >= 84 ? 'titulos' : anchoCol >= 26 ? 'estructura' : 'panorama';
    const altoFila = { panorama: 18, estructura: 30, titulos: 66, tarjetas: met.tarjetaAlto + 28 }[nivel];
    const cabecera = 64;
    const yRegla = met.regla;
    const margenIzq = 40;
    const X = (col) => margenIzq + col * anchoCol - (est.panX || 0);
    const yBase = yRegla + cabecera + 16 + (-min) * altoFila + altoFila / 2 - (est.panY || 0);
    const Y = (f) => yBase + f * altoFila;
    const rutaColor = (k) => h.rutas.get(k).color;
    // Ítems: un nodo por evento (los compartidos y los globales, uno por carril), con su columna y su fila.
    const items = [];
    for (const n of cols.nodos.values()) {
      for (const k of n.carriles) {
        if (!fila.has(k)) continue;
        const it = n.item;
        const ev = it.ev || null;
        const forma = it.tipo === 'capitulo' ? 'capitulo' : it.global ? 'global' : formaDe(ev, h, k);
        items.push({ id: `${n.id}@${k}`, nodo: n.id, tipo: it.tipo, ev, archivo: it.archivo || null, ruta: k, col: n.col, fila: fila.get(k), x: X(n.col), y: Y(fila.get(k)), forma, color: rutaColor(k) });
      }
    }
    // Saltos atrás (↶) y escenas sin fecha, por carril en el orden en que se dibuja.
    for (const [k, lista] of cols.carriles) {
      let ultimo = null;
      for (const it of lista) {
        if (it.tipo !== 'evento' || it.global) continue;
        const item = items.find((x) => x.nodo === cols.idDe(it) && x.ruta === k);
        if (!item) continue;
        if (it.ev.ancla === null) {
          item.sinFecha = true;
          continue;
        }
        if (ultimo !== null && it.ev.ancla < ultimo - 0.5) item.atras = true;
        ultimo = it.ev.ancla;
      }
    }
    // Los finales, en su columna a la derecha: cada uno a la altura de su ruta, sin pisarse.
    const xFinales = X(cols.colFinales) + 24;
    const finalAlto = nivel === 'tarjetas' ? 170 : nivel === 'titulos' ? 124 : 26;
    const finalAncho = nivel === 'tarjetas' ? 204 : nivel === 'titulos' ? 152 : 120;
    const finales = h.finales
      .filter((e) => e.rutas.some((k) => fila.has(k)))
      .map((e) => {
        const k = e.rutas.find((x) => fila.has(x) && h.rutas.get(x).final === e) || e.rutas[0];
        return { ev: e, ruta: k, color: rutaColor(k), yRuta: Y(fila.get(k)), fila: fila.get(k) };
      })
      .sort((a, b) => a.fila - b.fila);
    // Cada final, a la altura de su ruta si cabe; si no, debajo del anterior. Después se centra el grupo en las filas.
    let techo = -Infinity;
    for (const f of finales) {
      f.y0 = Math.max(f.yRuta - finalAlto / 2, techo + 12);
      techo = f.y0 + finalAlto;
    }
    if (finales.length) {
      const sobra = finales.at(-1).y0 + finalAlto - (Y(max) + finalAlto / 2);
      const sube = Math.max(0, Math.min(sobra / 2, finales[0].y0 - (Y(min) - altoFila)));
      for (const f of finales) {
        f.y0 -= sube;
        f.x = xFinales;
        f.y1 = f.y0 + finalAlto;
        f.ancho = finalAncho;
      }
    }
    // Carriles: del primer ítem (o de la decisión) al último, y hasta su final o su unión.
    const lineas = [];
    const conexiones = [];
    for (const [k, lista] of cols.carriles) {
      if (!fila.has(k)) continue;
      const r = h.rutas.get(k);
      const y = Y(fila.get(k));
      const xs = items.filter((it) => it.ruta === k).map((it) => it.x);
      const fin = finales.find((f) => f.ruta === k);
      let x0 = xs.length ? Math.min(...xs) : null;
      let x1 = xs.length ? Math.max(...xs) : null;
      if (r.nace) {
        const d = items.find((it) => it.ev && it.ev.id === r.nace.id && it.forma === 'decision');
        if (d) {
          conexiones.push({ tipo: 'opcion', ruta: k, color: r.color, desde: d, y, xDestino: x0 !== null ? x0 : null, decision: d.ev.id });
          if (x0 === null) x0 = d.x + anchoCol;
        }
      }
      if (r.une) {
        const u = items.find((it) => it.ev && it.ev.id === r.une.id && it.ruta === r.sigue);
        if (u) {
          conexiones.push({ tipo: 'union', ruta: k, color: r.color, hasta: u, y, x0: x1 !== null ? x1 : x0 });
          if (x1 === null) x1 = x0;
        }
      }
      if (x0 !== null && x1 !== null) {
        const espera = r.esperas.map((e) => {
          const d = items.find((it) => it.ev && it.ev.id === e.decision.id && it.ruta === k);
          const u = items.find((it) => it.ev && it.ev.id === e.union.id && it.ruta === k);
          return d && u ? [d.x, u.x] : null;
        }).filter(Boolean);
        lineas.push({ ruta: k, color: r.color, y, x0, x1, espera, propuesta: r.estado === 'proposal', sinEventos: r.eventos.length === 0, final: Boolean(fin) });
      }
    }
    // Grupos por capítulo (los eventos seguidos de un mismo archivo en un mismo carril) y los capítulos vacíos.
    const grupos = [];
    for (const [k, lista] of cols.carriles) {
      if (!fila.has(k)) continue;
      let actual = null;
      for (const it of lista) {
        if (it.global) {
          actual = null;
          continue;
        }
        const archivo = it.tipo === 'capitulo' ? it.archivo.archivo : it.ev.archivo;
        const item = items.find((x) => x.nodo === cols.idDe(it) && x.ruta === k);
        if (!item) continue;
        if (h.finales.includes(it.ev) && h.rutas.get(k).final === it.ev) continue;
        if (actual && actual.archivo === archivo && item.col === actual.col1 + 1) {
          actual.col1 = item.col;
          actual.items.push(item);
        } else {
          actual = { archivo, nombre: nombreArchivo(archivo), ruta: k, fila: fila.get(k), col0: item.col, col1: item.col, items: [item], vacio: it.tipo === 'capitulo' };
          grupos.push(actual);
        }
      }
    }
    // Globales: una franja de arriba abajo en su columna, sobre los carriles que existen ese día.
    const globales = [];
    for (const g of h.eventos.filter((e) => e.global)) {
      const its = items.filter((it) => it.ev === g);
      if (!its.length) continue;
      globales.push({ ev: g, x: its[0].x, y0: Math.min(...its.map((i) => i.y)), y1: Math.max(...its.map((i) => i.y)), col: its[0].col });
    }
    // Compartidas: el mismo nodo en dos carriles, unidos por un trazo punteado.
    const compartidas = [];
    for (const e of h.eventos.filter((x) => x.compartida)) {
      const its = items.filter((it) => it.ev === e);
      if (its.length > 1) compartidas.push({ ev: e, x: its[0].x, y0: Math.min(...its.map((i) => i.y)), y1: Math.max(...its.map((i) => i.y)) });
    }
    // La regla del Flujo: la fecha de cada columna cuando cabe, con ≈ en los saltos grandes.
    const regla = [];
    for (let c = 0; c <= cols.maxCol; c++) {
      const fechas = items.filter((it) => it.col === c && it.ev && it.ev.ancla !== null).map((it) => it.ev.ancla);
      if (!fechas.length) continue;
      regla.push({ col: c, x: X(c), desde: Math.min(...fechas), hasta: Math.max(...fechas) });
    }
    regla.forEach((t, i) => {
      const prev = regla[i - 1];
      t.salto = prev && Math.abs(t.desde - prev.hasta) > 90 ? Math.abs(t.desde - prev.hasta) : 0;
    });
    const escenas = h.eventos.length;
    const sinFecha = h.eventos.filter((e) => e.sinFecha).length;
    const nRutas = [...h.rutas.values()].filter((r) => r.clave !== 'principal').length;
    const cuentas = `${nRutas} ${nRutas === 1 ? 'ruta' : 'rutas'} · ${h.finales.length} ${h.finales.length === 1 ? 'final' : 'finales'} · ${escenas} escenas${sinFecha ? ` · ${sinFecha} sin fecha` : ''}`;
    const nombres = [...fila.entries()].sort((a, b) => a[1] - b[1]).map(([k, f]) => ({ ruta: k, nombre: h.rutas.get(k).nombre, color: rutaColor(k), y: Y(f), fila: f }));
    return {
      nivel,
      historia: h.nombre,
      items,
      lineas,
      conexiones,
      grupos,
      globales,
      compartidas,
      finales,
      regla,
      cuentas,
      nombres,
      filas: { min, max },
      altoFila,
      anchoCol,
      ancho: X(cols.colFinales) + finalAncho + 80 + (est.panX || 0),
      alto: Y(max) + altoFila + (est.panY || 0),
      X,
      Y,
      cabecera: { x: margenIzq - (est.panX || 0), y: yRegla + 12 - (est.panY || 0) },
      colFinales: cols.colFinales,
      maxCol: cols.maxCol,
      met,
    };
  }

  window.TL = {
    proyectoConSumas,
    calendario,
    leerFecha,
    absDe,
    deAbs,
    aEje,
    fechaEnEje,
    nombreMes,
    diaSemana,
    eraDe,
    textoFecha,
    duracion,
    distanciaTexto,
    indice,
    recorrido,
    eventosDelRecorrido,
    existe,
    contexto,
    anuales,
    estaciones,
    tramos,
    mapeo,
    filasCrono,
    filasAbanico,
    columnasFlujo,
    colocarRotulos,
    juntarRacimos,
    encuadrar,
    disponerCrono,
    disponerFlujo,
    regla,
    NIVELES,
    MET,
  };

  // ── La pantalla (TL_VISTA) ───────────────────────────────────────────────────────────────────────────────────────

  // codice.js la arma con sus utilidades: `api` = { esc, ico, icoChico, contenedor, aviso, render, proyecto(),
  // abrirFicha(ruta), abrirTexto(archivo) }. Devuelve lo que la pantalla del códice necesita para dibujar la timeline.
  window.TL_VISTA = function crearVista(api) {
    const { esc, ico, icoChico, contenedor, aviso } = api;
    const NIVEL_NOMBRE = { panorama: 'Panorama', estructura: 'Estructura', titulos: 'Títulos', tarjetas: 'Tarjetas' };
    // Las preguntas de BRIEF-TIMELINE 6.1 con dos caminos: «a» es lo que recomienda Claude.
    const PREGUNTAS = {
      1: { texto: 'Pregunta 1: ¿el Flujo sigue el orden de lectura (capítulos como grupos, con escenas sin fecha) o el de las fechas, como el espaciado uniforme de hoy?', a: 'Lectura', b: 'Fechas' },
      2: { texto: 'Pregunta 2: ¿lo de fuera del manuscrito va en pistas propias o en los carriles, como hoy?', a: 'Pistas', b: 'En carriles' },
      3: { texto: 'Pregunta 3: en la Cronológica, ¿la Principal arriba (con la primera opción en la fila de su madre) o al medio, como hoy?', a: 'Arriba', b: 'Al medio' },
      9: { texto: 'Pregunta 9: en la caja de decisión del Flujo, ¿basta el nombre de la ruta o se suma un texto de la opción a la ficha de ruta?', a: 'Nombre', b: 'Con texto' },
      13: { texto: 'Pregunta 13: ¿el tramo en espera de una madre se dibuja tenue y punteado, o no se dibuja?', a: 'Tenue', b: 'No se dibuja' },
    };
    // El texto de cada opción (pregunta 9, camino b): sería un campo nuevo de la ficha de ruta; solo lo trae la maqueta.
    const TEXTO_OPCION = {
      'ruta rebelde': 'Unirse a los rebeldes',
      'ruta imperial': 'Jurar ante la reina',
      'ruta neutral': 'Tomar el barco al norte',
      huida: 'Escapar por el río',
      asedio: 'Atacar la muralla',
      lealtad: 'Jurar de verdad',
      engaño: 'Fingir el juramento',
      'ruta a': 'Abrir el cofre',
      'ruta b': 'Dejarlo cerrado',
    };
    const abs = (t) => absDe(leerFecha(t, 'principal')).abs;

    function estadoBase() {
      return {
        pantalla: null,
        vista: 'crono',
        historia: 'Obra3',
        eje: 'principal',
        detalle: 'auto',
        crono: { pxPorDia: null, centro: null, panY: 0, encuadre: null },
        flujo: { anchoCol: null, panX: 0, panY: 0 },
        preguntas: { 1: 'a', 2: 'a', 3: 'a', 9: 'a', 13: 'a' },
        relevantes: [],
        mostrar: { eras: true, sucesos: true, vidas: true, otras: true, calendario: true, cumpleanos: false, descartadas: false, conectores: true, ordenEscritura: false, tiempoMuerto: true, minimapa: true, todasLasVidas: false },
        plegadas: new Set(['eras', 'calendario']),
        partesCerradas: new Set(),
        rutaActual: 'principal',
        lasDemas: 'mostrar',
        ocultas: new Set(),
        destacados: [],
        hover: null,
        foco: null,
        previa: null,
        medidor: null,
        cursor: null,
        nota: '',
      };
    }
    let tl = estadoBase();

    // Lo que cada pantalla de la parte 1 (BRIEF-TIMELINE 6.2) trae preparado.
    const PREPARAR = {
      'tl-metro': () => {
        tl.relevantes = [2, 3, 13];
        tl.crono.encuadre = [abs('1.3.530'), abs('23.3.530')];
        tl.nota = 'Arrastra para moverte y usa la rueda para acercar o alejar. Pasa el mouse por un evento, por el nombre de una ruta o por una vida.';
      },
      'tl-niveles': () => {
        tl.relevantes = [2];
        tl.crono.encuadre = 'manuscrito';
        tl.nota = 'Usa la rueda sobre el lienzo: Panorama → Estructura → Títulos → Tarjetas, sin que nada se pise. Pasa el mouse por un racimo para ver qué junta; un clic acerca hasta separarlo.';
      },
      'tl-flujo': () => {
        tl.vista = 'flujo';
        tl.relevantes = [1, 9, 13];
        tl.nota = 'El orden del libro: capítulos como grupos, cada decisión con sus opciones, los finales a la derecha. La rueda cambia el ancho de las columnas y, con él, el detalle.';
      },
      'tl-regla': () => {
        tl.relevantes = [];
        tl.mostrar.vidas = false;
        tl.mostrar.otras = false;
        tl.mostrar.eras = false;
        tl.crono.encuadre = [abs('10.5.512'), abs('24.3.530')];
        tl.medidor = { a: abs('6.3.530 18:00'), b: abs('19.3.530') };
        tl.nota = 'Arrastra sobre la regla (o Mayús + arrastrar en el lienzo) para medir; Esc lo quita. Clic en un evento y Mayús + clic en otro miden entre los dos. Prueba los presets de Zoom: Semana cae en lo más cercano, no en el vacío.';
      },
      'tl-mouse': () => {
        tl.relevantes = [2];
        tl.crono.encuadre = [abs('4.3.530'), abs('22.3.530')];
        tl.hover = { tipo: 'item', id: 'ev-0307' };
        tl.foco = 'ev-0309';
        tl.nota = 'Teclado (clic en el lienzo primero): ← → recorren la ruta actual, ↑ ↓ cambian de carril, Enter abre la vista previa, F encuadra todo y + − acercan. Pasa el mouse por la vida de Personaje9 o por Batalla1.';
      },
    };

    let ix = null;
    let ixDe = null;
    let ctxTodo = null;
    let ultimo = null;
    let nivelAnterior = null;
    let met = null;
    let cuadro = null;

    function indiceActual() {
      const p = api.proyecto();
      if (ixDe !== p || !ix || ix.eje !== tl.eje) {
        ix = indice(p, { eje: tl.eje });
        ctxTodo = contexto(p, ix);
        ixDe = p;
      }
      return ix;
    }
    const historiaActual = () => indiceActual().historias.find((h) => h.nombre === tl.historia) || indiceActual().historias[0];

    // Las medidas salen de los tokens `--size-lt-*` (codice.css), como la app lee los `--size-tl-*`.
    function leerMedidas() {
      const cs = getComputedStyle(document.documentElement);
      const px = (n, d) => {
        const v = parseFloat(cs.getPropertyValue(n));
        return Number.isFinite(v) ? v : d;
      };
      const familia = cs.getPropertyValue('--font-ui').trim() || 'system-ui, sans-serif';
      const lienzo = document.createElement('canvas').getContext('2d');
      const fuentes = {
        titulo: `500 ${px('--size-lt-text-label', 12)}px ${familia}`,
        chico: `400 ${px('--size-lt-text-small', 11)}px ${familia}`,
        fuerte: `600 ${px('--size-lt-text-label', 12)}px ${familia}`,
      };
      const cache = new Map();
      const medir = (t, estilo = 'titulo') => {
        const k = `${estilo}|${t}`;
        if (!cache.has(k)) {
          lienzo.font = fuentes[estilo] || fuentes.titulo;
          cache.set(k, Math.ceil(lienzo.measureText(String(t)).width));
        }
        return cache.get(k);
      };
      return {
        ...MET,
        nodo: px('--size-lt-node', 10),
        nodoEstructura: px('--size-lt-node-structure', 14),
        separacion: px('--size-lt-separation', 13),
        filaRotulo: px('--size-lt-label-row', 17),
        gapRotulo: px('--size-lt-label-gap', 5),
        carril: px('--size-lt-lane', 26),
        cabecera: px('--size-lt-story-head', 26),
        racimoDist: px('--size-lt-cluster', 16),
        minRotulo: px('--size-lt-label-min', 46),
        tarjetaAncho: px('--size-lt-card-w', 188),
        tarjetaAlto: px('--size-lt-card-h', 168),
        tarjetaGap: px('--size-lt-card-gap', 8),
        anchoCorte: px('--size-lt-cut', 44),
        lodRatio: px('--ratio-lt-lod', 0.6),
        pistaFila: px('--size-lt-track-row', 18),
        regla: px('--size-lt-ruler', 46),
        minimapa: px('--size-lt-minimap', 20),
        codo: px('--size-lt-elbow', 8),
        medir,
      };
    }
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => {
        met = null;
        if (document.getElementById('lt-lienzo')) dibujar();
      });
    }

    // ── Estado de una vista ──

    function estCrono(W, H) {
      return {
        historia: tl.historia,
        pxPorDia: tl.crono.pxPorDia,
        centro: tl.crono.centro,
        ancho: W,
        alto: H,
        panY: tl.crono.panY,
        detalle: tl.detalle,
        preguntas: tl.preguntas,
        mostrar: tl.mostrar,
        plegadas: tl.plegadas,
        partesCerradas: tl.partesCerradas,
        rutaActual: tl.rutaActual,
        lasDemas: tl.lasDemas,
        ocultas: tl.ocultas,
        destacados: tl.destacados,
        contextoTodo: ctxTodo,
      };
    }

    // Encuadra de `a` a `b` (días) en el ancho del lienzo, con los cortes que haya entre medio.
    function encuadrarRango(a, b, W) {
      const p = api.proyecto();
      const prov = disponerCrono(p, indiceActual(), { ...estCrono(W, 600), pxPorDia: 1, centro: (a + b) / 2 }, met);
      const margen = 48;
      let dias = 0;
      let cortes = 0;
      for (const t of prov.tramos) dias += Math.max(0, Math.min(t.hasta, b) - Math.max(t.desde, a));
      for (const c of prov.map.cortes) if (c.desde >= a && c.hasta <= b) cortes++;
      const px = Math.max(0.01, (W - 2 * margen - cortes * met.anchoCorte) / Math.max(dias, 0.5));
      const m = mapeo(prov.tramos, px, met.anchoCorte);
      tl.crono.pxPorDia = Math.min(px, 4000);
      tl.crono.centro = m.deU((m.aU(a) + m.aU(b)) / 2);
    }

    function diasDe(que) {
      const h = historiaActual();
      const xs = h.eventos.filter((e) => e.ancla !== null).flatMap((e) => [e.ancla, ...e.paradas]);
      if (que === 'manuscrito' || !ultimo || ultimo.tipo !== 'crono') return xs;
      return [...xs, ...ultimo.d.tramos.flatMap((t) => [t.desde + 12, t.hasta - 13])];
    }

    function encuadreInicial(W) {
      const e = tl.crono.encuadre;
      if (Array.isArray(e)) encuadrarRango(e[0], e[1], W);
      else {
        const xs = diasDe(e === 'manuscrito' ? 'manuscrito' : 'todo');
        encuadrarRango(Math.min(...xs) - 1, Math.max(...xs) + 1, W);
      }
    }

    // ── Dibujo ──

    function dibujar() {
      const caja = document.getElementById('lt-lienzo');
      if (!caja) return;
      const W = caja.clientWidth;
      const H = caja.clientHeight;
      if (!W || !H) return;
      if (!met) met = leerMedidas();
      const p = api.proyecto();
      const ixx = indiceActual();
      let html;
      let nombres;
      let nivel;
      if (tl.vista === 'crono') {
        if (tl.crono.pxPorDia === null) encuadreInicial(W);
        const d = disponerCrono(p, ixx, estCrono(W, H), met);
        tl.crono.panY = d.panY;
        ultimo = { tipo: 'crono', d, W, H };
        nivel = d.nivel;
        html = svgCrono(d, W, H) + capaCrono(d, W, H);
        nombres = nombresCrono(d, H);
      } else {
        if (tl.flujo.anchoCol === null) encuadreFlujo(W);
        const d = disponerFlujo(p, ixx, { historia: tl.historia, anchoCol: tl.flujo.anchoCol, panX: tl.flujo.panX, panY: tl.flujo.panY, ancho: W, alto: H, detalle: tl.detalle, preguntas: tl.preguntas, ocultas: tl.ocultas }, met);
        ultimo = { tipo: 'flujo', d, W, H };
        nivel = d.nivel;
        html = svgFlujo(d, W, H) + capaFlujo(d, W, H);
        nombres = nombresFlujo(d, H);
      }
      // Cambio de nivel: lo de antes se desvanece y lo nuevo aparece en su lugar (3.4).
      const viejo = nivelAnterior !== null && nivelAnterior !== `${tl.vista}:${nivel}` ? caja.querySelector('svg.lt-svg') : null;
      caja.innerHTML = html;
      if (viejo) {
        const fantasma = document.createElement('div');
        fantasma.className = 'lt-fantasma';
        fantasma.appendChild(viejo);
        caja.appendChild(fantasma);
        const nuevo = caja.querySelector('svg.lt-svg');
        nuevo.classList.add('lt-aparece');
        requestAnimationFrame(() => {
          fantasma.classList.add('fuera');
          nuevo.classList.remove('lt-aparece');
        });
        setTimeout(() => fantasma.remove(), 600);
      }
      nivelAnterior = `${tl.vista}:${nivel}`;
      const col = document.getElementById('lt-nombres');
      if (col) col.innerHTML = nombres;
      const ind = document.getElementById('lt-nivel');
      if (ind) ind.textContent = NIVEL_NOMBRE[nivel];
    }
    const pedirDibujo = () => {
      if (cuadro) return;
      cuadro = requestAnimationFrame(() => {
        cuadro = null;
        dibujar();
      });
    };

    // Un rótulo que no cabe se acorta con «…» (principio 2).
    function cortar(texto, ancho, estilo = 'titulo') {
      if (met.medir(texto, estilo) <= ancho) return texto;
      let t = texto;
      while (t.length > 1 && met.medir(`${t}…`, estilo) > ancho) t = t.slice(0, -1);
      return `${t.trimEnd()}…`;
    }
    const n2 = (v) => Math.round(v * 10) / 10;
    const cls = (...xs) => xs.filter(Boolean).join(' ');
    const ESTADO_CLASE = { draft: 'borrador', proposal: 'propuesta', unconfirmed: 'por-confirmar', discarded: 'descartada' };

    // Formas de los nodos (3.7): círculo, ◆ decisión, ▼ unión, ■ final, ✦ global.
    function forma(f, x, y, s, extra = '') {
      x = n2(x);
      y = n2(y);
      if (f === 'decision') return `<path d="M${x},${y - s} L${x + s},${y} L${x},${y + s} L${x - s},${y} Z" ${extra}/>`;
      if (f === 'union') return `<path d="M${x - s},${y - s * 0.75} L${x + s},${y - s * 0.75} L${x},${y + s * 0.85} Z" ${extra}/>`;
      if (f === 'final') return `<rect x="${x - s * 0.8}" y="${y - s * 0.8}" width="${s * 1.6}" height="${s * 1.6}" rx="1.5" ${extra}/>`;
      if (f === 'global') return `<path d="M${x},${y - s * 1.15} Q${x},${y} ${x + s * 1.15},${y} Q${x},${y} ${x},${y + s * 1.15} Q${x},${y} ${x - s * 1.15},${y} Q${x},${y} ${x},${y - s * 1.15} Z" ${extra}/>`;
      if (f === 'contexto') return `<path d="M${x},${y - s} L${x + s},${y} L${x},${y + s} L${x - s},${y} Z" ${extra}/>`;
      return `<circle cx="${x}" cy="${y}" r="${s}" ${extra}/>`;
    }

    // Lo que el mouse resalta: el evento, su carril o las escenas que enlaza un elemento del contexto (3.9).
    function resaltados(d) {
      const set = new Set();
      const h = tl.hover;
      if (!h) return set;
      if (h.tipo === 'ctx') {
        const c = (ctxTodo || []).find((x) => x.id === h.id);
        if (!c) return set;
        for (const it of d.items || []) {
          if (!it.ev || it.ev.tipo !== 'evento') continue;
          if (c.tipo === 'vida' && it.ev.presentes.includes(c.nombre)) set.add(it.ev.id);
          if (c.tipo === 'suceso' && (it.ev.parteDe === c.nombre || (c.incluye || []).includes(it.ev.id))) set.add(it.ev.id);
        }
      }
      return set;
    }
    // Con «Orden de escritura» (✅ §7.1), el anterior y el siguiente como se escribieron.
    function vecinosDeEscritura(id) {
      if (!tl.mostrar.ordenEscritura || !id) return new Set();
      const evs = historiaActual().eventos;
      const i = evs.findIndex((e) => e.id === id);
      return new Set([evs[i - 1], evs[i + 1]].filter(Boolean).map((e) => e.id));
    }

    function svgCrono(d, W, H) {
      const cal = calendario(indiceActual().eje);
      const y0 = d.yCarriles;
      const out = [];
      const mark = resaltados(d);
      const hoverEv = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : null;
      const hoverRuta = tl.hover && tl.hover.tipo === 'carril' ? tl.hover.id : null;
      const escritura = vecinosDeEscritura(hoverEv);
      out.push(`<svg class="lt-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`);
      out.push(`<defs><clipPath id="lt-clip-carriles"><rect x="0" y="${y0}" width="${W}" height="${Math.max(0, H - y0)}"/></clipPath><clipPath id="lt-clip-pistas"><rect x="0" y="${d.altoArriba}" width="${W}" height="${Math.max(0, y0 - d.altoArriba)}"/></clipPath><linearGradient id="lt-desvanece" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity="1"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>`);
      out.push(`<rect class="lt-fondo" x="0" y="0" width="${W}" height="${H}"/>`);
      // Fondo de eras: las del primer tipo tiñen el lienzo, alternando (3.6).
      const pistaEras = d.pistas.find((pp) => pp.id === 'eras');
      if (pistaEras) {
        pistaEras.elementos.forEach((e, i) => {
          const x0 = Math.max(-10, e.x0);
          const x1 = Math.min(W + 10, e.x1 === null ? e.x0 + 2 : e.x1);
          if (x1 > x0) out.push(`<rect class="lt-era-fondo ${i % 2 ? 'b' : 'a'}" x="${n2(x0)}" y="${y0}" width="${n2(x1 - x0)}" height="${H - y0}"/>`);
        });
      }
      // Pistas de contexto.
      out.push(`<g clip-path="url(#lt-clip-pistas)">${svgPistas(d, W)}</g>`);
      if (d.pistas.length) out.push(`<line class="lt-sep" x1="0" x2="${W}" y1="${y0 - 3}" y2="${y0 - 3}"/>`);
      // Carriles.
      const c = [];
      // Banderas que bajan finas y tenues: inicio de cada historia y última fecha (3.5).
      for (const cab of d.cabeceras) if (cab.inicio !== null) c.push(`<line class="lt-guia inicio" x1="${n2(cab.inicio)}" x2="${n2(cab.inicio)}" y1="${cab.y}" y2="${H}"/>`);
      const ult = ultimaFecha();
      if (ult !== null) c.push(`<line class="lt-guia ultima" x1="${n2(d.X(ult))}" x2="${n2(d.X(ult))}" y1="${y0}" y2="${H}"/>`);
      // Cabeceras de historia.
      for (const cab of d.cabeceras) {
        c.push(`<rect class="lt-cabecera" x="0" y="${n2(cab.y)}" width="${W}" height="${cab.alto}"/>`);
        if (cab.inicio !== null) c.push(`<g class="lt-bandera" transform="translate(${n2(cab.inicio)},${n2(cab.y + cab.alto / 2)})"><title>Inicio de ${esc(cab.historia)}</title><path d="M0,7 V-7 L9,-4 L0,-1"/></g>`);
        for (const g of cab.globales) {
          if (!g.rotulo) continue;
          c.push(`<text class="lt-cab-global" x="${n2(g.x - 4)}" y="${n2(cab.y + cab.alto / 2 + 4)}">✦ ${esc(cortar(g.nombre, g.rotulo.x1 - g.rotulo.x0))}</text>`);
        }
      }
      // Globales: una línea que cruza solo los carriles que existen ese día (3.7).
      for (const g of d.globales) c.push(`<line class="lt-global" x1="${n2(g.x)}" x2="${n2(g.x)}" y1="${n2(g.y0)}" y2="${n2(g.y1)}"/>`);
      // Escenas compartidas: trazo punteado solo entre sus carriles.
      for (const s of d.compartidas) c.push(`<line class="lt-compartida" x1="${n2(s.x)}" x2="${n2(s.x)}" y1="${n2(s.y0)}" y2="${n2(s.y1)}"/>`);
      // Medidor (3.5).
      if (tl.medidor) {
        const xa = d.X(Math.min(tl.medidor.a, tl.medidor.b));
        const xb = d.X(Math.max(tl.medidor.a, tl.medidor.b));
        c.push(`<rect class="lt-medidor" x="${n2(xa)}" y="${y0}" width="${n2(Math.max(1, xb - xa))}" height="${H - y0}"/><line class="lt-medidor-borde" x1="${n2(xa)}" x2="${n2(xa)}" y1="${y0}" y2="${H}"/><line class="lt-medidor-borde" x1="${n2(xb)}" x2="${n2(xb)}" y1="${y0}" y2="${H}"/>`);
      }
      // Líneas de las rutas, troncos y codos.
      for (const l of d.lineas) {
        const k = cls('lt-carril', l.nivel > 1 && 'sub', l.actual && 'actual', l.espera && 'espera', l.propuesta && 'propuesta', l.atenuada && 'atenuada', l.sinEventos && 'vacia', hoverRuta === l.ruta && 'resaltada');
        c.push(`<line class="${k}" data-lt="carril:${esc(l.historia)}|${esc(l.ruta)}" x1="${n2(l.x0)}" x2="${n2(l.x1)}" y1="${n2(l.y)}" y2="${n2(l.y)}" style="stroke:${l.color}"/>`);
      }
      for (const k of d.codos) {
        const dir = k.y1 > k.y0 ? 1 : -1;
        const at = k.atenuada ? ' atenuada' : '';
        if (k.tipo === 'separa') {
          c.push(`<path class="lt-tronco${at}" d="M${n2(k.x)},${n2(k.y0)} V${n2(k.y1 - dir * k.r)}" style="stroke:${k.colorMadre}"/>`);
          c.push(`<path class="lt-codo${at}" d="M${n2(k.x)},${n2(k.y1 - dir * k.r)} Q${n2(k.x)},${n2(k.y1)} ${n2(k.x + k.r)},${n2(k.y1)}" style="stroke:${k.color}"/>`);
        } else {
          const d2 = k.y1 > k.y0 ? 1 : -1;
          c.push(`<path class="lt-codo${at}" d="M${n2(k.x - k.r)},${n2(k.y0)} Q${n2(k.x)},${n2(k.y0)} ${n2(k.x)},${n2(k.y0 + d2 * k.r)} V${n2(k.y1)}" style="stroke:${k.color}"/>`);
        }
      }
      // Nodos, paradas, rótulos y racimos.
      const capaNodos = [];
      const capaRotulos = [];
      for (const it of d.items) {
        if (it.enRacimo) continue;
        const ev = it.ev;
        const h = historiaActual();
        const r = h.rutas.get(it.ruta);
        const color = it.forma === 'global' ? 'var(--color-lt-global)' : it.forma === 'contexto' ? 'var(--color-lt-context)' : r ? r.color : 'var(--color-route-main)';
        const estado = ESTADO_CLASE[ev.estado] || '';
        const atenuado = tl.lasDemas === 'atenuar' && !it.enActual;
        const hov = hoverEv === ev.id;
        const k = cls('lt-n', it.forma, it.suelta && 'suelta', estado, atenuado && 'atenuada', hov && 'hover', mark.has(ev.id) && 'resaltado', escritura.has(ev.id) && 'escritura', tl.foco === ev.id && 'foco', it.destacado && 'destacado', ev.obsoleta && 'obsoleta', tl.previa === ev.id && 'abierto');
        // Paradas: nodos chicos sobre el carril, unidos al ancla por el conector (§7.6).
        if (it.paradas.length) {
          for (const xp of it.paradas) {
            if (tl.mostrar.conectores) capaNodos.push(`<line class="lt-conector" x1="${n2(it.x)}" x2="${n2(xp)}" y1="${n2(it.y)}" y2="${n2(it.y)}" style="stroke:${color}"/>`);
            capaNodos.push(`<circle class="lt-parada" cx="${n2(xp)}" cy="${n2(it.y)}" r="${met.nodo * 0.32}" style="stroke:${color}"/>`);
          }
        }
        if (it.forma === 'contexto' && it.x1 !== null && it.x1 !== undefined) capaNodos.push(`<line class="lt-ctx-barra" x1="${n2(it.x)}" x2="${n2(Math.min(it.x1, W + 20))}" y1="${n2(it.y + 5)}" y2="${n2(it.y + 5)}"/>`);
        const s = it.estructural ? met.nodoEstructura / 2 : it.suelta ? met.nodo * 0.28 : met.nodo / 2;
        capaNodos.push(`<g class="${k}" data-lt="item:${esc(it.clave)}" data-ev="${esc(ev.id)}" style="--c:${color}"><title>${esc(ev.nombre)}</title>${forma(it.forma, it.x, it.y, s + (hov ? 1.5 : 0), 'class="lt-forma"')}<circle class="lt-hit" cx="${n2(it.x)}" cy="${n2(it.y)}" r="${Math.max(9, s + 4)}"/></g>`);
        if (ev.obsoleta) capaRotulos.push(`<text class="lt-aviso" x="${n2(it.x - 4)}" y="${n2(it.y + 18)}">⚠</text>`);
        if (it.rotulo && d.nivel !== 'tarjetas') {
          const yR = it.y - (it.radio + 6) - it.rotulo.fila * met.filaRotulo;
          const texto = cortar(it.nombre + (ev.estado === 'unconfirmed' ? ' ?' : ''), it.rotulo.x1 - it.rotulo.x0, it.estructural ? 'fuerte' : 'titulo');
          capaRotulos.push(`<text class="${cls('lt-rot', it.estructural && 'estructural', it.suelta && 'suelta', estado, atenuado && 'atenuada', hov && 'hover', it.forma === 'contexto' && 'contexto')}" data-lt="item:${esc(it.clave)}" x="${n2(it.rotulo.x0)}" y="${n2(yR)}">${esc(texto)}</text>`);
        }
      }
      for (const rc of d.racimos) {
        const w = Math.max(22, rc.x1 - rc.x0 + 14);
        const cx = (rc.x0 + rc.x1) / 2;
        const tramo = rc.desde !== null && rc.hasta !== null ? rangoCorto(rc.desde, rc.hasta, cal.codigo) : '';
        const conTramo = met.medir(`${rc.items.length} · ${tramo}`, 'chico') + 14 <= w + 40;
        const texto = conTramo ? `${rc.items.length} · ${tramo}` : String(rc.items.length);
        const ancho = Math.max(w, met.medir(texto, 'chico') + 14);
        const hov = tl.hover && tl.hover.tipo === 'racimo' && tl.hover.id === `${rc.historia}|${rc.id}`;
        capaRotulos.push(`<g class="${cls('lt-racimo', hov && 'hover')}" data-lt="racimo:${esc(rc.historia)}|${esc(rc.id)}"><rect x="${n2(cx - ancho / 2)}" y="${n2(rc.y - 8)}" width="${n2(ancho)}" height="16" rx="8"/><text x="${n2(cx)}" y="${n2(rc.y + 4)}">${esc(texto)}</text></g>`);
      }
      c.push(capaNodos.join(''), capaRotulos.join(''));
      // Guía del contexto: cruza todos los carriles en su fecha (3.6, «Global por naturaleza»).
      if (tl.hover && tl.hover.tipo === 'ctx') {
        const e = d.pistas.flatMap((pp) => pp.elementos).find((x) => x.id === tl.hover.id);
        if (e) c.push(`<line class="lt-guia-ctx" x1="${n2(e.x0)}" x2="${n2(e.x0)}" y1="${y0}" y2="${H}"/>`);
      }
      // Avisos de lo que queda fuera, en el borde de cada fila (3.5).
      for (const k of d.contadores) {
        if (k.y < y0 || k.y > H) continue;
        if (k.izq) c.push(`<g class="lt-borde" data-lt="borde:izq:${esc(k.historia)}|${k.fila}"><title>${k.izq} más a la izquierda en este carril: clic para ir al siguiente</title><rect x="4" y="${n2(k.y - 9)}" width="${met.medir(`‹ ${k.izq}`, 'chico') + 12}" height="18" rx="9"/><text x="10" y="${n2(k.y + 4)}">‹ ${k.izq}</text></g>`);
        if (k.der) {
          const w = met.medir(`${k.der} ›`, 'chico') + 12;
          c.push(`<g class="lt-borde" data-lt="borde:der:${esc(k.historia)}|${k.fila}"><title>${k.der} más a la derecha en este carril: clic para ir al siguiente</title><rect x="${W - 4 - w}" y="${n2(k.y - 9)}" width="${w}" height="18" rx="9"/><text x="${W - w + 2}" y="${n2(k.y + 4)}">${k.der} ›</text></g>`);
        }
      }
      out.push(`<g clip-path="url(#lt-clip-carriles)">${c.join('')}</g>`);
      // Cortes de tiempo muerto: una separación clara a lo alto, con ≈ en la regla (3.5).
      for (const k of d.cortes) {
        if (k.x1 < -5 || k.x0 > W + 5) continue;
        const dur = duracion(k.desde, k.hasta, cal.codigo);
        const zig = (x, ya, yb) => {
          let pth = `M${n2(x)},${ya}`;
          for (let yy = ya, i = 0; yy < yb; yy += 6, i++) pth += ` L${n2(x + (i % 2 ? -3 : 3))},${Math.min(yy + 6, yb)}`;
          return pth;
        };
        out.push(`<g class="lt-corte"><title>≈ ${esc(dur.texto.replace(/ · .*$/, ''))} sin nada</title><rect x="${n2(k.x0 + 3)}" y="${d.altoArriba}" width="${n2(Math.max(0, k.x1 - k.x0 - 6))}" height="${H - d.altoArriba}"/><path d="${zig(k.x0 + 3, d.altoArriba, H)}"/><path d="${zig(k.x1 - 3, d.altoArriba, H)}"/></g>`);
      }
      // Regla, minimapa, cursor.
      out.push(svgRegla(d, W, cal));
      if (tl.mostrar.minimapa) out.push(svgMinimapa(d, W, cal));
      if (tl.cursor !== null && tl.cursor >= 0 && tl.cursor <= W) {
        const absC = d.map.deU(tl.cursor + d.u0);
        const texto = textoFecha(absC, cal.codigo, { hora: d.regla && d.regla.unidad === 'hora', largo: false });
        const w = met.medir(texto, 'chico') + 14;
        const bx = Math.min(Math.max(tl.cursor - w / 2, 2), W - w - 2);
        out.push(`<g class="lt-cursor"><line x1="${n2(tl.cursor)}" x2="${n2(tl.cursor)}" y1="${met.regla}" y2="${H}"/><rect x="${n2(bx)}" y="${met.regla - 20}" width="${n2(w)}" height="18" rx="4"/><text x="${n2(bx + 7)}" y="${met.regla - 7}">${esc(texto)}</text></g>`);
      }
      if (tl.medidor) out.push(svgMedidorTexto(d, W));
      out.push('</svg>');
      return out.join('');
    }

    function rangoCorto(a, b, codigo) {
      const fa = deAbs(a, codigo);
      const fb = deAbs(b, codigo);
      const cal = calendario(codigo);
      if (fa.a === fb.a && fa.m === fb.m) return fa.d === fb.d ? `${fa.d} ${nombreMes(cal, fa.m, 'corto')}` : `${fa.d}–${fb.d} ${nombreMes(cal, fa.m, 'corto')}`;
      if (fa.a === fb.a) return `${fa.d} ${nombreMes(cal, fa.m, 'corto')}–${fb.d} ${nombreMes(cal, fb.m, 'corto')}`;
      return `${fa.a}–${fb.a}`;
    }

    function ultimaFecha() {
      const h = historiaActual();
      const xs = h.eventos.filter((e) => e.ancla !== null).map((e) => e.ancla);
      return xs.length ? Math.max(...xs) : null;
    }

    function svgPistas(d, W) {
      const out = [];
      const cal = calendario(indiceActual().eje);
      d.pistas.forEach((p, i) => {
        out.push(`<rect class="lt-pista ${i % 2 ? 'b' : 'a'}" x="0" y="${n2(p.y)}" width="${W}" height="${p.alto}"/>`);
        const yFila = (f) => p.y + 2 + f * met.pistaFila + met.pistaFila / 2;
        if (p.id === 'calendario') {
          // Las estaciones tiñen la pista con su color.
          for (const e of estaciones(d.absVentana[0], d.absVentana[1], cal.codigo)) {
            const x0 = Math.max(-5, d.X(e.desde));
            const x1 = Math.min(W + 5, d.X(e.hasta));
            if (x1 <= x0) continue;
            out.push(`<rect class="lt-estacion" x="${n2(x0)}" y="${n2(p.y + 2)}" width="${n2(x1 - x0)}" height="${p.alto - 4}" style="fill:${e.color}"><title>${esc(e.nombre)}</title></rect>`);
            if (x1 - x0 > met.medir(e.nombre, 'chico') + 16) out.push(`<text class="lt-estacion-txt" x="${n2(Math.max(x0, 0) + 6)}" y="${n2(yFila(0) + 4)}">${esc(e.nombre.toLowerCase())}</text>`);
          }
        }
        for (const e of p.elementos) {
          const y = yFila(e.fila);
          const estado = ESTADO_CLASE[e.estado] || '';
          const hov = tl.hover && tl.hover.tipo === 'ctx' && tl.hover.id === e.id;
          const base = cls('lt-ctx', e.tipo, estado, hov && 'hover');
          const titulo = tituloCtx(e, cal);
          if (e.x1 !== null) {
            const x0 = Math.max(-20, e.x0);
            const x1 = e.x1 === Infinity ? W + 20 : Math.min(W + 20, e.x1);
            if (x1 < -10 || x0 > W + 10) continue;
            const alto = e.tipo === 'vida' ? 6 : p.id === 'eras' ? met.pistaFila - 4 : 10;
            const abierto = e.x1 === Infinity;
            out.push(`<g class="${base}" data-lt="ctx:${esc(e.id)}"><title>${esc(titulo)}</title><rect class="lt-barra${abierto ? ' abierta' : ''}" x="${n2(x0)}" y="${n2(y - alto / 2)}" width="${n2(Math.max(2, x1 - x0))}" height="${alto}" rx="${alto / 2}"/>`);
            if (e.tipo === 'vida' && !e.c.abierta && e.x1 <= W) out.push(`<text class="lt-muerte" x="${n2(e.x1 + 3)}" y="${n2(y + 4)}">†</text>`);
            // El nombre va al inicio de la barra o, si ese inicio quedó fuera, pegado al borde izquierdo.
            const tx = Math.max(x0, 0) + (p.id === 'eras' ? 6 : 4);
            const extra = e.tipo === 'vida' && tl.hover && hov ? '' : e.hijas && !e.abierta ? ` ▸ ${e.hijas}` : '';
            const incluye = e.c.incluye && e.c.incluye.length ? ` · incluye ${e.c.incluye.length} ${e.c.incluye.length === 1 ? 'escena' : 'escenas'}` : '';
            const nombre = `${e.nombre}${extra}${incluye}`;
            const ty = e.tipo === 'vida' ? y - 5 : y + 4;
            out.push(`<text class="lt-ctx-txt" x="${n2(tx)}" y="${n2(ty)}">${esc(nombre)}</text></g>`);
            // El corchete de las partes: de la barra madre a las hijas, con sangría (3.6).
            if (e.madre && p.id === 'sucesos') {
              const madre = p.elementos.find((m) => m.c.ruta === e.madre);
              if (madre) out.push(`<path class="lt-corchete" d="M${n2(Math.max(madre.x0, -2) + 2)},${n2(yFila(madre.fila) + 5)} V${n2(y)} H${n2(Math.max(x0, 0))}"/>`);
            }
          } else {
            if (e.x0 < -20 || e.x0 > W + 20) continue;
            const f = e.tipo === 'anual' ? (e.clase === 'stellar' ? 'global' : 'normal') : 'contexto';
            out.push(`<g class="${base}" data-lt="ctx:${esc(e.id)}"><title>${esc(titulo)}</title>${forma(f, e.x0, y, f === 'normal' ? 3.5 : 5, `class="lt-ctx-nodo ${e.clase || ''}"`)}`);
            const nombre = e.tipo === 'anual' ? e.nombre : e.nombre;
            if (d.nivel !== 'panorama') out.push(`<text class="lt-ctx-txt" x="${n2(e.x0 + 9)}" y="${n2(y + 4)}">${esc(nombre)}</text>`);
            out.push('</g>');
            if (e.madre && p.id === 'sucesos') {
              const madre = p.elementos.find((m) => m.c.ruta === e.madre);
              if (madre) out.push(`<path class="lt-corchete" d="M${n2(Math.max(madre.x0, -2) + 2)},${n2(yFila(madre.fila) + 5)} V${n2(y)} H${n2(e.x0 - 6)}"/>`);
            }
          }
        }
      });
      return out.join('');
    }

    function tituloCtx(e, cal) {
      const c = e.c;
      const fecha = (a) => textoFecha(a, cal.codigo);
      if (c.tipo === 'vida') {
        const edad = (t) => Math.floor((t - c.desde) / cal.diasAnio);
        const ref = ultimo && ultimo.d && ultimo.d.absVentana ? (ultimo.d.absVentana[0] + ultimo.d.absVentana[1]) / 2 : c.desde;
        return `${c.nombre} · nace el ${fecha(c.desde)}${c.hasta !== null ? ` · muere el ${fecha(c.hasta)} (${edad(c.hasta)} años)` : ''} · ${edad(Math.min(ref, c.hasta ?? ref))} años a la mitad de la vista. Resalta los eventos donde aparece.`;
      }
      const est = c.estado ? ` · ${(C.estados[c.estado] || {}).nombre || c.estado}` : '';
      const rango = c.hasta !== null && c.hasta !== undefined ? `${fecha(c.desde)} – ${fecha(c.hasta)}` : c.abierta ? `desde ${fecha(c.desde)}` : fecha(c.desde);
      return `${c.nombre} · ${rango}${est}`;
    }

    function svgRegla(d, W, cal) {
      const r = regla(d, cal.codigo, W, met.medir);
      d.regla = r;
      const out = [`<g class="lt-regla"><rect class="lt-regla-fondo" x="0" y="0" width="${W}" height="${met.regla}"/><line class="lt-regla-sep" x1="0" x2="${W}" y1="${met.regla / 2}" y2="${met.regla / 2}"/><line class="lt-regla-sep" x1="0" x2="${W}" y1="${met.regla}" y2="${met.regla}"/>`];
      // Arriba: la unidad mayor; su nombre se queda pegado a la izquierda mientras su tramo se ve.
      for (const t of r.arriba) {
        const x1 = t.x1 === undefined ? Infinity : t.x1;
        if (x1 < 0 || t.x > W) continue;
        if (t.x >= 0) out.push(`<line class="lt-raya mayor" x1="${n2(t.x)}" x2="${n2(t.x)}" y1="2" y2="${met.regla / 2}"/>`);
        const tx = Math.max(t.x, 0) + 6;
        const w = met.medir(t.texto, 'fuerte');
        if (Math.min(x1, W) - tx >= Math.min(w, 40)) out.push(`<text class="lt-regla-txt arriba" x="${n2(tx)}" y="${n2(met.regla / 2 - 7)}">${esc(cortar(t.texto, Math.min(x1, W) - tx - 4, 'fuerte'))}</text>`);
      }
      for (const t of r.abajo) {
        if (t.x < -2 || t.x > W + 2) continue;
        out.push(`<line class="lt-raya${t.mayor ? ' mayor' : ''}" x1="${n2(t.x)}" x2="${n2(t.x)}" y1="${met.regla / 2}" y2="${met.regla / 2 + (t.mayor ? 9 : 5)}"/>`);
        if (t.mostrar) out.push(`<text class="lt-regla-txt" x="${n2(t.x + 3)}" y="${met.regla - 8}">${esc(t.texto)}</text>`);
      }
      // Cortes: ≈ en los dos pisos.
      for (const k of d.cortes) {
        if (k.x1 < 0 || k.x0 > W) continue;
        const cx = (k.x0 + k.x1) / 2;
        out.push(`<rect class="lt-regla-corte" x="${n2(k.x0 + 3)}" y="0" width="${n2(Math.max(0, k.x1 - k.x0 - 6))}" height="${met.regla}"/><text class="lt-regla-ondas" x="${n2(cx)}" y="${n2(met.regla / 2 + 6)}">≈</text>`);
      }
      // Banderas: inicio de la historia (⚑, de su color) y la última fecha (alfiler de acento).
      for (const cab of d.cabeceras) if (cab.inicio !== null && cab.inicio >= 0 && cab.inicio <= W) out.push(`<g class="lt-bandera regla" transform="translate(${n2(cab.inicio)},${met.regla - 12})"><title>Inicio de ${esc(cab.historia)}</title><path d="M0,10 V-6 L8,-3 L0,0"/></g>`);
      const ult = ultimaFecha();
      if (ult !== null) {
        const x = d.X(ult);
        if (x >= 0 && x <= W) out.push(`<g class="lt-alfiler" transform="translate(${n2(x)},${met.regla - 10})"><title>Última fecha: ${esc(textoFecha(ult, cal.codigo, { largo: true }))}</title><circle cx="0" cy="-3" r="3.5"/><line x1="0" x2="0" y1="0" y2="9"/></g>`);
      }
      out.push('</g>');
      return out.join('');
    }

    // Minimapa (3.5): todo lo que abarca la vista, con sus cortes; la densidad en barritas del color de cada historia, las
    // eras de fondo y la ventana visible como un rectángulo que se arrastra.
    function svgMinimapa(d, W, cal) {
      const y = met.regla;
      const h = met.minimapa;
      const trs = d.tramos;
      if (!trs.length) return '';
      const diasTot = trs.reduce((n, t) => n + (t.hasta - t.desde), 0);
      const corteW = Math.min(10, (W * 0.25) / Math.max(1, trs.length - 1));
      const px = (W - 16 - (trs.length - 1) * corteW) / diasTot;
      const m = mapeo(trs, px, corteW);
      const MX = (a) => 8 + m.aU(a);
      d.minimapa = { MX, m, x0: 8, px };
      const out = [`<g class="lt-mini" data-lt="mini"><rect class="lt-mini-fondo" x="0" y="${y}" width="${W}" height="${h}"/>`];
      const eras = d.pistas.find((p) => p.id === 'eras');
      for (const c of (ctxTodo || []).filter((x) => x.tipo === 'era' && x.desde !== null)) {
        const x0 = MX(c.desde);
        const x1 = c.hasta !== null ? MX(c.hasta) : W - 8;
        out.push(`<rect class="lt-mini-era" x="${n2(x0)}" y="${y + 2}" width="${n2(Math.max(1, x1 - x0))}" height="${h - 4}"/>`);
      }
      if (eras) void 0;
      // Densidad: cuántos eventos caen en cada columna de 3 px.
      const cubetas = new Map();
      for (const it of d.items) {
        if (it.forma === 'contexto' || !it.ev || it.ev.tipo !== 'evento') continue;
        const k = Math.floor(MX(it.abs) / 3);
        cubetas.set(k, (cubetas.get(k) || 0) + 1);
      }
      const maxC = Math.max(1, ...cubetas.values());
      for (const [k, n] of cubetas) {
        const alto = 3 + ((h - 7) * n) / maxC;
        out.push(`<rect class="lt-mini-barra" x="${k * 3}" y="${n2(y + h - 2 - alto)}" width="2.4" height="${n2(alto)}"/>`);
      }
      for (let i = 1; i < trs.length; i++) {
        const xc = MX(trs[i].desde) - corteW / 2;
        out.push(`<text class="lt-mini-corte" x="${n2(xc)}" y="${y + h - 5}">≈</text>`);
      }
      const v0 = Math.max(8, MX(d.absVentana[0]));
      const v1 = Math.min(W - 8, MX(d.absVentana[1]));
      out.push(`<rect class="lt-mini-ventana" data-lt="mini-ventana" x="${n2(v0)}" y="${y + 1.5}" width="${n2(Math.max(4, v1 - v0))}" height="${h - 3}" rx="3"/></g>`);
      return out.join('');
    }

    function svgMedidorTexto(d, W) {
      const cal = calendario(indiceActual().eje);
      const a = Math.min(tl.medidor.a, tl.medidor.b);
      const b = Math.max(tl.medidor.a, tl.medidor.b);
      const dur = duracion(a, b, cal.codigo);
      // Cuántos eventos tiene cada ruta adentro.
      const h = historiaActual();
      const cuenta = new Map();
      for (const e of h.eventos) {
        if (e.ancla === null || e.ancla < a - 1e-6 || e.ancla > b + 1e-6) continue;
        const rs = e.global ? ['global'] : e.rutas;
        for (const k of rs) cuenta.set(k, (cuenta.get(k) || 0) + 1);
      }
      const partes = [...cuenta.entries()].map(([k, n]) => `${k === 'global' ? 'globales' : h.rutas.get(k).nombre} ${n}`);
      const texto1 = dur.texto;
      const texto2 = partes.join(' · ') || 'sin eventos adentro';
      const xa = d.X(a);
      const xb = d.X(b);
      const w = Math.max(met.medir(texto1, 'fuerte'), met.medir(texto2, 'chico')) + 20;
      const x = Math.min(Math.max((xa + xb) / 2 - w / 2, 4), W - w - 4);
      const y = d.yCarriles + 4;
      return `<g class="lt-medidor-caja"><rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="38" rx="6"/><text class="fuerte" x="${n2(x + 10)}" y="${n2(y + 16)}">${esc(texto1)}</text><text x="${n2(x + 10)}" y="${n2(y + 31)}">${esc(texto2)}</text></g>`;
    }

    // Tarjetas (nivel Tarjetas), la tarjeta flotante y la vista previa: HTML encima del SVG.
    function capaCrono(d, W) {
      const out = [];
      const cal = calendario(indiceActual().eje);
      const h = historiaActual();
      if (d.nivel === 'tarjetas') {
        for (const it of d.items) {
          if (!it.tarjeta || it.enRacimo) continue;
          const top = it.y - it.radio - met.gapRotulo - (it.tarjeta.fila + 1) * (met.tarjetaAlto + met.tarjetaGap) + met.tarjetaGap;
          if (top > d.yCarriles + 2000 || top + met.tarjetaAlto < d.yCarriles - 40) continue;
          out.push(htmlTarjeta(it, { left: it.tarjeta.x0, top, ancho: met.tarjetaAncho, alto: met.tarjetaAlto, cal, h, recorte: top < d.yCarriles ? d.yCarriles - top : 0 }));
        }
      }
      // La tarjeta flotante con la distancia al anterior (3.5, 3.9), si el nivel no muestra la tarjeta.
      const flotaId = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : tl.foco;
      if (flotaId && d.nivel !== 'tarjetas' && !tl.previa) {
        const it = d.items.find((x) => x.ev.id === flotaId && x.forma !== 'contexto');
        if (it && it.y >= d.yCarriles && it.x >= -10 && it.x <= W + 10) out.push(htmlFlotante(it, d, W, cal, h));
      }
      if (tl.previa) {
        const it = d.items.find((x) => x.ev.id === tl.previa);
        if (it) out.push(htmlPrevia(it.ev, it.x, it.y, W, cal, h));
      }
      if (tl.hover && tl.hover.tipo === 'racimo') {
        const rc = d.racimos.find((x) => `${x.historia}|${x.id}` === tl.hover.id);
        if (rc) out.push(htmlRacimo(rc, W, cal));
      }
      return `<div class="lt-capa">${out.join('')}</div>`;
    }

    function rutaTexto(h, ev) {
      if (ev.global) return 'Suceso global';
      return ev.rutas.map((k) => (h.rutas.get(k) || { nombre: k }).nombre).join(' y ');
    }

    function fechaEvento(ev, cal) {
      if (ev.ancla === null) return 'sin fecha';
      const t = textoFecha(ev.ancla, cal.codigo, { hora: ev.conHora });
      return ev.paradas.length ? `${t} → ${ev.paradas.map((p) => textoFecha(p, cal.codigo, { anio: false })).join(', ')}` : t;
    }

    function htmlTarjeta(it, { left, top, ancho, alto, cal, h, recorte = 0, grande = false }) {
      const ev = it.ev;
      const r = h.rutas.get(it.ruta);
      const color = it.forma === 'global' ? 'var(--color-lt-global)' : r ? r.color : 'var(--color-route-main)';
      const estado = ESTADO_CLASE[ev.estado] || '';
      const img = ev.imagen ? `<img src="${esc(ev.imagen)}" alt="" loading="lazy">` : '';
      const lugar = [ev.lugar, ev.presentes && ev.presentes.length ? ev.presentes.join(', ') : ''].filter(Boolean).join(' · ');
      const kicker = { decision: 'Decisión', union: 'Unión', final: `Final · ${r ? r.nombre : ''}`, global: 'Suceso global' }[it.forma];
      return `<div class="${cls('lt-tarjeta', img && 'con-imagen', estado, grande && 'grande', tl.foco === ev.id && 'foco', tl.hover && tl.hover.id === ev.id && 'hover')}" data-lt="item:${esc(it.clave || ev.id)}" style="left:${n2(left)}px;top:${n2(top)}px;width:${n2(ancho)}px;height:${n2(alto)}px;--c:${color};${recorte ? `clip-path:inset(${n2(recorte)}px 0 0 0);` : ''}">${img}<div class="lt-tarjeta-txt">${kicker ? `<span class="lt-kicker">${esc(kicker)}</span>` : ''}<b>${esc(ev.nombre)}${ev.estado === 'unconfirmed' ? ' ?' : ''}</b><span class="lt-fecha">${esc(fechaEvento(ev, cal))}</span>${lugar ? `<span class="lt-lugar">${esc(lugar)}</span>` : ''}${ev.primeraLinea && !img ? `<span class="lt-linea">${esc(ev.primeraLinea.replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, '$1'))}</span>` : ''}</div></div>`;
    }

    // «3 días después de ‹El mercado›»: dentro de su ruta, con el anterior de su recorrido (3.5).
    function distanciaAlAnterior(ev, h, k) {
      if (ev.ancla === null) return '';
      const lista = eventosDelRecorrido(h, k || ev.rutas[0] || tl.rutaActual);
      const i = lista.findIndex((e) => e.id === ev.id);
      const prev = i > 0 ? lista[i - 1] : null;
      if (!prev) return 'Lo primero de su recorrido.';
      const dd = ev.ancla - prev.ancla;
      const t = distanciaTexto(dd);
      return dd < 0.5 ? `El mismo día que «${prev.nombre}».` : `${t[0].toUpperCase()}${t.slice(1)} después de «${prev.nombre}».`;
    }

    function htmlFlotante(it, d, W, cal, h) {
      const ev = it.ev;
      const ancho = 232;
      const x = Math.min(Math.max(it.x + 14, 6), W - ancho - 6);
      const arriba = it.y - d.yCarriles > 150;
      const yy = arriba ? it.y - 14 : it.y + 16;
      const img = ev.imagen ? `<img src="${esc(ev.imagen)}" alt="">` : '';
      const lugar = [ev.lugar, ev.presentes.length ? ev.presentes.join(', ') : ''].filter(Boolean).join(' · ');
      const dist = it.suelta ? '' : distanciaAlAnterior(ev, h, it.ruta);
      return `<div class="lt-flota${arriba ? ' arriba' : ''}" style="left:${n2(x)}px;top:${n2(yy)}px;width:${ancho}px">${img}<div class="lt-flota-txt"><b>${esc(ev.nombre)}</b><span class="lt-fecha">${esc(it.suelta ? `${textoFecha(ev.ancla, cal.codigo)} · fecha suelta en la prosa` : fechaEvento(ev, cal))}</span><span>${esc(it.suelta ? ev.linea : rutaTexto(h, ev))}</span>${lugar ? `<span class="lt-lugar">${esc(lugar)}</span>` : ''}${dist ? `<span class="lt-dist">${esc(dist)}</span>` : ''}</div></div>`;
    }

    function htmlPrevia(ev, x, y, W, cal, h) {
      const ancho = 300;
      const left = Math.min(Math.max(x + 16, 6), W - ancho - 6);
      const img = ev.imagen ? `<img src="${esc(ev.imagen)}" alt="">` : '';
      const lugar = [ev.lugar ? `Lugar: ${ev.lugar}` : '', ev.presentes.length ? `Presentes: ${ev.presentes.join(', ')}` : ''].filter(Boolean);
      const que = ev.decision && ev.decision.length ? `Decisión: ${ev.decision.map((k) => h.rutas.get(k).nombre).join(', ')}` : ev.union && ev.union.length ? `Unión de ${ev.union.map((k) => h.rutas.get(k).nombre).join(' y ')}` : '';
      return `<div class="lt-previa pop" data-pop style="left:${n2(left)}px;top:${n2(Math.max(8, y - 40))}px;width:${ancho}px">${img}<div class="pop-title">${esc(ev.nombre)}</div><div class="lt-previa-cuerpo"><span class="lt-fecha">${esc(fechaEvento(ev, cal))}</span><span>${esc(rutaTexto(h, ev))} · ${esc(ev.archivo.replace(/^Manuscrito\//, ''))}</span>${que ? `<span>${esc(que)}</span>` : ''}${lugar.map((l) => `<span class="lt-lugar">${esc(l)}</span>`).join('')}${ev.primeraLinea ? `<p class="lt-linea">${esc(ev.primeraLinea.replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, '$1'))}</p>` : ''}</div><div class="pop-buttons left"><button type="button" class="small" data-act="tl-ir-parrafo" data-archivo="${esc(ev.archivo)}">Ir al párrafo</button>${ev.ficha ? `<button type="button" class="small ghost" data-act="tl-abrir-ficha" data-ruta="${esc(ev.ficha)}">Abrir ficha</button>` : ''}<button type="button" class="small ghost" data-act="tl-cerrar-previa">Cerrar</button></div></div>`;
    }

    function htmlRacimo(rc, W, cal) {
      const lista = rc.items.slice(0, 8).map((it) => `<li>${esc(it.nombre)} <span class="muted">${esc(it.abs !== null ? textoFecha(it.abs, cal.codigo, { anio: false }) : '')}</span></li>`).join('');
      const mas = rc.items.length > 8 ? `<li class="muted">y ${rc.items.length - 8} más</li>` : '';
      const x = Math.min(Math.max((rc.x0 + rc.x1) / 2 - 110, 6), W - 226);
      return `<div class="lt-flota" style="left:${n2(x)}px;top:${n2(rc.y + 14)}px;width:220px"><div class="lt-flota-txt"><b>${rc.items.length} juntos</b><ul class="lt-lista">${lista}${mas}</ul><span class="lt-dist">Clic: acercar hasta separarlos.</span></div></div>`;
    }

    // Columna de nombres (3.2): pistas, historias y filas con su camino; fija al moverse.
    function nombresCrono(d, H) {
      const out = [];
      out.push(`<div class="lt-nombre-regla" style="height:${d.altoArriba}px"><span class="muted">Eje</span> ${esc(calendario(indiceActual().eje).nombre)}</div>`);
      for (const n of d.nombres.filter((x) => x.tipo === 'pista')) {
        out.push(`<button type="button" class="lt-nombre pista" data-act="tl-plegar-pista" data-id="${esc(n.id)}" style="top:${n2(n.y)}px;height:${met.pistaFila + 2}px" title="${n.plegada ? 'Abrir' : 'Plegar'} la pista">${icoChico(n.plegada ? 'chevron-right' : 'chevron-down')}${esc(n.texto)}${n.id === 'vidas' || n.plegada ? ` <span class="muted">(${n.cuenta})</span>` : ''}</button>`);
      }
      // Las filas de los carriles van en una caja que empieza donde empiezan los carriles (y recorta lo que sube).
      const lanes = [];
      const top = (y) => n2(y - d.yCarriles);
      for (const n of d.nombres.filter((x) => x.tipo !== 'pista')) {
        if (n.tipo === 'historia') {
          lanes.push(`<div class="lt-nombre historia" style="top:${top(n.y)}px;height:${n.alto}px">${icoChico('book-open')}<b>${esc(n.texto)}</b></div>`);
          continue;
        }
        const guias = Array.from({ length: n.sangria }, (_, i) => `<span class="lt-guia-arbol" style="left:${12 + i * 14}px"></span>`).join('');
        const puntos = n.colores.map((c) => `<span class="lt-punto" style="background:${c}"></span>`).join('');
        const hov = tl.hover && tl.hover.tipo === 'carril' && n.rutas.includes(tl.hover.id.split('|')[1]);
        const actual = n.rutas.includes(tl.rutaActual);
        lanes.push(`<div class="${cls('lt-nombre', 'ruta', hov && 'hover', n.propuesta && 'propuesta', actual && 'actual')}" data-lt="carril:${esc(n.historia)}|${esc(n.rutas.at(-1))}" style="top:${top(n.yLinea - 11)}px;padding-left:${10 + n.sangria * 14}px" title="${esc(n.completo)}${n.sinEventos ? ' · sin eventos' : ''}${n.propuesta ? ' · propuesta' : ''}">${guias}<span class="lt-puntos">${puntos}</span><span class="lt-nombre-txt">${esc(n.texto)}</span>${n.sinEventos ? '<span class="muted lt-sin">· sin eventos</span>' : ''}</div>`);
      }
      out.push(`<div class="lt-nombres-carriles" style="top:${d.yCarriles}px">${lanes.join('')}</div>`);
      return out.join('');
    }

    // ── Flujo ──

    function encuadreFlujo(W) {
      const cols = columnasFlujo(historiaActual(), { porFecha: tl.preguntas[1] === 'b', ocultas: tl.ocultas });
      tl.flujo.anchoCol = Math.max(18, Math.min(260, (W - 40 - 152 - 90) / (cols.colFinales + 0.3)));
      tl.flujo.panX = 0;
      tl.flujo.panY = 0;
    }

    // Un título en dos líneas como mucho, cortado con «…».
    function partir(texto, ancho, estilo = 'titulo') {
      const palabras = texto.split(/\s+/);
      const lineas = [''];
      for (const p of palabras) {
        const prueba = lineas.at(-1) ? `${lineas.at(-1)} ${p}` : p;
        if (met.medir(prueba, estilo) <= ancho || !lineas.at(-1)) lineas[lineas.length - 1] = prueba;
        else if (lineas.length < 2) lineas.push(p);
        else {
          lineas[1] = `${lineas[1]} ${p}`;
        }
      }
      return lineas.map((l) => cortar(l, ancho, estilo));
    }

    function svgFlujo(d, W, H) {
      const h = historiaActual();
      const cal = calendario(indiceActual().eje);
      const out = [`<svg class="lt-svg flujo" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect class="lt-fondo" x="0" y="0" width="${W}" height="${H}"/>`];
      const nivel = d.nivel;
      const conTexto = nivel === 'titulos' || nivel === 'tarjetas';
      const hoverEv = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : null;
      // El año se escribe solo cuando no es el del inicio de la historia.
      const anioBase = h.inicio !== null ? deAbs(h.inicio, cal.codigo).a : null;
      const conAnio = (a) => deAbs(a, cal.codigo).a !== anioBase;
      // Regla del Flujo: la fecha de cada columna cuando cabe; ≈ en los saltos grandes.
      out.push(`<g class="lt-regla"><rect class="lt-regla-fondo" x="0" y="0" width="${W}" height="${met.regla}"/><line class="lt-regla-sep" x1="0" x2="${W}" y1="${met.regla}" y2="${met.regla}"/>`);
      out.push(`<text class="lt-regla-txt arriba" x="8" y="${met.regla / 2 - 7}">${esc(tl.preguntas[1] === 'b' ? 'Orden de las fechas' : 'Orden de lectura')} · ${esc(cal.nombre)}</text>`);
      let fin = -Infinity;
      for (const t of d.regla) {
        if (t.x < -40 || t.x > W + 40) continue;
        if (t.salto) out.push(`<text class="lt-regla-ondas" x="${n2(t.x - d.anchoCol / 2)}" y="${met.regla - 9}">≈</text>`);
        const texto = rangoCorto(t.desde, t.hasta, cal.codigo) + (conAnio(t.desde) && Math.floor(t.desde) === Math.floor(t.hasta) ? ` ${deAbs(t.desde, cal.codigo).a}` : '');
        const w = met.medir(texto, 'chico');
        out.push(`<line class="lt-raya" x1="${n2(t.x)}" x2="${n2(t.x)}" y1="${met.regla - 6}" y2="${met.regla}"/>`);
        if (t.x - w / 2 > fin + 6) {
          out.push(`<text class="lt-regla-txt" text-anchor="middle" x="${n2(t.x)}" y="${met.regla - 9}">${esc(texto)}</text>`);
          fin = t.x + w / 2;
        }
      }
      out.push('</g>');
      const c = [];
      // Cabecera del dibujo (la adaptación del «100 % completado»).
      c.push(`<text class="lt-flujo-titulo" x="${n2(d.cabecera.x)}" y="${n2(d.cabecera.y + 22)}">${esc(d.historia.toUpperCase())}</text><text class="lt-flujo-cuentas" x="${n2(d.cabecera.x)}" y="${n2(d.cabecera.y + 42)}">${esc(d.cuentas)}</text>`);
      // Grupos por capítulo.
      const itemW = Math.max(10, d.anchoCol - 12);
      for (const g of d.grupos) {
        const x0 = d.X(g.col0) - 12;
        const x1 = d.X(g.col1) + itemW + 2;
        const y = d.Y(g.fila);
        const top = y - d.altoFila / 2 + 4;
        if (x1 < -20 || x0 > W + 20) continue;
        c.push(`<g class="${cls('lt-grupo', g.vacio && 'vacio')}"><rect x="${n2(x0)}" y="${n2(top)}" width="${n2(x1 - x0)}" height="${n2(d.altoFila - 8)}" rx="8"/>${conTexto || g.vacio ? `<text x="${n2(x0 + 8)}" y="${n2(top + 13)}">${esc(cortar(g.nombre, x1 - x0 - 14, 'chico'))}</text>` : ''}</g>`);
      }
      // Globales: una franja de arriba abajo en su columna (3.7).
      for (const g of d.globales) {
        c.push(`<rect class="lt-global-franja" x="${n2(g.x - 10)}" y="${n2(g.y0 - d.altoFila / 2)}" width="20" height="${n2(g.y1 - g.y0 + d.altoFila)}" rx="10"/>`);
        if (conTexto) c.push(`<text class="lt-cab-global" text-anchor="middle" x="${n2(g.x)}" y="${n2(g.y0 - d.altoFila / 2 - 6)}">✦ ${esc(g.ev.nombre)}</text>`);
      }
      // Carriles, con la espera tenue (pregunta 13).
      for (const l of d.lineas) {
        const partes = [];
        let cur = l.x0;
        for (const [e0, e1] of l.espera) {
          if (e0 > cur) partes.push([cur, e0, false]);
          partes.push([e0, e1, true]);
          cur = e1;
        }
        if (l.x1 > cur) partes.push([cur, l.x1, false]);
        for (const [a, b, esp] of partes) {
          if (esp && tl.preguntas[13] === 'b') continue;
          c.push(`<line class="${cls('lt-carril', esp && 'espera', l.propuesta && 'propuesta', l.sinEventos && 'vacia')}" x1="${n2(a)}" x2="${n2(b)}" y1="${n2(l.y)}" y2="${n2(l.y)}" style="stroke:${l.color}"/>`);
        }
      }
      // Desde cada opción, una línea en ángulo recto hacia la primera escena de su ruta; a la unión llegan por la izquierda.
      const R = 8;
      for (const k of d.conexiones) {
        if (k.tipo === 'opcion') {
          const caja = cajaDecision(d, k.desde, h);
          const op = caja.opciones.find((o) => o.ruta === k.ruta);
          if (!op) continue;
          const xa = caja.x1;
          const ya = op.y;
          const xb = k.xDestino !== null ? k.xDestino - 8 : k.desde.x + d.anchoCol;
          const xm = Math.max(xa + 10, Math.min(xb - 10, xa + (xb - xa) / 2));
          const dir = k.y > ya ? 1 : -1;
          const pth = Math.abs(k.y - ya) < 1 ? `M${n2(xa)},${n2(ya)} H${n2(xb)}` : `M${n2(xa)},${n2(ya)} H${n2(xm - R)} Q${n2(xm)},${n2(ya)} ${n2(xm)},${n2(ya + dir * R)} V${n2(k.y - dir * R)} Q${n2(xm)},${n2(k.y)} ${n2(xm + R)},${n2(k.y)} H${n2(xb)}`;
          c.push(`<path class="lt-opcion-linea" d="${pth}" style="stroke:${k.color}"/>`);
        } else {
          const xa = (k.x0 !== null ? k.x0 : k.hasta.x - d.anchoCol) + 6;
          const xb = k.hasta.x - 9;
          const xm = Math.max(xa + 6, xb - 14);
          const dir = k.hasta.y > k.y ? 1 : -1;
          const pth = Math.abs(k.hasta.y - k.y) < 1 ? `M${n2(xa)},${n2(k.y)} H${n2(xb)}` : `M${n2(xa)},${n2(k.y)} H${n2(xm - R)} Q${n2(xm)},${n2(k.y)} ${n2(xm)},${n2(k.y + dir * R)} V${n2(k.hasta.y - dir * R)} Q${n2(xm)},${n2(k.hasta.y)} ${n2(xm + R)},${n2(k.hasta.y)} H${n2(xb)}`;
          c.push(`<path class="lt-opcion-linea" d="${pth}" style="stroke:${k.color}"/>`);
        }
      }
      // Compartidas.
      for (const s of d.compartidas) c.push(`<line class="lt-compartida" x1="${n2(s.x)}" x2="${n2(s.x)}" y1="${n2(s.y0)}" y2="${n2(s.y1)}"/>`);
      // Ítems.
      const vistos = new Set();
      for (const it of d.items) {
        if (it.x < -d.anchoCol || it.x > W + 40) continue;
        const ev = it.ev;
        const color = it.forma === 'global' ? 'var(--color-lt-global)' : it.color;
        if (it.forma === 'capitulo') continue;
        if (it.forma === 'decision' && conTexto) {
          c.push(svgCajaDecision(d, it, h));
          continue;
        }
        const estado = ESTADO_CLASE[ev.estado] || '';
        const s = it.forma === 'normal' ? met.nodo / 2 : met.nodoEstructura / 2;
        c.push(`<g class="${cls('lt-n', it.forma, estado, hoverEv === ev.id && 'hover', tl.foco === ev.id && 'foco')}" data-lt="fitem:${esc(it.id)}" data-ev="${esc(ev.id)}" style="--c:${color}"><title>${esc(ev.nombre)}</title>${forma(it.forma === 'capitulo' ? 'normal' : it.forma, it.x, it.y, s, 'class="lt-forma"')}<circle class="lt-hit" cx="${n2(it.x)}" cy="${n2(it.y)}" r="10"/></g>`);
        // El nombre una sola vez por evento (una compartida o un global, en el carril de más arriba).
        if (vistos.has(ev.id)) continue;
        vistos.add(ev.id);
        if (!conTexto && !(nivel === 'estructura' && it.forma !== 'normal')) continue;
        if (nivel === 'tarjetas') continue;
        const lineas = partir(ev.nombre, d.anchoCol - 22, it.forma === 'normal' ? 'titulo' : 'fuerte');
        const yT = it.y - 10 - (lineas.length - 1) * 14;
        if (it.forma === 'global') continue;
        c.push(`<text class="${cls('lt-rot', it.forma !== 'normal' && 'estructural', estado)}" x="${n2(it.x + 9)}" y="${n2(yT)}">${lineas.map((l, i) => `<tspan x="${n2(it.x + 9)}" dy="${i ? 14 : 0}">${esc(l)}</tspan>`).join('')}</text>`);
        if (conTexto) {
          const fecha = it.sinFecha ? 'sin fecha' : `${it.atras ? '↶ ' : ''}${textoFecha(ev.ancla, cal.codigo, { anio: it.atras || conAnio(ev.ancla) })}`;
          c.push(`<text class="${cls('lt-fecha-txt', it.atras && 'atras', it.sinFecha && 'sin')}" x="${n2(it.x + 9)}" y="${n2(it.y + 17)}">${esc(fecha)}</text>`);
        }
      }
      // Capítulos vacíos: un recuadro con su nombre (su nodo es el recuadro).
      for (const it of d.items.filter((x) => x.forma === 'capitulo')) c.push(`<circle class="lt-capitulo-punto" cx="${n2(it.x)}" cy="${n2(it.y)}" r="3" style="fill:${it.color}"/>`);
      out.push(c.join(''));
      out.push('</svg>');
      return out.join('');
    }

    // La caja de una decisión (3.3): su nombre y sus opciones apiladas, cada una con su ruta y su color.
    function cajaDecision(d, it, h) {
      const ev = it.ev;
      const conTexto = tl.preguntas[9] === 'b';
      const filaOp = conTexto ? 30 : 18;
      const ancho = Math.max(Math.min(d.anchoCol - 14, 220), 96);
      const alto = 22 + ev.decision.length * filaOp + 6;
      const x0 = it.x - 8;
      const y0 = it.y - alto / 2;
      const opciones = ev.decision.map((k, i) => ({ ruta: k, nombre: h.rutas.get(k).nombre, color: h.rutas.get(k).color, texto: TEXTO_OPCION[k] || '', y: y0 + 22 + i * filaOp + filaOp / 2 }));
      return { x0, y0, x1: x0 + ancho, ancho, alto, opciones, filaOp, conTexto };
    }
    function svgCajaDecision(d, it, h) {
      const k = cajaDecision(d, it, h);
      const ev = it.ev;
      const cal = calendario(indiceActual().eje);
      const ops = k.opciones
        .map((o) => {
          const texto = k.conTexto
            ? `<text class="lt-opcion" x="${n2(k.x0 + 22)}" y="${n2(o.y - 3)}">«${esc(cortar(o.texto, k.ancho - 30, 'titulo'))}»</text><text class="lt-opcion-ruta" x="${n2(k.x0 + 22)}" y="${n2(o.y + 10)}">${esc(cortar(o.nombre, k.ancho - 30, 'chico'))}</text>`
            : `<text class="lt-opcion" x="${n2(k.x0 + 22)}" y="${n2(o.y + 4)}">${esc(cortar(o.nombre, k.ancho - 30, 'titulo'))}</text>`;
          return `<rect class="lt-opcion-color" x="${n2(k.x0 + 9)}" y="${n2(o.y - 5)}" width="8" height="10" rx="2" style="fill:${o.color}"/>${texto}`;
        })
        .join('');
      return `<g class="${cls('lt-decision', tl.hover && tl.hover.id === ev.id && 'hover')}" data-lt="fitem:${esc(it.id)}" data-ev="${esc(ev.id)}" style="--c:${it.color}"><title>${esc(ev.nombre)} · ${esc(fechaEvento(ev, cal))}</title><rect class="lt-decision-caja" x="${n2(k.x0)}" y="${n2(k.y0)}" width="${n2(k.ancho)}" height="${n2(k.alto)}" rx="6"/><text class="lt-decision-nombre" x="${n2(k.x0 + 9)}" y="${n2(k.y0 + 15)}">◆ ${esc(cortar(ev.nombre, k.ancho - 26, 'fuerte'))}</text>${ops}</g>`;
    }

    function capaFlujo(d, W) {
      const out = [];
      const h = historiaActual();
      const cal = calendario(indiceActual().eje);
      // Los finales: imagen de su ficha, nombre y ruta; una línea larga los une con su ruta (3.3).
      for (const f of d.finales) {
        const top = f.y0;
        out.push(htmlTarjeta({ ev: f.ev, ruta: f.ruta, forma: 'final', clave: `final:${f.ev.id}` }, { left: f.x, top, ancho: f.ancho, alto: f.y1 - f.y0, cal, h, grande: d.nivel !== 'estructura' && d.nivel !== 'panorama' }));
      }
      if (d.nivel === 'tarjetas') {
        const vistos = new Set();
        for (const it of d.items) {
          if (!it.ev || it.forma === 'capitulo' || it.forma === 'decision' || it.forma === 'global' || vistos.has(it.ev.id)) continue;
          vistos.add(it.ev.id);
          out.push(htmlTarjeta({ ...it, clave: it.id }, { left: it.x + 10, top: it.y - met.tarjetaAlto - 8, ancho: Math.min(met.tarjetaAncho, d.anchoCol - 20), alto: met.tarjetaAlto, cal, h }));
        }
      }
      const flotaId = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : null;
      if (flotaId && d.nivel !== 'tarjetas' && !tl.previa) {
        const it = d.items.find((x) => x.ev && x.ev.id === flotaId);
        if (it) out.push(htmlFlotante({ ...it, suelta: false }, { yCarriles: met.regla }, W, cal, h));
      }
      if (tl.previa) {
        const it = d.items.find((x) => x.ev && x.ev.id === tl.previa) || d.finales.find((f) => f.ev.id === tl.previa);
        if (it) out.push(htmlPrevia(it.ev, it.x, it.y !== undefined ? it.y : it.y0, W, cal, h));
      }
      // La línea larga que une cada final con su ruta: sigue su carril y, cerca de la columna, dobla hasta la tarjeta.
      const lineas = d.finales.map((f) => {
        const l = d.lineas.find((x) => x.ruta === f.ruta);
        if (!l) return '';
        const yc = (f.y0 + f.y1) / 2;
        const x0 = l.x1;
        const xm = f.x - 18;
        const dir = yc > l.y ? 1 : -1;
        const pth = Math.abs(yc - l.y) < 2 ? `M${n2(x0)},${n2(l.y)} H${n2(f.x)}` : `M${n2(x0)},${n2(l.y)} H${n2(xm - 8)} Q${n2(xm)},${n2(l.y)} ${n2(xm)},${n2(l.y + dir * 8)} V${n2(yc - dir * 8)} Q${n2(xm)},${n2(yc)} ${n2(xm + 8)},${n2(yc)} H${n2(f.x)}`;
        return `<path class="lt-carril" d="${pth}" style="stroke:${f.color}"/>`;
      });
      return `<svg class="lt-svg-encima" width="${W}" height="${d.alto + 40}" xmlns="http://www.w3.org/2000/svg">${lineas.join('')}</svg><div class="lt-capa">${out.join('')}</div>`;
    }

    function nombresFlujo(d) {
      const out = [`<div class="lt-nombre-regla" style="height:${met.regla}px"><span class="muted">Flujo</span> ${esc(d.historia)}</div>`];
      const lanes = d.nombres.map((n) => `<div class="lt-nombre ruta" style="top:${n2(n.y - 11 - met.regla)}px;padding-left:8px"><span class="lt-puntos"><span class="lt-punto" style="background:${n.color}"></span></span><span class="lt-nombre-txt">${esc(n.nombre)}</span></div>`);
      out.push(`<div class="lt-nombres-carriles" style="top:${met.regla}px">${lanes.join('')}</div>`);
      return out.join('');
    }

    // ── Herramientas (3.12), barra de estado y «Ver archivo» ──

    function htmlHerramientas() {
      const h = historiaActual();
      const seg = (act, valor, texto, actual, extra = '') => `<button type="button" class="seg" aria-pressed="${valor === actual}" data-act="${act}" data-valor="${esc(valor)}"${extra}>${esc(texto)}</button>`;
      const opt = (v, t, actual) => `<option value="${esc(v)}"${v === actual ? ' selected' : ''}>${esc(t)}</option>`;
      const rutas = [...h.rutas.values()].filter((r) => r.desde !== null);
      const nivelAuto = ultimo ? ultimo.d.nivel : null;
      const crono = tl.vista === 'crono';
      const presets = crono ? [['todo', 'Todo'], ['anio', '1 año'], ['mes', 'Mes'], ['semana', 'Semana'], ['dia', 'Día'], ['horas', 'Horas']] : [['todo', 'Todo']];
      const vista = `<div class="tool-form">
        <button type="button" class="small ghost lt-ir-ultima" data-act="tl-ultima">${icoChico('calendar-clock')}Ir a la última fecha</button>
        <span class="tool-label">Vista</span>
        <div class="seg-group">${seg('tl-vista', 'crono', 'Cronológica', tl.vista)}${seg('tl-vista', 'flujo', 'Flujo', tl.vista)}</div>
        <div class="seg-group">${seg('tl-orientacion', 'h', 'Horizontal', 'h')}${seg('tl-orientacion', 'v', 'Vertical', 'h')}</div>
        <span class="tool-label">Historia</span>
        <select class="select" autocomplete="off" data-ui="tl-historia">${indiceActual().historias.map((x) => opt(x.nombre, x.nombre, tl.historia)).join('')}${opt('todas', 'Todas (parte 2)', tl.historia)}</select>
        <span class="tool-label">Ver como (ruta actual)</span>
        <select class="select" autocomplete="off" data-ui="tl-ruta">${rutas.map((r) => opt(r.clave, r.nombre, tl.rutaActual)).join('')}</select>
        <span class="tool-label">Las demás</span>
        <select class="select" autocomplete="off" data-ui="tl-demas">${opt('mostrar', 'Mostrar', tl.lasDemas)}${opt('atenuar', 'Atenuar', tl.lasDemas)}${opt('ocultar', 'Ocultar (parte 2)', tl.lasDemas)}</select>
        <span class="tool-label">Eje</span>
        <select class="select" autocomplete="off" data-ui="tl-eje">${C.calendarios.map((c) => opt(c.code, c.name, tl.eje)).join('')}</select>
        <span class="tool-label">Zoom</span>
        <div class="seg-group">${presets.map(([v, t]) => `<button type="button" class="seg" data-act="tl-preset" data-valor="${v}">${t}</button>`).join('')}<button type="button" class="seg" data-act="tl-zoom" data-valor="-1" title="Alejar">−</button><button type="button" class="seg" data-act="tl-zoom" data-valor="1" title="Acercar">+</button></div>
        <span class="tool-label">Detalle</span>
        <select class="select" autocomplete="off" data-ui="tl-detalle">${opt('auto', `Automático${nivelAuto && tl.detalle === 'auto' ? ` · ahora: ${NIVEL_NOMBRE[nivelAuto]}` : ''}`, tl.detalle)}${NIVELES.map((n) => opt(n, NIVEL_NOMBRE[n], tl.detalle)).join('')}</select>
      </div>`;
      const chk = (k, t, extra = '') => `<label class="check"><input type="checkbox" data-ui="tl-mostrar" data-clave="${k}"${tl.mostrar[k] ? ' checked' : ''}> ${esc(t)}${extra}</label>`;
      const mostrar = `<div class="tool-form">
        <span class="tool-label">Pistas</span>
        <div class="checks lt-checks">${chk('eras', 'Eras')}${chk('sucesos', 'Sucesos')}${chk('vidas', 'Vidas')}${chk('otras', 'Otras fechas')}${chk('calendario', 'Calendario')}</div>
        <div class="checks lt-checks">${chk('todasLasVidas', 'Todas las vidas')}${chk('cumpleanos', 'Cumpleaños', ' <span class="muted">(parte 2)</span>')}${chk('descartadas', 'Descartadas')}</div>
        <div class="checks lt-checks">${chk('conectores', 'Conectores')}${chk('ordenEscritura', 'Orden de escritura')}</div>
        <div class="checks lt-checks">${chk('tiempoMuerto', 'Ocultar tiempo muerto')}${chk('minimapa', 'Minimapa')}</div>
      </div>`;
      const pend = (t) => `<p class="pop-note">${esc(t)}</p>`;
      const listaRutas = rutas.map((r) => `<div class="lt-ruta-fila" style="padding-left:${(r.nivel - 1) * 12}px"><span class="lt-punto" style="background:${r.color}"></span>${esc(r.nombre)}${r.eventos.length ? '' : ' <span class="muted">· sin eventos</span>'}${r.estado === 'proposal' ? ' <span class="muted">· propuesta</span>' : ''}</div>`).join('');
      return `<div class="tools-body" data-scroll="herramientas">
        ${contenedor('tl-vista', 'Vista', vista)}
        ${contenedor('tl-mostrar', 'Mostrar', mostrar)}
        ${contenedor('tl-resaltar', 'Resaltar', pend('Elegir fichas y resaltar sus eventos se ve en la parte 2 de la maqueta (#tl-resaltar).'))}
        ${contenedor('tl-rutas', `Rutas (${rutas.length})`, `${listaRutas}${pend('Ocultar, ordenar, líneas y «Sin ubicar»: parte 2 (#tl-rutas, #tl-sin-ubicar).')}`)}
        ${contenedor('tl-diseno', 'Diseño', `<div class="lt-ruta-fila"><b>${tl.vista === 'flujo' ? 'Flujo' : 'Metro'}</b> <span class="muted">· de fábrica</span></div>${pend('Las miniaturas, «Duplicar y ajustar…» y los presets: parte 3 (#tl-disenos).')}`)}
      </div>`;
    }

    function htmlEstado() {
      const h = historiaActual();
      const r = h.rutas.get(tl.rutaActual);
      const ult = ultimaFecha();
      const cal = calendario(indiceActual().eje);
      return `<span class="item">Proyecto: 12.480 palabras</span><span class="item">Hoy 0</span><span class="item">Última fecha: ${esc(ult !== null ? textoFecha(ult, cal.codigo) : '—')}</span><span class="item">Historia: ${esc(h.nombre)} ${icoChico('chevron-down')}</span><span class="item">Ruta: ${esc(r ? r.nombre : 'Principal')} ${icoChico('chevron-down')}</span>`;
    }

    // Los interruptores de las preguntas de esta pantalla, en la barra de la maqueta.
    function htmlBarra() {
      return tl.relevantes
        .map((n) => {
          const q = PREGUNTAS[n];
          return `<span class="lt-pregunta" title="${esc(q.texto)} (camino a: lo que recomienda Claude)"><span class="lt-pregunta-n">P${n}</span><button type="button" data-act="tl-pregunta" data-n="${n}" data-valor="a" aria-pressed="${tl.preguntas[n] === 'a'}">${esc(q.a)}</button><button type="button" data-act="tl-pregunta" data-n="${n}" data-valor="b" aria-pressed="${tl.preguntas[n] === 'b'}">${esc(q.b)}</button></span>`;
        })
        .join('');
    }

    // «Ver archivo»: lo que guardaría `local/ui.json › timeline` (🔧 la forma; el detalle es de la parte 3, #tl-archivo).
    function htmlArchivo() {
      const json = {
        timeline: {
          story: tl.historia,
          axis: tl.eje,
          view: tl.vista === 'flujo' ? 'flow' : 'chronological',
          orientation: 'horizontal',
          detail: tl.detalle === 'auto' ? 'auto' : tl.detalle,
          center: tl.vista === 'crono' && tl.crono.centro !== null ? textoFecha(tl.crono.centro, tl.eje, { hora: true }).replace(/ /g, ' ') : undefined,
          zoom: tl.vista === 'crono' ? { pxPerDay: Math.round(tl.crono.pxPorDia * 100) / 100 } : { columnWidth: Math.round(tl.flujo.anchoCol) },
          currentRoute: tl.rutaActual,
          others: tl.lasDemas,
          tracks: Object.fromEntries(['eras', 'sucesos', 'vidas', 'otras', 'calendario'].map((k) => [k, tl.mostrar[k] ? (tl.plegadas.has(k) ? 'folded' : 'open') : 'hidden'])),
          deadTime: tl.mostrar.tiempoMuerto,
          minimap: tl.mostrar.minimapa,
        },
      };
      return `<div class="file-view" data-scroll="archivo"><div class="file-name">.narralith/local/ui.json</div><p class="file-help">Lo que la timeline recuerda de cada persona (🔧 la forma; la parte 3 de la maqueta, #tl-archivo, trae settings.json y los diseños). Esta parte no escribe nada en el proyecto.</p><pre>${esc(JSON.stringify(json, null, 2))}</pre></div>`;
    }

    function html() {
      return `<div class="lt" data-vista="${tl.vista}" tabindex="0" data-foco="lt" aria-label="Línea de tiempo">
        <div class="lt-nombres" id="lt-nombres"></div>
        <div class="lt-lienzo${tl.vista === 'flujo' ? ' flujo' : ''}" id="lt-lienzo"></div>
        <div class="lt-indicador" title="El nivel de detalle que sale del espacio (3.4)"><span class="muted">Nivel</span> <b id="lt-nivel">—</b></div>
        ${tl.nota ? `<div class="lt-nota maq-note" title="Nota de la maqueta">${esc(tl.nota)}</div>` : ''}
      </div>`;
    }

    // ── Pantallas ──

    function mostrar(id) {
      tl = estadoBase();
      tl.pantalla = id;
      ultimo = null;
      nivelAnterior = null;
      ixDe = null;
      if (PREPARAR[id]) PREPARAR[id]();
    }

    // ── Interacción ──

    function zoomEn(factor, mx) {
      if (!ultimo) return;
      if (ultimo.tipo === 'crono') {
        const d = ultimo.d;
        const x = mx === undefined ? ultimo.W / 2 : mx;
        const absM = d.map.deU(d.u0 + x);
        const px = Math.min(5000, Math.max(0.003, tl.crono.pxPorDia * factor));
        const m2 = mapeo(d.tramos, px, met.anchoCorte);
        tl.crono.pxPorDia = px;
        tl.crono.centro = m2.deU(m2.aU(absM) - (x - ultimo.W / 2));
      } else {
        const x = mx === undefined ? ultimo.W / 2 : mx;
        const colM = (x + tl.flujo.panX - 40) / tl.flujo.anchoCol;
        tl.flujo.anchoCol = Math.min(420, Math.max(8, tl.flujo.anchoCol * factor));
        tl.flujo.panX = 40 + colM * tl.flujo.anchoCol - x;
      }
      pedirDibujo();
      actualizarHerramientas();
    }

    // El Detalle de Herramientas dice el nivel de ahora: se refresca sin redibujar todo (para no cortar la rueda).
    let tHerr = null;
    function actualizarHerramientas() {
      clearTimeout(tHerr);
      tHerr = setTimeout(() => {
        const sel = document.querySelector('[data-ui="tl-detalle"]');
        if (sel && ultimo && tl.detalle === 'auto') sel.options[0].textContent = `Automático · ahora: ${NIVEL_NOMBRE[ultimo.d.nivel]}`;
      }, 120);
    }

    function centrarEn(absC) {
      tl.crono.centro = absC;
      pedirDibujo();
    }

    // Un preset de zoom conserva el centro, pero si ahí no queda nada, centra en lo más cercano (3.5, D7).
    function preset(v) {
      if (!ultimo) return;
      if (v === 'todo') {
        if (tl.vista === 'flujo') encuadreFlujo(ultimo.W);
        else {
          const xs = diasDe('todo');
          encuadrarRango(Math.min(...xs) - 1, Math.max(...xs) + 1, ultimo.W);
        }
        pedirDibujo();
        return;
      }
      const dias = { anio: 365, mes: 30, semana: 7, dia: 1, horas: 0.25 }[v];
      const px = (ultimo.W - 80) / dias;
      const d = ultimo.d;
      const m2 = mapeo(d.tramos, px, met.anchoCorte);
      const c = tl.crono.centro;
      const desde = m2.deU(m2.aU(c) - ultimo.W / 2);
      const hasta = m2.deU(m2.aU(c) + ultimo.W / 2);
      const h = historiaActual();
      const hay = h.eventos.some((e) => e.ancla !== null && e.ancla >= desde && e.ancla <= hasta);
      tl.crono.pxPorDia = px;
      if (!hay) {
        const cerca = h.eventos.filter((e) => e.ancla !== null).sort((a, b) => Math.abs(a.ancla - c) - Math.abs(b.ancla - c))[0];
        if (cerca) {
          tl.crono.centro = cerca.ancla;
          aviso(`En esa ventana no había nada: va a lo más cercano, «${cerca.nombre}».`);
        }
      }
      pedirDibujo();
      actualizarHerramientas();
    }

    function irA(ev) {
      if (!ev || ev.ancla === null || !ultimo) return;
      if (ultimo.tipo === 'crono') {
        const x = ultimo.d.X(ev.ancla);
        if (x < 60 || x > ultimo.W - 60) tl.crono.centro = ev.ancla;
        const it = ultimo.d.items.find((i) => i.ev.id === ev.id);
        if (it && (it.y < ultimo.d.yCarriles + 20 || it.y > ultimo.H - 30)) tl.crono.panY = Math.max(0, tl.crono.panY + it.y - (ultimo.d.yCarriles + ultimo.H) / 2);
      }
    }

    function teclado(ev) {
      const raiz = document.querySelector('.lt');
      if (!raiz || !raiz.contains(document.activeElement) || ev.target.closest('select, input, button')) return;
      const h = historiaActual();
      const lista = eventosDelRecorrido(h, tl.rutaActual);
      const i = lista.findIndex((e) => e.id === tl.foco);
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        const j = i < 0 ? 0 : Math.min(lista.length - 1, Math.max(0, i + (ev.key === 'ArrowRight' ? 1 : -1)));
        tl.foco = lista[j] ? lista[j].id : null;
        tl.hover = null;
        irA(lista[j]);
      } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
        if (!ultimo || ultimo.tipo !== 'crono') return;
        const filas = ultimo.d.nombres.filter((n) => n.tipo === 'ruta');
        const actual = filas.findIndex((n) => n.rutas.includes(tl.rutaActual));
        const sig = filas[Math.min(filas.length - 1, Math.max(0, actual + (ev.key === 'ArrowDown' ? 1 : -1)))];
        if (!sig) return;
        const foco = lista[i] || null;
        tl.rutaActual = sig.rutas.at(-1);
        const nueva = eventosDelRecorrido(h, tl.rutaActual);
        const ref = foco ? foco.ancla : tl.crono.centro;
        const propios = nueva.filter((e) => e.rutas.some((k) => sig.rutas.includes(k)));
        const cerca = (propios.length ? propios : nueva).sort((a, b) => Math.abs(a.ancla - ref) - Math.abs(b.ancla - ref))[0];
        tl.foco = cerca ? cerca.id : null;
        tl.hover = null;
        irA(cerca);
        aviso(`Ruta actual: ${h.rutas.get(tl.rutaActual).nombre}.`);
      } else if (ev.key === 'Enter') {
        if (tl.foco) tl.previa = tl.foco;
      } else if (ev.key === 'f' || ev.key === 'F') {
        preset('todo');
      } else if (ev.key === '+' || ev.key === '=') {
        zoomEn(1.4);
      } else if (ev.key === '-') {
        zoomEn(1 / 1.4);
      } else if (ev.key === 'Escape') {
        if (tl.previa) tl.previa = null;
        else if (tl.medidor) tl.medidor = null;
        else return;
      } else return;
      ev.preventDefault();
      pedirDibujo();
      if (ev.key.startsWith('Arrow')) setTimeout(() => api.render(), 0);
    }

    // Arrastrar mueve; sobre la regla o con Mayús, mide. Un clic sin mover abre o acerca.
    let arrastre = null;
    function alBajar(ev) {
      const caja = ev.target.closest('#lt-lienzo');
      if (!caja || ev.button !== 0 || ev.target.closest('.lt-previa, .lt-tarjeta button')) return;
      const raiz = document.querySelector('.lt');
      if (raiz) raiz.focus({ preventScroll: true });
      const rect = caja.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      const enMini = ultimo && ultimo.tipo === 'crono' && tl.mostrar.minimapa && y >= met.regla && y <= met.regla + met.minimapa;
      const mide = ultimo && ultimo.tipo === 'crono' && (y < met.regla || (ev.shiftKey && !ev.target.closest('[data-lt^="item:"]')));
      arrastre = { x0: ev.clientX, y0: ev.clientY, rect, movido: false, mide, enMini, centro: tl.crono.centro, panY: tl.vista === 'crono' ? tl.crono.panY : tl.flujo.panY, panX: tl.flujo.panX, abs0: mide && ultimo ? ultimo.d.map.deU(ultimo.d.u0 + x) : null, objetivo: ev.target, shift: ev.shiftKey };
      if (enMini) moverMini(x);
      ev.preventDefault();
    }
    function moverMini(x) {
      const mm = ultimo.d.minimapa;
      if (!mm) return;
      const u = x - mm.x0;
      tl.crono.centro = mm.m.deU(u);
      pedirDibujo();
    }
    function alMover(ev) {
      const caja = document.getElementById('lt-lienzo');
      if (arrastre) {
        const dx = ev.clientX - arrastre.x0;
        const dy = ev.clientY - arrastre.y0;
        if (!arrastre.movido && Math.hypot(dx, dy) < 4) return;
        arrastre.movido = true;
        if (arrastre.enMini) {
          moverMini(ev.clientX - arrastre.rect.left);
          return;
        }
        if (arrastre.mide) {
          const x = ev.clientX - arrastre.rect.left;
          tl.medidor = { a: arrastre.abs0, b: ultimo.d.map.deU(ultimo.d.u0 + x) };
          pedirDibujo();
          return;
        }
        if (tl.vista === 'crono') {
          const d = ultimo.d;
          tl.crono.centro = d.map.deU(d.map.aU(arrastre.centro) - dx);
          tl.crono.panY = Math.max(0, arrastre.panY - dy);
        } else {
          tl.flujo.panX = arrastre.panX - dx;
          tl.flujo.panY = arrastre.panY - dy;
        }
        tl.hover = null;
        pedirDibujo();
        return;
      }
      if (!caja) return;
      const rect = caja.getBoundingClientRect();
      const dentro = ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
      const nombre = ev.target.closest('#lt-nombres [data-lt]');
      let nuevo = null;
      if (dentro || nombre) {
        const el = ev.target.closest('[data-lt]');
        const v = el ? el.dataset.lt : '';
        if (v.startsWith('item:')) {
          const evId = el.dataset.ev || (ultimo && ultimo.d.items && (ultimo.d.items.find((it) => it.clave === v.slice(5)) || {}).ev?.id);
          if (evId) nuevo = { tipo: 'item', id: evId };
        } else if (v.startsWith('fitem:')) nuevo = { tipo: 'item', id: el.dataset.ev };
        else if (v.startsWith('ctx:')) nuevo = { tipo: 'ctx', id: v.slice(4) };
        else if (v.startsWith('carril:')) nuevo = { tipo: 'carril', id: v.slice(7) };
        else if (v.startsWith('racimo:')) nuevo = { tipo: 'racimo', id: v.slice(7) };
      }
      const cursor = dentro && ultimo && ultimo.tipo === 'crono' && ev.clientY - rect.top > met.regla ? ev.clientX - rect.left : null;
      const cambia = JSON.stringify(nuevo) !== JSON.stringify(tl.hover);
      if (cambia) tl.hover = nuevo;
      if (cambia || cursor !== tl.cursor) {
        tl.cursor = cursor;
        pedirDibujo();
      }
    }
    function alSoltar(ev) {
      if (!arrastre) return;
      const a = arrastre;
      arrastre = null;
      if (a.movido) {
        if (a.mide) aviso('Medidor: Esc lo quita. Clic en un evento y Mayús + clic en otro miden entre los dos.');
        return;
      }
      const el = a.objetivo.closest('[data-lt]');
      const v = el ? el.dataset.lt : '';
      if (v.startsWith('item:') || v.startsWith('fitem:')) {
        const evId = el.dataset.ev || (ultimo.d.items.find((it) => it.clave === v.slice(5)) || {}).ev?.id;
        if (!evId) return;
        const e = historiaActual().eventos.find((x) => x.id === evId);
        if (a.shift && tl.foco && e && e.ancla !== null) {
          const otro = historiaActual().eventos.find((x) => x.id === tl.foco);
          if (otro && otro.ancla !== null) tl.medidor = { a: otro.ancla, b: e.ancla };
        } else {
          tl.previa = evId;
          tl.foco = evId;
        }
        pedirDibujo();
      } else if (v.startsWith('racimo:')) {
        const rc = ultimo.d.racimos.find((x) => `${x.historia}|${x.id}` === v.slice(7));
        if (rc) {
          const span = Math.max(0.5, rc.hasta - rc.desde);
          encuadrarRango(rc.desde - span * 0.15, rc.hasta + span * 0.15, ultimo.W);
          tl.hover = null;
          pedirDibujo();
        }
      } else if (v.startsWith('borde:')) {
        const [, lado, resto] = v.split(':');
        const [hist, fila] = resto.split('|');
        const k = ultimo.d.contadores.find((x) => x.historia === hist && String(x.fila) === fila);
        const it = k && (lado === 'izq' ? k.sigIzq : k.sigDer);
        if (it) centrarEn(it.abs);
      } else if (v.startsWith('ctx:')) {
        const c = (ctxTodo || []).find((x) => x.id === v.slice(4));
        if (c && c.tipo === 'suceso' && c.hijas && c.hijas.length) {
          if (tl.partesCerradas.has(c.ruta)) tl.partesCerradas.delete(c.ruta);
          else tl.partesCerradas.add(c.ruta);
          pedirDibujo();
        }
      } else if (tl.previa) {
        tl.previa = null;
        pedirDibujo();
      }
    }
    function alRueda(ev) {
      const caja = ev.target.closest('#lt-lienzo');
      if (!caja) return;
      ev.preventDefault();
      const rect = caja.getBoundingClientRect();
      const f = Math.exp(-ev.deltaY * 0.0016);
      zoomEn(f, ev.clientX - rect.left);
    }
    function alSalir(ev) {
      if (!ev.relatedTarget || !ev.relatedTarget.closest || !ev.relatedTarget.closest('.lt')) {
        if (tl.hover || tl.cursor !== null) {
          tl.hover = null;
          tl.cursor = null;
          pedirDibujo();
        }
      }
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('pointerdown', alBajar);
      document.addEventListener('pointermove', alMover);
      document.addEventListener('pointerup', alSoltar);
      document.addEventListener('wheel', alRueda, { passive: false });
      document.addEventListener('keydown', teclado);
      document.addEventListener('mouseout', alSalir);
      window.addEventListener('resize', () => pedirDibujo());
    }

    // Las acciones de los botones (`data-act`), que codice.js suma a su tabla.
    const acciones = {
      'tl-vista': (el) => {
        tl.vista = el.dataset.valor;
        tl.previa = null;
        tl.hover = null;
        api.render();
      },
      'tl-orientacion': (el) => {
        if (el.dataset.valor === 'v') aviso('La vertical (de cada vista) se ve en la parte 3 de la maqueta (#tl-vertical).');
      },
      'tl-preset': (el) => preset(el.dataset.valor),
      'tl-zoom': (el) => zoomEn(Number(el.dataset.valor) > 0 ? 1.5 : 1 / 1.5),
      'tl-ultima': () => {
        const u = ultimaFecha();
        if (u === null) return;
        if (tl.vista === 'crono') {
          centrarEn(u);
          const h = historiaActual();
          const e = h.eventos.find((x) => x.ancla === u);
          if (e) {
            tl.foco = e.id;
            irA(e);
          }
        } else aviso('En el Flujo, la última fecha es la escena marcada con el alfiler en la Cronológica.');
      },
      'tl-pregunta': (el) => {
        tl.preguntas[el.dataset.n] = el.dataset.valor;
        if (el.dataset.n === '1') tl.flujo.anchoCol = null;
        api.render();
      },
      'tl-plegar-pista': (el) => {
        const id = el.dataset.id;
        if (tl.plegadas.has(id)) tl.plegadas.delete(id);
        else tl.plegadas.add(id);
        pedirDibujo();
        setTimeout(() => api.render(), 0);
      },
      'tl-cerrar-previa': () => {
        tl.previa = null;
        pedirDibujo();
      },
      'tl-ir-parrafo': (el) => api.abrirTexto(el.dataset.archivo),
      'tl-abrir-ficha': (el) => api.abrirFicha(el.dataset.ruta),
    };

    // Los cambios de los selectores y casillas de Herramientas (`data-ui` con «tl-»).
    function cambio(el) {
      const que = el.dataset.ui;
      if (!que || !que.startsWith('tl-')) return false;
      if (que === 'tl-historia') {
        if (el.value === 'todas') {
          aviso('«Todas» las historias se ve en la parte 2 de la maqueta (#tl-todas).');
          return true;
        }
        tl.historia = el.value;
        tl.rutaActual = 'principal';
        tl.crono = { pxPorDia: null, centro: null, panY: 0, encuadre: 'manuscrito' };
        tl.flujo = { anchoCol: null, panX: 0, panY: 0 };
        tl.foco = null;
        tl.previa = null;
      } else if (que === 'tl-ruta') tl.rutaActual = el.value;
      else if (que === 'tl-demas') {
        if (el.value === 'ocultar') {
          aviso('«Las demás: ocultar» (la línea recta con muñones) se ve en la parte 2 de la maqueta (#tl-rutas).');
          return true;
        }
        tl.lasDemas = el.value;
      } else if (que === 'tl-eje') {
        if (el.value !== 'principal') {
          aviso('Otro eje (y «Sin ubicar») se ve en la parte 2 de la maqueta (#tl-sin-ubicar).');
          return true;
        }
      } else if (que === 'tl-detalle') tl.detalle = el.value;
      else if (que === 'tl-mostrar') {
        tl.mostrar[el.dataset.clave] = el.checked;
        if (el.dataset.clave === 'cumpleanos' && el.checked) aviso('Los cumpleaños como marcas en la vida (pregunta 4) se ven en la parte 2 (#tl-contexto).');
      }
      api.render();
      return true;
    }

    return { mostrar, html, htmlHerramientas, htmlEstado, htmlBarra, htmlArchivo, dibujar, acciones, cambio, estado: () => tl };
  };
})();
