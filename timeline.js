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
      // Las fichas enlazadas en su texto (`[[X]]`, `[[Carpeta/X|…]]`): «aparecer» también es estar enlazada (§7.6).
      const enlaces = [...String(arch.texto || '').matchAll(/\[\[([^\]|#]+)/g)].map((m) => m[1].split('/').pop().trim());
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
          enlaces,
          // La cabecera tal como está escrita (para «Ver archivo» de Dividir, Unir y Suceso global, 3.10).
          fuente: e,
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
  function aniosConFechas(ix, historias) {
    const anios = new Set();
    for (const h of historias) for (const e of h.eventos) if (e.ancla !== null) anios.add(deAbs(e.ancla, ix.eje).a);
    return [...anios].sort((x, y) => x - y);
  }
  function anuales(ix, historias) {
    const cal = CALS[ix.eje];
    const lista = [];
    for (const a of aniosConFechas(ix, historias)) {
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

  // Los cumpleaños de una vida (pregunta 4): solo en los años con fechas del manuscrito que se ve (§7.6) y dentro de la
  // vida. `edad` es la que cumple ese día.
  function cumpleanos(c, anios, codigo) {
    if (c.desde === null || c.desde === undefined) return [];
    const n = deAbs(c.desde, codigo);
    const out = [];
    for (const a of anios) {
      if (a <= n.a) continue;
      const r = absDe(leerFecha(`${n.d}.${n.m}.${a}`, codigo));
      if (r.abs === null || (c.hasta !== null && c.hasta !== undefined && r.abs > c.hasta)) continue;
      out.push({ abs: r.abs, edad: a - n.a, anio: a });
    }
    return out;
  }

  // ── Rutas que se ven, orden a mano y la línea recta (3.7) ──────────────────────────────────────────────────────

  // Lo que se oculta: las rutas pedidas y las de los niveles ocultos (desde el 2: la Principal no se oculta). Una oculta
  // cuyo tramo hace falta para llegar a una visible sigue (`forzadas`), como hoy.
  function ocultasDe(h, { rutas = [], niveles = [] } = {}) {
    const pedidas = new Set([...rutas].filter((k) => h.rutas.has(k) && k !== 'principal'));
    for (const r of h.rutas.values()) if (r.clave !== 'principal' && niveles.includes(r.nivel)) pedidas.add(r.clave);
    const efectivas = new Set(pedidas);
    const forzadas = new Set();
    for (const r of h.rutas.values()) {
      if (pedidas.has(r.clave) || r.desde === null) continue;
      for (let m = r.madre; m; m = h.rutas.get(m).madre) {
        if (efectivas.has(m)) {
          efectivas.delete(m);
          forzadas.add(m);
        }
      }
    }
    return { pedidas, efectivas, forzadas };
  }

  // El orden a mano (3.7, como hoy): las filas siguen `orden` (claves de ruta); las que no están quedan después, en el
  // orden automático. Las rutas que comparten fila se mueven juntas.
  function ordenarFilas({ fila, n }, orden) {
    if (!orden || !orden.length) return { fila, n };
    const grupos = Array.from({ length: n }, (_, i) => ({ i, rutas: [] }));
    for (const [k, f] of fila) grupos[f].rutas.push(k);
    const rango = (g) => {
      const xs = g.rutas.map((k) => orden.indexOf(k)).filter((x) => x >= 0);
      return xs.length ? Math.min(...xs) : 1000 + g.i;
    };
    const nuevo = new Map([...grupos].sort((a, b) => rango(a) - rango(b)).map((g, j) => [g.i, j]));
    return { fila: new Map([...fila].map(([k, f]) => [k, nuevo.get(f)])), n };
  }

  // Una fila arriba o abajo (↑ ↓ en Rutas, arrastrar en la columna): devuelve el orden nuevo, con la primera ruta de cada
  // fila. `de` y `a` son filas.
  function moverFila({ fila, n }, de, a) {
    const primeras = Array.from({ length: n }, () => null);
    for (const [k, f] of fila) if (primeras[f] === null) primeras[f] = k;
    const lista = primeras.filter((k) => k !== null);
    const destino = Math.max(0, Math.min(lista.length - 1, a));
    const [k] = lista.splice(de, 1);
    lista.splice(destino, 0, k);
    return lista;
  }

  // «Las demás: ocultar» (3.7): el recorrido de la ruta actual en una sola línea, con el color de cada tramo, y en cada
  // decisión del camino las opciones que no se tomaron, como muñones (un clic cambia la ruta actual).
  function lineaRecta(h, k) {
    const tramos = recorrido(h, k);
    const eventos = eventosDelRecorrido(h, k);
    const enCamino = new Set(tramos.map((t) => t.ruta));
    const munones = [];
    for (const ev of eventos) {
      if (!ev.decision || !ev.decision.length) continue;
      for (const op of ev.decision) if (!enCamino.has(op)) munones.push({ ev, ruta: op, nombre: h.rutas.get(op).nombre });
    }
    const camino = [];
    for (const t of tramos) if (camino.at(-1) !== t.ruta) camino.push(t.ruta);
    // La ruta de cada evento en el camino: la del tramo que lo contiene (un global, la del tramo de ese día).
    const rutaEn = (ev) => {
      const t = tramos.find((x) => (ev.global || ev.rutas.includes(x.ruta)) && ev.ancla >= x.desde - 1e-9 && ev.ancla <= x.hasta + 1e-9);
      return t ? t.ruta : ev.rutas[0] || k;
    };
    return { tramos, eventos, munones, camino, rutaEn };
  }

  // ── Resaltar fichas y «Sin ubicar» (3.12, 3.8) ──────────────────────────────────────────────────────────────────

  // Aparecer en un evento (§7.6): estar entre sus presentes, ser su lugar o estar enlazada en su texto.
  const apareceEn = (ev, nombre) => ev.presentes.includes(nombre) || ev.lugar === nombre || (ev.enlaces || []).includes(nombre);

  function resaltar(historias, fichas) {
    const ids = new Set();
    for (const h of historias) for (const ev of h.eventos) if (fichas.some((f) => apareceEn(ev, f))) ids.add(ev.id);
    return ids;
  }

  // Las fichas que aparecen en algún evento de lo que se ve, con en cuántos (las que ofrece el buscador de Resaltar).
  function fichasQueAparecen(proyecto, historias) {
    const cuenta = new Map();
    const nombres = new Set(Object.keys(proyecto.fichas).filter((r) => !proyecto.fichas[r].cab.id && !r.startsWith('Worldbuilding/Rutas/')).map((r) => M.nombreDe(r)));
    for (const h of historias) {
      for (const ev of h.eventos) {
        const aqui = new Set([...ev.presentes, ev.lugar, ...(ev.enlaces || [])].filter((x) => x && nombres.has(x)));
        for (const x of aqui) cuenta.set(x, (cuenta.get(x) || 0) + 1);
      }
    }
    return [...cuenta.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es', { numeric: true })).map(([nombre, n]) => ({ nombre, n }));
  }

  // «Sin ubicar» (✅ §7.6): lo que tiene fecha pero no se puede poner en el eje, con su motivo, su acción y el color de
  // su ruta.
  function sinUbicarDe(ix, nombresHistorias) {
    const eje = CALS[ix.eje];
    return ix.sinUbicar
      .filter((s) => !nombresHistorias || nombresHistorias.includes(s.elemento.historia))
      .map((s) => {
        const ev = s.elemento;
        const h = ix.historias.find((x) => x.nombre === ev.historia);
        const r = h && !ev.global ? h.rutas.get(ev.rutas[0]) : null;
        const cal = CALS[s.cal];
        const motivo = {
          'sin-vinculo': `${cal ? cal.nombre : s.cal} no tiene vínculo con ${eje.nombre}, el calendario del eje`,
          calendario: `El calendario «${s.cal}» no existe`,
          'sin-anio': 'La fecha no tiene año',
          mes: 'Ese mes no existe en su calendario',
          invalida: 'La fecha no se entiende',
        }[s.motivo] || s.motivo;
        const accion = s.motivo === 'sin-vinculo' && cal ? { tipo: 'eje', valor: cal.codigo, texto: `Ver con el eje de ${cal.nombre}` } : { tipo: 'parrafo', valor: ev.archivo, texto: 'Ir al párrafo' };
        return { ev, historia: ev.historia, nombre: ev.nombre, fecha: s.elemento.fechas[0] ? s.elemento.fechas[0].texto : '', motivo, accion, color: ev.global ? 'var(--color-lt-global)' : r ? r.color : 'var(--color-route-main)', ruta: r ? r.nombre : 'Suceso global' };
      });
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
    pistaFina: 14,
    zonaMax: 0.3,
    anchoNombres: 168,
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
    // Con «Todas», una historia de un calendario sin vínculo con el eje no desaparece: queda con su aviso (3.8).
    const historias = est.historia === 'todas' ? ix.historias.filter((h) => h.eventos.some((e) => e.ancla !== null || e.fechas.length)) : ix.historias.filter((h) => h.nombre === est.historia);
    const pistasPropias = P[2] !== 'b';
    const ctxItems = contextoVisible(proyecto, ix, historias, est);
    const anuTodos = mostrar.calendario === false ? [] : anuales(ix, historias);
    // 1. La escala, con los días que tienen algo.
    const dias = [];
    for (const h of historias) {
      for (const e of h.eventos) if (e.ancla !== null) dias.push(e.ancla, ...e.paradas);
      for (const s of h.sueltas) if (s.ancla !== null) dias.push(s.ancla);
    }
    // Los anuales no cuentan: se repiten cada año y no harían nunca un corte (se dibujan donde ya hay algo).
    for (const c of ctxItems) {
      dias.push(c.desde);
      if (c.hasta !== null && c.hasta !== undefined) dias.push(c.hasta);
    }
    const trs = tramos(dias, { cortar: mostrar.tiempoMuerto !== false });
    // Un anual que cae en tiempo muerto no se dibuja (se apilaría en el corte).
    const anu = anuTodos.filter((c) => trs.some((t) => c.desde >= t.desde && c.desde <= t.hasta));
    const map = mapeo(trs, est.pxPorDia, met.anchoCorte);
    const u0 = map.aU(est.centro) - est.ancho / 2;
    const X = (abs) => map.aU(abs) - u0;
    const ventana = [0, est.ancho];
    const absVentana = [map.deU(u0), map.deU(u0 + est.ancho)];
    const destacados = new Set(est.destacados || []);
    const plegadasH = est.historiasPlegadas || new Set();
    // 2. Filas e ítems de cada historia. Cada bloque tiene su modo: 'normal'; 'recta' («Las demás: ocultar», 3.7);
    // 'plegada' (un carril resumen con sus ◆ ▼ ■, 3.8); 'aviso' (sin nada que se ubique en el eje: sin vínculo, 3.8).
    const bloques = historias.map((h) => {
      const ubicables = h.eventos.some((e) => e.ancla !== null);
      const modo = !ubicables ? 'aviso' : plegadasH.has(h.nombre) ? 'plegada' : est.lasDemas === 'ocultar' ? 'recta' : 'normal';
      const ocu = ocultasDe(h, { rutas: [...(est.ocultas || [])], niveles: est.nivelesOcultos || [] });
      const actualK = est.rutaActual && h.rutas.has(est.rutaActual) ? est.rutaActual : 'principal';
      let fila;
      let n;
      let recta = null;
      if (modo === 'normal') ({ fila, n } = ordenarFilas(filasCrono(h, P[3] === 'b' ? 'medio' : 'arriba', ocu.efectivas), (est.orden || {})[h.nombre]));
      else if (modo === 'recta') {
        recta = lineaRecta(h, actualK);
        fila = new Map(recta.camino.map((k) => [k, 0]));
        n = 1;
      } else if (modo === 'plegada') {
        fila = new Map([...h.rutas.values()].filter((r) => r.desde !== null).map((r) => [r.clave, 0]));
        n = 1;
      } else {
        fila = new Map();
        n = 1;
      }
      const filas = Array.from({ length: n }, (_, i) => ({ i, rutas: [], items: [], extraAbajo: 0 }));
      for (const [k, f] of fila) filas[f].rutas.push(k);
      const tramosActual = recorrido(h, actualK);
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
      // Los muñones (3.7): en la línea recta, las opciones que no se tomaron; en el modo normal, una ruta oculta deja el
      // suyo en su separación, con «(oculta)». Van debajo de la línea, apilados si salen del mismo punto.
      const munones = [];
      if (modo === 'normal') {
        for (const k of ocu.pedidas) {
          const r = h.rutas.get(k);
          if (!ocu.efectivas.has(k) || !r.nace || r.nace.ancla === null || !fila.has(r.madre)) continue;
          munones.push({ ev: r.nace, ruta: k, nombre: `${r.nombre} (oculta)`, color: r.color, tipo: 'oculta', fila: fila.get(r.madre) });
        }
      } else if (modo === 'recta') {
        for (const m of recta.munones) munones.push({ ...m, color: h.rutas.get(m.ruta).color, nombre: `› ${m.nombre}`, tipo: 'opcion', fila: 0 });
      }
      const pila = new Map();
      for (const m of munones) {
        const clave = `${m.fila}:${m.ev.id}`;
        m.nivelPila = pila.get(clave) || 0;
        pila.set(clave, m.nivelPila + 1);
        filas[m.fila].extraAbajo = Math.max(filas[m.fila].extraAbajo, (m.nivelPila + 1) * met.filaRotulo + 4);
      }
      if (modo === 'normal') {
        for (const ev of h.eventos) {
          if (ev.ancla === null) continue;
          if (ev.global) {
            for (const [k, f] of fila) if (existe(h.rutas.get(k), ev.ancla)) sumar(f, nuevoItem(ev, k, f, 'global'));
            continue;
          }
          for (const k of ev.rutas) if (fila.has(k)) sumar(fila.get(k), nuevoItem(ev, k, fila.get(k), formaDe(ev, h, k)));
        }
      } else if (modo === 'recta') {
        for (const ev of recta.eventos) {
          const k = recta.rutaEn(ev);
          sumar(0, nuevoItem(ev, k, 0, ev.global ? 'global' : formaDe(ev, h, k)));
        }
      } else if (modo === 'plegada') {
        for (const ev of h.eventos) {
          if (ev.ancla === null) continue;
          const forma = ev.global ? 'global' : ev.decision && ev.decision.length ? 'decision' : ev.union && ev.union.length ? 'union' : h.finales.includes(ev) ? 'final' : null;
          if (forma) sumar(0, nuevoItem(ev, ev.rutas[0] || 'principal', 0, forma));
        }
      }
      if (modo === 'normal' || modo === 'recta') {
        for (const s of h.sueltas) {
          if (s.ancla === null) continue;
          for (const k of s.rutas) {
            if (!fila.has(k) || (recta && !enRecorrido(recta.tramos, k, s.ancla))) continue;
            sumar(fila.get(k), { ...nuevoItem(s, k, fila.get(k), 'normal'), prioridad: PRIORIDAD.suelta, suelta: true, radio: met.nodo * 0.3 });
          }
        }
      }
      // Sin vínculo con el eje: lo dice en vez de desaparecer (principio 7).
      const sinVinculo = modo === 'aviso' ? (h.eventos.flatMap((e) => e.fechas).find((f) => f.motivo === 'sin-vinculo') || null) : null;
      return { h, modo, fila, filas, tramosActual, recta, munones, ocu, sinVinculo };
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
        // Un global lleva su ✦ en cada carril, pero su nombre va una vez, en la cabecera de la historia (3.7).
        const conRotulo = fl.items.filter((it) => it.forma !== 'global');
        for (const it of fl.items) if (it.forma === 'global') it.rotulo = null;
        if (nivel === 'estructura') {
          const conNombre = conRotulo.filter((it) => it.estructural || it.destacado);
          usadas = colocarRotulos(conNombre, 1, met);
        } else if (nivel === 'titulos') {
          usadas = colocarRotulos(conRotulo, met.filasTitulos, met);
        } else if (nivel === 'tarjetas') {
          usadas = colocarRotulos(conRotulo, met.filasTarjetas, met, { recortar: false, ancho: () => met.tarjetaAncho });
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
        fl.alto = met.carril + area + (area ? met.gapRotulo : 0) + fl.extraAbajo;
      }
    }
    // 5. Alto de las pistas de contexto y de cada historia; y de ahí la y de todo.
    const altoArriba = met.regla + (mostrar.minimapa === false ? 0 : met.minimapa);
    const zona = pistasPropias ? disponerPistas(ctxItems, anu, est, met, X, ix, historias, est.ancho, absVentana) : { vigente: [], pistas: [], vacias: [], erasFondo: [] };
    const pistas = zona.pistas;
    // La zona: «Vigente» fija arriba y debajo las pistas, con un alto máximo (30 % del lienzo, o lo que arrastró la persona)
    // y su propio desplazamiento si no caben (3.6).
    const altoVigente = zona.vigente.length ? met.pistaFila + 4 : 0;
    const altoVacias = zona.vacias.length ? met.pistaFila : 0;
    let contenidoPistas = 0;
    pistas.forEach((p, i) => {
      p.idx = i;
      p.yRel = contenidoPistas;
      contenidoPistas += p.alto;
    });
    const yRelVacias = contenidoPistas;
    contenidoPistas += altoVacias;
    const tope = Math.max(altoVigente + met.pistaFila + 4, Math.min(est.altoZona || Math.round(est.alto * met.zonaMax), Math.round(est.alto * 0.6)));
    const altoVis = Math.min(contenidoPistas, tope - altoVigente);
    const panPistas = Math.max(0, Math.min(est.panPistas || 0, contenidoPistas - altoVis));
    const altoPistas = altoVigente + altoVis;
    // «Pistas abajo» (3.11): la zona va al pie del lienzo y los carriles empiezan bajo la regla.
    const abajo = Boolean(est.pistasAbajo) && altoPistas > 0;
    const yZona = abajo ? Math.max(altoArriba + 60, est.alto - altoPistas) : altoArriba;
    const yPistas = yZona + altoVigente;
    for (const p of pistas) p.y = yPistas + p.yRel - panPistas;
    const yVacias = yPistas + yRelVacias - panPistas;
    const y = yPistas + altoVis;
    const yCarriles = abajo ? altoArriba : y + (altoPistas ? 6 : 0);
    const yFinCarriles = abajo ? yZona - 6 : est.alto;
    let yc = 0;
    for (const b of bloques) {
      b.yCabecera = yc;
      yc += met.cabecera;
      for (const fl of b.filas) {
        fl.y = yc;
        fl.yLinea = yc + fl.alto - met.carril / 2 - fl.extraAbajo;
        yc += fl.alto;
      }
      b.yFin = yc;
      yc += 10;
    }
    const altoCarriles = yc;
    const panY = Math.max(0, Math.min(est.panY || 0, Math.max(0, altoCarriles - (yFinCarriles - yCarriles) + 40)));
    const Y = (yy) => yCarriles + yy - panY;
    // 6. Líneas de cada ruta, troncos y codos, esperas, globales y compartidas.
    const lineas = [];
    const codos = [];
    const globales = [];
    const compartidas = [];
    const cabeceras = [];
    const contadores = [];
    const munones = [];
    const avisos = [];
    const lineasDe = est.lineas || {};
    const trazoDe = (r) => (lineasDe.rutas || {})[r.clave] || (lineasDe.niveles || {})[r.nivel] || 'solida';
    for (const b of bloques) {
      const { h, fila, filas } = b;
      const yDe = (k) => Y(filas[fila.get(k)].yLinea);
      if (b.modo === 'recta') {
        // Un tramo por ruta del camino, del color de cada una, entre el primer y el último evento del recorrido.
        const xs = b.recta.eventos.flatMap((e) => [e.ancla, ...e.paradas]);
        const a = Math.min(...xs);
        const z = Math.max(...xs);
        for (const t of b.recta.tramos) {
          const a0 = Math.max(t.desde, a);
          const a1 = Math.min(t.hasta, z);
          if (a1 < a0) continue;
          const r = h.rutas.get(t.ruta);
          lineas.push({ ruta: r.clave, historia: h.nombre, color: r.color, nivel: 1, y: yDe(t.ruta), x0: X(a0), x1: X(a1), a0, a1, espera: false, actual: true, atenuada: false, propuesta: r.estado === 'proposal', sinEventos: false, trazo: trazoDe(r) });
        }
      } else if (b.modo === 'plegada') {
        const xs = h.eventos.filter((e) => e.ancla !== null).flatMap((e) => [e.ancla, ...e.paradas]);
        const a0 = Math.min(...xs);
        const a1 = Math.max(...xs);
        lineas.push({ ruta: 'principal', historia: h.nombre, color: h.rutas.get('principal').color, nivel: 1, y: Y(filas[0].yLinea), x0: X(a0), x1: X(a1), a0, a1, espera: false, actual: false, atenuada: false, resumen: true, trazo: 'solida' });
      } else if (b.modo === 'aviso') {
        const cal = b.sinVinculo ? CALS[b.sinVinculo.cal] : null;
        avisos.push({ historia: h.nombre, y: Y(filas[0].yLinea), cal: cal ? cal.codigo : null, texto: cal ? `Sin vínculo con ${CALS[ix.eje].nombre}: sus fechas son de ${cal.nombre}.` : 'Nada de esta historia se puede ubicar en el eje.', accion: cal ? `Ver con su eje (${cal.nombre})` : null });
      }
      for (const m of b.munones) munones.push({ ...m, historia: h.nombre, x: X(m.ev.ancla), y: Y(filas[m.fila].yLinea) });
      for (const r of h.rutas.values()) {
        if (b.modo !== 'normal') break;
        if (!fila.has(r.clave) || r.desde === null) continue;
        const yL = yDe(r.clave);
        const comparteFila = r.madre && fila.get(r.madre) === fila.get(r.clave);
        const tramosR = b.tramosActual.filter((t) => t.ruta === r.clave);
        const esActual = (a0, a1) => tramosR.some((t) => t.desde < a1 - 1e-6 && t.hasta > a0 + 1e-6) || (a0 === a1 && tramosR.length > 0);
        const atenuar = est.lasDemas === 'atenuar' && !tramosR.length;
        const base = { ruta: r.clave, historia: h.nombre, color: r.color, nivel: r.nivel, y: yL, propuesta: r.estado === 'proposal', sinEventos: r.eventos.length === 0, trazo: trazoDe(r) };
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
    for (const p of pistas) nombres.push({ tipo: 'pista', id: p.id, texto: p.nombre, cuenta: p.cuenta, plegada: p.plegada, y: p.y, alto: p.alto, idx: p.idx, fijo: true });
    for (const b of bloques) {
      nombres.push({ tipo: 'historia', texto: b.h.nombre, y: Y(b.yCabecera), alto: met.cabecera, plegada: b.modo === 'plegada', todas: est.historia === 'todas' });
      if (b.modo === 'plegada' || b.modo === 'aviso') {
        const fl = b.filas[0];
        const nR = [...b.h.rutas.values()].filter((r) => r.clave !== 'principal' && r.desde !== null).length;
        const texto = b.modo === 'plegada' ? `Plegada · ${nR} ${nR === 1 ? 'ruta' : 'rutas'} · ${b.h.finales.length} ${b.h.finales.length === 1 ? 'final' : 'finales'}` : 'Sin vínculo con el eje';
        nombres.push({ tipo: 'ruta', historia: b.h.nombre, fila: 0, rutas: b.modo === 'plegada' ? ['principal'] : [], texto, completo: texto, color: 'var(--color-route-main)', colores: b.modo === 'plegada' ? ['var(--color-route-main)'] : [], sangria: 0, nivel: 1, sinEventos: false, propuesta: false, resumen: true, y: Y(fl.y), alto: fl.alto, yLinea: Y(fl.yLinea) });
        continue;
      }
      for (const fl of b.filas) {
        const rutas = fl.rutas.map((k) => b.h.rutas.get(k));
        if (!rutas.length) continue;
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
          recta: b.modo === 'recta',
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
      yZona,
      yFinCarriles,
      abajo,
      altoPistas,
      altoCarriles,
      panY,
      pistas,
      vigente: zona.vigente,
      vacias: zona.vacias,
      erasFondo: zona.erasFondo,
      altoVigente,
      yPistas,
      altoVis,
      yVacias,
      contenidoPistas,
      panPistas,
      bloques: bloques.map((b) => ({ historia: b.h.nombre, modo: b.modo, n: b.filas.length, fila: b.fila, forzadas: b.ocu.forzadas, filas: b.filas.map((f) => ({ i: f.i, y: Y(f.y), alto: f.alto, yLinea: Y(f.yLinea), rutas: f.rutas, filasUsadas: f.filasUsadas })) })),
      munones,
      avisos,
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

  // Las pistas (3.6, rediseño de la 4d.4): una pista dibuja solo lo que empieza, termina o pasa dentro de la vista; lo que
  // la cubre entera va a «Vigente» (una fila de etiquetas) y una pista sin nada a la vista no ocupa fila (`vacias`).
  // Plegada = franja fina. Cada cosa va en la primera fila libre contando su nombre, así nada se pisa.
  function disponerPistas(ctxItems, anu, est, met, X, ix, historias, W, absVentana) {
    const plegadas = est.plegadas || new Set();
    const cerradas = est.partesCerradas || new Set();
    const mostrar = est.mostrar || {};
    const cal = CALS[ix.eje];
    const out = [];
    const vacias = [];
    const vigente = [];
    const dentro = (e) => (e.x1 === null ? e.x0 >= -4 && e.x0 <= W + 4 : e.x1 >= 0 && e.x0 <= W);
    const cubre = (e) => e.x1 !== null && e.x0 <= 0 && e.x1 >= W;
    const anchoNombre = (e) => met.medir(e.nombre, 'chico');
    // El lugar que ocupa en su fila: la barra (recortada a la vista) o el nodo, y siempre su nombre.
    const lugar = (e) => {
      if (e.x1 === null) return [e.x0 - 6, e.x0 + 9 + anchoNombre(e) + 8];
      const a = Math.max(e.x0, 0);
      return [a, Math.max(Math.min(e.x1, W), a + anchoNombre(e) + 12)];
    };
    const empacar = (els) => {
      const fin = [];
      for (const e of els.sort((a, b) => lugar(a)[0] - lugar(b)[0])) {
        const [a, b] = lugar(e);
        let f = fin.findIndex((v) => v + 6 <= a);
        if (f < 0) {
          fin.push(-Infinity);
          f = fin.length - 1;
        }
        fin[f] = b;
        e.fila = f;
      }
      return Math.max(1, fin.length);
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
      out.push({ id, nombre, elementos: els, filas: plegada ? 1 : filas, alto: plegada ? met.pistaFina : filas * met.pistaFila + 4, plegada, cuenta: els.length, ...extra });
    };
    const ctxDe = (tipo) => ctxItems.filter((c) => c.tipo === tipo).map((c) => el(c));
    const mitad = (absVentana[0] + absVentana[1]) / 2;
    const edad = (c) => Math.max(0, Math.floor((mitad - c.desde) / cal.diasAnio));

    let erasFondo = [];
    if (mostrar.eras !== false) {
      const todas = ctxDe('era');
      erasFondo = todas;
      const vig = todas.filter(cubre);
      const ver = todas.filter((e) => dentro(e) && !cubre(e));
      for (const e of vig) vigente.push({ id: e.id, tipo: 'era', texto: e.nombre, c: e.c, sep: ' · ' });
      if (ver.length) pista('eras', 'Eras', ver, 1);
      else if (todas.length && !vig.length) vacias.push('Eras');
    }
    if (mostrar.sucesos !== false) {
      const todos = ctxDe('suceso');
      const vig = todos.filter(cubre).sort((a, b) => a.c.nivel - b.c.nivel || a.c.desde - b.c.desde);
      const sucesos = todos.filter((e) => dentro(e) && !cubre(e)).map((e) => e.c);
      for (const e of vig) vigente.push({ id: e.id, tipo: 'suceso', texto: e.nombre, c: e.c, sep: e.c.madre && vig.some((m) => m.c.ruta === e.c.madre) ? ' › ' : ' · ' });
      // Cada nivel de partes va en las filas de debajo de sus madres; las hermanas comparten fila si no se pisan.
      const visibles = new Set(sucesos.map((s) => s.ruta));
      const els = [];
      let fila = 0;
      const bajar = (lista, nivel) => {
        const finFilas = [];
        const puestas = [];
        for (const s of [...lista].sort((a, b) => a.desde - b.desde)) {
          const hijas = sucesos.filter((x) => x.madre === s.ruta);
          const e = el(s, { nivel, hijas: hijas.length, abierta: !cerradas.has(s.ruta), madre: s.madre });
          const [a, b] = lugar(e);
          let f = finFilas.findIndex((v) => v + 8 <= a);
          if (f < 0) {
            finFilas.push(-Infinity);
            f = finFilas.length - 1;
          }
          finFilas[f] = b;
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
      else if (todos.length && !vig.length) vacias.push('Sucesos');
    }
    // Cumpleaños (pregunta 4): «a», marcas chicas sobre la vida; «b», como hoy, un elemento por año en el Calendario.
    const conCumples = mostrar.cumpleanos === true;
    const marcas = (est.preguntas || {})[4] !== 'b';
    const anios = conCumples ? aniosConFechas(ix, historias) : [];
    const vidas = ctxItems.filter((c) => c.tipo === 'vida').sort((a, b) => a.desde - b.desde);
    if (mostrar.vidas !== false) {
      const todas = vidas.map((c) => el(c, { cumples: conCumples && marcas ? cumpleanos(c, anios, ix.eje).map((b) => ({ ...b, x: X(b.abs) })) : [] }));
      // Una vida con un cumpleaños dentro de la vista se dibuja aunque la cubra entera: ahí van sus marcas.
      const conMarcas = (e) => e.cumples.some((b) => b.x >= 0 && b.x <= W);
      const vig = todas.filter((e) => cubre(e) && !conMarcas(e));
      const ver = todas.filter((e) => dentro(e) && !vig.includes(e));
      if (vig.length === 1) vigente.push({ id: vig[0].id, tipo: 'vida', texto: `${vig[0].nombre} (vida)`, c: vig[0].c, sep: ' · ', titulo: `${vig[0].nombre} · ${edad(vig[0].c)} años a la mitad de la vista` });
      else if (vig.length) vigente.push({ id: 'vidas', tipo: 'vidas', texto: `${vig.length} vidas`, ids: vig.map((e) => e.id), sep: ' · ', titulo: vig.map((e) => `${e.nombre} · ${edad(e.c)} años`).join('\n') });
      if (ver.length) pista('vidas', 'Vidas', ver, empacar(ver));
      else if (todas.length && !vig.length) vacias.push('Vidas');
    }
    if (mostrar.otras !== false) {
      const todas = ctxDe('otra');
      const vig = todas.filter(cubre);
      const ver = todas.filter((e) => dentro(e) && !cubre(e));
      for (const e of vig) vigente.push({ id: e.id, tipo: 'otra', texto: e.nombre, c: e.c, sep: ' · ' });
      if (ver.length) pista('otras', 'Otras fechas', ver, empacar(ver));
      else if (todas.length && !vig.length) vacias.push('Otras fechas');
    }
    if (mostrar.calendario !== false) {
      const todos = anu.map((c) => el(c));
      if (conCumples && !marcas) {
        for (const c of vidas) {
          for (const b of cumpleanos(c, anios, ix.eje)) todos.push(el({ id: `cumple:${c.ruta}:${b.anio}`, tipo: 'cumple', nombre: `Cumpleaños de ${c.nombre} (${b.edad})`, desde: b.abs, hasta: null, clase: 'birthday', estado: '', ruta: c.ruta }));
        }
      }
      const ver = todos.filter(dentro);
      // Las estaciones tiñen la pista; la que cubre toda la vista va a «Vigente».
      const ests = estaciones(absVentana[0], absVentana[1], ix.eje).map((e) => ({ nombre: e.nombre, color: e.color, x0: X(e.desde), x1: X(e.hasta) }));
      const estVig = ests.filter((e) => e.x0 <= 0 && e.x1 >= W);
      const estVer = ests.filter((e) => !estVig.includes(e) && e.x1 > 0 && e.x0 < W);
      for (const e of estVig) vigente.push({ id: `estacion:${e.nombre}`, tipo: 'estacion', texto: e.nombre.toLowerCase(), sep: ' · ', color: e.color });
      const a = historias.length ? ix.eje : 'principal';
      if (ver.length || estVer.length) pista('calendario', 'Calendario', ver, conCumples && !marcas ? empacar(ver) : 1, { calendario: a, estaciones: estVer, cuenta: ver.length + estVer.length });
      else if (!estVig.length) vacias.push('Calendario');
    }
    return { vigente, pistas: out, vacias, erasFondo };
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
    const nivel0 = est.detalle && est.detalle !== 'auto' ? est.detalle : anchoCol >= met.tarjetaAncho + 18 ? 'tarjetas' : anchoCol >= 84 ? 'titulos' : anchoCol >= 26 ? 'estructura' : 'panorama';
    const nivel = est.detalleMax && NIVELES.indexOf(nivel0) > NIVELES.indexOf(est.detalleMax) ? est.detalleMax : nivel0;
    // En Títulos, la fila deja lugar arriba para el nombre del capítulo (una pestaña sobre su grupo).
    const altoFila = { panorama: 18, estructura: 30, titulos: 84, tarjetas: met.tarjetaAlto + 28 }[nivel];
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

  // ── Diseños (BRIEF-TIMELINE 3.11, 4.3): lo que lleva un diseño, los de fábrica y cómo se leen los de hoy ──────────
  // Un diseño es la vista, la orientación, el detalle máximo y el estilo. Las claves son las del archivo (4.3, en inglés).

  const CAMPOS_TARJETA = ['image', 'date', 'place', 'present', 'firstLine', 'file', 'number'];
  const NODOS = ['dot', 'circle', 'numbered', 'diamond'];
  const COLOR_SEGUN = ['route', 'character', 'folder', 'one'];
  const CLAVES_DISENO = ['view', 'mode', 'detail', 'node', 'card', 'colorBy', 'tracks', 'eraBackground', 'connector', 'density'];
  const DISENO_BASE = { view: 'chrono', mode: 'horizontal', detail: 'cards', node: 'circle', card: ['image', 'date', 'place', 'present'], colorBy: 'route', tracks: 'top', eraBackground: true, connector: 'solid', density: 'comfortable' };
  // Los de fábrica (🔧, nombres provisorios; pregunta 5). `soloEras` y `lasDemas` son de la fábrica, no del archivo.
  const DISENOS_FABRICA = {
    metro: { id: 'metro', nombre: 'Metro', ...DISENO_BASE },
    flow: { id: 'flow', nombre: 'Flujo', ...DISENO_BASE, view: 'flow' },
    infographic: { id: 'infographic', nombre: 'Infografía', ...DISENO_BASE, view: 'flow', mode: 'vertical', node: 'numbered', card: ['image', 'date', 'place', 'present', 'firstLine', 'number'], lasDemas: 'hide' },
    compact: { id: 'compact', nombre: 'Compacta', ...DISENO_BASE, detail: 'titles', node: 'dot', card: ['date'], density: 'compact', soloEras: true },
  };

  // Un diseño con todos sus campos (lo que falta, de Metro).
  function disenoNormal(d = {}) {
    const out = { ...DISENO_BASE, card: [...DISENO_BASE.card] };
    for (const k of CLAVES_DISENO) if (d[k] !== undefined) out[k] = Array.isArray(d[k]) ? [...d[k]] : d[k];
    out.card = CAMPOS_TARJETA.filter((c) => out.card.includes(c));
    return out;
  }

  // Lo que se lee de un diseño tal como está en disco. Con `view` es de los nuevos; si no, es de hoy (Bandas, Clásica, Compacta,
  // Infografía y los propios con `layout`, `spacing`, `card`…): se lee aproximado y en disco queda como está (regla 6).
  function disenoDeHoy(raw) {
    const r = raw || {};
    if (r.view) return { diseno: disenoNormal(r), hoy: false, nota: '' };
    const d = disenoNormal({});
    const notas = [];
    const sufijo = (x) => String(x || '').toLowerCase();
    const layout = sufijo(r.layout);
    if (layout === 'bands') {
      d.tracks = 'bottom';
      notas.push('Bandas se lee como Metro con las pistas abajo');
    } else if (layout === 'classic') {
      d.card = [...d.card, 'file'];
      notas.push('Clásica se lee como Metro con «archivo» encendido en la tarjeta');
    } else if (layout === 'compact') {
      Object.assign(d, DISENOS_FABRICA.compact, { id: undefined, nombre: undefined, soloEras: undefined });
      notas.push('Compacta se lee como la Compacta nueva');
    } else if (layout === 'infographic') {
      Object.assign(d, DISENOS_FABRICA.infographic, { id: undefined, nombre: undefined, lasDemas: undefined });
      notas.push('Infografía se lee como la Infografía nueva');
    }
    if (sufijo(r.spacing) === 'uniform') {
      d.view = 'flow';
      notas.push('spacing: uniform es el Flujo');
    }
    if (sufijo(r.card) === 'double-chip' && !d.card.includes('file')) {
      d.card = [...d.card, 'file'];
      notas.push('el chip doble es «archivo» encendido');
    }
    d.card = CAMPOS_TARJETA.filter((c) => d.card.includes(c));
    return { diseno: disenoNormal(d), hoy: true, nota: notas.join('; ') };
  }

  // Cómo queda un diseño en `settings.json › timeline › designs` (orden de claves estable). Lo de hoy que el diseño ya traía
  // se conserva primero y sin tocar (nunca se borra un campo desconocido); los campos nuevos se escriben al lado.
  function disenoAArchivo(d, rawPrevio = null) {
    const out = {};
    if (rawPrevio) for (const k of Object.keys(rawPrevio)) if (!CLAVES_DISENO.includes(k)) out[k] = rawPrevio[k];
    for (const k of CLAVES_DISENO) out[k] = d[k];
    return out;
  }

  const hashTexto = (t) => [...String(t)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  // «Color según» (3.11, 🔧 aprobado: ruta, personaje, carpeta o uno solo; tipo de evento y clase no, los datos no los traen):
  // devuelve el número de color de fábrica (1 a 8), o null si el nodo lleva el color de su ruta.
  function colorSegun(ev, modo) {
    if (modo === 'route' || !modo) return null;
    if (modo === 'one') return 0;
    if (modo === 'character') return ev.presentes && ev.presentes.length ? (hashTexto(ev.presentes[0]) % 8) + 1 : 0;
    if (modo === 'folder') {
      const partes = String(ev.archivo || '').replace(/^Manuscrito\//, '').split('/');
      return (hashTexto(partes.length > 1 ? partes[partes.length - 2] : partes[0]) % 8) + 1;
    }
    return null;
  }

  // La numeración de los nodos numerados: el orden cronológico de lo que se ve (✅ P(b)); la misma escena, el mismo número.
  function numerar(items) {
    const orden = [];
    for (const it of [...items].filter((x) => x.abs !== null && x.abs !== undefined).sort((a, b) => a.abs - b.abs)) if (!orden.includes(it.ev.id)) orden.push(it.ev.id);
    return new Map(orden.map((id, i) => [id, i + 1]));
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
    aniosConFechas,
    estaciones,
    cumpleanos,
    ocultasDe,
    ordenarFilas,
    moverFila,
    lineaRecta,
    apareceEn,
    resaltar,
    fichasQueAparecen,
    sinUbicarDe,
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
    CAMPOS_TARJETA,
    NODOS,
    COLOR_SEGUN,
    CLAVES_DISENO,
    DISENO_BASE,
    DISENOS_FABRICA,
    disenoNormal,
    disenoDeHoy,
    disenoAArchivo,
    colorSegun,
    numerar,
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
      4: { texto: 'Pregunta 4: ¿cumpleaños apagados y como marcas en la vida, o un elemento por año, como hoy?', a: 'Marcas', b: 'Por año' },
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
        // Orientación de cada vista (3.3 Vertical): 'h' o 'v'; en vertical, lo que se desplaza a los lados (los carriles).
        orientacion: 'h',
        vert: { panX: 0 },
        // Diseños (3.11): el elegido ('metro', 'flow', 'infographic', 'compact' o 'own:<nombre>'), los propios tal como están
        // en disco (`raw`: uno es de hoy, «Bandas»), la ventana «Duplicar y ajustar…» abierta, el que se renombra y la columna plegada.
        diseno: 'metro',
        propios: [
          { nombre: 'Bandas', raw: { layout: 'bands', spacing: 'proportional', card: 'single' } },
          { nombre: 'Mapa de la guerra', raw: { view: 'chrono', mode: 'horizontal', detail: 'titles', node: 'circle', card: ['date', 'place'], colorBy: 'character', tracks: 'bottom', eraBackground: false, connector: 'dotted', density: 'compact' } },
        ],
        edicion: null,
        renombrando: null,
        herrPlegada: false,
        railMenu: null,
        // La zona de pistas (3.6): su alto máximo si la persona lo arrastró (null = 30 % del lienzo) y su desplazamiento.
        altoZona: null,
        panPistas: 0,
        preguntas: { 1: 'a', 2: 'a', 3: 'a', 4: 'a', 9: 'a', 13: 'a' },
        relevantes: [],
        mostrar: { eras: true, sucesos: true, vidas: true, otras: true, calendario: true, cumpleanos: false, descartadas: false, conectores: true, ordenEscritura: false, tiempoMuerto: true, minimapa: true, todasLasVidas: false },
        plegadas: new Set(['eras', 'calendario']),
        partesCerradas: new Set(),
        rutaActual: 'principal',
        lasDemas: 'mostrar',
        ocultas: new Set(),
        // 4d.3: niveles ocultos, orden a mano por historia, línea por nivel y por ruta, historias plegadas («Todas»).
        nivelesOcultos: [],
        orden: {},
        lineas: { niveles: {}, rutas: {} },
        historiasPlegadas: new Set(),
        destacados: [],
        // Resaltar (3.12): los nombres de las fichas elegidas.
        resaltar: [],
        // El clic derecho (3.10), la ventana de Dividir o Unir y lo último que se escribió («Ver archivo»).
        menu: null,
        dialogo: null,
        escrito: null,
        // Alternativa «Sin vínculo» (BRIEF-TIMELINE 5.6): Calendario2 sin vínculo con Calendario1.
        sinVinculo: false,
        // Botones de la barra de la maqueta para esta pantalla: [{ texto, act, valor, activo }].
        atajos: [],
        hover: null,
        foco: null,
        previa: null,
        medidor: null,
        cursor: null,
        nota: '',
      };
    }
    let tl = estadoBase();

    // ── El estilo de un diseño (3.11): lo que el dibujo lee del diseño elegido, o del que se está ajustando (vista previa en vivo) ──
    const DETALLE_MAX = { cards: null, titles: 'titulos', structure: 'estructura', overview: 'panorama' };
    let numerosActuales = new Map();
    function disenoPorId(id) {
      if (DISENOS_FABRICA[id]) return { ...DISENOS_FABRICA[id], card: [...DISENOS_FABRICA[id].card] };
      const p = id && id.startsWith('own:') ? tl.propios.find((x) => `own:${x.nombre}` === id) : null;
      return p ? { ...disenoDeHoy(p.raw).diseno, nombre: p.nombre } : { ...DISENOS_FABRICA.metro };
    }
    const estilo = () => (tl.edicion ? tl.edicion.d : disenoPorId(tl.diseno));
    // «Compacta» muestra solo la pista de eras (fábrica).
    const mostrarEfectivo = () => (estilo().soloEras ? { ...tl.mostrar, sucesos: false, vidas: false, otras: false, calendario: false } : tl.mostrar);
    const conectorVisible = () => tl.mostrar.conectores && estilo().connector !== 'none';
    const claseConector = () => (estilo().connector === 'dotted' ? ' punteado' : '');
    // El color de un nodo normal sale de «Color según»; los demás (decisión, unión, final, global) llevan el suyo.
    function colorDeNodo(it, color) {
      if (it.forma !== 'normal' || it.suelta || !it.ev) return color;
      const n = colorSegun(it.ev, estilo().colorBy);
      return n === null ? color : n === 0 ? 'var(--color-route-main)' : `var(--color-route-${n})`;
    }
    // La forma del nodo normal: punto, círculo, círculo numerado o rombo.
    function nodoDeEstilo(it, s) {
      const e = estilo().node;
      if (it.forma !== 'normal' || it.suelta || e === 'circle') return { forma: it.forma, s, num: null };
      if (e === 'dot') return { forma: it.forma, s: s * 0.6, num: null };
      if (e === 'diamond') return { forma: 'contexto', s: s * 1.05, num: null };
      return { forma: it.forma, s: Math.max(s, 8.5), num: numerosActuales.get(it.ev.id) || null };
    }
    const textoNodo = (nd, x, y) => (nd.num ? `<text class="lt-num-nodo${nd.num > 99 ? ' chico' : ''}" x="${n2(x)}" y="${n2(y + 3)}" text-anchor="middle">${nd.num}</text>` : '');
    // La numeración de lo que se ve (✅ P(b)): se calcula al dibujar, con lo que trae el modelo.
    function calcularNumeros(items) {
      const e = estilo();
      numerosActuales = e.node === 'numbered' || e.card.includes('number') ? numerar(items.filter((i) => i.ev && i.forma !== 'contexto' && i.forma !== 'capitulo' && !i.suelta).map((i) => ({ ev: i.ev, abs: i.ev.ancla !== undefined ? i.ev.ancla : i.abs }))) : new Map();
    }

    // Lo que cada pantalla de la parte 1 (BRIEF-TIMELINE 6.2) trae preparado.
    const PREPARAR = {
      'tl-metro': () => {
        tl.relevantes = [2, 3, 13];
        tl.crono.encuadre = [abs('1.3.530'), abs('23.3.530')];
        tl.nota = 'Arrastra para moverte y usa la rueda para acercar o alejar. Arriba, «Vigente» resume lo que cubre toda la vista (clic en una etiqueta abre su ficha; en «3 vidas», el mouse las lista) y bajo él solo va lo que empieza, termina o pasa dentro de la vista. Pasa el mouse por un evento, por el nombre de una ruta o por una vida.';
      },
      'tl-niveles': () => {
        tl.relevantes = [2];
        tl.crono.encuadre = 'manuscrito';
        tl.nota = 'Usa la rueda sobre el lienzo: Panorama → Estructura → Títulos → Tarjetas, sin que nada se pise. Pasa el mouse por un racimo para ver qué junta; un clic acerca hasta separarlo.';
      },
      'tl-flujo': () => {
        tl.vista = 'flujo';
        // Abre en Títulos (la historia entera cabe solo en Estructura: «Todo» la encuadra).
        tl.flujo.anchoCol = 110;
        tl.relevantes = [1, 9, 13];
        tl.nota = 'El orden del libro: capítulos como grupos, cada decisión con sus opciones, los finales a la derecha. La rueda cambia el ancho de las columnas y, con él, el detalle.';
      },
      'tl-regla': () => {
        tl.relevantes = [];
        tl.mostrar.vidas = false;
        tl.mostrar.otras = false;
        tl.mostrar.eras = false;
        tl.mostrar.sucesos = false;
        tl.crono.encuadre = [abs('28.5.512'), abs('24.3.530')];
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
      // ── Parte 2 (4d.3) ──
      'tl-rutas': () => {
        tl.crono.encuadre = [abs('1.3.530'), abs('23.3.530')];
        tl.rutaActual = 'huida';
        tl.lasDemas = 'ocultar';
        tl.ocultas = new Set(['ruta neutral']);
        tl.lineas.niveles = { 3: 'discontinua' };
        tl.nota = 'Las demás: Ocultar deja el recorrido de Huida en una línea recta; un clic en un muñón («› Asedio») cambia de camino. En Mostrar se ve la Neutral oculta (su muñón «(oculta)» la vuelve a mostrar), la línea discontinua del nivel 3 y el orden: arrastra un nombre de la columna o usa ↑ ↓ en Rutas.';
      },
      'tl-contexto': () => {
        tl.relevantes = [4];
        tl.crono.encuadre = [abs('20.2.530'), abs('23.3.530')];
        tl.plegadas = new Set();
        tl.mostrar.cumpleanos = true;
        tl.mostrar.todasLasVidas = true;
        tl.nota = 'Las pistas abiertas: una sin nada a la vista no ocupa fila (queda en «Nada a la vista»), y si la zona pasa del 30 % del lienzo la rueda sobre ella la desplaza y su borde de abajo se arrastra. Estados: Batalla2 es una propuesta (contorno punteado), Mar abierto un borrador (atenuado), la Gran Helada está por confirmar («?») y Duelo1 está descartada (enciende «Descartadas» en Mostrar). ▸ en Guerra1 pliega sus partes. Los cumpleaños, con la pregunta 4.';
      },
      'tl-globales': () => {
        tl.crono.encuadre = [abs('5.3.530'), abs('21.3.530')];
        tl.detalle = 'titulos';
        tl.nota = 'El Eclipse cruza solo los carriles que existen ese día, con su nombre una vez en la cabecera; El mercado une con un trazo punteado solo a Rebelde e Imperial. Con los botones de la barra: el Flujo, y Obra1 con la Tormenta y la Ruta B «sin eventos».';
      },
      'tl-todas': () => {
        tl.historia = 'todas';
        tl.crono.encuadre = 'todo';
        tl.mostrar.vidas = false;
        tl.mostrar.otras = false;
        tl.nota = 'Las tres historias, cada una en su bloque, en el orden de los selectores. Obra2 es de Calendario2 y entra por su vínculo «uno tras otro». ▾ en el nombre de una historia la pliega a un carril resumen con sus ◆ ▼ ■. «Eje» está en Vista.';
      },
      'tl-sin-ubicar': () => {
        tl.historia = 'todas';
        tl.sinVinculo = true;
        tl.crono.encuadre = 'todo';
        tl.mostrar.vidas = false;
        tl.mostrar.otras = false;
        tl.nota = 'Alternativa «Sin vínculo»: Calendario2 no está vinculado con Calendario1. El bloque de Obra2 no desaparece: lo dice. Sus eventos están en Herramientas › Rutas › «Sin ubicar», con su motivo y su acción.';
      },
      'tl-menu': () => {
        tl.crono.encuadre = [abs('1.3.530'), abs('13.3.530')];
        tl.detalle = 'titulos';
        tl.menu = { tipo: 'evento', id: 'ev-0305', auto: true };
        tl.nota = 'Clic derecho en un evento, en el nombre de una ruta, en una pista o en el lienzo vacío. Lo que escribe (Dividir, Unir, Suceso global, Destacar, Línea, Color) muestra en «Ver archivo» qué escribe y dónde.';
      },
      'tl-resaltar': () => {
        tl.crono.encuadre = [abs('1.3.530'), abs('23.3.530')];
        tl.resaltar = ['Personaje2'];
        tl.nota = 'Resaltar (Herramientas): los eventos donde aparece Personaje2 (presente, lugar o enlazada en el texto) y los demás atenuados. «Abrir ficha» de un evento lleva a su ficha; el bloque «Recorrido» de una ficha trae de vuelta aquí, con ella resaltada.';
      },
    };

    PREPARAR['tl-disenos'] = () => {
      tl.relevantes = [];
      tl.crono.encuadre = [abs('1.3.530'), abs('23.3.530')];
      tl.detalle = 'titulos';
      tl.nota = 'Herramientas › Diseño: una miniatura de cada diseño dibujada con los datos de este proyecto (los de fábrica no se editan) y debajo los propios; «Bandas» es uno de hoy, leído como Metro con las pistas abajo. «Duplicar y ajustar…» abre su ventana y el lienzo es la vista previa en vivo. Con los botones de la barra: elegir un diseño y abrir la ventana. Renombrar, borrar, guardar como preset y exportar muestran «Ver archivo».';
    };
    PREPARAR['tl-archivo'] = () => {
      tl.relevantes = [];
      tl.crono.encuadre = [abs('1.3.530'), abs('23.3.530')];
      tl.detalle = 'titulos';
      aplicarDiseno('own:Mapa de la guerra');
      tl.detalle = 'titulos';
      tl.nota = '«Ver archivo» abierto: settings.json › timeline con un diseño propio («Mapa de la guerra») y otro de hoy («Bandas»), el preset de un diseño, cómo se lee el de hoy (y cómo quedaría al editarlo) y ui.json › timeline con las claves nuevas. Cambia algo en Herramientas › Diseño y vuelve: el archivo se actualiza.';
    };
    PREPARAR['tl-herramientas'] = () => {
      tl.relevantes = [];
      tl.crono.encuadre = [abs('1.3.530'), abs('23.3.530')];
      tl.detalle = 'titulos';
      tl.resaltar = ['Personaje2'];
      tl.nota = 'El panel de Herramientas completo en su orden nuevo: Vista, Mostrar, Resaltar, Rutas y Diseño (baja por el panel). Con el botón de la barra se pliega a una columna con lo más usado: Ir a la última fecha, Todo, Vista y Detalle; Vista y Detalle abren su lista al lado.';
    };
    PREPARAR['tl-vertical'] = () => {
      tl.orientacion = 'v';
      tl.relevantes = [1, 2, 3, 9];
      tl.crono.encuadre = [abs('1.3.530'), abs('23.3.530')];
      tl.detalle = 'titulos';
      tl.nota = 'La orientación de cada vista (no una vista aparte): el tiempo baja, los carriles son columnas con sus nombres fijos arriba, las pistas van a la izquierda y la regla (con el minimapa) a la derecha. Los títulos van a la derecha del nodo y casi no chocan. Arrastra para moverte (de lado, entre carriles), la rueda acerca y aleja. Con los botones de la barra: el Flujo y la Infografía (el Flujo con «las demás: ocultar»).';
    };

    // Los botones de la barra de la maqueta en cada pantalla de la parte 2 (además de las preguntas).
    const ATAJOS = {
      'tl-disenos': () => [
        ...[...Object.values(DISENOS_FABRICA).map((f) => [f.id, f.nombre]), ...tl.propios.map((x) => [`own:${x.nombre}`, x.nombre])].map(([id, t]) => ({ texto: t, que: 'diseno', valor: id, activo: tl.diseno === id && !tl.edicion })),
        { texto: 'Duplicar y ajustar…', que: 'duplicar', valor: '', activo: Boolean(tl.edicion) },
      ],
      'tl-herramientas': () => [{ texto: tl.herrPlegada ? 'Abrir Herramientas' : 'Plegar Herramientas', que: 'herr', valor: '', activo: tl.herrPlegada }],
      'tl-vertical': () => [
        { texto: 'Cronológica', que: 'vv', valor: 'crono', activo: tl.vista === 'crono' },
        { texto: 'Flujo', que: 'vv', valor: 'flujo', activo: tl.vista === 'flujo' && !esInfografia() },
        { texto: 'Infografía', que: 'vv', valor: 'info', activo: esInfografia() },
        { texto: 'Horizontal', que: 'vv', valor: 'h', activo: !esVertical() },
      ],
      'tl-rutas': () => ['mostrar', 'atenuar', 'ocultar'].map((v) => ({ texto: `Las demás: ${{ mostrar: 'Mostrar', atenuar: 'Atenuar', ocultar: 'Ocultar' }[v]}`, que: 'demas', valor: v, activo: tl.lasDemas === v })),
      'tl-globales': () => [
        { texto: 'Cronológica', que: 'vista', valor: 'crono', activo: tl.vista === 'crono' },
        { texto: 'Flujo', que: 'vista', valor: 'flujo', activo: tl.vista === 'flujo' },
        { texto: 'Obra3', que: 'historia', valor: 'Obra3', activo: tl.historia === 'Obra3' },
        { texto: 'Obra1', que: 'historia', valor: 'Obra1', activo: tl.historia === 'Obra1' },
      ],
      'tl-todas': () => C.calendarios.map((c) => ({ texto: `Eje: ${c.name}`, que: 'eje', valor: c.code, activo: tl.eje === c.code })),
      'tl-sin-ubicar': () => [
        { texto: 'Sin vínculo', que: 'vinculo', valor: 'sin', activo: tl.sinVinculo },
        { texto: 'Con vínculo', que: 'vinculo', valor: 'con', activo: !tl.sinVinculo },
        ...C.calendarios.map((c) => ({ texto: `Eje: ${c.name}`, que: 'eje', valor: c.code, activo: tl.eje === c.code })),
      ],
    };

    let ix = null;
    let ixDe = null;
    let ctxTodo = null;
    let ultimo = null;
    let nivelAnterior = null;
    let met = null;
    let fuentesPedidas = false;
    let cuadro = null;

    function indiceActual() {
      const p = api.proyecto();
      if (ixDe !== p || !ix || ix.eje !== tl.eje || Boolean(ix.ctx.sinVinculo) !== tl.sinVinculo) {
        ix = indice(p, { eje: tl.eje, sinVinculo: tl.sinVinculo });
        ctxTodo = contexto(p, ix);
        ixDe = p;
      }
      return ix;
    }
    // Con «Todas», la historia «actual» (para la ruta actual, ← → y la última fecha) es la primera que se ubica en el eje.
    const historiaActual = () => indiceActual().historias.find((h) => h.nombre === tl.historia) || indiceActual().historias.find((h) => h.eventos.some((e) => e.ancla !== null)) || indiceActual().historias[0];
    const histDe = (nombre) => indiceActual().historias.find((h) => h.nombre === nombre) || historiaActual();
    const historiasQueSeVen = () => (tl.historia === 'todas' ? indiceActual().historias.filter((h) => h.eventos.some((e) => e.ancla !== null || e.fechas.length)) : [historiaActual()]);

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
      // El lienzo mide con la fuente de reserva si Inter no se pidió todavía: se pide y, al llegar, se mide de nuevo.
      if (document.fonts && !fuentesPedidas) {
        fuentesPedidas = true;
        Promise.all(Object.values(fuentes).map((f) => document.fonts.load(f))).then(() => {
          met = null;
          if (document.getElementById('lt-lienzo')) dibujar();
        });
      }
      const cache = new Map();
      const medir = (t, estilo = 'titulo') => {
        const k = `${estilo}|${t}`;
        if (!cache.has(k)) {
          lienzo.font = fuentes[estilo] || fuentes.titulo;
          cache.set(k, Math.ceil(lienzo.measureText(String(t)).width));
        }
        return cache.get(k);
      };
      // Densidad compacta (3.11): carriles y filas más bajos.
      const k = estilo().density === 'compact' ? px('--ratio-lt-compact', 0.76) : 1;
      return {
        ...MET,
        nodo: Math.round(px('--size-lt-node', 10) * (k < 1 ? 0.85 : 1)),
        nodoEstructura: px('--size-lt-node-structure', 14),
        separacion: px('--size-lt-separation', 13),
        filaRotulo: Math.round(px('--size-lt-label-row', 17) * (k < 1 ? 0.9 : 1)),
        gapRotulo: px('--size-lt-label-gap', 5),
        carril: Math.round(px('--size-lt-lane', 26) * k),
        cabecera: Math.round(px('--size-lt-story-head', 26) * k),
        racimoDist: px('--size-lt-cluster', 16),
        minRotulo: px('--size-lt-label-min', 46),
        tarjetaAncho: px('--size-lt-card-w', 188),
        tarjetaAlto: px('--size-lt-card-h', 168),
        tarjetaGap: px('--size-lt-card-gap', 8),
        anchoCorte: px('--size-lt-cut', 44),
        lodRatio: px('--ratio-lt-lod', 0.6),
        pistaFila: px('--size-lt-track-row', 18),
        pistaFina: px('--size-lt-track-thin', 14),
        zonaMax: px('--ratio-lt-zone-max', 0.3),
        anchoNombres: px('--width-lt-names', 168),
        regla: px('--size-lt-ruler', 46),
        minimapa: px('--size-lt-minimap', 20),
        codo: px('--size-lt-elbow', 8),
        colCabecera: px('--size-lt-colhead', 34),
        colAncho: px('--size-lt-col', 160),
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
        altoZona: tl.altoZona,
        pistasAbajo: !esVertical() && estilo().tracks === 'bottom',
        panPistas: tl.panPistas,
        detalle: tl.detalle,
        detalleMax: DETALLE_MAX[estilo().detail] || null,
        preguntas: tl.preguntas,
        mostrar: mostrarEfectivo(),
        plegadas: tl.plegadas,
        partesCerradas: tl.partesCerradas,
        rutaActual: tl.rutaActual,
        lasDemas: tl.lasDemas,
        ocultas: tl.ocultas,
        nivelesOcultos: tl.nivelesOcultos,
        orden: tl.orden,
        lineas: tl.lineas,
        historiasPlegadas: tl.historiasPlegadas,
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
      const xs = historiasQueSeVen().flatMap((h) => h.eventos.filter((e) => e.ancla !== null).flatMap((e) => [e.ancla, ...e.paradas]));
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
      if (tl.vista === 'crono' && esVertical()) {
        const g = modeloCronoV(W, H);
        ultimo = { tipo: 'crono', d: g.d, W: g.Th, H, V: g };
        nivel = g.d.nivel;
        calcularNumeros(g.d.items);
        html = svgCronoV(g, W, H) + capaCronoV(g, W);
        nombres = '';
      } else if (esInfografia()) {
        const g = modeloInfografia(W, H);
        ultimo = { tipo: 'info', d: { items: [], nivel: 'tarjetas' }, W: H, H, V: g };
        nivel = 'tarjetas';
        html = svgInfografia(g) + capaInfografia(g, W);
        nombres = '';
      } else if (tl.vista === 'flujo' && esVertical()) {
        const g = modeloFlujoV(W, H);
        ultimo = { tipo: 'flujo', d: g.d, W: g.Th, H, V: g };
        nivel = g.d.nivel;
        calcularNumeros(g.d.items);
        html = svgFlujoV(g, W, H) + capaFlujoV(g, W);
        nombres = '';
      } else if (tl.vista === 'crono') {
        if (tl.crono.pxPorDia === null) encuadreInicial(W);
        const d = disponerCrono(p, ixx, estCrono(W, H), met);
        tl.crono.panY = d.panY;
        tl.panPistas = d.panPistas;
        ultimo = { tipo: 'crono', d, W, H };
        nivel = d.nivel;
        calcularNumeros(d.items);
        html = svgCrono(d, W, H) + capaCrono(d, W, H);
        nombres = nombresCrono(d, H);
      } else {
        if (tl.flujo.anchoCol === null) encuadreFlujo(W);
        const d = disponerFlujo(p, ixx, { historia: tl.historia, anchoCol: tl.flujo.anchoCol, panX: tl.flujo.panX, panY: tl.flujo.panY, ancho: W, alto: H, detalle: tl.detalle, detalleMax: DETALLE_MAX[estilo().detail] || null, preguntas: tl.preguntas, ocultas: tl.ocultas }, met);
        ultimo = { tipo: 'flujo', d, W, H };
        nivel = d.nivel;
        calcularNumeros(d.items);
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
    // La Infografía no lleva niveles ni regla: se recorre de arriba abajo.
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
    // Resaltar (3.12): los eventos donde aparecen las fichas elegidas; null si no hay ninguna.
    function resaltadosFichas() {
      return tl.resaltar.length ? resaltar(historiasQueSeVen(), tl.resaltar) : null;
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
      const resalt = resaltadosFichas();
      out.push(`<svg class="lt-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`);
      out.push(`<defs><clipPath id="lt-clip-carriles"><rect x="0" y="${y0}" width="${W}" height="${Math.max(0, d.yFinCarriles - y0)}"/></clipPath><clipPath id="lt-clip-pistas"><rect x="0" y="${d.yPistas}" width="${W}" height="${Math.max(0, d.altoVis)}"/></clipPath><linearGradient id="lt-desvanece" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity="1"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>`);
      out.push(`<rect class="lt-fondo" x="0" y="0" width="${W}" height="${H}"/>`);
      // Fondo de eras: las del primer tipo tiñen el lienzo, alternando (3.6).
      // (Las eras que cubren toda la vista también tiñen: por eso salen de `erasFondo` y no de la pista.)
      if (estilo().eraBackground !== false) {
        d.erasFondo.forEach((e, i) => {
          const x0 = Math.max(-10, e.x0);
          const x1 = Math.min(W + 10, e.x1 === null ? e.x0 + 2 : e.x1);
          if (x1 > x0) out.push(`<rect class="lt-era-fondo ${i % 2 ? 'b' : 'a'}" x="${n2(x0)}" y="${y0}" width="${n2(x1 - x0)}" height="${d.yFinCarriles - y0}"/>`);
        });
      }
      // Zona de contexto: «Vigente» fija arriba y las pistas debajo, con su propio desplazamiento.
      if (d.altoVigente) out.push(svgVigente(d, W));
      out.push(`<g clip-path="url(#lt-clip-pistas)">${svgPistas(d, W)}</g>`);
      if (d.altoPistas) {
        out.push(`<line class="lt-sep firme" x1="0" x2="${W}" y1="${d.abajo ? d.yZona - 3 : y0 - 3}" y2="${d.abajo ? d.yZona - 3 : y0 - 3}"/>`);
        // El borde de abajo se arrastra para cambiar el alto máximo de la zona (se guarda en ui.json); si las pistas no
        // caben, una barrita a la derecha dice cuánto hay y la rueda las desplaza.
        if (!d.abajo) out.push(`<g class="lt-zona-borde" data-lt="zona-borde"><title>Arrastra para cambiar el alto de la zona de contexto</title><rect class="lt-zona-golpe" x="0" y="${y0 - 8}" width="${W}" height="9"/><rect class="lt-zona-asa" x="${n2(W / 2 - 14)}" y="${y0 - 5}" width="28" height="3" rx="1.5"/></g>`);
        if (d.contenidoPistas > d.altoVis) {
          const alto = Math.max(14, (d.altoVis * d.altoVis) / d.contenidoPistas);
          const ty = d.yPistas + (d.panPistas * (d.altoVis - alto)) / (d.contenidoPistas - d.altoVis);
          out.push(`<rect class="lt-zona-barra" x="${W - 5}" y="${n2(ty)}" width="3" height="${n2(alto)}" rx="1.5"><title>Hay más en la zona de contexto: la rueda sobre ella la desplaza</title></rect>`);
        }
      }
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
        const k = cls('lt-carril', l.nivel > 1 && 'sub', l.actual && 'actual', l.espera && 'espera', l.propuesta && 'propuesta', l.atenuada && 'atenuada', l.sinEventos && 'vacia', l.resumen && 'resumen', l.trazo && l.trazo !== 'solida' && !l.espera && `trazo-${l.trazo}`, hoverRuta === `${l.historia}|${l.ruta}` && 'resaltada');
        c.push(`<line class="${k}" data-lt="carril:${esc(l.historia)}|${esc(l.ruta)}" x1="${n2(l.x0)}" x2="${n2(l.x1)}" y1="${n2(l.y)}" y2="${n2(l.y)}" style="stroke:${l.color}"/>`);
      }
      // Muñones (3.7): las opciones que no se tomaron (línea recta) y las rutas ocultas («(oculta)»). Un clic actúa.
      for (const m of d.munones) {
        const y = m.y + (m.nivelPila + 1) * met.filaRotulo;
        const x = m.x;
        c.push(`<g class="${cls('lt-munon', m.tipo)}" data-lt="munon:${esc(m.historia)}|${esc(m.ruta)}|${m.tipo}"><title>${esc(m.tipo === 'oculta' ? `${m.nombre}: clic para mostrarla` : `Clic: ver la historia por ${m.nombre.slice(2)}`)}</title><path class="lt-munon-linea" d="M${n2(x)},${n2(m.y)} V${n2(y - met.codo)} Q${n2(x)},${n2(y)} ${n2(x + met.codo)},${n2(y)} H${n2(x + 3 * met.codo)}" style="stroke:${m.color}"/><text class="lt-munon-txt" x="${n2(x + 3.5 * met.codo)}" y="${n2(y + 4)}">${esc(m.nombre)}</text><rect class="lt-hit" x="${n2(x - 4)}" y="${n2(y - 9)}" width="${n2(met.medir(m.nombre, 'chico') + 4 * met.codo)}" height="18"/></g>`);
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
        const h = histDe(it.historia);
        const r = h.rutas.get(it.ruta);
        const color = it.forma === 'global' ? 'var(--color-lt-global)' : it.forma === 'contexto' ? 'var(--color-lt-context)' : r ? r.color : 'var(--color-route-main)';
        const estado = ESTADO_CLASE[ev.estado] || '';
        const atenuado = (tl.lasDemas === 'atenuar' && !it.enActual) || (resalt && !resalt.has(ev.id));
        const hov = hoverEv === ev.id;
        const k = cls('lt-n', it.forma, it.suelta && 'suelta', estado, atenuado && 'atenuada', hov && 'hover', (mark.has(ev.id) || (resalt && resalt.has(ev.id))) && 'resaltado', escritura.has(ev.id) && 'escritura', tl.foco === ev.id && 'foco', it.destacado && 'destacado', ev.obsoleta && 'obsoleta', tl.previa === ev.id && 'abierto');
        // Paradas: nodos chicos sobre el carril, unidos al ancla por el conector (§7.6).
        if (it.paradas.length) {
          for (const xp of it.paradas) {
            if (conectorVisible()) capaNodos.push(`<line class="lt-conector${claseConector()}" x1="${n2(it.x)}" x2="${n2(xp)}" y1="${n2(it.y)}" y2="${n2(it.y)}" style="stroke:${color}"/>`);
            capaNodos.push(`<circle class="lt-parada" cx="${n2(xp)}" cy="${n2(it.y)}" r="${met.nodo * 0.32}" style="stroke:${color}"/>`);
          }
        }
        if (it.forma === 'contexto' && it.x1 !== null && it.x1 !== undefined) capaNodos.push(`<line class="lt-ctx-barra" x1="${n2(it.x)}" x2="${n2(Math.min(it.x1, W + 20))}" y1="${n2(it.y + 5)}" y2="${n2(it.y + 5)}"/>`);
        const s = it.estructural ? met.nodoEstructura / 2 : it.suelta ? met.nodo * 0.28 : met.nodo / 2;
        const nd = nodoDeEstilo(it, s);
        capaNodos.push(`<g class="${k}" data-lt="item:${esc(it.clave)}" data-ev="${esc(ev.id)}" style="--c:${colorDeNodo(it, color)}"><title>${esc(ev.nombre)}</title>${forma(nd.forma, it.x, it.y, nd.s + (hov ? 1.5 : 0), 'class="lt-forma"')}${textoNodo(nd, it.x, it.y)}<circle class="lt-hit" cx="${n2(it.x)}" cy="${n2(it.y)}" r="${Math.max(9, nd.s + 4)}"/></g>`);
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
        const e = d.pistas.flatMap((pp) => pp.elementos).find((x) => x.id === tl.hover.id) || d.erasFondo.find((x) => x.id === tl.hover.id && x.x0 >= 0);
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

    // «Vigente» (3.6): lo que cubre toda la vista, en una fila fija de etiquetas. Un clic abre la ficha; la etiqueta de
    // varias vidas las lista con su edad al pasar el mouse.
    function svgVigente(d, W) {
      const cal = calendario(indiceActual().eje);
      const y = d.yZona;
      const h = d.altoVigente;
      const alto = met.pistaFila - 4;
      const cy = y + (h - alto) / 2;
      const out = [`<g class="lt-vigente"><rect class="lt-vigente-fondo" x="0" y="${y}" width="${W}" height="${h}"/><line class="lt-sep" x1="0" x2="${W}" y1="${y + h}" y2="${y + h}"/>`];
      const chips = d.vigente;
      let x = 8;
      for (let i = 0; i < chips.length; i++) {
        const c = chips[i];
        const sepW = i ? met.medir(c.sep.trim(), 'chico') + 10 : 0;
        const texto = i === 0 ? cortar(c.texto, W - 40, 'chico') : c.texto;
        const w = met.medir(texto, 'chico') + 14;
        const quedan = chips.length - i - 1;
        const reserva = quedan ? met.medir(`+${quedan}`, 'chico') + 22 : 0;
        if (i > 0 && x + sepW + w + reserva > W - 8) {
          const resto = chips.slice(i);
          const wMas = met.medir(`+${resto.length}`, 'chico') + 14;
          out.push(`<g class="lt-vig mas" data-lt="vig:mas"><title>${esc(resto.map((r) => r.texto).join('\n'))}</title><rect class="lt-vig-chip" x="${n2(x + 4)}" y="${n2(cy)}" width="${n2(wMas)}" height="${alto}" rx="${alto / 2}"/><text x="${n2(x + 4 + 7)}" y="${n2(cy + alto / 2 + 4)}">+${resto.length}</text></g>`);
          break;
        }
        if (i) {
          out.push(`<text class="lt-vig-sep" x="${n2(x + 4)}" y="${n2(cy + alto / 2 + 4)}">${esc(c.sep.trim())}</text>`);
          x += sepW;
        }
        const hov = tl.hover && tl.hover.tipo === 'ctx' && tl.hover.id === c.id;
        const conCtx = c.c && c.c.ruta !== undefined;
        const dato = conCtx ? ` data-lt="ctx:${esc(c.id)}" data-vig="1"` : ` data-lt="vig:${esc(c.id)}"`;
        const estado = (c.c && ESTADO_CLASE[c.c.estado]) || '';
        const titulo = c.titulo || (conCtx ? `${tituloCtx({ c: c.c }, cal).replace(/ Resalta.*$/, '')} · cubre toda la vista · clic abre su ficha` : `${c.texto} · cubre toda la vista`);
        const relleno = c.color ? ` style="fill:${c.color}"` : '';
        out.push(`<g class="${cls('lt-vig', c.tipo, estado, hov && 'hover')}"${dato}><title>${esc(titulo)}</title><rect class="lt-vig-chip" x="${n2(x)}" y="${n2(cy)}" width="${n2(w)}" height="${alto}" rx="${alto / 2}"${relleno}/><text x="${n2(x + 7)}" y="${n2(cy + alto / 2 + 4)}">${esc(texto)}</text></g>`);
        x += w;
      }
      out.push('</g>');
      return out.join('');
    }

    function svgPistas(d, W) {
      const out = [];
      const cal = calendario(indiceActual().eje);
      // Si un corte de tiempo muerto tapa el borde izquierdo, los nombres empiezan después de él.
      const bordeIzq = Math.max(0, ...d.cortes.filter((k) => k.x0 <= 0 && k.x1 > 0).map((k) => k.x1));
      d.pistas.forEach((p) => {
        // Plegada: una franja fina sin nombres; al pasar el mouse dice lo que hay (3.6).
        const fino = p.plegada;
        const lista = fino ? `<title>${esc(`${p.nombre} · ${p.cuenta} a la vista: ${[...p.elementos.map((e) => e.nombre), ...(p.estaciones || []).map((e) => e.nombre)].join(', ')}`)}</title>` : '';
        out.push(`<rect class="lt-pista ${p.idx % 2 ? 'b' : 'a'}" x="0" y="${n2(p.y)}" width="${W}" height="${p.alto}">${lista}</rect>`);
        const yFila = (f) => (fino ? p.y + p.alto / 2 : p.y + 2 + f * met.pistaFila + met.pistaFila / 2);
        // Las estaciones tiñen la pista con su color.
        for (const e of p.estaciones || []) {
          const x0 = Math.max(-5, e.x0);
          const x1 = Math.min(W + 5, e.x1);
          if (x1 <= x0) continue;
          out.push(`<rect class="lt-estacion" x="${n2(x0)}" y="${n2(p.y + 2)}" width="${n2(x1 - x0)}" height="${p.alto - 4}" style="fill:${e.color}"><title>${esc(e.nombre)}</title></rect>`);
          if (!fino && x1 - x0 > met.medir(e.nombre, 'chico') + 16) out.push(`<text class="lt-estacion-txt" x="${n2(Math.max(x0, 0) + 6)}" y="${n2(yFila(0) + 4)}">${esc(e.nombre.toLowerCase())}</text>`);
        }
        for (const e of p.elementos) {
          const y = yFila(e.fila);
          const estado = ESTADO_CLASE[e.estado] || '';
          const hov = tl.hover && tl.hover.tipo === 'ctx' && tl.hover.id === e.id;
          const base = cls('lt-ctx', e.tipo, estado, hov && 'hover', e.c.ruta && tl.destacados.includes(e.c.ruta) && 'destacado');
          const titulo = tituloCtx(e, cal);
          // Por confirmar lleva «?»; con «Todas», lo que tiene ámbito dice de qué historia es (3.6).
          const marca = `${e.estado === 'unconfirmed' ? ' ?' : ''}${tl.historia === 'todas' && e.c.historias ? ` · ${e.c.historias.join(', ')}` : ''}`;
          if (e.x1 !== null) {
            const x0 = Math.max(-20, e.x0);
            const x1 = e.x1 === Infinity ? W + 20 : Math.min(W + 20, e.x1);
            if (x1 < -10 || x0 > W + 10) continue;
            const alto = fino ? 3 : e.tipo === 'vida' ? 6 : p.id === 'eras' ? met.pistaFila - 4 : 10;
            const abierto = e.x1 === Infinity;
            out.push(`<g class="${base}" data-lt="ctx:${esc(e.id)}"><title>${esc(titulo)}</title><rect class="lt-barra${abierto ? ' abierta' : ''}" x="${n2(x0)}" y="${n2(y - alto / 2)}" width="${n2(Math.max(2, x1 - x0))}" height="${alto}" rx="${alto / 2}"/>`);
            if (fino) {
              out.push('</g>');
              continue;
            }
            if (e.tipo === 'vida' && !e.c.abierta && e.x1 <= W) out.push(`<text class="lt-muerte" x="${n2(e.x1 + 3)}" y="${n2(y + 4)}">†</text>`);
            // Cumpleaños como marcas en la vida (pregunta 4, «a»), con la edad desde el nivel Títulos.
            for (const b of e.cumples || []) {
              if (b.x < -5 || b.x > W + 5) continue;
              out.push(`<circle class="lt-cumple" cx="${n2(b.x)}" cy="${n2(y)}" r="3"><title>${esc(`${e.nombre} cumple ${b.edad} · ${textoFecha(b.abs, cal.codigo)}`)}</title></circle>`);
              if (d.nivel === 'titulos' || d.nivel === 'tarjetas') out.push(`<text class="lt-cumple-txt" x="${n2(b.x + 5)}" y="${n2(y + 9)}">${b.edad}</text>`);
            }
            // El nombre va al inicio de la barra o, si ese inicio quedó fuera, pegado al borde izquierdo.
            const tx = Math.max(x0, bordeIzq) + (p.id === 'eras' ? 6 : 4);
            const extra = e.tipo === 'vida' && tl.hover && hov ? '' : e.hijas && !e.abierta ? ` ▸ ${e.hijas}` : '';
            const incluye = e.c.incluye && e.c.incluye.length ? ` · incluye ${e.c.incluye.length} ${e.c.incluye.length === 1 ? 'escena' : 'escenas'}` : '';
            const nombre = `${e.nombre}${marca}${extra}${incluye}`;
            const ty = e.tipo === 'vida' ? y - 5 : y + 4;
            out.push(`<text class="lt-ctx-txt" x="${n2(tx)}" y="${n2(ty)}">${esc(nombre)}</text></g>`);
            // El corchete de las partes: de la barra madre a las hijas, con sangría (3.6).
            if (e.madre && p.id === 'sucesos') {
              const madre = p.elementos.find((m) => m.c.ruta === e.madre);
              if (madre) out.push(`<path class="lt-corchete" d="M${n2(Math.max(madre.x0, -2) + 2)},${n2(yFila(madre.fila) + 5)} V${n2(y)} H${n2(Math.max(x0, 0))}"/>`);
            }
          } else {
            if (e.x0 < -20 || e.x0 > W + 20) continue;
            const f = e.tipo === 'anual' || e.tipo === 'cumple' ? (e.clase === 'stellar' ? 'global' : 'normal') : 'contexto';
            out.push(`<g class="${base}" data-lt="ctx:${esc(e.id)}"><title>${esc(titulo)}</title>${forma(f, e.x0, y, fino ? 3 : f === 'normal' ? 3.5 : 5, `class="lt-ctx-nodo ${e.clase || ''}"`)}`);
            const nombre = `${e.nombre}${marca}`;
            if (!fino && d.nivel !== 'panorama') out.push(`<text class="lt-ctx-txt" x="${n2(e.x0 + 9)}" y="${n2(y + 4)}">${esc(nombre)}</text>`);
            out.push('</g>');
            if (!fino && e.madre && p.id === 'sucesos') {
              const madre = p.elementos.find((m) => m.c.ruta === e.madre);
              if (madre) out.push(`<path class="lt-corchete" d="M${n2(Math.max(madre.x0, -2) + 2)},${n2(yFila(madre.fila) + 5)} V${n2(y)} H${n2(e.x0 - 6)}"/>`);
            }
          }
        }
      });
      // Las pistas sin nada a la vista no ocupan fila: una línea al pie las nombra.
      // Va en el primer hueco entre cortes de tiempo muerto donde cabe (si ninguno, en el más ancho, acortada).
      if (d.vacias.length) {
        const texto = `Nada a la vista: ${d.vacias.join(', ')}`;
        const huecos = [];
        let x = 0;
        for (const k of [...d.cortes].sort((a, b) => a.x0 - b.x0)) {
          if (k.x0 > x) huecos.push([x, k.x0]);
          x = Math.max(x, k.x1);
        }
        if (x < W) huecos.push([x, W]);
        const w = met.medir(texto, 'chico') + 16;
        const hueco = huecos.find(([a, b]) => b - a >= w) || huecos.sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0];
        if (hueco) out.push(`<text class="lt-vacia-txt" x="${n2(hueco[0] + 8)}" y="${n2(d.yVacias + met.pistaFila / 2 + 4)}"><title>${esc(texto)}</title>${esc(cortar(texto, hueco[1] - hueco[0] - 16, 'chico'))}</text>`);
      }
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
      // Debajo del último carril, para no tapar los rótulos.
      const H = ultimo ? ultimo.H : d.yCarriles + 200;
      const y = Math.min(H - 90, Math.max(d.yCarriles, ...d.lineas.map((l) => l.y)) + 28);
      return `<g class="lt-medidor-caja"><rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="38" rx="6"/><text class="fuerte" x="${n2(x + 10)}" y="${n2(y + 16)}">${esc(texto1)}</text><text x="${n2(x + 10)}" y="${n2(y + 31)}">${esc(texto2)}</text></g>`;
    }

    // Tarjetas (nivel Tarjetas), la tarjeta flotante y la vista previa: HTML encima del SVG.
    function capaCrono(d, W) {
      const out = [];
      const cal = calendario(indiceActual().eje);
      if (d.nivel === 'tarjetas') {
        for (const it of d.items) {
          if (!it.tarjeta || it.enRacimo) continue;
          const top = it.y - it.radio - met.gapRotulo - (it.tarjeta.fila + 1) * (met.tarjetaAlto + met.tarjetaGap) + met.tarjetaGap;
          if (top > d.yCarriles + 2000 || top + met.tarjetaAlto < d.yCarriles - 40) continue;
          out.push(htmlTarjeta(it, { left: it.tarjeta.x0, top, ancho: met.tarjetaAncho, alto: met.tarjetaAlto, cal, h: histDe(it.historia), recorte: top < d.yCarriles ? d.yCarriles - top : 0 }));
        }
      }
      // La tarjeta flotante con la distancia al anterior (3.5, 3.9), si el nivel no muestra la tarjeta.
      const flotaId = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : tl.foco;
      if (flotaId && d.nivel !== 'tarjetas' && !tl.previa && !tl.menu) {
        const it = d.items.find((x) => x.ev.id === flotaId && x.forma !== 'contexto');
        if (it && it.y >= d.yCarriles && it.x >= -10 && it.x <= W + 10) out.push(htmlFlotante(it, d, W, cal, histDe(it.historia)));
      }
      if (tl.previa) {
        const it = d.items.find((x) => x.ev.id === tl.previa);
        if (it) out.push(htmlPrevia(it.ev, it.x, it.y, W, cal, histDe(it.historia)));
      }
      if (tl.hover && tl.hover.tipo === 'racimo') {
        const rc = d.racimos.find((x) => `${x.historia}|${x.id}` === tl.hover.id);
        if (rc) out.push(htmlRacimo(rc, W, cal));
      }
      // Sin vínculo con el eje (3.8): el bloque lo dice y ofrece verlo con su eje (encima de los cortes, para leerse).
      for (const a of d.avisos || []) {
        if (a.y < d.yCarriles) continue;
        out.push(`<div class="lt-aviso-bloque" style="left:${met.codo}px;top:${n2(a.y - 12)}px"><span>${esc(a.texto)}</span>${a.accion ? `<button type="button" class="small ghost" data-act="tl-ver-eje" data-valor="${esc(a.cal)}">${esc(a.accion)} ›</button>` : ''}</div>`);
      }
      out.push(htmlMenu(d, W), htmlDialogo(W));
      return `<div class="lt-capa">${out.join('')}</div>`;
    }

    function rutaTexto(h, ev) {
      if (ev.global) return 'Suceso global';
      return ev.rutas.map((k) => (h.rutas.get(k) || { nombre: k }).nombre).join(' y ');
    }

    function fechaEvento(ev, cal) {
      if (ev.ancla === null) return 'sin fecha';
      const t = textoFecha(ev.ancla, cal.codigo, { hora: ev.conHora });
      return ev.paradas && ev.paradas.length ? `${t} → ${ev.paradas.map((p) => textoFecha(p, cal.codigo, { anio: false })).join(', ')}` : t;
    }

    function htmlTarjeta(it, { left, top, ancho, alto, cal, h, recorte = 0, grande = false, num = null }) {
      const ev = it.ev;
      const r = h.rutas.get(it.ruta);
      const color = it.forma === 'global' ? 'var(--color-lt-global)' : r ? r.color : 'var(--color-route-main)';
      const estado = ESTADO_CLASE[ev.estado] || '';
      // Una sola forma de tarjeta, con campos que se encienden (3.11): imagen, fecha, lugar, presentes, primera línea, archivo y número.
      const campos = new Set(estilo().card);
      if (num === null && campos.has('number') && numerosActuales.has(ev.id)) num = numerosActuales.get(ev.id);
      const img = campos.has('image') && ev.imagen ? `<img src="${esc(ev.imagen)}" alt="" loading="lazy">` : '';
      const lugar = [campos.has('place') ? ev.lugar : '', campos.has('present') && ev.presentes && ev.presentes.length ? ev.presentes.join(', ') : ''].filter(Boolean).join(' · ');
      const conLinea = campos.has('firstLine') || (!img && campos.has('image'));
      const kicker = { decision: 'Decisión', union: 'Unión', final: `Final · ${r ? r.nombre : ''}`, global: 'Suceso global' }[it.forma];
      return `<div class="${cls('lt-tarjeta', img && 'con-imagen', num !== null && 'numerada', estado, grande && 'grande', tl.foco === ev.id && 'foco', tl.hover && tl.hover.id === ev.id && 'hover')}" data-lt="item:${esc(it.clave || ev.id)}" style="left:${n2(left)}px;top:${n2(top)}px;width:${n2(ancho)}px;height:${n2(alto)}px;--c:${color};${recorte ? `clip-path:inset(${n2(recorte)}px 0 0 0);` : ''}">${img}${num !== null ? `<span class="lt-num">${num}</span>` : ''}<div class="lt-tarjeta-txt">${kicker ? `<span class="lt-kicker">${esc(kicker)}</span>` : ''}<b>${esc(ev.nombre)}${ev.estado === 'unconfirmed' ? ' ?' : ''}</b>${campos.has('date') ? `<span class="lt-fecha">${esc(fechaEvento(ev, cal))}</span>` : ''}${lugar ? `<span class="lt-lugar">${esc(lugar)}</span>` : ''}${campos.has('file') ? `<span class="lt-archivo">${esc(ev.archivo.replace(/^Manuscrito\//, ''))}</span>` : ''}${ev.primeraLinea && conLinea ? `<span class="lt-linea">${esc(ev.primeraLinea.replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, '$1'))}</span>` : ''}</div></div>`;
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
      const lugar = [ev.lugar, ev.presentes && ev.presentes.length ? ev.presentes.join(', ') : ''].filter(Boolean).join(' · ');
      const dist = it.suelta ? '' : distanciaAlAnterior(ev, h, it.ruta);
      return `<div class="lt-flota${arriba ? ' arriba' : ''}" style="left:${n2(x)}px;top:${n2(yy)}px;width:${ancho}px">${img}<div class="lt-flota-txt"><b>${esc(ev.nombre)}</b><span class="lt-fecha">${esc(it.suelta ? `${textoFecha(ev.ancla, cal.codigo)} · fecha suelta en la prosa` : fechaEvento(ev, cal))}</span><span>${esc(it.suelta ? ev.linea : rutaTexto(h, ev))}</span>${lugar ? `<span class="lt-lugar">${esc(lugar)}</span>` : ''}${dist ? `<span class="lt-dist">${esc(dist)}</span>` : ''}</div></div>`;
    }

    function htmlPrevia(ev, x, y, W, cal, h) {
      const ancho = 300;
      const left = Math.min(Math.max(x + 16, 6), W - ancho - 6);
      const img = ev.imagen ? `<img src="${esc(ev.imagen)}" alt="">` : '';
      const lugar = [ev.lugar ? `Lugar: ${ev.lugar}` : '', ev.presentes && ev.presentes.length ? `Presentes: ${ev.presentes.join(', ')}` : ''].filter(Boolean);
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
      if (d.altoVigente) out.push(`<div class="lt-nombre vigente" style="top:${d.yZona}px;height:${d.altoVigente}px" title="Lo que cubre toda la vista: eras, sucesos, vidas y estación vigentes">Vigente</div>`);
      // Las pistas van en una caja que recorta lo que se desplaza (la zona tiene su propio desplazamiento).
      const pistas = d.nombres
        .filter((x) => x.tipo === 'pista')
        .map((n) => {
          // «N a la vista» si cabe en la columna; si no, solo «N» (el título lo dice entero).
          const largo = `${n.texto} · ${n.cuenta} a la vista`;
          const corto = met.medir(largo, 'chico') <= met.anchoNombres - 48;
          const cuenta = n.plegada ? ` <span class="muted" title="${n.cuenta} a la vista">· ${corto ? `${n.cuenta} a la vista` : n.cuenta}</span>` : '';
          return `<button type="button" class="lt-nombre pista ${n.idx % 2 ? 'b' : 'a'}${n.plegada ? ' fina' : ''}" data-act="tl-plegar-pista" data-id="${esc(n.id)}" style="top:${n2(n.y - d.yPistas)}px;height:${n.alto}px" title="${n.plegada ? 'Abrir' : 'Plegar'} la pista">${icoChico(n.plegada ? 'chevron-right' : 'chevron-down')}${esc(n.texto)}${cuenta}</button>`;
        });
      if (pistas.length) out.push(`<div class="lt-nombres-pistas" style="top:${d.yPistas}px;height:${d.altoVis}px">${pistas.join('')}</div>`);
      // Las filas de los carriles van en una caja que empieza donde empiezan los carriles (y recorta lo que sube).
      const lanes = [];
      const top = (y) => n2(y - d.yCarriles);
      for (const n of d.nombres.filter((x) => x.tipo !== 'pista')) {
        if (n.tipo === 'historia') {
          // Con «Todas», ▾ pliega la historia a un carril resumen (3.8; se recuerda en ui.json).
          const plegar = n.todas ? `<button type="button" class="lt-plegar-historia" data-act="tl-plegar-historia" data-historia="${esc(n.texto)}" title="${n.plegada ? 'Abrir' : 'Plegar'} ${esc(n.texto)}">${icoChico(n.plegada ? 'chevron-right' : 'chevron-down')}</button>` : '';
          lanes.push(`<div class="lt-nombre historia" style="top:${top(n.y)}px;height:${n.alto}px">${plegar}${icoChico('book-open')}<b>${esc(n.texto)}</b></div>`);
          continue;
        }
        const guias = Array.from({ length: n.sangria }, (_, i) => `<span class="lt-guia-arbol" style="left:${12 + i * 14}px"></span>`).join('');
        const puntos = n.colores.map((c) => `<span class="lt-punto" style="background:${c}"></span>`).join('');
        const hov = tl.hover && tl.hover.tipo === 'carril' && tl.hover.id.split('|')[0] === n.historia && n.rutas.includes(tl.hover.id.split('|')[1]);
        const actual = n.rutas.includes(tl.rutaActual) && !n.resumen;
        // Una fila del modo normal se arrastra para ordenar (3.7, como hoy).
        const arrastra = !n.recta && !n.resumen ? ` data-fila-arrastre="${esc(n.historia)}|${n.fila}"` : '';
        const enDrag = filaArrastre && filaArrastre.historia === n.historia && filaArrastre.fila === n.fila;
        const dataLt = n.resumen ? '' : ` data-lt="carril:${esc(n.historia)}|${esc(n.rutas.at(-1))}"`;
        lanes.push(`<div class="${cls('lt-nombre', 'ruta', hov && 'hover', n.propuesta && 'propuesta', actual && 'actual', n.resumen && 'resumen', arrastra && 'arrastrable', enDrag && 'arrastrando')}"${dataLt}${arrastra} style="top:${top(n.yLinea - 11 + (enDrag ? filaArrastre.dy : 0))}px;padding-left:${10 + n.sangria * 14}px" title="${esc(n.completo)}${n.sinEventos ? ' · sin eventos' : ''}${n.propuesta ? ' · propuesta' : ''}${arrastra ? ' · arrastra para ordenar' : ''}">${guias}<span class="lt-puntos">${puntos}</span><span class="lt-nombre-txt">${esc(n.texto)}</span>${n.sinEventos ? '<span class="muted lt-sin">· sin eventos</span>' : ''}</div>`);
      }
      out.push(`<div class="lt-nombres-carriles" style="top:${d.yCarriles}px;height:${Math.max(0, d.yFinCarriles - d.yCarriles)}px">${lanes.join('')}</div>`);
      return out.join('');
    }

    // ── Flujo ──

    function encuadreFlujo(W) {
      if (esVertical()) return encuadreFlujoV(W);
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
        // Con texto, el nombre va arriba, como una pestaña, y el recuadro baja para no pisar los títulos.
        const top = conTexto ? y - d.altoFila / 2 + 5 : y - d.altoFila / 2 + 4;
        const alto = conTexto ? d.altoFila - 17 : d.altoFila - 8;
        if (x1 < -20 || x0 > W + 20) continue;
        c.push(`<g class="${cls('lt-grupo', g.vacio && 'vacio')}"><rect x="${n2(x0)}" y="${n2(top)}" width="${n2(x1 - x0)}" height="${n2(alto)}" rx="8"/>${conTexto || g.vacio ? `<text x="${n2(x0 + 8)}" y="${n2(conTexto ? top - 4 : top + 13)}">${esc(cortar(g.nombre, x1 - x0 - 14, 'chico'))}</text>` : ''}</g>`);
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
      const resaltF = resaltadosFichas();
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
        const nd = nodoDeEstilo(it, s);
        c.push(`<g class="${cls('lt-n', it.forma, estado, hoverEv === ev.id && 'hover', tl.foco === ev.id && 'foco', resaltF && (resaltF.has(ev.id) ? 'resaltado' : 'atenuada'))}" data-lt="fitem:${esc(it.id)}" data-ev="${esc(ev.id)}" style="--c:${colorDeNodo(it, color)}"><title>${esc(ev.nombre)}</title>${forma(nd.forma, it.x, it.y, nd.s, 'class="lt-forma"')}${textoNodo(nd, it.x, it.y)}<circle class="lt-hit" cx="${n2(it.x)}" cy="${n2(it.y)}" r="10"/></g>`);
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
      out.push(htmlMenu(d, W), htmlDialogo(W));
      return `<svg class="lt-svg-encima" width="${W}" height="${d.alto + 40}" xmlns="http://www.w3.org/2000/svg">${lineas.join('')}</svg><div class="lt-capa">${out.join('')}</div>`;
    }

    function nombresFlujo(d) {
      const out = [`<div class="lt-nombre-regla" style="height:${met.regla}px"><span class="muted">Flujo</span> ${esc(d.historia)}</div>`];
      // Las rutas que comparten fila (la primera opción sigue en la de su madre) van juntas, como en la Cronológica.
      const filas = new Map();
      for (const n of d.nombres) {
        if (!filas.has(n.fila)) filas.set(n.fila, []);
        filas.get(n.fila).push(n);
      }
      const lanes = [...filas.values()].map((ns) => {
        const texto = ns.length > 2 ? `${ns[0].nombre} › … › ${ns.at(-1).nombre}` : ns.map((n) => n.nombre).join(' › ');
        const puntos = ns.map((n) => `<span class="lt-punto" style="background:${n.color}"></span>`).join('');
        return `<div class="lt-nombre ruta" style="top:${n2(ns[0].y - 11 - met.regla)}px;padding-left:8px" title="${esc(ns.map((n) => n.nombre).join(' › '))}"><span class="lt-puntos">${puntos}</span><span class="lt-nombre-txt">${esc(texto)}</span></div>`;
      });
      out.push(`<div class="lt-nombres-carriles" style="top:${met.regla}px">${lanes.join('')}</div>`);
      return out.join('');
    }

    // ── Vertical (3.3): la orientación de cada vista, no una vista aparte ───────────────────────────────────────────────
    // El modelo es el mismo; el dibujo lo lee con x↔y: el tiempo (o el orden) baja, los carriles son columnas con sus
    // nombres en una fila fija arriba, los títulos van a la derecha del nodo, las pistas pasan a la izquierda y la regla a
    // la derecha (con el minimapa). Las pistas y la regla se dibujan con el mismo código, girado 90°.

    const esVertical = () => tl.orientacion === 'v';
    // La Infografía de fábrica (3.11): el Flujo vertical con «las demás: ocultar»; una sola línea con tarjetas grandes.
    const esInfografia = () => tl.vista === 'flujo' && esVertical() && tl.lasDemas === 'ocultar';
    const altoCabV = () => met.colCabecera + (tl.historia === 'todas' && tl.vista === 'crono' ? 18 : 0);
    const anchoColV = (nivel) => ({ panorama: Math.round(met.colAncho * 0.4), estructura: Math.round(met.colAncho * 0.7), titulos: met.colAncho, tarjetas: met.tarjetaAncho + 3 * met.tarjetaGap + met.nodo })[nivel];
    // Los títulos de un carril vertical ocupan, a lo largo del tiempo, solo lo que mide su línea de texto.
    const medirV = (medir) => (t, estilo) => (estilo === 'titulo' || estilo === 'fuerte' ? met.filaRotulo - 4 : medir(t, estilo));

    // La Cronológica en vertical: el mismo modelo con el eje del tiempo a lo alto del lienzo y los carriles, columnas.
    function modeloCronoV(W, H) {
      const p = api.proyecto();
      const ixx = indiceActual();
      const Rz = met.regla + (tl.mostrar.minimapa ? met.minimapa : 0);
      const Hn = altoCabV();
      const Th = H - Hn;
      if (tl.crono.pxPorDia === null) encuadreInicial(Th);
      const metV = { ...met, medir: medirV(met.medir), filasTitulos: 1, filasTarjetas: 1, tarjetaAncho: met.tarjetaAlto + met.tarjetaGap, minRotulo: 0 };
      const d = disponerCrono(p, ixx, { ...estCrono(Th, W - Rz), panY: 0 }, metV);
      const Lz = d.altoPistas ? d.altoPistas + 6 : 0;
      const cw = anchoColV(d.nivel);
      // Cada línea de carril, en su columna (con un hueco entre historias); lo que queda entre dos se reparte.
      const ys = [...d.lineas.map((l) => l.y), ...d.avisos.map((a) => a.y), ...d.items.map((i) => i.y)].filter(Number.isFinite).sort((a, b) => a - b);
      const anclas = ys.filter((y, i) => i === 0 || y - ys[i - 1] > 0.5);
      const hueco = d.cabeceras.slice(1).map((c) => c.y);
      const colAncla = anclas.map((y, i) => i + 0.35 * hueco.filter((hy) => hy <= y).length);
      const colF = (y) => {
        if (!anclas.length || y <= anclas[0]) return colAncla[0] || 0;
        for (let i = 1; i < anclas.length; i++) {
          if (y <= anclas[i] + 0.01) return colAncla[i - 1] + ((y - anclas[i - 1]) / (anclas[i] - anclas[i - 1])) * (colAncla[i] - colAncla[i - 1]);
        }
        return colAncla.at(-1);
      };
      const total = ((colAncla.at(-1) || 0) + 1) * cw;
      const panX = Math.max(0, Math.min(tl.vert.panX, Math.max(0, total - (W - Rz - Lz))));
      tl.vert.panX = panX;
      tl.crono.panY = 0;
      tl.panPistas = d.panPistas;
      const off = 16;
      return { d, Hn, Th, Lz, Rz, xr: W - Rz, cw, off, total, panX, cx: (y) => Lz + colF(y) * cw + off - panX };
    }

    function svgCronoV(g, W, H) {
      const { d, Hn, Th, Lz, xr, cw, cx, off } = g;
      const cal = calendario(indiceActual().eje);
      const T = (x) => n2(Hn + x);
      const out = [];
      const mark = resaltados(d);
      const hoverEv = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : null;
      const hoverRuta = tl.hover && tl.hover.tipo === 'carril' ? tl.hover.id : null;
      const escritura = vecinosDeEscritura(hoverEv);
      const resalt = resaltadosFichas();
      out.push(`<svg class="lt-svg vertical" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`);
      out.push(`<defs><clipPath id="lt-clip-carriles"><rect x="${Lz}" y="${Hn}" width="${Math.max(0, xr - Lz)}" height="${Th}"/></clipPath><clipPath id="lt-clip-cab"><rect x="${Lz}" y="0" width="${Math.max(0, xr - Lz)}" height="${Hn}"/></clipPath><clipPath id="lt-clip-pistas"><rect x="0" y="${d.yPistas}" width="${Th}" height="${Math.max(0, d.altoVis)}"/></clipPath></defs>`);
      out.push(`<rect class="lt-fondo" x="0" y="0" width="${W}" height="${H}"/>`);
      // Fondo de eras: bandas a lo ancho de los carriles.
      (estilo().eraBackground === false ? [] : d.erasFondo).forEach((e, i) => {
        const t0 = Math.max(-10, e.x0);
        const t1 = Math.min(Th + 10, e.x1 === null ? e.x0 + 2 : e.x1);
        if (t1 > t0) out.push(`<rect class="lt-era-fondo ${i % 2 ? 'b' : 'a'}" x="${Lz}" y="${T(t0)}" width="${Math.max(0, xr - Lz)}" height="${n2(t1 - t0)}"/>`);
      });
      // Zona de contexto, a la izquierda: «Vigente» junto a los carriles y las pistas hacia afuera (giradas 90°).
      if (d.altoPistas) {
        out.push(`<g transform="translate(${d.altoPistas + d.altoArriba},${Hn}) rotate(90)">${d.altoVigente ? svgVigente(d, Th) : ''}<g clip-path="url(#lt-clip-pistas)">${svgPistas(d, Th)}</g></g>`);
        out.push(`<line class="lt-sep firme" x1="${Lz - 3}" x2="${Lz - 3}" y1="${Hn}" y2="${H}"/>`);
      }
      // Carriles.
      const c = [];
      for (const cab of d.cabeceras) if (cab.inicio !== null) c.push(`<line class="lt-guia inicio" x1="${Lz}" x2="${xr}" y1="${T(cab.inicio)}" y2="${T(cab.inicio)}"/><g class="lt-bandera" transform="translate(${Lz + 6},${T(cab.inicio)})"><title>Inicio de ${esc(cab.historia)}</title><path d="M0,-7 H14 L11,-2 L14,3 H0 Z"/></g>`);
      const ult = ultimaFecha();
      if (ult !== null) c.push(`<line class="lt-guia ultima" x1="${Lz}" x2="${xr}" y1="${T(d.X(ult))}" y2="${T(d.X(ult))}"/>`);
      for (const gl of d.globales) c.push(`<line class="lt-global" x1="${n2(cx(gl.y0))}" x2="${n2(cx(gl.y1))}" y1="${T(gl.x)}" y2="${T(gl.x)}"/>`);
      for (const s of d.compartidas) c.push(`<line class="lt-compartida" x1="${n2(cx(s.y0))}" x2="${n2(cx(s.y1))}" y1="${T(s.x)}" y2="${T(s.x)}"/>`);
      if (tl.medidor) {
        const ta = d.X(Math.min(tl.medidor.a, tl.medidor.b));
        const tb = d.X(Math.max(tl.medidor.a, tl.medidor.b));
        c.push(`<rect class="lt-medidor" x="${Lz}" y="${T(ta)}" width="${Math.max(0, xr - Lz)}" height="${n2(Math.max(1, tb - ta))}"/><line class="lt-medidor-borde" x1="${Lz}" x2="${xr}" y1="${T(ta)}" y2="${T(ta)}"/><line class="lt-medidor-borde" x1="${Lz}" x2="${xr}" y1="${T(tb)}" y2="${T(tb)}"/>`);
      }
      for (const l of d.lineas) {
        const k = cls('lt-carril', l.nivel > 1 && 'sub', l.actual && 'actual', l.espera && 'espera', l.propuesta && 'propuesta', l.atenuada && 'atenuada', l.sinEventos && 'vacia', l.resumen && 'resumen', l.trazo && l.trazo !== 'solida' && !l.espera && `trazo-${l.trazo}`, hoverRuta === `${l.historia}|${l.ruta}` && 'resaltada');
        c.push(`<line class="${k}" data-lt="carril:${esc(l.historia)}|${esc(l.ruta)}" x1="${n2(cx(l.y))}" x2="${n2(cx(l.y))}" y1="${T(l.x0)}" y2="${T(l.x1)}" style="stroke:${l.color}"/>`);
      }
      // Muñones: bajan por el carril y doblan a la derecha, con su nombre.
      for (const m of d.munones) {
        const x = cx(m.y);
        const t = Hn + m.x;
        const tt = t + (m.nivelPila + 1) * met.filaRotulo;
        c.push(`<g class="${cls('lt-munon', m.tipo)}" data-lt="munon:${esc(m.historia)}|${esc(m.ruta)}|${m.tipo}"><title>${esc(m.tipo === 'oculta' ? `${m.nombre}: clic para mostrarla` : `Clic: ver la historia por ${m.nombre.slice(2)}`)}</title><path class="lt-munon-linea" d="M${n2(x)},${n2(t)} V${n2(tt - met.codo)} Q${n2(x)},${n2(tt)} ${n2(x + met.codo)},${n2(tt)} H${n2(x + 3 * met.codo)}" style="stroke:${m.color}"/><text class="lt-munon-txt" x="${n2(x + 3.5 * met.codo)}" y="${n2(tt + 4)}">${esc(cortar(m.nombre, cw - 4 * met.codo - 6, 'chico'))}</text><rect class="lt-hit" x="${n2(x - 4)}" y="${n2(t)}" width="${n2(cw - 6)}" height="${n2(tt - t + 9)}"/></g>`);
      }
      // Troncos y codos: lo que en horizontal sube o baja, aquí va de lado.
      for (const k of d.codos) {
        const a = cx(k.y0);
        const b = cx(k.y1);
        const dir = b > a ? 1 : -1;
        const r = Math.min(k.r, Math.abs(b - a) / 2 || k.r);
        const at = k.atenuada ? ' atenuada' : '';
        if (k.tipo === 'separa') {
          c.push(`<path class="lt-tronco${at}" d="M${n2(a)},${T(k.x)} H${n2(b - dir * r)}" style="stroke:${k.colorMadre}"/>`);
          c.push(`<path class="lt-codo${at}" d="M${n2(b - dir * r)},${T(k.x)} Q${n2(b)},${T(k.x)} ${n2(b)},${n2(Hn + k.x + r)}" style="stroke:${k.color}"/>`);
        } else {
          c.push(`<path class="lt-codo${at}" d="M${n2(a)},${n2(Hn + k.x - r)} Q${n2(a)},${T(k.x)} ${n2(a + dir * r)},${T(k.x)} H${n2(b)}" style="stroke:${k.color}"/>`);
        }
      }
      // Nodos, paradas y títulos (a la derecha del nodo).
      const capaNodos = [];
      const capaRotulos = [];
      for (const it of d.items) {
        if (it.enRacimo) continue;
        const ev = it.ev;
        const h = histDe(it.historia);
        const r = h.rutas.get(it.ruta);
        const color = it.forma === 'global' ? 'var(--color-lt-global)' : it.forma === 'contexto' ? 'var(--color-lt-context)' : r ? r.color : 'var(--color-route-main)';
        const estado = ESTADO_CLASE[ev.estado] || '';
        const atenuado = (tl.lasDemas === 'atenuar' && !it.enActual) || (resalt && !resalt.has(ev.id));
        const hov = hoverEv === ev.id;
        const k = cls('lt-n', it.forma, it.suelta && 'suelta', estado, atenuado && 'atenuada', hov && 'hover', (mark.has(ev.id) || (resalt && resalt.has(ev.id))) && 'resaltado', escritura.has(ev.id) && 'escritura', tl.foco === ev.id && 'foco', it.destacado && 'destacado', ev.obsoleta && 'obsoleta', tl.previa === ev.id && 'abierto');
        const px = cx(it.y);
        const py = Hn + it.x;
        for (const xp of it.paradas) {
          if (conectorVisible()) capaNodos.push(`<line class="lt-conector${claseConector()}" x1="${n2(px)}" x2="${n2(px)}" y1="${n2(py)}" y2="${n2(Hn + xp)}" style="stroke:${color}"/>`);
          capaNodos.push(`<circle class="lt-parada" cx="${n2(px)}" cy="${n2(Hn + xp)}" r="${met.nodo * 0.32}" style="stroke:${color}"/>`);
        }
        if (it.forma === 'contexto' && it.x1 !== null && it.x1 !== undefined) capaNodos.push(`<line class="lt-ctx-barra" x1="${n2(px + 5)}" x2="${n2(px + 5)}" y1="${n2(py)}" y2="${n2(Math.min(Hn + it.x1, H + 20))}"/>`);
        const s = it.estructural ? met.nodoEstructura / 2 : it.suelta ? met.nodo * 0.28 : met.nodo / 2;
        const nd = nodoDeEstilo(it, s);
        capaNodos.push(`<g class="${k}" data-lt="item:${esc(it.clave)}" data-ev="${esc(ev.id)}" style="--c:${colorDeNodo(it, color)}"><title>${esc(ev.nombre)}</title>${forma(nd.forma, px, py, nd.s + (hov ? 1.5 : 0), 'class="lt-forma"')}${textoNodo(nd, px, py)}<circle class="lt-hit" cx="${n2(px)}" cy="${n2(py)}" r="${Math.max(9, nd.s + 4)}"/></g>`);
        if (ev.obsoleta) capaRotulos.push(`<text class="lt-aviso" x="${n2(px - 16)}" y="${n2(py + 4)}">⚠</text>`);
        if (it.rotulo && d.nivel !== 'tarjetas') {
          const tx = px + it.radio + 6;
          const texto = cortar(it.nombre + (ev.estado === 'unconfirmed' ? ' ?' : ''), Math.max(20, px - off + cw - tx - 6), it.estructural ? 'fuerte' : 'titulo');
          capaRotulos.push(`<text class="${cls('lt-rot', it.estructural && 'estructural', it.suelta && 'suelta', estado, atenuado && 'atenuada', hov && 'hover', it.forma === 'contexto' && 'contexto')}" data-lt="item:${esc(it.clave)}" x="${n2(tx)}" y="${n2(py + 4)}">${esc(texto)}</text>`);
        }
      }
      for (const rc of d.racimos) {
        const tramo = rc.desde !== null && rc.hasta !== null ? rangoCorto(rc.desde, rc.hasta, cal.codigo) : '';
        const conTramo = met.medir(`${rc.items.length} · ${tramo}`, 'chico') + 14 <= cw - 8;
        const texto = conTramo ? `${rc.items.length} · ${tramo}` : String(rc.items.length);
        const ancho = Math.max(22, met.medir(texto, 'chico') + 14);
        const hov = tl.hover && tl.hover.tipo === 'racimo' && tl.hover.id === `${rc.historia}|${rc.id}`;
        const rx = cx(rc.y);
        const ry = Hn + (rc.x0 + rc.x1) / 2;
        capaRotulos.push(`<g class="${cls('lt-racimo', hov && 'hover')}" data-lt="racimo:${esc(rc.historia)}|${esc(rc.id)}"><rect x="${n2(rx - ancho / 2)}" y="${n2(ry - 8)}" width="${n2(ancho)}" height="16" rx="8"/><text x="${n2(rx)}" y="${n2(ry + 4)}">${esc(texto)}</text></g>`);
      }
      c.push(capaNodos.join(''), capaRotulos.join(''));
      if (tl.hover && tl.hover.tipo === 'ctx') {
        const e = d.pistas.flatMap((pp) => pp.elementos).find((x) => x.id === tl.hover.id) || d.erasFondo.find((x) => x.id === tl.hover.id && x.x0 >= 0);
        if (e) c.push(`<line class="lt-guia-ctx" x1="${Lz}" x2="${xr}" y1="${T(e.x0)}" y2="${T(e.x0)}"/>`);
      }
      // Lo que queda fuera de la vista, en el borde de arriba y de abajo de cada carril.
      for (const k of d.contadores) {
        const x = cx(k.y);
        if (k.izq) {
          const w = met.medir(`▲ ${k.izq}`, 'chico') + 12;
          c.push(`<g class="lt-borde" data-lt="borde:izq:${esc(k.historia)}|${k.fila}"><title>${k.izq} más antes en este carril: clic para ir al siguiente</title><rect x="${n2(x - w / 2)}" y="${Hn + 4}" width="${w}" height="18" rx="9"/><text x="${n2(x - w / 2 + 6)}" y="${Hn + 17}">▲ ${k.izq}</text></g>`);
        }
        if (k.der) {
          const w = met.medir(`▼ ${k.der}`, 'chico') + 12;
          c.push(`<g class="lt-borde" data-lt="borde:der:${esc(k.historia)}|${k.fila}"><title>${k.der} más después en este carril: clic para ir al siguiente</title><rect x="${n2(x - w / 2)}" y="${H - 24}" width="${w}" height="18" rx="9"/><text x="${n2(x - w / 2 + 6)}" y="${H - 11}">▼ ${k.der}</text></g>`);
        }
      }
      out.push(`<g clip-path="url(#lt-clip-carriles)">${c.join('')}</g>`);
      // Cortes de tiempo muerto: una separación a lo ancho, con ≈ en la regla.
      for (const k of d.cortes) {
        if (k.x1 < -5 || k.x0 > Th + 5) continue;
        const dur = duracion(k.desde, k.hasta, cal.codigo);
        const zig = (t, xa, xb) => {
          let pth = `M${xa},${T(t)}`;
          for (let xx = xa, i = 0; xx < xb; xx += 6, i++) pth += ` L${Math.min(xx + 6, xb)},${n2(Hn + t + (i % 2 ? -3 : 3))}`;
          return pth;
        };
        out.push(`<g class="lt-corte"><title>≈ ${esc(dur.texto.replace(/ · .*$/, ''))} sin nada</title><rect x="0" y="${n2(Hn + k.x0 + 3)}" width="${xr}" height="${n2(Math.max(0, k.x1 - k.x0 - 6))}"/><path d="${zig(k.x0 + 3, 0, xr)}"/><path d="${zig(k.x1 - 3, 0, xr)}"/></g>`);
      }
      // Regla a la derecha (con el minimapa afuera): el mismo dibujo, girado.
      out.push(`<g transform="translate(${W - (tl.mostrar.minimapa ? met.minimapa : 0)},${Hn}) rotate(90)">${svgRegla(d, Th, cal)}</g>`);
      if (tl.mostrar.minimapa) out.push(`<g transform="translate(${W + met.regla},${Hn}) rotate(90)">${svgMinimapa(d, Th, cal)}</g>`);
      if (tl.cursor !== null && tl.cursor >= 0 && tl.cursor <= Th) {
        const absC = d.map.deU(tl.cursor + d.u0);
        const texto = textoFecha(absC, cal.codigo, { hora: d.regla && d.regla.unidad === 'hora', largo: false });
        const w = met.medir(texto, 'chico') + 14;
        out.push(`<g class="lt-cursor"><line x1="${Lz}" x2="${xr}" y1="${T(tl.cursor)}" y2="${T(tl.cursor)}"/><rect x="${n2(xr - w - 4)}" y="${n2(Hn + tl.cursor - 20)}" width="${n2(w)}" height="18" rx="4"/><text x="${n2(xr - w + 3)}" y="${n2(Hn + tl.cursor - 7)}">${esc(texto)}</text></g>`);
      }
      // La fila fija de nombres, arriba: cada carril en su columna.
      const cab = [`<rect class="lt-cabecera-fila" x="${Lz}" y="0" width="${Math.max(0, xr - Lz)}" height="${Hn}"/>`];
      const fila2 = Hn - 17;
      for (const n of d.nombres.filter((x) => x.tipo === 'ruta')) {
        const x = cx(n.yLinea);
        const actual = n.rutas.includes(tl.rutaActual) && !n.resumen;
        const hov = tl.hover && tl.hover.tipo === 'carril' && tl.hover.id.split('|')[0] === n.historia && n.rutas.includes(tl.hover.id.split('|')[1]);
        const puntos = n.colores.slice(0, 3).map((col, i) => `<circle cx="${n2(x - off + 10 + i * 8)}" cy="${fila2}" r="3.5" style="fill:${col}"/>`).join('');
        const tx = x - off + 7 + Math.min(3, n.colores.length) * 8 + 2;
        const dataLt = n.resumen ? '' : ` data-lt="carril:${esc(n.historia)}|${esc(n.rutas.at(-1))}"`;
        cab.push(`<g class="${cls('lt-nombre-v', actual && 'actual', hov && 'hover', n.propuesta && 'propuesta', n.resumen && 'resumen')}"${dataLt}><title>${esc(n.completo)}${n.sinEventos ? ' · sin eventos' : ''}${n.propuesta ? ' · propuesta' : ''}</title>${puntos}<text x="${n2(tx)}" y="${fila2 + 4}">${esc(cortar(n.texto, cw - (tx - (x - off)) - 6, actual ? 'fuerte' : 'titulo'))}</text></g>`);
      }
      for (const n of tl.historia === 'todas' ? d.nombres.filter((x) => x.tipo === 'historia') : []) {
        const x = cx(n.y) - off + 4;
        const plegar = n.todas ? `<g class="lt-plegar-v" data-act="tl-plegar-historia" data-historia="${esc(n.texto)}"><title>${n.plegada ? 'Abrir' : 'Plegar'} ${esc(n.texto)}</title><text x="${n2(x)}" y="13">${n.plegada ? '▸' : '▾'}</text></g>` : '';
        cab.push(`${plegar}<text class="lt-historia-v" x="${n2(x + (n.todas ? 13 : 0))}" y="13">${esc(cortar(n.texto, 3 * cw - 20, 'fuerte'))}</text>`);
      }
      out.push(`<g clip-path="url(#lt-clip-cab)">${cab.join('')}</g>`);
      out.push(`<line class="lt-sep" x1="0" x2="${xr}" y1="${Hn}" y2="${Hn}"/>`);
      out.push(`<text class="lt-eje-v" x="6" y="14">Eje · ${esc(cortar(cal.nombre, Math.max(20, Lz - 12), 'chico'))}</text>`);
      // Las pistas se pliegan desde su inicial, arriba de cada banda (no hay columna de nombres).
      for (const n of d.nombres.filter((x) => x.tipo === 'pista')) {
        const xa = d.altoPistas + d.altoArriba - n.y - n.alto / 2;
        if (xa < 4 || xa > Lz - 4) continue;
        out.push(`<g class="lt-pista-ini" data-act="tl-plegar-pista" data-id="${esc(n.id)}"><title>${esc(n.texto)} · ${n.plegada ? 'abrir' : 'plegar'} la pista</title><text x="${n2(xa)}" y="${Hn - 8}" text-anchor="middle">${esc(n.texto[0])}</text></g>`);
      }
      if (tl.medidor) out.push(svgMedidorTextoV(g));
      out.push('</svg>');
      return out.join('');
    }

    // El texto del medidor en vertical: la distancia entre sus dos fechas, a la izquierda de los carriles.
    function svgMedidorTextoV(g) {
      const { d, Hn, Lz } = g;
      const cal = calendario(indiceActual().eje);
      const a = Math.min(tl.medidor.a, tl.medidor.b);
      const b = Math.max(tl.medidor.a, tl.medidor.b);
      const texto = duracion(a, b, cal.codigo).texto;
      const w = met.medir(texto, 'chico') + 16;
      const ty = Hn + (d.X(a) + d.X(b)) / 2;
      return `<g class="lt-medidor-txt"><rect x="${Lz + 6}" y="${n2(ty - 10)}" width="${n2(w)}" height="20" rx="4"/><text x="${Lz + 14}" y="${n2(ty + 4)}">${esc(texto)}</text></g>`;
    }

    function capaCronoV(g, W) {
      const { d, Hn, xr, cx } = g;
      const out = [];
      const cal = calendario(indiceActual().eje);
      if (d.nivel === 'tarjetas') {
        for (const it of d.items) {
          if (!it.tarjeta || it.enRacimo) continue;
          const top = Hn + it.tarjeta.x0 - 8;
          if (top > Hn + g.Th + 40 || top + met.tarjetaAlto < Hn - 40) continue;
          out.push(htmlTarjeta(it, { left: cx(it.y) + it.radio + 8, top, ancho: met.tarjetaAncho, alto: met.tarjetaAlto, cal, h: histDe(it.historia), recorte: top < Hn ? Hn - top : 0 }));
        }
      }
      // Las ventanitas se acomodan con las mismas funciones de la horizontal, con el evento ya girado.
      const girado = (it) => ({ ...it, x: cx(it.y) - 14, y: Hn + it.x });
      const flotaId = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : tl.foco;
      if (flotaId && d.nivel !== 'tarjetas' && !tl.previa && !tl.menu) {
        const it = d.items.find((x) => x.ev.id === flotaId && x.forma !== 'contexto');
        if (it && it.x >= -10 && it.x <= g.Th + 10) out.push(htmlFlotante(girado(it), { yCarriles: Hn }, xr, cal, histDe(it.historia)));
      }
      if (tl.previa) {
        const it = d.items.find((x) => x.ev.id === tl.previa);
        if (it) out.push(htmlPrevia(it.ev, cx(it.y), Hn + it.x, xr, cal, histDe(it.historia)));
      }
      if (tl.hover && tl.hover.tipo === 'racimo') {
        const rc = d.racimos.find((x) => `${x.historia}|${x.id}` === tl.hover.id);
        if (rc) out.push(htmlRacimo({ ...rc, x0: cx(rc.y), x1: cx(rc.y), y: Hn + (rc.x0 + rc.x1) / 2 }, xr, cal));
      }
      for (const a of d.avisos || []) {
        out.push(`<div class="lt-aviso-bloque vertical" style="left:${n2(cx(a.y) - g.off + 4)}px;top:${Hn + 12}px;width:${g.cw - 8}px"><span>${esc(a.texto)}</span>${a.accion ? `<button type="button" class="small ghost" data-act="tl-ver-eje" data-valor="${esc(a.cal)}">${esc(a.accion)} ›</button>` : ''}</div>`);
      }
      out.push(htmlMenu(d, W), htmlDialogo(W));
      return `<div class="lt-capa">${out.join('')}</div>`;
    }

    // ── El Flujo en vertical: el orden baja y los carriles son columnas ──

    const nivelFlujoV = () => {
      const f = tl.flujo.anchoCol;
      const n = tl.detalle !== 'auto' ? tl.detalle : f >= met.tarjetaAlto + 24 ? 'tarjetas' : f >= 46 ? 'titulos' : f >= 22 ? 'estructura' : 'panorama';
      const max = DETALLE_MAX[estilo().detail];
      return max && NIVELES.indexOf(n) > NIVELES.indexOf(max) ? max : n;
    };
    const anchoColFlujoV = (nivel) => ({ panorama: 34, estructura: 74, titulos: met.colAncho + 12, tarjetas: met.tarjetaAncho + 36 })[nivel];

    function encuadreFlujoV(Th) {
      const cols = columnasFlujo(historiaActual(), { porFecha: tl.preguntas[1] === 'b', ocultas: tl.ocultas });
      tl.flujo.anchoCol = Math.max(14, Math.min(200, (Th - 40 - 150 - 60) / (cols.colFinales + 0.3)));
      tl.flujo.panX = 0;
      tl.flujo.panY = 0;
      tl.vert.panX = 0;
    }

    function modeloFlujoV(W, H) {
      const Hn = met.colCabecera + 22;
      const Rz = 58;
      const Th = H - Hn;
      if (tl.flujo.anchoCol === null) {
        encuadreFlujoV(Th);
        // Al abrir, en Títulos (se lee); «Todo» lo encuadra entero.
        tl.flujo.anchoCol = Math.max(52, tl.flujo.anchoCol);
      }
      const nivel = nivelFlujoV();
      const d = disponerFlujo(api.proyecto(), indiceActual(), { historia: tl.historia, anchoCol: tl.flujo.anchoCol, panX: tl.flujo.panX, panY: 0, ancho: Th, alto: W, detalle: nivel, detalleMax: DETALLE_MAX[estilo().detail] || null, preguntas: tl.preguntas, ocultas: tl.ocultas }, met);
      const cw = anchoColFlujoV(nivel);
      const nCols = d.filas.max - d.filas.min + 1;
      const total = nCols * cw;
      const panX = Math.max(0, Math.min(tl.vert.panX, Math.max(0, total - (W - Rz))));
      tl.vert.panX = panX;
      const xr = W - Rz;
      const off = 18;
      const cx = (f) => (f - d.filas.min) * cw + off - panX;
      // El eje de los carriles de `d` (y) pasa a fila (f) y de ahí a columna.
      const cxY = (y) => cx((y - d.Y(0)) / d.altoFila);
      return { d, Hn, Th, Rz, xr, cw, off, nivel, total, panX, cx, cxY, Lz: 0 };
    }

    function svgFlujoV(g, W, H) {
      const { d, Hn, Th, xr, cw, cx, cxY, off } = g;
      const h = historiaActual();
      const cal = calendario(indiceActual().eje);
      const T = (x) => n2(Hn + x);
      const nivel = d.nivel;
      const conTexto = nivel === 'titulos' || nivel === 'tarjetas';
      const hoverEv = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : null;
      const out = [`<svg class="lt-svg flujo vertical" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="lt-clip-carriles"><rect x="0" y="${Hn}" width="${W}" height="${Th}"/></clipPath><clipPath id="lt-clip-cab"><rect x="0" y="0" width="${xr}" height="${Hn}"/></clipPath></defs><rect class="lt-fondo" x="0" y="0" width="${W}" height="${H}"/>`];
      const anioBase = h.inicio !== null ? deAbs(h.inicio, cal.codigo).a : null;
      const conAnio = (a) => deAbs(a, cal.codigo).a !== anioBase;
      const c = [];
      // Grupos por capítulo: un recuadro a lo alto de la columna, con su nombre arriba.
      for (const gr of d.grupos) {
        const x = cx(gr.fila);
        const t0 = d.X(gr.col0) - 12;
        const t1 = d.X(gr.col1) + d.anchoCol - 8;
        if (Hn + t1 < Hn - 20 || Hn + t0 > H + 20) continue;
        c.push(`<g class="${cls('lt-grupo', gr.vacio && 'vacio')}"><rect x="${n2(x - off + 4)}" y="${T(t0)}" width="${n2(cw - 8)}" height="${n2(t1 - t0)}" rx="8"/>${conTexto || gr.vacio ? `<text x="${n2(x - off + 12)}" y="${n2(Hn + t0 + 12)}">${esc(cortar(gr.nombre, cw - 24, 'chico'))}</text>` : ''}</g>`);
      }
      for (const gl of d.globales) {
        c.push(`<rect class="lt-global-franja" x="${n2(cx(gl.y0 === undefined ? 0 : (gl.y0 - d.Y(0)) / d.altoFila) - 14)}" y="${T(gl.x - 10)}" width="${n2(cx((gl.y1 - d.Y(0)) / d.altoFila) - cx((gl.y0 - d.Y(0)) / d.altoFila) + 28)}" height="20" rx="10"/>`);
        if (conTexto) c.push(`<text class="lt-cab-global" x="${n2(cx((gl.y0 - d.Y(0)) / d.altoFila) - 8)}" y="${T(gl.x - 14)}" text-anchor="end">✦ ${esc(gl.ev.nombre)}</text>`);
      }
      // Carriles, con la espera tenue (pregunta 13).
      for (const l of d.lineas) {
        const x = cxY(l.y);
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
          c.push(`<line class="${cls('lt-carril', esp && 'espera', l.propuesta && 'propuesta', l.sinEventos && 'vacia')}" x1="${n2(x)}" x2="${n2(x)}" y1="${T(a)}" y2="${T(b)}" style="stroke:${l.color}"/>`);
        }
      }
      // Opciones y uniones: líneas con ángulo recto y esquinas redondeadas.
      const R = 8;
      for (const k of d.conexiones) {
        if (k.tipo === 'opcion') {
          const caja = cajaDecisionV(g, k.desde, h);
          const op = caja.opciones.find((o) => o.ruta === k.ruta);
          if (!op) continue;
          const xd = cxY(k.y);
          const xa = xd >= caja.xc ? caja.x1 : caja.x0;
          if (Math.abs(xd - caja.xc) < 2) continue;
          const dir = xd > xa ? 1 : -1;
          const tb = Hn + (k.xDestino !== null ? k.xDestino - 8 : k.desde.x + d.anchoCol);
          c.push(`<path class="lt-opcion-linea" d="M${n2(xa)},${n2(op.y)} H${n2(xd - dir * R)} Q${n2(xd)},${n2(op.y)} ${n2(xd)},${n2(op.y + R)} V${n2(Math.max(op.y + R, tb))}" style="stroke:${k.color}"/>`);
        } else {
          const xs = cxY(k.y);
          const xu = cx(k.hasta.fila);
          const ta = Hn + (k.x0 !== null ? k.x0 : k.hasta.x - d.anchoCol) + 6;
          const tu = Hn + k.hasta.x - 9;
          if (Math.abs(xs - xu) < 2) continue;
          const dir = xu > xs ? 1 : -1;
          const tm = Math.max(ta + 6, tu - 14);
          c.push(`<path class="lt-opcion-linea" d="M${n2(xs)},${n2(ta)} V${n2(tm - R)} Q${n2(xs)},${n2(tm)} ${n2(xs + dir * R)},${n2(tm)} H${n2(xu - dir * R)} Q${n2(xu)},${n2(tm)} ${n2(xu)},${n2(tm + R)} V${n2(tu)}" style="stroke:${k.color}"/>`);
        }
      }
      for (const s of d.compartidas) c.push(`<line class="lt-compartida" x1="${n2(cxY(s.y0))}" x2="${n2(cxY(s.y1))}" y1="${T(s.x)}" y2="${T(s.x)}"/>`);
      // Los finales: la línea larga baja hasta su tarjeta (que va en capaFlujoV).
      for (const f of d.finales) {
        const x = cx(f.fila);
        const l = d.lineas.find((q) => q.ruta === f.ruta);
        if (l) c.push(`<line class="lt-carril" x1="${n2(x)}" x2="${n2(x)}" y1="${T(l.x1)}" y2="${T(f.x)}" style="stroke:${f.color}"/>`);
      }
      const vistos = new Set();
      const resaltF = resaltadosFichas();
      for (const it of d.items) {
        const px = cxY(it.y);
        const py = Hn + it.x;
        if (py < Hn - d.anchoCol || py > H + 40) continue;
        const ev = it.ev;
        const color = it.forma === 'global' ? 'var(--color-lt-global)' : it.color;
        if (it.forma === 'capitulo') {
          c.push(`<circle class="lt-capitulo-punto" cx="${n2(px)}" cy="${n2(py)}" r="3" style="fill:${it.color}"/>`);
          continue;
        }
        if (it.forma === 'decision' && conTexto) {
          c.push(svgCajaDecisionV(g, it, h));
          continue;
        }
        const estado = ESTADO_CLASE[ev.estado] || '';
        const s = it.forma === 'normal' ? met.nodo / 2 : met.nodoEstructura / 2;
        const nd = nodoDeEstilo(it, s);
        c.push(`<g class="${cls('lt-n', it.forma, estado, hoverEv === ev.id && 'hover', tl.foco === ev.id && 'foco', resaltF && (resaltF.has(ev.id) ? 'resaltado' : 'atenuada'))}" data-lt="fitem:${esc(it.id)}" data-ev="${esc(ev.id)}" style="--c:${colorDeNodo(it, color)}"><title>${esc(ev.nombre)}</title>${forma(nd.forma, px, py, nd.s, 'class="lt-forma"')}${textoNodo(nd, px, py)}<circle class="lt-hit" cx="${n2(px)}" cy="${n2(py)}" r="10"/></g>`);
        if (vistos.has(ev.id)) continue;
        vistos.add(ev.id);
        if (it.forma === 'global' || nivel === 'tarjetas') continue;
        if (!conTexto && !(nivel === 'estructura' && it.forma !== 'normal')) continue;
        const lineas = partir(ev.nombre, cw - 34, it.forma === 'normal' ? 'titulo' : 'fuerte');
        c.push(`<text class="${cls('lt-rot', it.forma !== 'normal' && 'estructural', estado)}" x="${n2(px + 11)}" y="${n2(py + 4 - (lineas.length - 1) * 7)}">${lineas.map((l, i) => `<tspan x="${n2(px + 11)}" dy="${i ? 14 : 0}">${esc(l)}</tspan>`).join('')}</text>`);
        if (conTexto) {
          const fecha = it.sinFecha ? 'sin fecha' : `${it.atras ? '↶ ' : ''}${textoFecha(ev.ancla, cal.codigo, { anio: it.atras || conAnio(ev.ancla) })}`;
          c.push(`<text class="${cls('lt-fecha-txt', it.atras && 'atras', it.sinFecha && 'sin')}" x="${n2(px + 11)}" y="${n2(py + 4 + (lineas.length > 1 ? 14 : 0) + 13)}">${esc(fecha)}</text>`);
        }
      }
      out.push(`<g clip-path="url(#lt-clip-carriles)">${c.join('')}</g>`);
      // La regla de la derecha: la fecha de cada fila (horizontal), con ≈ en los saltos grandes.
      out.push(`<g class="lt-regla"><rect class="lt-regla-fondo" x="${xr}" y="${Hn}" width="${W - xr}" height="${Th}"/><line class="lt-regla-sep" x1="${xr}" x2="${xr}" y1="${Hn}" y2="${H}"/>`);
      let fin = -Infinity;
      for (const t of d.regla) {
        const y = Hn + t.x;
        if (y < Hn - 10 || y > H + 10) continue;
        if (t.salto) out.push(`<text class="lt-regla-ondas" x="${xr + 6}" y="${n2(y - d.anchoCol / 2 + 4)}">≈</text>`);
        const texto = rangoCorto(t.desde, t.hasta, cal.codigo);
        out.push(`<line class="lt-raya" x1="${xr}" x2="${xr + 6}" y1="${n2(y)}" y2="${n2(y)}"/>`);
        if (y - 6 > fin + 2) {
          out.push(`<text class="lt-regla-txt" x="${xr + 10}" y="${n2(y + 4)}">${esc(cortar(texto, W - xr - 12, 'chico'))}</text>`);
          fin = y + 6;
        }
      }
      out.push('</g>');
      // La fila fija arriba: la historia y los nombres de las rutas.
      const cab = [`<rect class="lt-cabecera-fila" x="0" y="0" width="${xr}" height="${Hn}"/>`];
      cab.push(`<text class="lt-flujo-titulo chico" x="8" y="15">${esc(d.historia.toUpperCase())}</text><text class="lt-flujo-cuentas" x="${n2(12 + met.medir(d.historia.toUpperCase(), 'fuerte'))}" y="15">${esc(d.cuentas)}</text>`);
      const filas = new Map();
      for (const n of d.nombres) {
        if (!filas.has(n.fila)) filas.set(n.fila, []);
        filas.get(n.fila).push(n);
      }
      for (const ns of filas.values()) {
        const x = cx(ns[0].fila);
        const texto = ns.length > 2 ? `${ns[0].nombre} › … › ${ns.at(-1).nombre}` : ns.map((n) => n.nombre).join(' › ');
        const puntos = ns.slice(0, 3).map((n, i) => `<circle cx="${n2(x - off + 10 + i * 8)}" cy="${Hn - 16}" r="3.5" style="fill:${n.color}"/>`).join('');
        const tx = x - off + 7 + Math.min(3, ns.length) * 8 + 2;
        cab.push(`<g class="lt-nombre-v" data-lt="carril:${esc(d.historia)}|${esc(ns.at(-1).ruta)}"><title>${esc(ns.map((n) => n.nombre).join(' › '))}</title>${puntos}<text x="${n2(tx)}" y="${Hn - 12}">${esc(cortar(texto, cw - (tx - (x - off)) - 6, 'titulo'))}</text></g>`);
      }
      out.push(`<g clip-path="url(#lt-clip-cab)">${cab.join('')}</g><line class="lt-sep" x1="0" x2="${xr}" y1="${Hn}" y2="${Hn}"/></svg>`);
      return out.join('');
    }

    // La caja de una decisión en vertical: centrada en su carril, con las opciones apiladas hacia abajo.
    function cajaDecisionV(g, it, h) {
      const ev = it.ev;
      const conTexto = tl.preguntas[9] === 'b';
      const filaOp = conTexto ? 30 : 18;
      const ancho = Math.min(g.cw - 14, 220);
      const alto = 22 + ev.decision.length * filaOp + 6;
      const xc = g.cx(it.fila);
      const x0 = xc - 14;
      const y0 = g.Hn + it.x - 14;
      const opciones = ev.decision.map((k, i) => ({ ruta: k, nombre: h.rutas.get(k).nombre, color: h.rutas.get(k).color, texto: TEXTO_OPCION[k] || '', y: y0 + 22 + i * filaOp + filaOp / 2 }));
      return { x0, y0, x1: x0 + ancho, xc, ancho, alto, opciones, filaOp, conTexto };
    }
    function svgCajaDecisionV(g, it, h) {
      const k = cajaDecisionV(g, it, h);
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

    function capaFlujoV(g, W) {
      const { d, Hn, xr, cx } = g;
      const out = [];
      const h = historiaActual();
      const cal = calendario(indiceActual().eje);
      for (const f of d.finales) {
        out.push(htmlTarjeta({ ev: f.ev, ruta: f.ruta, forma: 'final', clave: `final:${f.ev.id}` }, { left: cx(f.fila) - 14, top: Hn + f.x, ancho: f.ancho, alto: f.y1 - f.y0, cal, h, grande: d.nivel !== 'estructura' && d.nivel !== 'panorama' }));
      }
      if (d.nivel === 'tarjetas') {
        const vistos = new Set();
        for (const it of d.items) {
          if (!it.ev || it.forma === 'capitulo' || it.forma === 'decision' || it.forma === 'global' || vistos.has(it.ev.id)) continue;
          vistos.add(it.ev.id);
          out.push(htmlTarjeta({ ...it, clave: it.id }, { left: g.cxY(it.y) + 12, top: Hn + it.x - 14, ancho: Math.min(met.tarjetaAncho, g.cw - 30), alto: met.tarjetaAlto, cal, h }));
        }
      }
      const girado = (it) => ({ ...it, x: g.cxY(it.y) - 14, y: Hn + it.x });
      const flotaId = tl.hover && tl.hover.tipo === 'item' ? tl.hover.id : null;
      if (flotaId && d.nivel !== 'tarjetas' && !tl.previa) {
        const it = d.items.find((x) => x.ev && x.ev.id === flotaId);
        if (it) out.push(htmlFlotante({ ...girado(it), suelta: false }, { yCarriles: Hn }, xr, cal, h));
      }
      if (tl.previa) {
        const it = d.items.find((x) => x.ev && x.ev.id === tl.previa) || d.finales.find((f) => f.ev.id === tl.previa);
        if (it) out.push(htmlPrevia(it.ev, it.fila !== undefined && it.x !== undefined && it.ev ? g.cx(it.fila) : 0, Hn + (it.x !== undefined ? it.x : 0), xr, cal, h));
      }
      out.push(htmlMenu(d, W), htmlDialogo(W));
      return `<div class="lt-capa">${out.join('')}</div>`;
    }

    // ── La Infografía (3.11): el Flujo vertical con «las demás: ocultar»; una sola línea con tarjetas grandes numeradas ──

    function modeloInfografia(W, H, mini = false) {
      const h = historiaActual();
      const k = tl.rutaActual && h.rutas.has(tl.rutaActual) ? tl.rutaActual : 'principal';
      const rec = lineaRecta(h, k);
      const evs = rec.eventos.filter((e) => e.ancla !== null).sort((a, b) => a.ancla - b.ancla);
      const ancho = mini ? Math.floor((W - 60) / 2) : Math.min(met.tarjetaAncho + 40, Math.floor((W - 90) / 2));
      const alto = mini ? 46 : met.tarjetaAlto - 20;
      const paso = alto + (mini ? 12 : 36);
      const eje = Math.round(W / 2);
      const Hn = met.colCabecera;
      const lista = evs.map((ev, i) => {
        const ruta = rec.rutaEn(ev);
        const lado = i % 2 ? 1 : -1;
        return { ev, ruta, n: i + 1, y: 40 + i * paso + alto / 2, lado, color: h.rutas.get(ruta).color, forma: ev.global ? 'global' : formaDe(ev, h, ruta) };
      });
      const total = 80 + lista.length * paso;
      const pan = Math.max(0, Math.min(tl.flujo.panY, Math.max(0, total - (H - Hn))));
      tl.flujo.panY = pan;
      return { h, k, rec, lista, ancho, alto, paso, eje, Hn, total, pan, W, H };
    }

    function svgInfografia(g, mini = false) {
      const { lista, eje, Hn, pan, W, H, h } = g;
      const cal = calendario(indiceActual().eje);
      const out = [`<svg class="lt-svg flujo vertical infografia" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="lt-clip-carriles"><rect x="0" y="${Hn}" width="${W}" height="${H - Hn}"/></clipPath></defs><rect class="lt-fondo" x="0" y="0" width="${W}" height="${H}"/>`];
      const c = [];
      const Y = (y) => n2(Hn + y - pan);
      // La línea, del color de la ruta de cada tramo.
      for (let i = 0; i < lista.length; i++) {
        const a = lista[i];
        const b = lista[i + 1];
        const y1 = b ? b.y : a.y + 40;
        c.push(`<line class="lt-carril actual" x1="${eje}" x2="${eje}" y1="${Y(i === 0 ? a.y - 30 : a.y)}" y2="${Y(y1)}" style="stroke:${a.color}"/>`);
      }
      for (const it of lista) {
        const ev = it.ev;
        const estado = ESTADO_CLASE[ev.estado] || '';
        // Un hilo del nodo a su tarjeta.
        if (mini) c.push(`<rect class="lt-info-tarjeta" x="${n2(it.lado < 0 ? eje - 18 - g.ancho : eje + 18)}" y="${n2(Hn + it.y - pan - g.alto / 2)}" width="${g.ancho}" height="${g.alto}" rx="6"/>`);
        c.push(`<line class="lt-info-hilo" x1="${eje}" x2="${it.lado < 0 ? eje - 18 : eje + 18}" y1="${Y(it.y)}" y2="${Y(it.y)}" style="stroke:${it.color}"/>`);
        c.push(`<g class="${cls('lt-n', 'lt-numerado', it.forma, estado, tl.hover && tl.hover.id === ev.id && 'hover', tl.foco === ev.id && 'foco')}" data-lt="fitem:${esc(`${ev.id}@${it.ruta}`)}" data-ev="${esc(ev.id)}" style="--c:${it.color}"><title>${esc(ev.nombre)}</title><circle class="lt-forma" cx="${eje}" cy="${Y(it.y)}" r="12"/><text class="lt-num-txt" x="${eje}" y="${n2(Hn + it.y - pan + 4)}" text-anchor="middle">${it.n}</text></g>`);
      }
      // Lo que sigue: los muñones de las opciones que no se tomaron (3.7).
      out.push(`<g clip-path="url(#lt-clip-carriles)">${c.join('')}</g>`);
      out.push(`<rect class="lt-cabecera-fila" x="0" y="0" width="${W}" height="${Hn}"/><text class="lt-flujo-titulo chico" x="12" y="21">${esc(h.nombre.toUpperCase())}</text><text class="lt-flujo-cuentas" x="${n2(18 + met.medir(h.nombre.toUpperCase(), 'fuerte'))}" y="21">${esc(`Infografía de «${h.rutas.get(g.k).nombre}» · ${lista.length} escenas · ${cal.nombre}`)}</text><line class="lt-sep" x1="0" x2="${W}" y1="${Hn}" y2="${Hn}"/></svg>`);
      return out.join('');
    }

    function capaInfografia(g, W) {
      const { lista, eje, Hn, pan, h } = g;
      const cal = calendario(indiceActual().eje);
      const out = [];
      for (const it of lista) {
        const top = Hn + it.y - pan - g.alto / 2;
        if (top > g.H + 10 || top + g.alto < Hn - 10) continue;
        const left = it.lado < 0 ? eje - 18 - g.ancho : eje + 18;
        out.push(htmlTarjeta({ ev: it.ev, ruta: it.ruta, forma: it.forma, clave: `${it.ev.id}@${it.ruta}` }, { left, top, ancho: g.ancho, alto: g.alto, cal, h, grande: true, num: it.n, recorte: top < Hn ? Hn - top : 0 }));
      }
      if (tl.previa) {
        const it = lista.find((x) => x.ev.id === tl.previa);
        if (it) out.push(htmlPrevia(it.ev, eje, Hn + it.y - pan, W, cal, h));
      }
      out.push(htmlMenu({ items: [] }, W), htmlDialogo(W));
      return `<div class="lt-capa">${out.join('')}</div>`;
    }

    // ── Clic derecho (3.10), Dividir y Unir, y lo que se escribe ──

    const TRAZOS = [['solida', 'Sólida', 'solid'], ['discontinua', 'Discontinua', 'dashed'], ['punteada', 'Punteada', 'dotted']];
    const trazoArchivo = (t) => (TRAZOS.find((x) => x[0] === t) || TRAZOS[0])[2];

    function eventoPorId(id) {
      for (const h of indiceActual().historias) {
        const ev = h.eventos.find((x) => x.id === id);
        if (ev) return { ev, h };
      }
      return null;
    }
    const claveHist = (h) => h.nombre.toLowerCase();

    // La cabecera de un evento como está escrita (§4.3, «+++event»), con `cambios` encima: para el antes y el después.
    function cabeceraEvento(ev, cambios = {}) {
      const f = { ...ev.fuente, ...cambios };
      const lista = (v) => (Array.isArray(v) ? `[${v.join(', ')}]` : v);
      const conHora = (t) => (f.hora ? t.replace(/^([^@]*)(@.*)?$/, (_, x, cal) => `${x} ${f.hora}${cal || ''}`) : t);
      const lineas = ['+++event', '---', `id: ${ev.id}`, `event: ${ev.nombre}`];
      if (f.fechas) lineas.push(`time: ${lista(f.fechas)}`);
      else if (f.fecha) lineas.push(`time: ${conHora(f.fecha)}`);
      if (f.route !== undefined) lineas.push(`route: ${lista(f.route)}`);
      if (f.branches && f.branches.length) lineas.push(`branches: ${lista(f.branches)}`);
      if (f.joins && f.joins.length) lineas.push(`joins: ${lista(f.joins)}`);
      if (f.global) lineas.push('global: true');
      lineas.push('---');
      return lineas.join('\n');
    }

    // `settings.json › timeline` (4.3: `lines`, `routeOrder` y `highlights` quedan como hoy).
    function settingsTimeline() {
      const lines = {};
      const niveles = Object.entries(tl.lineas.niveles).filter(([, t]) => t !== 'solida');
      if (niveles.length) lines.levels = Object.fromEntries(niveles.map(([n, t]) => [n, { stroke: trazoArchivo(t) }]));
      const rutas = Object.entries(tl.lineas.rutas);
      if (rutas.length) lines.routes = Object.fromEntries(rutas.map(([k, t]) => [k, { stroke: trazoArchivo(t) }]));
      const routeOrder = Object.fromEntries(Object.entries(tl.orden).filter(([, o]) => o && o.length).map(([hn, o]) => [hn.toLowerCase(), o.map((k) => `${hn.toLowerCase()}|${k}`)]));
      return { timeline: { design: tl.diseno, ...(tl.propios.length ? { designs: Object.fromEntries(tl.propios.map((x) => [x.nombre, x.raw])) } : {}), ...(Object.keys(lines).length ? { lines } : {}), ...(Object.keys(routeOrder).length ? { routeOrder } : {}), highlights: [...tl.destacados] } };
    }
    const jsonTexto = (o) => JSON.stringify(o, null, 2);

    // Deja lo escrito para «Ver archivo» y lo abre (✅ §7.4: lo que se escribe se muestra).
    function escribir(titulo, archivo, antes, despues, nota = '') {
      tl.escrito = { titulo, archivo, antes, despues, nota };
      tl.menu = null;
      if (api.verArchivo) api.verArchivo();
      else api.render();
    }
    // Cambia `settings.json` con `fn` y muestra el antes y el después.
    function cambiarSettings(titulo, fn) {
      const antes = jsonTexto(settingsTimeline());
      fn();
      escribir(titulo, '.narralith/settings.json', antes, jsonTexto(settingsTimeline()));
    }

    // Lo que ofrece cada menú: { cab, items }. Un ítem: { accion, texto, valor, apagado, motivo } · 'sep' ·
    // { tipo: 'trazo', texto, actual } · { tipo: 'color' }.
    function menuDe(m) {
      const it = (accion, texto, extra = {}) => ({ accion, texto, ...extra });
      if (m.tipo === 'evento') {
        const x = eventoPorId(m.id);
        if (!x) return null;
        const { ev, h } = x;
        const cal = calendario(indiceActual().eje);
        const r = !ev.global ? h.rutas.get(ev.rutas[0]) : null;
        const esDecision = ev.decision && ev.decision.length;
        const esUnion = ev.union && ev.union.length;
        const sinGlobal = esDecision ? 'Una decisión no puede ser global (§7.4)' : esUnion ? 'Una unión no puede ser global (§7.4)' : ev.compartida ? 'Una escena compartida ya dice sus rutas (§7.4)' : ev.ancla === null ? 'Un suceso global necesita fecha (§7.4)' : '';
        const destacado = tl.destacados.includes(ev.id);
        return {
          cab: `${ev.nombre} · ${fechaEvento(ev, cal)} · ${rutaTexto(h, ev)} · ${ev.archivo.replace(/^Manuscrito\//, '').replace(/\.md$/, '')}`,
          items: [
            it('abrir', 'Abrir'),
            it('parrafo', 'Ir al párrafo'),
            it('ficha', 'Abrir ficha', { apagado: !ev.ficha, motivo: 'El evento no tiene ficha' }),
            'sep',
            it('dividir', esDecision ? 'Dividir aquí… (ya es una decisión)' : 'Dividir aquí…', { apagado: ev.global || ev.compartida, motivo: 'No se ofrece en un suceso global ni en una escena compartida (§7.6)' }),
            it('unir', esUnion ? 'Unir aquí… (ya es una unión)' : 'Unir aquí…', { apagado: ev.global || ev.ancla === null, motivo: ev.global ? 'Un suceso global no es de ninguna ruta' : 'Sin fecha no se sabe qué rutas existen ese día' }),
            it('global', ev.global ? '✓ Suceso global' : 'Suceso global', { apagado: Boolean(sinGlobal), motivo: sinGlobal }),
            'sep',
            it('destacar', destacado ? 'Quitar el destacado' : 'Destacar'),
            ...(r ? [{ tipo: 'trazo', texto: `Línea de ${r.nombre}`, actual: tl.lineas.rutas[r.clave] || tl.lineas.niveles[r.nivel] || 'solida' }] : []),
            it('medir', 'Medir desde aquí', { apagado: ev.ancla === null, motivo: 'El evento no tiene fecha' }),
          ],
        };
      }
      if (m.tipo === 'ruta') {
        const [hn, k] = m.id.split('|');
        const h = histDe(hn);
        const r = h.rutas.get(k);
        if (!r) return null;
        const principal = k === 'principal';
        const normal = tl.lasDemas !== 'ocultar' && !tl.historiasPlegadas.has(hn);
        return {
          cab: `${r.nombre} · nivel ${r.nivel} · ${r.eventos.length} ${r.eventos.length === 1 ? 'evento' : 'eventos'}${r.estado ? ` · ${(C.estados[r.estado] || {}).nombre || r.estado}` : ''}`,
          items: [
            it('ver-como', tl.rutaActual === k ? '✓ Ruta actual' : 'Ver como ruta actual'),
            it('ocultar', 'Ocultar', { apagado: principal, motivo: 'La Principal no se oculta' }),
            it('solo-rama', 'Solo esta rama', { apagado: principal, motivo: 'La Principal no tiene hermanas' }),
            'sep',
            { tipo: 'trazo', texto: 'Línea', actual: tl.lineas.rutas[k] || tl.lineas.niveles[r.nivel] || 'solida' },
            r.ficha ? { tipo: 'color' } : it('color', 'Color…', { apagado: true, motivo: 'Sin ficha de ruta: el color va en su ficha (✅ §7.6)' }),
            'sep',
            it('ficha-ruta', r.ficha ? 'Abrir ficha de la ruta' : 'Abrir la decisión', { apagado: !r.ficha && !r.nace, motivo: 'Sin ficha ni decisión' }),
            it('arriba', 'Mover arriba', { apagado: !normal, motivo: 'Solo con las demás a la vista' }),
            it('abajo', 'Mover abajo', { apagado: !normal, motivo: 'Solo con las demás a la vista' }),
            it('acomodar', 'Acomodar solas', { apagado: !(tl.orden[hn] && tl.orden[hn].length), motivo: 'Ya están en el orden automático' }),
          ],
        };
      }
      if (m.tipo === 'ctx') {
        const c = (ctxTodo || []).find((x) => x.id === m.id);
        if (!c) return null;
        const pista = { era: 'eras', suceso: 'sucesos', vida: 'vidas', otra: 'otras' }[c.tipo] || 'calendario';
        const destacado = c.ruta && tl.destacados.includes(c.ruta);
        return {
          cab: tituloCtx({ c }, calendario(indiceActual().eje)).replace(/ Resalta.*$/, ''),
          items: [
            it('ficha-ctx', 'Abrir ficha', { apagado: !c.ruta, motivo: 'Es del calendario: se ve en el calendario' }),
            it('destacar-ctx', destacado ? 'Quitar el destacado' : 'Destacar', { apagado: !c.ruta }),
            ...(c.tipo === 'suceso' && c.hijas && c.hijas.length ? [it('partes', tl.partesCerradas.has(c.ruta) ? `Abrir sus partes (${c.hijas.length})` : `Plegar sus partes (${c.hijas.length})`)] : []),
            it('ocultar-pista', `Ocultar la pista ${{ eras: 'Eras', sucesos: 'Sucesos', vidas: 'Vidas', otras: 'Otras fechas', calendario: 'Calendario' }[pista]}`, { valor: pista }),
          ],
        };
      }
      if (m.tipo === 'lienzo') {
        const cal = calendario(indiceActual().eje);
        return {
          cab: textoFecha(m.abs, cal.codigo, { largo: true }),
          items: [it('encuadrar', 'Encuadrar todo'), it('ultima', 'Ir a la última fecha'), it('medir', 'Medir desde aquí'), it('ver-dia', 'Ver este día en el calendario')],
        };
      }
      return null;
    }

    function htmlMenu(d, W) {
      const m = tl.menu;
      if (!m) return '';
      if (m.auto) {
        const it = (d.items || []).find((x) => x.ev && x.ev.id === m.id);
        if (!it) return '';
        m.x = it.x + 14;
        m.y = it.y + 12;
        delete m.auto;
      }
      const def = menuDe(m);
      if (!def) return '';
      const ancho = 272;
      const H = ultimo ? ultimo.H : 600;
      // El alto que va a tener (para que no se salga por abajo): la cabecera y cada fila según su tipo.
      const alto = 56 + def.items.reduce((s, x) => s + (x === 'sep' ? 9 : x.tipo === 'trazo' ? 60 : x.tipo === 'color' ? 34 : 28), 0);
      const left = Math.min(Math.max(m.x, 6), W - ancho - 6);
      const top = Math.min(Math.max(m.y, 8), Math.max(8, H - alto - 8));
      const filas = def.items.map((x) => {
        if (x === 'sep') return '<div class="lt-menu-sep"></div>';
        if (x.tipo === 'trazo') return `<div class="lt-menu-fila"><span>${esc(x.texto)}</span><span class="seg-group">${TRAZOS.map(([v, t]) => `<button type="button" class="seg" aria-pressed="${v === x.actual}" data-act="tl-menu" data-accion="linea" data-valor="${v}">${t}</button>`).join('')}</span></div>`;
        if (x.tipo === 'color') return `<div class="lt-menu-fila"><span>Color</span><span class="lt-muestras">${Array.from({ length: 8 }, (_, i) => `<button type="button" class="lt-muestra" style="background:var(--color-route-${i + 1})" title="Color ${i + 1} de fábrica" data-act="tl-menu" data-accion="color" data-valor="${i + 1}"></button>`).join('')}</span></div>`;
        return `<button type="button" class="lt-menu-item" data-act="tl-menu" data-accion="${x.accion}"${x.valor ? ` data-valor="${esc(x.valor)}"` : ''}${x.apagado ? ` disabled title="${esc(x.motivo || '')}"` : ''}>${esc(x.texto)}</button>`;
      });
      return `<div class="lt-menu pop" data-pop style="left:${n2(left)}px;top:${n2(top)}px;width:${ancho}px"><div class="lt-menu-cab">${esc(def.cab)}</div>${filas.join('')}</div>`;
    }

    // Dividir aquí / Unir aquí (✅ §7.4, 🔧 §7.6): piden las rutas y muestran lo que se va a escribir.
    function abrirDialogo(tipo, evId) {
      const { ev, h } = eventoPorId(evId);
      if (tipo === 'dividir') tl.dialogo = { tipo, evId, rutas: ev.fuente.branches ? [...ev.fuente.branches] : ['', ''] };
      else tl.dialogo = { tipo, evId, rutas: ev.fuente.joins ? [...ev.fuente.joins] : [], historia: h.nombre };
      tl.menu = null;
    }
    function cambiosDialogo() {
      const g = tl.dialogo;
      const rutas = g.rutas.map((x) => x.trim()).filter(Boolean);
      return g.tipo === 'dividir' ? { branches: rutas } : { joins: rutas };
    }
    function htmlDialogo(W) {
      const ventana = htmlVentanaDiseno(W);
      const g = tl.dialogo;
      if (!g) return ventana;
      const x = eventoPorId(g.evId);
      if (!x) return ventana;
      const { ev, h } = x;
      const ancho = 360;
      const left = Math.max(6, Math.min(W - ancho - 6, W / 2 - ancho / 2));
      let cuerpo;
      if (g.tipo === 'dividir') {
        const filas = g.rutas.map((v, i) => `<input class="field" autocomplete="off" spellcheck="false" placeholder="Nombre de la ruta" value="${esc(v)}" data-ui="tl-dividir-ruta" data-i="${i}">`).join('');
        const una = g.rutas.filter((v) => v.trim()).length === 1;
        cuerpo = `<p class="pop-note">Las rutas que nacen en «${esc(ev.nombre)}». Hacen falta dos o más: con una sola la decisión se marcaría rota. Vacía, se quita <code>branches</code>.</p><div class="lt-dialogo-campos">${filas}</div><button type="button" class="small ghost" data-act="tl-dialogo-otra">+ otra ruta</button>${una ? '<p class="pop-note lt-dialogo-aviso">Con una sola ruta la decisión queda rota (§7.4).</p>' : ''}`;
      } else {
        const opciones = [...h.rutas.values()].filter((r) => r.clave !== 'principal' && r.clave !== ev.rutas[0] && ev.ancla !== null && existe(r, ev.ancla));
        const sigue = h.rutas.get(ev.rutas[0]);
        const filas = opciones
          .map((r) => {
            const otra = r.une && r.une !== ev;
            const marcada = g.rutas.map(clave).includes(r.clave);
            return `<label class="check${otra ? ' muted' : ''}"${otra ? ` title="Ya se une en «${esc(r.une.nombre)}»"` : ''}><input type="checkbox" data-ui="tl-unir-ruta" data-nombre="${esc(r.nombre)}"${marcada ? ' checked' : ''}${otra ? ' disabled' : ''}> <span class="lt-punto" style="background:${r.color}"></span> ${esc(r.nombre)}${otra ? ` · ya se une en «${esc(r.une.nombre)}»` : ''}</label>`;
          })
          .join('');
        cuerpo = `<p class="pop-note">Las rutas que terminan en «${esc(ev.nombre)}»: las que existen ese día, sin la Principal ni la del evento.</p><div class="checks lt-dialogo-campos">${filas || '<span class="muted">Ninguna ruta existe ese día.</span>'}</div><p class="pop-note">La historia sigue por <b>${esc(sigue ? sigue.nombre : 'Principal')}</b>, la ruta del evento.</p>`;
      }
      const despues = cabeceraEvento(ev, cambiosDialogo());
      return `<div class="lt-dialogo pop" data-pop style="left:${n2(left)}px;top:${n2(48)}px;width:${ancho}px"><div class="pop-title">${g.tipo === 'dividir' ? 'Dividir aquí' : 'Unir aquí'}</div>${cuerpo}<p class="pop-label">Se va a escribir en ${esc(ev.archivo.replace(/^Manuscrito\//, ''))}</p><pre class="lt-dialogo-pre">${esc(despues)}</pre><div class="pop-buttons left"><button type="button" class="small" data-act="tl-dialogo-escribir">Escribir</button><button type="button" class="small ghost" data-act="tl-dialogo-cerrar">Cancelar</button></div></div>${ventana}`;
    }

    // Lo que hace cada opción de los menús.
    function accionMenu(accion, valor) {
      const m = tl.menu;
      if (!m) return;
      const cal = calendario(indiceActual().eje);
      if (m.tipo === 'evento') {
        const { ev, h } = eventoPorId(m.id);
        const r = !ev.global ? h.rutas.get(ev.rutas[0]) : null;
        if (accion === 'abrir') {
          tl.previa = ev.id;
          tl.foco = ev.id;
        } else if (accion === 'parrafo') return void ((tl.menu = null), api.abrirTexto(ev.archivo));
        else if (accion === 'ficha') return void ((tl.menu = null), api.abrirFicha(ev.ficha));
        else if (accion === 'dividir' || accion === 'unir') abrirDialogo(accion, ev.id);
        else if (accion === 'global') {
          return escribir('Suceso global', ev.archivo, cabeceraEvento(ev), cabeceraEvento(ev, { global: !ev.global }), ev.global ? 'Se quita `global: true`: el evento vuelve a su ruta.' : 'Se escribe `global: true`: pasa en todas las rutas que existen ese día (§7.4). La maqueta solo muestra lo que se escribiría.');
        } else if (accion === 'destacar') {
          return cambiarSettings(tl.destacados.includes(ev.id) ? 'Quitar el destacado' : 'Destacar', () => {
            tl.destacados = tl.destacados.includes(ev.id) ? tl.destacados.filter((x) => x !== ev.id) : [...tl.destacados, ev.id];
          });
        } else if (accion === 'linea' && r) {
          return cambiarSettings(`Línea de ${r.nombre}`, () => {
            tl.lineas.rutas = { ...tl.lineas.rutas, [r.clave]: valor };
          });
        } else if (accion === 'medir') {
          tl.medidor = { a: ev.ancla, b: ev.ancla, siguiendo: true };
          aviso('Mueve el mouse hasta otro punto y haz clic para fijar la medida; Esc la quita.');
        }
      } else if (m.tipo === 'ruta') {
        const [hn, k] = m.id.split('|');
        const h = histDe(hn);
        const r = h.rutas.get(k);
        if (accion === 'ver-como') {
          tl.rutaActual = k;
          aviso(`Ruta actual: ${r.nombre}.`);
        } else if (accion === 'ocultar') tl.ocultas = new Set([...tl.ocultas, k]);
        else if (accion === 'solo-rama') {
          tl.ocultas = new Set([...tl.ocultas, ...[...h.rutas.values()].filter((x) => x.nivel === r.nivel && x.clave !== k).map((x) => x.clave)]);
          tl.ocultas.delete(k);
        } else if (accion === 'linea') {
          return cambiarSettings(`Línea de ${r.nombre}`, () => {
            tl.lineas.rutas = { ...tl.lineas.rutas, [k]: valor };
          });
        } else if (accion === 'color') return cambiarColor(h, r, Number(valor));
        else if (accion === 'ficha-ruta') {
          tl.menu = null;
          if (r.ficha) return api.abrirFicha(r.ficha);
          tl.previa = r.nace.id;
        } else if (accion === 'arriba' || accion === 'abajo') moverRuta(hn, k, accion === 'arriba' ? -1 : 1);
        else if (accion === 'acomodar') tl.orden = { ...tl.orden, [hn]: null };
      } else if (m.tipo === 'ctx') {
        const c = (ctxTodo || []).find((x) => x.id === m.id);
        if (accion === 'ficha-ctx') return void ((tl.menu = null), api.abrirFicha(c.ruta));
        if (accion === 'destacar-ctx') {
          return cambiarSettings(tl.destacados.includes(c.ruta) ? 'Quitar el destacado' : 'Destacar', () => {
            tl.destacados = tl.destacados.includes(c.ruta) ? tl.destacados.filter((x) => x !== c.ruta) : [...tl.destacados, c.ruta];
          });
        }
        if (accion === 'partes') {
          if (tl.partesCerradas.has(c.ruta)) tl.partesCerradas.delete(c.ruta);
          else tl.partesCerradas.add(c.ruta);
        } else if (accion === 'ocultar-pista') {
          tl.mostrar[valor] = false;
          aviso('Se vuelve a mostrar desde Herramientas › Mostrar.');
        }
      } else if (m.tipo === 'lienzo') {
        if (accion === 'encuadrar') preset('todo');
        else if (accion === 'ultima') acciones['tl-ultima']();
        else if (accion === 'medir') {
          tl.medidor = { a: m.abs, b: m.abs, siguiendo: true };
          aviso('Mueve el mouse hasta otro punto y haz clic para fijar la medida; Esc la quita.');
        } else if (accion === 'ver-dia') aviso(`Abriría la vista previa del ${textoFecha(m.abs, cal.codigo, { largo: true })} en el calendario (§5.4), con su timeline chica.`);
      }
      tl.menu = null;
      api.render();
    }

    // Color… (✅ §7.6): escribe el `color:` de la ficha de la ruta (y la timeline lo toma de ahí).
    function cambiarColor(h, r, n) {
      const ficha = api.proyecto().fichas[r.ficha];
      const hex = colorHex(`var(--color-route-${n})`);
      const antesCab = { ...ficha.cab };
      ficha.cab.color = hex;
      ixDe = null;
      const yaml = (cab) => ['---', ...Object.entries(cab).map(([k, v]) => `${k}: ${v === '' ? '""' : Array.isArray(v) ? `[${v.join(', ')}]` : v}`), '---'].join('\n');
      escribir(`Color de ${r.nombre}`, r.ficha, yaml(antesCab), yaml(ficha.cab), 'El color de una ruta vive en su ficha (✅ §7.6): la columna de nombres, los carriles y la ficha lo toman de ahí.');
    }
    // El color de un token en `#rrggbb` (lo que escribiría la ficha), leído del navegador.
    function colorHex(css) {
      const lienzo = document.createElement('canvas');
      lienzo.width = 1;
      lienzo.height = 1;
      const g = lienzo.getContext('2d');
      const prueba = document.createElement('span');
      prueba.style.color = css;
      document.body.appendChild(prueba);
      g.fillStyle = getComputedStyle(prueba).color;
      prueba.remove();
      g.fillRect(0, 0, 1, 1);
      const [rr, gg, bb] = g.getImageData(0, 0, 1, 1).data;
      return `#${[rr, gg, bb].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    }

    // Mueve la fila de una ruta (↑ ↓, arrastrar): guarda el orden nuevo de la historia (`routeOrder`).
    function moverRuta(hn, k, paso) {
      const b = ultimo && ultimo.tipo === 'crono' ? ultimo.d.bloques.find((x) => x.historia === hn) : null;
      if (!b || b.modo !== 'normal' || !b.fila.has(k)) return;
      const f = b.fila.get(k);
      tl.orden = { ...tl.orden, [hn]: moverFila({ fila: b.fila, n: b.n }, f, f + paso) };
    }

    // ── Herramientas (3.12), barra de estado y «Ver archivo» ──

    // Resaltar (3.12, pregunta 11): fichas elegidas con el buscador; sus eventos se resaltan y los demás se atenúan.
    function htmlResaltar() {
      const ids = resaltadosFichas();
      const chips = tl.resaltar.map((x) => `<span class="chip"><button type="button" class="name" data-act="tl-abrir-ficha" data-ruta="${esc(x)}" title="Abrir la ficha de ${esc(x)} (trae «Recorrido»)">${esc(x)}</button><button type="button" class="remove" title="Quitar «${esc(x)}»" data-act="tl-resaltar-quitar" data-nombre="${esc(x)}">${icoChico('x')}</button></span>`).join('');
      return `<div class="tool-form">
        <span class="tool-label">Fichas</span>
        <div class="chips">${chips}<input class="field add-input" autocomplete="off" spellcheck="false" placeholder="Buscar una ficha…" data-tl-buscar data-foco="tl-buscar"></div>
        <div class="lt-buscar-res" id="lt-buscar-res">${htmlBuscarFichas('')}</div>
        ${tl.resaltar.length ? `<p class="pop-note">${ids.size} ${ids.size === 1 ? 'evento resaltado' : 'eventos resaltados'}; los demás, atenuados.</p><button type="button" class="small ghost" data-act="tl-resaltar-quitar-todo">Quitar</button>` : '<p class="pop-note">Elige personajes, lugares… y sus eventos se resaltan. También llega aquí «Abrir en la línea de tiempo →» del recorrido de una ficha.</p>'}
      </div>`;
    }
    // Las fichas que aparecen en lo que se ve, filtradas por el texto (sin tildes ni mayúsculas).
    function htmlBuscarFichas(texto) {
      const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const q = norm(texto.trim());
      const lista = fichasQueAparecen(api.proyecto(), historiasQueSeVen()).filter((f) => !tl.resaltar.includes(f.nombre) && (!q || norm(f.nombre).includes(q)));
      if (!lista.length) return `<span class="muted">${q ? 'Ninguna ficha que aparezca en un evento se llama así.' : 'No hay más fichas que aparezcan en eventos.'}</span>`;
      return lista
        .slice(0, 8)
        .map((f) => `<button type="button" class="lt-buscar-fila" data-act="tl-resaltar-sumar" data-nombre="${esc(f.nombre)}">${esc(f.nombre)} <span class="muted">· ${f.n} ${f.n === 1 ? 'evento' : 'eventos'}</span></button>`)
        .join('');
    }

    // Rutas (3.12, como hoy): niveles y rutas por historia con ojo, línea y ↑ ↓, «Acomodar solas» y «Sin ubicar (N)».
    function htmlRutas() {
      const hs = historiasQueSeVen();
      const ojo = (act, valor, oculto, titulo, apagado = false) => `<button type="button" class="icon-button lt-ojo" data-act="${act}" data-valor="${esc(valor)}" aria-pressed="${!oculto}" title="${esc(titulo)}"${apagado ? ' disabled' : ''}>${icoChico(oculto ? 'eye-off' : 'eye')}</button>`;
      // La línea, compacta (el nombre de cada trazo va en su title y en el menú del clic derecho).
      const SIMBOLO = { solida: '———', discontinua: '– – –', punteada: '· · · ·' };
      const trazoSel = (ui, valor, actual, extra = '') => `<select class="select lt-trazo" autocomplete="off" data-ui="${ui}" data-valor="${esc(valor)}"${extra} title="Línea: ${esc((TRAZOS.find((x) => x[0] === actual) || TRAZOS[0])[1])}">${TRAZOS.map(([v, t]) => `<option value="${v}" title="${t}"${v === actual ? ' selected' : ''}>${SIMBOLO[v]}</option>`).join('')}</select>`;
      const maxNivel = Math.max(1, ...hs.flatMap((h) => [...h.rutas.values()].map((r) => r.nivel)));
      const niveles = Array.from({ length: maxNivel }, (_, i) => i + 1)
        .map((n) => {
          const oculto = tl.nivelesOcultos.includes(n);
          return `<div class="lt-ruta-fila">${ojo('tl-ojo-nivel', String(n), oculto, n === 1 ? 'La Principal no se oculta' : `${oculto ? 'Mostrar' : 'Ocultar'} el nivel ${n}`, n === 1)}<span class="lt-ruta-nombre">Nivel ${n}</span>${trazoSel('tl-trazo-nivel', String(n), tl.lineas.niveles[n] || 'solida')}</div>`;
        })
        .join('');
      const bloques = hs
        .map((h) => {
          const b = ultimo && ultimo.tipo === 'crono' ? ultimo.d.bloques.find((x) => x.historia === h.nombre) : null;
          const ocu = ocultasDe(h, { rutas: [...tl.ocultas], niveles: tl.nivelesOcultos });
          const orden = b && b.modo === 'normal' ? [...h.rutas.values()].filter((r) => b.fila.has(r.clave)).sort((x, y) => b.fila.get(x.clave) - b.fila.get(y.clave)) : [];
          const resto = [...h.rutas.values()].filter((r) => !orden.includes(r) && (r.desde !== null || r.eventos.length));
          const filas = [...orden, ...resto]
            .map((r) => {
              const oculta = ocu.efectivas.has(r.clave);
              const forzada = ocu.forzadas.has(r.clave);
              const f = b && b.fila.has(r.clave) ? b.fila.get(r.clave) : null;
              const notas = [r.eventos.length ? '' : 'sin eventos', r.desde === null ? 'sin fechas' : '', r.estado === 'proposal' ? 'propuesta' : '', forzada ? 'sigue: lleva a una visible' : ''].filter(Boolean);
              const flechas = f !== null ? `<button type="button" class="icon-button" data-act="tl-mover-ruta" data-valor="${esc(`${h.nombre}|${r.clave}|-1`)}" title="Mover arriba"${f === 0 ? ' disabled' : ''}>${icoChico('arrow-up')}</button><button type="button" class="icon-button" data-act="tl-mover-ruta" data-valor="${esc(`${h.nombre}|${r.clave}|1`)}" title="Mover abajo"${f === b.n - 1 ? ' disabled' : ''}>${icoChico('arrow-down')}</button>` : '';
              return `<div class="${cls('lt-ruta-fila', oculta && 'oculta')}" style="padding-left:${(r.nivel - 1) * 12}px">${ojo('tl-ojo-ruta', r.clave, ocu.pedidas.has(r.clave), r.clave === 'principal' ? 'La Principal no se oculta' : `${ocu.pedidas.has(r.clave) ? 'Mostrar' : 'Ocultar'} ${r.nombre}`, r.clave === 'principal')}<span class="lt-punto" style="background:${r.color}"></span><span class="lt-ruta-nombre" title="${esc(r.nombre)}">${esc(r.nombre)}${notas.length ? ` <span class="muted">· ${esc(notas.join(' · '))}</span>` : ''}</span>${trazoSel('tl-trazo-ruta', r.clave, tl.lineas.rutas[r.clave] || tl.lineas.niveles[r.nivel] || 'solida')}${flechas}</div>`;
            })
            .join('');
          const acomodar = tl.orden[h.nombre] && tl.orden[h.nombre].length ? `<button type="button" class="small ghost" data-act="tl-acomodar" data-valor="${esc(h.nombre)}">Acomodar solas</button>` : '';
          return `${hs.length > 1 ? `<div class="tool-label">${esc(h.nombre)}</div>` : ''}${filas}${acomodar}`;
        })
        .join('');
      const su = sinUbicarDe(indiceActual(), hs.map((h) => h.nombre));
      const sinUbicar = su.length
        ? `<div class="tool-label">Sin ubicar (${su.length})</div>${su
            .map(
              (s) =>
                `<div class="lt-sin-ubicar"><div class="lt-ruta-fila"><span class="lt-punto" style="background:${s.color}"></span><b>${esc(s.nombre)}</b> <span class="muted">· ${esc(s.historia)} · ${esc(s.ruta)} · ${esc(s.fecha)}</span></div><div class="pop-note">${esc(s.motivo)}</div><button type="button" class="small ghost" data-act="tl-sin-ubicar" data-tipo="${s.accion.tipo}" data-valor="${esc(s.accion.valor)}">${esc(s.accion.texto)}</button></div>`,
            )
            .join('')}`
        : '';
      return `<div class="tool-form lt-rutas-panel"><div class="tool-label">Niveles</div>${niveles}${bloques}${sinUbicar}</div>`;
    }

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
        <div class="seg-group">${seg('tl-orientacion', 'h', 'Horizontal', tl.orientacion)}${seg('tl-orientacion', 'v', 'Vertical', tl.orientacion)}</div>
        <span class="tool-label">Historia</span>
        <select class="select" autocomplete="off" data-ui="tl-historia">${indiceActual().historias.map((x) => opt(x.nombre, x.nombre, tl.historia)).join('')}${opt('todas', 'Todas', tl.historia)}</select>
        <span class="tool-label">Ver como (ruta actual)</span>
        <select class="select" autocomplete="off" data-ui="tl-ruta">${rutas.map((r) => opt(r.clave, r.nombre, tl.rutaActual)).join('')}</select>
        <span class="tool-label">Las demás</span>
        <select class="select" autocomplete="off" data-ui="tl-demas">${opt('mostrar', 'Mostrar', tl.lasDemas)}${opt('atenuar', 'Atenuar', tl.lasDemas)}${opt('ocultar', 'Ocultar', tl.lasDemas)}</select>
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
        <div class="checks lt-checks">${chk('todasLasVidas', 'Todas las vidas')}${chk('cumpleanos', 'Cumpleaños')}${chk('descartadas', 'Descartadas')}</div>
        <div class="checks lt-checks">${chk('conectores', 'Conectores')}${chk('ordenEscritura', 'Orden de escritura')}</div>
        <div class="checks lt-checks">${chk('tiempoMuerto', 'Ocultar tiempo muerto')}${chk('minimapa', 'Minimapa')}</div>
      </div>`;
      return `<div class="tools-body" data-scroll="herramientas">
        ${contenedor('tl-vista', 'Vista', vista)}
        ${contenedor('tl-mostrar', 'Mostrar', mostrar)}
        ${contenedor('tl-resaltar', `Resaltar${tl.resaltar.length ? ` (${tl.resaltar.length})` : ''}`, htmlResaltar())}
        ${contenedor('tl-rutas', `Rutas (${historiasQueSeVen().reduce((s, x) => s + [...x.rutas.values()].filter((r) => r.desde !== null || r.eventos.length).length, 0)})`, htmlRutas())}
        ${contenedor('tl-diseno', 'Diseño', htmlDiseno())}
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
      const preguntas = tl.relevantes
        .map((n) => {
          const q = PREGUNTAS[n];
          return `<span class="lt-pregunta" title="${esc(q.texto)} (camino a: lo que recomienda Claude)"><span class="lt-pregunta-n">P${n}</span><button type="button" data-act="tl-pregunta" data-n="${n}" data-valor="a" aria-pressed="${tl.preguntas[n] === 'a'}">${esc(q.a)}</button><button type="button" data-act="tl-pregunta" data-n="${n}" data-valor="b" aria-pressed="${tl.preguntas[n] === 'b'}">${esc(q.b)}</button></span>`;
        })
        .join('');
      const atajos = ATAJOS[tl.pantalla] ? `<span class="lt-pregunta" title="Atajos de esta pantalla de la maqueta">${ATAJOS[tl.pantalla]()
        .map((a) => `<button type="button" data-act="tl-atajo" data-que="${a.que}" data-valor="${esc(a.valor)}" aria-pressed="${a.activo}">${esc(a.texto)}</button>`)
        .join('')}</span>` : '';
      return preguntas + atajos;
    }

    // `local/ui.json › timeline` (4.3): lo que la timeline recuerda de cada persona. Se suman `view` y `detail`, `hiddenTracks`,
    // `birthdays`, `discarded` y `minimap`, `highlightCards`, `flowZoom`, `foldedStories` y `foldedParts`; lo demás de hoy sigue.
    function uiTimeline() {
      const pistas = ['eras', 'sucesos', 'vidas', 'otras', 'calendario'];
      const rutaFicha = (n) => (api.proyecto().fichas ? Object.keys(api.proyecto().fichas).find((r) => M.nombreDe(r) === n) || n : n);
      return {
        timeline: {
          story: tl.historia,
          axis: tl.eje,
          view: tl.vista === 'flujo' ? 'flow' : 'chrono',
          orientation: tl.orientacion === 'v' ? 'vertical' : 'horizontal',
          detail: { auto: 'auto', panorama: 'overview', estructura: 'structure', titulos: 'titles', tarjetas: 'cards' }[tl.detalle],
          center: tl.vista === 'crono' && tl.crono.centro !== null ? textoFecha(tl.crono.centro, tl.eje, { hora: true }).replace(/ /g, ' ') : undefined,
          zoom: { pxPerDay: tl.crono.pxPorDia === null ? undefined : Math.round(tl.crono.pxPorDia * 100) / 100 },
          flowZoom: tl.flujo.anchoCol === null ? undefined : Math.round(tl.flujo.anchoCol),
          currentRoute: tl.rutaActual,
          others: { mostrar: 'show', atenuar: 'dim', ocultar: 'hide' }[tl.lasDemas],
          hiddenTracks: pistas.filter((k) => !tl.mostrar[k]),
          foldedTracks: pistas.filter((k) => tl.mostrar[k] && tl.plegadas.has(k)),
          deadTime: tl.mostrar.tiempoMuerto,
          minimap: tl.mostrar.minimapa,
          birthdays: tl.mostrar.cumpleanos,
          discarded: tl.mostrar.descartadas,
          hiddenRoutes: [...tl.ocultas],
          hiddenLevels: tl.nivelesOcultos,
          highlightCards: tl.resaltar.map(rutaFicha),
          foldedStories: [...tl.historiasPlegadas],
          foldedParts: [...tl.partesCerradas],
        },
      };
    }

    // Un archivo con su nombre, una línea de ayuda y su contenido (el estilo de «Ver archivo»).
    const bloqueArchivo = (nombre, ayuda, texto) => `<div class="file-name">${esc(nombre)}</div><p class="file-help">${ayuda}</p><pre>${esc(texto)}</pre>`;

    // «Ver archivo»: lo último que escribió una acción y `local/ui.json › timeline`; en #tl-archivo, todo lo de 4.3.
    function htmlArchivo() {
      const json = uiTimeline();
      // Lo último que escribió una acción (3.10): el archivo, el antes y el después, con las líneas que cambian.
      let escrito = '';
      if (tl.escrito) {
        const e = tl.escrito;
        const antes = new Set(e.antes.split('\n'));
        const despues = new Set(e.despues.split('\n'));
        const marcar = (texto, otro, clase) =>
          texto
            .split('\n')
            .map((l) => `<span class="${otro.has(l) ? '' : clase}">${esc(l)}</span>`)
            .join('\n');
        escrito = `<div class="file-name">${esc(e.archivo)}</div><p class="file-help"><b>${esc(e.titulo)}</b>${e.nota ? ` · ${esc(e.nota)}` : ''}</p><div class="lt-diff"><div><div class="pop-label">Antes</div><pre>${marcar(e.antes, despues, 'lt-diff-quita')}</pre></div><div><div class="pop-label">Después</div><pre>${marcar(e.despues, antes, 'lt-diff-suma')}</pre></div></div>`;
      }
      const ui = bloqueArchivo('.narralith/local/ui.json', `Lo que la timeline recuerda de cada persona.${tl.escrito ? '' : ' Lo que escriben las acciones (clic derecho, diseños) aparece aquí arriba.'}`, jsonTexto(json));
      return `<div class="file-view" data-scroll="archivo">${escrito}${tl.pantalla === 'tl-archivo' ? htmlArchivoDiseno() : ''}${ui}</div>`;
    }

    // #tl-archivo (4.3): settings.json › timeline con un diseño propio, un preset y cómo se lee un diseño de hoy.
    function htmlArchivoDiseno() {
      const hoy = tl.propios.find((x) => disenoDeHoy(x.raw).hoy);
      const propio = tl.propios.find((x) => !disenoDeHoy(x.raw).hoy);
      const settings = bloqueArchivo('.narralith/settings.json', 'Compartido con quien abra el proyecto. <code>design</code> es <code>metro</code>, <code>flow</code>, <code>infographic</code>, <code>compact</code> u <code>own:&lt;nombre&gt;</code>; <code>designs</code> trae los propios; <code>lines</code>, <code>routeOrder</code> y <code>highlights</code> quedan igual.', jsonTexto(settingsTimeline()));
      const preset = propio ? bloqueArchivo(`data/presets/${propio.nombre}.json`, 'Un preset: el mismo sobre de hoy (<code>kind: timeline</code>); lleva solo el diseño, ni filtros ni líneas ni orden de rutas. «Aplicar» lo agrega como diseño propio con su nombre (o «Nombre (2)»).', sobreDePreset(propio.nombre)) : '';
      const lectura = hoy
        ? `<div class="file-name">Cómo se lee un diseño de hoy</div><p class="file-help">«${esc(hoy.nombre)}» está en disco con los campos de hoy y se lee aproximado: <b>${esc(disenoDeHoy(hoy.raw).nota)}</b>. El archivo no se reescribe hasta que se edite ese diseño; sus campos no se borran nunca (regla 6) y al editarlo los nuevos se escriben al lado (un <code>card</code> de hoy, que era un texto, pasa a la lista de campos: 🔧 queda anotado en 4.3).</p><div class="lt-diff"><div><div class="pop-label">En disco (de hoy)</div><pre>${esc(jsonTexto(hoy.raw))}</pre></div><div><div class="pop-label">Cómo se lee</div><pre>${esc(jsonTexto(disenoAArchivo(disenoDeHoy(hoy.raw).diseno)))}</pre></div></div><div><div class="pop-label">Y al editarlo (los de hoy se conservan, los nuevos al lado)</div><pre>${esc(jsonTexto(disenoAArchivo(disenoDeHoy(hoy.raw).diseno, hoy.raw)))}</pre></div>`
        : '';
      return `${settings}${preset}${lectura}`;
    }

    function html() {
      return `<div class="lt${esVertical() ? ' vertical' : ''}" data-vista="${tl.vista}" tabindex="0" data-foco="lt" aria-label="Línea de tiempo">
        <div class="lt-nombres" id="lt-nombres"></div>
        <div class="lt-lienzo${tl.vista === 'flujo' ? ' flujo' : ''}" id="lt-lienzo"></div>
        <div class="lt-indicador" title="El nivel de detalle que sale del espacio (3.4)"><span class="muted">Nivel</span> <b id="lt-nivel">—</b></div>
        ${tl.nota ? `<div class="lt-nota maq-note" title="Nota de la maqueta">${esc(tl.nota)}</div>` : ''}
      </div>`;
    }

    // ── Diseños en Herramientas (3.11): miniaturas con los datos del proyecto, los propios y «Duplicar y ajustar…» ──────

    const miniaturas = new Map();
    // Un diseño dibujado con el modelo de verdad en un lienzo chico (el SVG se escala solo): mismos datos, misma historia y ruta.
    function miniatura(dis, n) {
      const clave = JSON.stringify([dis, tl.historia, tl.eje, tl.rutaActual, tl.preguntas, tl.sinVinculo]);
      if (miniaturas.has(clave)) return miniaturas.get(clave).replaceAll('@@', `m${n}`);
      const guardado = { tl, ultimo, met, nums: numerosActuales };
      // Un lienzo chico (16:10) para que el dibujo se lea al escalarlo; los vertical, más angostos.
      const W = dis.mode === 'vertical' ? 330 : 440;
      const H = dis.mode === 'vertical' ? 206 : 275;
      let svg = '';
      try {
        tl = { ...estadoBase(), pantalla: guardado.tl.pantalla, historia: guardado.tl.historia === 'todas' ? 'Obra3' : guardado.tl.historia, eje: guardado.tl.eje, rutaActual: guardado.tl.rutaActual, preguntas: guardado.tl.preguntas, sinVinculo: guardado.tl.sinVinculo, propios: guardado.tl.propios, edicion: { nombre: '', d: dis }, detalle: 'estructura', plegadas: new Set(['eras', 'calendario']), mostrar: { ...estadoBase().mostrar, minimapa: false } };
        tl.vista = dis.view === 'flow' ? 'flujo' : 'crono';
        tl.orientacion = dis.mode === 'vertical' ? 'v' : 'h';
        if (dis.lasDemas === 'hide') {
          tl.lasDemas = 'ocultar';
          tl.rutaActual = 'huida';
        }
        tl.crono.encuadre = tl.historia === 'Obra3' ? [abs('1.3.530'), abs('23.3.530')] : 'manuscrito';
        ultimo = null;
        met = leerMedidas();
        const p = api.proyecto();
        const ixx = indiceActual();
        if (esInfografia()) {
          const g = modeloInfografia(W, H, true);
          calcularNumeros(g.lista.map((x) => ({ ev: x.ev, forma: 'normal' })));
          svg = svgInfografia(g, true);
        } else if (tl.vista === 'crono' && esVertical()) {
          const g = modeloCronoV(W, H);
          calcularNumeros(g.d.items);
          svg = svgCronoV(g, W, H);
        } else if (tl.vista === 'crono') {
          encuadreInicial(W);
          const d = disponerCrono(p, ixx, estCrono(W, H), met);
          ultimo = { tipo: 'crono', d, W, H };
          calcularNumeros(d.items);
          svg = svgCrono(d, W, H);
        } else if (esVertical()) {
          const g = modeloFlujoV(W, H);
          calcularNumeros(g.d.items);
          svg = svgFlujoV(g, W, H);
        } else {
          encuadreFlujo(W);
          const d = disponerFlujo(p, ixx, { historia: tl.historia, anchoCol: tl.flujo.anchoCol, panX: 0, panY: 0, ancho: W, alto: H, detalle: tl.detalle, detalleMax: DETALLE_MAX[estilo().detail] || null, preguntas: tl.preguntas, ocultas: tl.ocultas }, met);
          calcularNumeros(d.items);
          svg = svgFlujo(d, W, H);
        }
      } finally {
        tl = guardado.tl;
        ultimo = guardado.ultimo;
        met = guardado.met;
        numerosActuales = guardado.nums;
      }
      // Sin ids repetidos con el lienzo (los recortes) y sin tamaño fijo.
      svg = svg.replace(/<svg class="lt-svg([^"]*)" width="\d+" height="\d+"/, '<svg class="lt-svg$1" width="100%" height="100%" preserveAspectRatio="xMidYMin slice"').replaceAll('lt-clip-', 'lt-@@-clip-').replaceAll('lt-desvanece', 'lt-@@-desvanece');
      miniaturas.set(clave, svg);
      return svg.replaceAll('@@', `m${n}`);
    }

    const nombreLibre = (base) => {
      let nombre = base;
      for (let i = 2; tl.propios.some((x) => x.nombre === nombre); i++) nombre = `${base.replace(/ \(\d+\)$/, '')} (${i})`;
      return nombre;
    };
    const NOTA_HOY = (raw) => disenoDeHoy(raw).nota;

    function htmlDiseno() {
      let n = 0;
      const carta = (id, dis, nombre, pie) => `<div class="${cls('lt-diseno', tl.diseno === id && 'actual')}"><button type="button" class="lt-mini" aria-pressed="${tl.diseno === id}" data-act="tl-diseno" data-valor="${esc(id)}" title="Usar «${esc(nombre)}»"><span class="lt-mini-dibujo lt" aria-hidden="true">${miniatura(dis, n++)}</span><span class="lt-mini-nombre">${esc(nombre)}</span></button>${pie}</div>`;
      const boton = (act, valor, texto, extra = '') => `<button type="button" class="small ghost" data-act="${act}" data-valor="${esc(valor)}"${extra}>${esc(texto)}</button>`;
      const fabrica = Object.values(DISENOS_FABRICA)
        .map((f) => carta(f.id, f, f.nombre, `<div class="lt-diseno-pie">${boton('tl-diseno-duplicar', f.id, 'Duplicar…', ' title="Duplicar y ajustar…: los de fábrica no se editan, se duplican y se ajusta la copia"')}</div>`))
        .join('');
      const propios = tl.propios
        .map((pr) => {
          const id = `own:${pr.nombre}`;
          const leido = disenoDeHoy(pr.raw);
          const nota = leido.hoy ? `<span class="lt-diseno-hoy" title="${esc(leido.nota)}. En disco queda como está hasta que se edita.">de hoy · ${esc(leido.nota)}</span>` : '';
          const nombre = tl.renombrando === pr.nombre ? `<input class="field lt-diseno-nombre" autocomplete="off" spellcheck="false" data-ui="tl-dis-renombrar" data-nombre="${esc(pr.nombre)}" value="${esc(pr.nombre)}">` : '';
          const acciones = `<div class="lt-diseno-pie">${nombre}${nota}${boton('tl-diseno-ajustar', pr.nombre, 'Ajustar…')}${boton('tl-diseno-renombrar', pr.nombre, 'Renombrar')}${boton('tl-diseno-borrar', pr.nombre, 'Borrar')}${boton('tl-diseno-preset', pr.nombre, 'Guardar como preset')}${boton('tl-diseno-exportar', pr.nombre, 'Exportar')}</div>`;
          return carta(id, leido.diseno, pr.nombre, acciones);
        })
        .join('');
      return `<div class="tool-form lt-disenos"><div class="lt-minis">${fabrica}</div><span class="tool-label">Propios</span>${propios ? `<div class="lt-minis propios">${propios}</div>` : '<p class="pop-note">Todavía no hay diseños propios: duplica uno de fábrica.</p>'}<div class="lt-diseno-acciones">${boton('tl-diseno-duplicar', tl.diseno, 'Duplicar y ajustar…', ' title="Duplica el diseño elegido y abre sus opciones"')}${boton('tl-diseno-importar', '', 'Importar…', ' title="Aplicar un preset: se agrega como diseño propio"')}</div></div>`;
    }

    // La ventana flotante de «Duplicar y ajustar…» (3.11): las opciones del diseño; el lienzo hace de vista previa en vivo.
    function htmlVentanaDiseno(W) {
      const e = tl.edicion;
      if (!e) return '';
      const d = e.d;
      const ancho = 296;
      const left = Math.max(6, W - ancho - 14);
      const seg = (campo, v, t) => `<button type="button" class="seg" aria-pressed="${d[campo] === v}" data-act="tl-diseno-campo" data-campo="${campo}" data-valor="${v}">${t}</button>`;
      const sel = (campo, opciones) => `<select class="select" autocomplete="off" data-ui="tl-dis" data-campo="${campo}">${opciones.map(([v, t]) => `<option value="${v}"${d[campo] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
      const chk = (sub, t) => `<label class="check"><input type="checkbox" data-ui="tl-dis" data-campo="card" data-sub="${sub}"${d.card.includes(sub) ? ' checked' : ''}> ${t}</label>`;
      const fila = (t, c) => `<div class="lt-ventana-fila"><span class="tool-label">${t}</span>${c}</div>`;
      const nota = e.rawPrevio ? `<p class="pop-note">Es un diseño de hoy: sus campos (${Object.keys(e.rawPrevio).filter((k) => !CLAVES_DISENO.includes(k)).join(', ') || 'ninguno más'}) se conservan en el archivo; los nuevos se escriben al lado.</p>` : '';
      return `<div class="lt-ventana pop" data-pop style="left:${n2(left)}px;top:${n2(10)}px;width:${ancho}px">
        <div class="pop-title">${esc(e.nombre)} <span class="muted">· ajustar</span></div>
        ${fila('Vista', `<div class="seg-group">${seg('view', 'chrono', 'Cronológica')}${seg('view', 'flow', 'Flujo')}</div>`)}
        ${fila('Orientación', `<div class="seg-group">${seg('mode', 'horizontal', 'Horizontal')}${seg('mode', 'vertical', 'Vertical')}</div>`)}
        ${fila('Detalle máximo', sel('detail', [['overview', 'Panorama'], ['structure', 'Estructura'], ['titles', 'Títulos'], ['cards', 'Tarjetas']]))}
        ${fila('Nodo', `<div class="seg-group">${seg('node', 'dot', 'Punto')}${seg('node', 'circle', 'Círculo')}${seg('node', 'numbered', 'Numerado')}${seg('node', 'diamond', 'Rombo')}</div>`)}
        ${fila('Campos de la tarjeta', `<div class="checks lt-checks">${chk('image', 'Imagen')}${chk('date', 'Fecha y hora')}${chk('place', 'Lugar')}${chk('present', 'Presentes')}${chk('firstLine', 'Primera línea')}${chk('file', 'Archivo')}${chk('number', 'Número')}</div>`)}
        ${fila('Color según', sel('colorBy', [['route', 'Ruta'], ['character', 'Personaje'], ['folder', 'Carpeta'], ['one', 'Uno solo']]))}
        ${fila('Conector de paradas', `<div class="seg-group">${seg('connector', 'solid', 'Recto')}${seg('connector', 'dotted', 'Punteado')}${seg('connector', 'none', 'Ninguno')}</div>`)}
        ${fila('Pistas de contexto', `<div class="seg-group">${seg('tracks', 'top', 'Arriba')}${seg('tracks', 'bottom', 'Abajo')}</div>`)}
        <div class="lt-ventana-fila"><label class="check"><input type="checkbox" data-ui="tl-dis" data-campo="eraBackground"${d.eraBackground ? ' checked' : ''}> Fondo de eras</label></div>
        ${fila('Densidad', `<div class="seg-group">${seg('density', 'comfortable', 'Cómoda')}${seg('density', 'compact', 'Compacta')}</div>`)}
        ${nota}
        <p class="pop-note">Cada cambio se guarda al momento en <code>settings.json</code>.</p>
        <div class="pop-buttons left"><button type="button" class="small" data-act="tl-diseno-cerrar">Listo</button><button type="button" class="small ghost" data-act="tl-diseno-archivo">Ver archivo</button></div>
      </div>`;
    }

    // Aplica a la pantalla la vista y la orientación de un diseño (el modo viene con el diseño; el botón de Vista lo cambia solo para cada persona).
    function aplicarVistaDeDiseno(d) {
      tl.vista = d.view === 'flow' && tl.historia !== 'todas' ? 'flujo' : 'crono';
      tl.orientacion = d.mode === 'vertical' ? 'v' : 'h';
      tl.flujo = { anchoCol: null, panX: 0, panY: 0 };
      tl.vert.panX = 0;
      tl.previa = null;
      tl.menu = null;
      tl.detalle = 'auto';
      ultimo = null;
      met = null;
    }
    function aplicarDiseno(id) {
      const antes = disenoPorId(tl.diseno);
      tl.diseno = id;
      tl.edicion = null;
      const d = disenoPorId(id);
      if (d.view === 'flow' && tl.historia === 'todas') {
        tl.historia = 'Obra3';
        tl.rutaActual = 'principal';
      }
      if (d.lasDemas === 'hide') {
        tl.lasDemas = 'ocultar';
        tl.rutaActual = 'huida';
      } else if (antes.lasDemas === 'hide') tl.lasDemas = 'mostrar';
      aplicarVistaDeDiseno(d);
    }
    // Lo que se escribió, sin abrir «Ver archivo» (los cambios de la ventana se guardan al momento y el botón lo abre).
    function anotarEscrito(titulo, antes, nota = '') {
      tl.escrito = { titulo, archivo: '.narralith/settings.json', antes, despues: jsonTexto(settingsTimeline()), nota };
    }
    function abrirEdicion(nombre) {
      const pr = tl.propios.find((x) => x.nombre === nombre);
      if (!pr) return;
      const { diseno } = disenoDeHoy(pr.raw);
      tl.diseno = `own:${nombre}`;
      aplicarVistaDeDiseno(diseno);
      tl.edicion = { nombre, d: diseno, rawPrevio: disenoDeHoy(pr.raw).hoy ? pr.raw : null };
      api.render();
    }
    function duplicarDiseno(id) {
      const base = disenoPorId(id);
      const nombre = nombreLibre(`${base.nombre || 'Diseño'} (copia)`);
      const antes = jsonTexto(settingsTimeline());
      const d = disenoNormal(base);
      tl.propios.push({ nombre, raw: disenoAArchivo(d) });
      tl.diseno = `own:${nombre}`;
      aplicarVistaDeDiseno(d);
      tl.edicion = { nombre, d, rawPrevio: null };
      anotarEscrito('Duplicar diseño', antes, `Copia de «${base.nombre || 'Diseño'}».${base.soloEras ? ' «Solo la pista de eras» es de fábrica: la copia no lo lleva.' : ''}${base.lasDemas ? ' «Las demás: ocultar» no es del diseño: la copia no lo lleva.' : ''}`);
      api.render();
    }
    function ajustarDiseno(campo, valor, sub) {
      const e = tl.edicion;
      if (!e) return;
      const antes = jsonTexto(settingsTimeline());
      if (campo === 'card') e.d.card = CAMPOS_TARJETA.filter((c) => (c === sub ? valor : e.d.card.includes(c)));
      else e.d[campo] = valor;
      const pr = tl.propios.find((x) => x.nombre === e.nombre);
      if (pr) pr.raw = disenoAArchivo(e.d, e.rawPrevio);
      if (campo === 'view' || campo === 'mode') aplicarVistaDeDiseno(e.d);
      if (campo === 'density') met = null;
      if (campo === 'detail') tl.detalle = 'auto';
      anotarEscrito('Ajustar diseño', antes, e.rawPrevio ? 'Los campos de hoy se conservan; los nuevos se escriben al lado.' : '');
      api.render();
    }
    function renombrarDiseno(viejo, nuevo) {
      tl.renombrando = null;
      if (!nuevo || nuevo === viejo) return api.render();
      if (tl.propios.some((x) => x.nombre === nuevo)) {
        aviso(`Ya hay un diseño llamado «${nuevo}».`);
        return api.render();
      }
      const antes = jsonTexto(settingsTimeline());
      const pr = tl.propios.find((x) => x.nombre === viejo);
      pr.nombre = nuevo;
      if (tl.diseno === `own:${viejo}`) tl.diseno = `own:${nuevo}`;
      if (tl.edicion && tl.edicion.nombre === viejo) tl.edicion.nombre = nuevo;
      escribir('Renombrar diseño', '.narralith/settings.json', antes, jsonTexto(settingsTimeline()));
    }
    function borrarDiseno(nombre) {
      const antes = jsonTexto(settingsTimeline());
      tl.propios = tl.propios.filter((x) => x.nombre !== nombre);
      if (tl.diseno === `own:${nombre}`) aplicarDiseno('metro');
      if (tl.edicion && tl.edicion.nombre === nombre) tl.edicion = null;
      escribir('Borrar diseño', '.narralith/settings.json', antes, jsonTexto(settingsTimeline()), tl.diseno === 'metro' ? 'Si estaba en uso, se vuelve a Metro.' : '');
    }
    // Preset y exportar (✅ §7.3, 🔧 §7.6): el mismo sobre, que lleva solo el diseño (ni filtros, ni líneas, ni orden de rutas).
    function sobreDePreset(nombre) {
      const pr = tl.propios.find((x) => x.nombre === nombre);
      return jsonTexto({ kind: 'timeline', name: nombre, data: { design: disenoAArchivo(disenoDeHoy(pr.raw).diseno) } });
    }
    function importarPreset() {
      const nombre = nombreLibre('Capítulos en vertical');
      const antes = jsonTexto(settingsTimeline());
      const d = disenoNormal({ view: 'flow', mode: 'vertical', detail: 'titles', node: 'numbered', card: ['date', 'present'], colorBy: 'folder', density: 'compact' });
      tl.propios.push({ nombre, raw: disenoAArchivo(d) });
      tl.diseno = `own:${nombre}`;
      aplicarVistaDeDiseno(d);
      escribir('Aplicar preset', '.narralith/settings.json', antes, jsonTexto(settingsTimeline()), `El preset «Capítulos en vertical» se agrega al proyecto como diseño propio (si ya hay uno con ese nombre, «Nombre (2)») y se elige; no borra los demás.`);
    }

    // ── La columna plegada de Herramientas (3.12): Ir a la última fecha, Todo, Vista y Detalle ──
    function htmlRail() {
      const b = (icono, texto, act, extra = '') => `<button type="button" class="lt-rail-btn" title="${esc(texto)}" aria-label="${esc(texto)}" data-act="${act}"${extra}>${icoChico(icono)}<span class="lt-rail-txt">${esc(texto.replace('Ir a la última fecha', 'Última'))}</span></button>`;
      const op = (act, valor, texto, activo) => `<button type="button" class="lt-menu-item" aria-pressed="${activo}" data-act="${act}" data-valor="${valor}">${esc(texto)}</button>`;
      let flotante = '';
      if (tl.railMenu === 'vista') flotante = `<div class="lt-rail-menu pop" data-pop style="top:150px"><div class="lt-menu-cab">Vista</div>${op('tl-vista', 'crono', 'Cronológica', tl.vista === 'crono')}${op('tl-vista', 'flujo', 'Flujo', tl.vista === 'flujo')}<div class="lt-menu-sep"></div>${op('tl-orientacion', 'h', 'Horizontal', tl.orientacion === 'h')}${op('tl-orientacion', 'v', 'Vertical', tl.orientacion === 'v')}</div>`;
      else if (tl.railMenu === 'detalle') flotante = `<div class="lt-rail-menu pop" data-pop style="top:198px"><div class="lt-menu-cab">Detalle</div>${[['auto', 'Automático'], ...NIVELES.map((n) => [n, NIVEL_NOMBRE[n]])].map(([v, t]) => op('tl-detalle-rail', v, t, tl.detalle === v)).join('')}</div>`;
      return `<div class="lt-rail" data-scroll="herramientas"><button type="button" class="lt-rail-btn" title="Abrir Herramientas" aria-label="Abrir Herramientas" data-act="tl-herr-plegar">${icoChico('panel-right-open')}</button><div class="lt-rail-sep"></div>${b('calendar-clock', 'Ir a la última fecha', 'tl-ultima')}${b('focus', 'Todo', 'tl-preset', ' data-valor="todo"')}${b('layers', 'Vista', 'tl-rail-menu', ' data-valor="vista"')}${b('list-filter', 'Detalle', 'tl-rail-menu', ' data-valor="detalle"')}${flotante}</div>`;
    }

    // ── Pantallas ──

    function mostrar(id) {
      tl = estadoBase();
      tl.pantalla = id;
      ultimo = null;
      nivelAnterior = null;
      ixDe = null;
      if (PREPARAR[id]) PREPARAR[id]();
      // Donde la pantalla muestra Rutas o Resaltar, Vista y Mostrar abren plegados (para que se vea sin bajar).
      const PLEGAR = { 'tl-rutas': ['tl-vista', 'tl-mostrar'], 'tl-sin-ubicar': ['tl-vista', 'tl-mostrar'], 'tl-resaltar': ['tl-vista', 'tl-mostrar'], 'tl-disenos': ['tl-vista', 'tl-mostrar', 'tl-resaltar', 'tl-rutas'] };
      if (api.plegar) for (const c of ['tl-vista', 'tl-mostrar', 'tl-resaltar', 'tl-rutas', 'tl-diseno']) api.plegar(c, (PLEGAR[id] || []).includes(c));
    }

    // ── Interacción ──

    function zoomEn(factor, mx) {
      if (!ultimo || ultimo.tipo === 'info') return;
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
        if (it && !ultimo.V && (it.y < ultimo.d.yCarriles + 20 || it.y > ultimo.H - 30)) tl.crono.panY = Math.max(0, tl.crono.panY + it.y - (ultimo.d.yCarriles + ultimo.H) / 2);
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
        if (tl.menu) tl.menu = null;
        else if (tl.dialogo) tl.dialogo = null;
        else if (tl.previa) tl.previa = null;
        else if (tl.medidor) tl.medidor = null;
        else return;
      } else return;
      ev.preventDefault();
      pedirDibujo();
      if (ev.key.startsWith('Arrow')) setTimeout(() => api.render(), 0);
    }

    // Arrastrar mueve; sobre la regla o con Mayús, mide. Un clic sin mover abre o acerca.
    let arrastre = null;
    // Arrastrar el nombre de una fila en la columna (3.7): { historia, fila, y0, dy }.
    let filaArrastre = null;
    // Arrastrar el borde de abajo de la zona de contexto (3.6): { y0, alto0 }.
    let arrastreZona = null;
    function alBajar(ev) {
      if (ev.button === 0) {
        const nombre = ev.target.closest('#lt-nombres [data-fila-arrastre]');
        if (nombre) {
          const [historia, fila] = nombre.dataset.filaArrastre.split('|');
          filaArrastre = { historia, fila: Number(fila), y0: ev.clientY, dy: 0, movido: false };
          ev.preventDefault();
          return;
        }
      }
      const caja = ev.target.closest('#lt-lienzo');
      if (!caja || ev.button !== 0 || ev.target.closest('.lt-previa, .lt-tarjeta button, .lt-menu, .lt-dialogo, .lt-ventana')) return;
      // El borde de abajo de la zona de contexto: arrastrarlo cambia su alto máximo.
      if (ev.target.closest('[data-lt="zona-borde"]') && ultimo && ultimo.tipo === 'crono') {
        arrastreZona = { y0: ev.clientY, alto0: ultimo.d.altoPistas };
        ev.preventDefault();
        return;
      }
      // Un clic fuera del menú lo cierra; con «Medir desde aquí», el clic fija la medida.
      if (tl.menu) {
        tl.menu = null;
        pedirDibujo();
      }
      if (tl.medidor && tl.medidor.siguiendo) {
        tl.medidor.siguiendo = false;
        aviso('Medida fijada. Esc la quita.');
        pedirDibujo();
        ev.preventDefault();
        return;
      }
      const raiz = document.querySelector('.lt');
      if (raiz) raiz.focus({ preventScroll: true });
      const rect = caja.getBoundingClientRect();
      // En vertical, el eje del tiempo es y (descontada la fila de nombres) y la regla y el minimapa están a la derecha.
      const V = esVertical() && ultimo && ultimo.V ? ultimo.V : null;
      const x = V ? ev.clientY - rect.top - V.Hn : ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      const cx = ev.clientX - rect.left;
      const enMini = ultimo && ultimo.tipo === 'crono' && tl.mostrar.minimapa && (V ? cx >= rect.width - met.minimapa : y >= met.regla && y <= met.regla + met.minimapa);
      const enRegla = V ? cx >= V.xr && cx < rect.width - (tl.mostrar.minimapa ? met.minimapa : 0) : y < met.regla;
      const mide = ultimo && ultimo.tipo === 'crono' && (enRegla || (ev.shiftKey && !ev.target.closest('[data-lt^="item:"]')));
      arrastre = { x0: ev.clientX, y0: ev.clientY, rect, movido: false, mide, enMini, centro: tl.crono.centro, panY: tl.vista === 'crono' ? tl.crono.panY : tl.flujo.panY, panX: tl.flujo.panX, pv: tl.vert.panX, vert: Boolean(V), hn: V ? V.Hn : 0, abs0: mide && ultimo ? ultimo.d.map.deU(ultimo.d.u0 + x) : null, objetivo: ev.target, shift: ev.shiftKey };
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
      if (arrastreZona) {
        tl.altoZona = Math.max(0, Math.round(arrastreZona.alto0 + ev.clientY - arrastreZona.y0));
        pedirDibujo();
        return;
      }
      if (filaArrastre) {
        filaArrastre.dy = ev.clientY - filaArrastre.y0;
        if (Math.abs(filaArrastre.dy) > 3) filaArrastre.movido = true;
        pedirDibujo();
        return;
      }
      if (tl.medidor && tl.medidor.siguiendo && caja && ultimo && ultimo.tipo === 'crono') {
        const r0 = caja.getBoundingClientRect();
        const x = ultimo.V ? ev.clientY - r0.top - ultimo.V.Hn : ev.clientX - r0.left;
        tl.medidor.b = ultimo.d.map.deU(ultimo.d.u0 + x);
        pedirDibujo();
      }
      if (arrastre) {
        const dx = ev.clientX - arrastre.x0;
        const dy = ev.clientY - arrastre.y0;
        if (!arrastre.movido && Math.hypot(dx, dy) < 4) return;
        arrastre.movido = true;
        // A lo largo del tiempo (o del orden) y a lo ancho de los carriles: en vertical, y y x.
        const along = arrastre.vert ? ev.clientY - arrastre.rect.top - arrastre.hn : ev.clientX - arrastre.rect.left;
        if (arrastre.enMini) {
          moverMini(along);
          return;
        }
        if (arrastre.mide) {
          tl.medidor = { a: arrastre.abs0, b: ultimo.d.map.deU(ultimo.d.u0 + along) };
          pedirDibujo();
          return;
        }
        if (ultimo && ultimo.tipo === 'info') {
          tl.flujo.panY = Math.max(0, arrastre.panY - dy);
        } else if (arrastre.vert) {
          // Vertical: el tiempo (o el orden) baja con y; los carriles se desplazan de lado con x.
          if (tl.vista === 'crono') {
            const d = ultimo.d;
            tl.crono.centro = d.map.deU(d.map.aU(arrastre.centro) - dy);
          } else tl.flujo.panX = arrastre.panX - dy;
          tl.vert.panX = Math.max(0, arrastre.pv - dx);
        } else if (tl.vista === 'crono') {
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
      const cursor = dentro && ultimo && ultimo.tipo === 'crono' ? (ultimo.V ? (ev.clientX - rect.left < ultimo.V.xr && ev.clientY - rect.top > ultimo.V.Hn ? ev.clientY - rect.top - ultimo.V.Hn : null) : ev.clientY - rect.top > met.regla ? ev.clientX - rect.left : null) : null;
      const cambia = JSON.stringify(nuevo) !== JSON.stringify(tl.hover);
      if (cambia) tl.hover = nuevo;
      if (cambia || cursor !== tl.cursor) {
        tl.cursor = cursor;
        pedirDibujo();
      }
    }
    // Soltar el nombre arrastrado: la fila va donde quedó su centro (entre las filas de su historia).
    function soltarFila() {
      const f = filaArrastre;
      filaArrastre = null;
      if (!f.movido || !ultimo || ultimo.tipo !== 'crono') return pedirDibujo();
      const b = ultimo.d.bloques.find((x) => x.historia === f.historia);
      if (!b || b.modo !== 'normal') return pedirDibujo();
      const yNuevo = b.filas[f.fila].yLinea + f.dy;
      let destino = 0;
      b.filas.forEach((fl, i) => {
        if (yNuevo > fl.yLinea - fl.alto / 2) destino = i;
      });
      tl.orden = { ...tl.orden, [f.historia]: moverFila({ fila: b.fila, n: b.n }, f.fila, destino) };
      api.render();
    }
    function alSoltar(ev) {
      if (arrastreZona) {
        arrastreZona = null;
        return;
      }
      if (filaArrastre) return soltarFila();
      if (!arrastre) return;
      const a = arrastre;
      arrastre = null;
      if (a.movido) {
        if (a.mide) aviso('Medidor: Esc lo quita. Clic en un evento y Mayús + clic en otro miden entre los dos.');
        return;
      }
      const el = a.objetivo.closest('[data-lt]');
      const v = el ? el.dataset.lt : '';
      if (v.startsWith('munon:')) {
        // Un muñón: con la línea recta, la opción pasa a ser la ruta actual; con «(oculta)», la ruta se vuelve a mostrar.
        const [, k, tipo] = v.slice(6).split('|');
        if (tipo === 'opcion') {
          tl.rutaActual = k;
          aviso(`Ruta actual: ${historiaActual().rutas.get(k).nombre}.`);
        } else {
          tl.ocultas = new Set([...tl.ocultas].filter((x) => x !== k));
          const r = historiaActual().rutas.get(k);
          tl.nivelesOcultos = tl.nivelesOcultos.filter((n) => !r || n !== r.nivel);
        }
        api.render();
        return;
      }
      if (v.startsWith('ver-eje:')) return verConEje(v.slice(8));
      if (v.startsWith('item:') || v.startsWith('fitem:')) {
        const evId = el.dataset.ev || (ultimo.d.items.find((it) => it.clave === v.slice(5)) || {}).ev?.id;
        if (!evId) return;
        const e = (eventoPorId(evId) || {}).ev;
        if (a.shift && tl.foco && e && e.ancla !== null) {
          const otro = (eventoPorId(tl.foco) || {}).ev;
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
        // Una etiqueta de «Vigente» abre la ficha (3.6).
        if (c && el.dataset.vig && c.ruta) return api.abrirFicha(c.ruta);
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
      if (!caja || ev.target.closest('.lt-ventana')) return;
      ev.preventDefault();
      const rect = caja.getBoundingClientRect();
      // Sobre la zona de contexto, si las pistas no caben, la rueda las desplaza (con Ctrl, acerca o aleja igual).
      const d = ultimo && ultimo.tipo === 'crono' ? ultimo.d : null;
      const y = ev.clientY - rect.top;
      const V = ultimo && ultimo.V && ultimo.tipo !== 'info' ? ultimo.V : null;
      // La Infografía no hace zoom: la rueda la recorre.
      if (ultimo && ultimo.tipo === 'info') {
        tl.flujo.panY = Math.max(0, tl.flujo.panY + ev.deltaY);
        pedirDibujo();
        return;
      }
      if (d && !V && !ev.ctrlKey && d.contenidoPistas > d.altoVis && y >= d.yPistas && y < d.yPistas + d.altoVis) {
        tl.panPistas = Math.max(0, Math.min(d.contenidoPistas - d.altoVis, d.panPistas + ev.deltaY));
        pedirDibujo();
        return;
      }
      const f = Math.exp(-ev.deltaY * 0.0016);
      zoomEn(f, V ? y - V.Hn : ev.clientX - rect.left);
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
    // «Ver con su eje» (3.8): el eje pasa al calendario de esa historia.
    function verConEje(codigo) {
      tl.eje = codigo;
      tl.crono = { pxPorDia: null, centro: null, panY: 0, encuadre: 'todo' };
      // El dibujo anterior es del otro eje: sus tramos no sirven para encuadrar.
      ultimo = null;
      tl.menu = null;
      aviso(`Eje: ${calendario(codigo).nombre}.`);
      api.render();
    }

    // Clic derecho (3.10): en un evento, en el nombre de una ruta, en un elemento del contexto o en el lienzo vacío.
    function alMenuContextual(ev) {
      const caja = document.getElementById('lt-lienzo');
      if (!caja || !ev.target.closest('#lt-lienzo, #lt-nombres') || ev.target.closest('.lt-menu, .lt-dialogo, .lt-ventana')) return;
      ev.preventDefault();
      const rect = caja.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      const el = ev.target.closest('[data-lt]');
      const v = el ? el.dataset.lt : '';
      let m = null;
      if (v.startsWith('item:') || v.startsWith('fitem:')) {
        const evId = el.dataset.ev || (ultimo && ultimo.d.items && (ultimo.d.items.find((it) => it.clave === v.slice(5)) || {}).ev?.id);
        if (evId && eventoPorId(evId)) m = { tipo: 'evento', id: evId };
        else if (evId && evId.startsWith('vida:')) m = { tipo: 'ctx', id: evId };
      } else if (v.startsWith('carril:')) m = { tipo: 'ruta', id: v.slice(7) };
      else if (v.startsWith('ctx:')) m = { tipo: 'ctx', id: v.slice(4) };
      else if (ev.target.closest('#lt-lienzo') && ultimo && ultimo.tipo === 'crono' && ultimo.V && y > ultimo.V.Hn && x < ultimo.V.xr) m = { tipo: 'lienzo', abs: ultimo.d.map.deU(ultimo.d.u0 + y - ultimo.V.Hn) };
      else if (ev.target.closest('#lt-lienzo') && ultimo && ultimo.tipo === 'crono' && !ultimo.V && y > met.regla) m = { tipo: 'lienzo', abs: ultimo.d.map.deU(ultimo.d.u0 + x) };
      if (!m) return;
      tl.menu = { ...m, x: Math.max(6, x), y };
      tl.previa = null;
      tl.hover = null;
      pedirDibujo();
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('contextmenu', alMenuContextual);
      // El buscador de Resaltar filtra sin redibujar todo (para no perder el foco).
      document.addEventListener('input', (ev) => {
        if (!ev.target.matches || !ev.target.matches('[data-tl-buscar]')) return;
        const res = document.getElementById('lt-buscar-res');
        if (res) res.innerHTML = htmlBuscarFichas(ev.target.value);
      });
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
        tl.railMenu = null;
        if (el.dataset.valor === 'flujo' && tl.historia === 'todas') return aviso('El Flujo es de una historia: elige una en «Historia».');
        tl.vista = el.dataset.valor;
        tl.previa = null;
        tl.hover = null;
        api.render();
      },
      // Cambiar de orientación conserva lo que está en el centro (3.3): el crono guarda su centro en días; el Flujo vuelve a encuadrar.
      'tl-orientacion': (el) => {
        tl.railMenu = null;
        if (tl.orientacion === el.dataset.valor) return api.render();
        tl.orientacion = el.dataset.valor;
        tl.flujo = { anchoCol: null, panX: 0, panY: 0 };
        tl.vert.panX = 0;
        tl.previa = null;
        tl.hover = null;
        tl.menu = null;
        ultimo = null;
        api.render();
      },
      'tl-preset': (el) => preset(el.dataset.valor),
      // ── 4d.4: diseños y la columna plegada ──
      'tl-diseno': (el) => {
        aplicarDiseno(el.dataset.valor);
        api.render();
      },
      'tl-diseno-duplicar': (el) => duplicarDiseno(el.dataset.valor || tl.diseno),
      'tl-diseno-ajustar': (el) => abrirEdicion(el.dataset.valor),
      'tl-diseno-cerrar': () => {
        tl.edicion = null;
        api.render();
      },
      'tl-diseno-campo': (el) => ajustarDiseno(el.dataset.campo, el.dataset.valor),
      'tl-diseno-renombrar': (el) => {
        tl.renombrando = el.dataset.valor;
        api.render();
      },
      'tl-diseno-borrar': (el) => borrarDiseno(el.dataset.valor),
      'tl-diseno-preset': (el) => {
        const nombre = el.dataset.valor;
        escribir('Guardar como preset', `data/presets/${nombre}.json`, '', sobreDePreset(nombre), 'Lleva solo el diseño (modo, disposición y estilo): ni filtros, ni líneas, ni orden de rutas, ni destacados. Un preset con un campo inválido se lista roto.');
      },
      'tl-diseno-exportar': (el) => {
        const nombre = el.dataset.valor;
        escribir('Exportar diseño', `${nombre}.json (donde elijas)`, '', sobreDePreset(nombre), 'El mismo sobre que un preset, a un archivo que eliges; sirve para pasarlo a otro proyecto o a otra persona.');
      },
      'tl-diseno-importar': () => importarPreset(),
      'tl-diseno-archivo': () => api.verArchivo(),
      'tl-herr-plegar': () => {
        tl.herrPlegada = !tl.herrPlegada;
        tl.railMenu = null;
        api.render();
      },
      'tl-rail-menu': (el) => {
        tl.railMenu = tl.railMenu === el.dataset.valor ? null : el.dataset.valor;
        api.render();
      },
      'tl-detalle-rail': (el) => {
        tl.detalle = el.dataset.valor;
        tl.railMenu = null;
        api.render();
      },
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
        if (el.dataset.n === '1') tl.flujo.panX = 0;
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
      // ── 4d.3 ──
      'tl-menu': (el) => accionMenu(el.dataset.accion, el.dataset.valor),
      'tl-dialogo-otra': () => {
        tl.dialogo.rutas.push('');
        api.render();
      },
      'tl-dialogo-cerrar': () => {
        tl.dialogo = null;
        pedirDibujo();
      },
      'tl-dialogo-escribir': () => {
        const g = tl.dialogo;
        const { ev } = eventoPorId(g.evId);
        const cambios = cambiosDialogo();
        tl.dialogo = null;
        const n = (cambios.branches || cambios.joins).length;
        const nota = g.tipo === 'dividir' ? (n === 0 ? 'Sin rutas, se quita `branches`.' : n === 1 ? 'Con una sola ruta la decisión queda marcada como rota (§7.4).' : `Nacen ${n} rutas: cada una tiene carril desde aquí.`) : n === 0 ? 'Sin rutas, se quita `joins`.' : `Terminan ${n === 1 ? 'una ruta' : `${n} rutas`}; la historia sigue por la del evento.`;
        escribir(g.tipo === 'dividir' ? 'Dividir aquí' : 'Unir aquí', ev.archivo, cabeceraEvento(ev), cabeceraEvento(ev, cambios), `${nota} La maqueta solo muestra lo que se escribiría.`);
      },
      'tl-plegar-historia': (el) => {
        const hn = el.dataset.historia;
        if (tl.historiasPlegadas.has(hn)) tl.historiasPlegadas.delete(hn);
        else tl.historiasPlegadas.add(hn);
        api.render();
      },
      'tl-resaltar-sumar': (el) => {
        tl.resaltar = [...tl.resaltar, el.dataset.nombre];
        api.render();
      },
      'tl-resaltar-quitar': (el) => {
        tl.resaltar = tl.resaltar.filter((x) => x !== el.dataset.nombre);
        api.render();
      },
      'tl-resaltar-quitar-todo': () => {
        tl.resaltar = [];
        api.render();
      },
      // «Abrir en la línea de tiempo →» del recorrido de una ficha (🔧 §7.6): llena Resaltar con ella.
      'tl-desde-ficha': (el) => {
        tl.resaltar = [el.dataset.nombre];
        tl.lasDemas = 'mostrar';
        tl.menu = null;
        tl.previa = null;
        if (api.verTimeline) api.verTimeline();
      },
      'tl-ojo-ruta': (el) => {
        const k = el.dataset.valor;
        tl.ocultas = tl.ocultas.has(k) ? new Set([...tl.ocultas].filter((x) => x !== k)) : new Set([...tl.ocultas, k]);
        api.render();
      },
      'tl-ojo-nivel': (el) => {
        const n = Number(el.dataset.valor);
        tl.nivelesOcultos = tl.nivelesOcultos.includes(n) ? tl.nivelesOcultos.filter((x) => x !== n) : [...tl.nivelesOcultos, n];
        api.render();
      },
      'tl-mover-ruta': (el) => {
        const [hn, k, paso] = el.dataset.valor.split('|');
        moverRuta(hn, k, Number(paso));
        api.render();
      },
      'tl-acomodar': (el) => {
        tl.orden = { ...tl.orden, [el.dataset.valor]: null };
        api.render();
      },
      'tl-ver-eje': (el) => verConEje(el.dataset.valor),
      'tl-sin-ubicar': (el) => {
        if (el.dataset.tipo === 'eje') verConEje(el.dataset.valor);
        else api.abrirTexto(el.dataset.valor);
      },
      'tl-atajo': (el) => {
        const v = el.dataset.valor;
        const que = el.dataset.que;
        if (que === 'demas') tl.lasDemas = v;
        else if (que === 'diseno') return aplicarDiseno(v), api.render();
        else if (que === 'duplicar') return duplicarDiseno(tl.diseno);
        else if (que === 'herr') {
          tl.herrPlegada = !tl.herrPlegada;
          tl.railMenu = null;
        } else if (que === 'vv') {
          // #tl-vertical: Cronológica, Flujo e Infografía en vertical, o la misma vista en horizontal.
          tl.previa = null;
          tl.hover = null;
          tl.menu = null;
          tl.flujo = { anchoCol: null, panX: 0, panY: 0 };
          tl.vert.panX = 0;
          ultimo = null;
          if (v === 'h') tl.orientacion = 'h';
          else {
            tl.orientacion = 'v';
            tl.vista = v === 'crono' ? 'crono' : 'flujo';
            tl.lasDemas = v === 'info' ? 'ocultar' : 'mostrar';
            tl.detalle = v === 'crono' ? 'titulos' : 'auto';
            if (v === 'info') tl.rutaActual = 'huida';
          }
        } else if (que === 'vista') {
          tl.vista = v;
          tl.previa = null;
          // En #tl-globales la Cronológica va fija en Títulos; el Flujo, en automático (su ancho de columna manda).
          if (tl.pantalla === 'tl-globales') tl.detalle = v === 'flujo' ? 'auto' : 'titulos';
        } else if (que === 'historia') {
          tl.historia = v;
          tl.rutaActual = 'principal';
          tl.crono = { pxPorDia: null, centro: null, panY: 0, encuadre: 'manuscrito' };
          tl.flujo = { anchoCol: null, panX: 0, panY: 0 };
        } else if (que === 'eje') return verConEje(v);
        else if (que === 'vinculo') {
          tl.sinVinculo = v === 'sin';
          tl.eje = 'principal';
          tl.crono = { pxPorDia: null, centro: null, panY: 0, encuadre: 'todo' };
          ultimo = null;
        }
        api.render();
      },
    };

    // Los cambios de los selectores y casillas de Herramientas (`data-ui` con «tl-»).
    function cambio(el) {
      const que = el.dataset.ui;
      if (!que || !que.startsWith('tl-')) return false;
      if (que === 'tl-historia') {
        tl.historia = el.value;
        tl.rutaActual = 'principal';
        tl.crono = { pxPorDia: null, centro: null, panY: 0, encuadre: el.value === 'todas' ? 'todo' : 'manuscrito' };
        tl.flujo = { anchoCol: null, panX: 0, panY: 0 };
        tl.foco = null;
        tl.previa = null;
        if (el.value === 'todas' && tl.vista === 'flujo') {
          tl.vista = 'crono';
          aviso('El Flujo es de una historia: «Todas» se ve en la Cronológica.');
        }
      } else if (que === 'tl-ruta') tl.rutaActual = el.value;
      else if (que === 'tl-demas') tl.lasDemas = el.value;
      else if (que === 'tl-eje') return verConEje(el.value), true;
      else if (que === 'tl-detalle') tl.detalle = el.value;
      else if (que === 'tl-dis') return ajustarDiseno(el.dataset.campo, el.type === 'checkbox' ? el.checked : el.value, el.dataset.sub), true;
      else if (que === 'tl-dis-renombrar') return renombrarDiseno(el.dataset.nombre, el.value.trim()), true;
      else if (que === 'tl-mostrar') tl.mostrar[el.dataset.clave] = el.checked;
      else if (que === 'tl-trazo-nivel') tl.lineas = { ...tl.lineas, niveles: { ...tl.lineas.niveles, [el.dataset.valor]: el.value } };
      else if (que === 'tl-trazo-ruta') tl.lineas = { ...tl.lineas, rutas: { ...tl.lineas.rutas, [el.dataset.valor]: el.value } };
      else if (que === 'tl-dividir-ruta') tl.dialogo.rutas[Number(el.dataset.i)] = el.value;
      else if (que === 'tl-unir-ruta') {
        const n = el.dataset.nombre;
        tl.dialogo.rutas = el.checked ? [...tl.dialogo.rutas, n] : tl.dialogo.rutas.filter((x) => clave(x) !== clave(n));
      }
      api.render();
      return true;
    }

    // El bloque «Recorrido» de una ficha (§7.6), en la ventana de la ficha del códice cuando se abre desde la timeline:
    // dónde aparece y «Abrir en la línea de tiempo →», que llena Resaltar con ella (🔧 §7.6, 3.12).
    function htmlRecorrido(rutaFicha) {
      const p = api.proyecto();
      const f = p.fichas[rutaFicha];
      if (!f || f.cab.id || rutaFicha.startsWith('Worldbuilding/Rutas/')) return '';
      const nombre = M.nombreDe(rutaFicha);
      const ix0 = indiceActual();
      const evs = ix0.historias.flatMap((h) => h.eventos.filter((e) => apareceEn(e, nombre)).map((e) => ({ e, h })));
      if (!evs.length) return '';
      const cal = calendario(ix0.eje);
      const conFecha = evs.filter((x) => x.e.ancla !== null).sort((a, b) => a.e.ancla - b.e.ancla);
      const sinFecha = evs.length - conFecha.length;
      const historias = [...new Set(evs.map((x) => x.h.nombre))];
      const lista = conFecha
        .slice(0, 6)
        .map((x) => `<li>${esc(x.e.nombre)} <span class="muted">· ${esc(textoFecha(x.e.ancla, cal.codigo))} · ${esc(rutaTexto(x.h, x.e))}</span></li>`)
        .join('');
      return `<section class="lt-recorrido"><h2 class="notes-title">Recorrido</h2><p class="summary">Aparece en ${evs.length} ${evs.length === 1 ? 'evento' : 'eventos'} de ${esc(historias.join(', '))}${sinFecha ? ` · ${sinFecha} sin fecha (se cuentan aparte)` : ''}</p><ul class="lt-lista">${lista}${conFecha.length > 6 ? `<li class="muted">y ${conFecha.length - 6} más</li>` : ''}</ul><p class="pop-note">Con la timeline chica de solo estos eventos (parte 3 de la maqueta, #tl-chica).</p><button type="button" class="action" data-act="tl-desde-ficha" data-nombre="${esc(nombre)}">Abrir en la línea de tiempo →</button></section>`;
    }

    return { mostrar, html, htmlHerramientas, htmlEstado, htmlBarra, htmlArchivo, htmlRecorrido, htmlRail, herrPlegada: () => tl.herrPlegada, dibujar, acciones, cambio, estado: () => tl };
  };
})();
