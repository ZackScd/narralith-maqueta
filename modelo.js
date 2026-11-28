// Maqueta del códice: el modelo. Funciones puras sobre las fichas (sin pantalla): resuelve los enlaces, arma el índice
// de vínculos y calcula lo que la app calcularía del índice (BRIEF-CODICE 2.4 a 2.10, 4.4): la otra cara, las cadenas,
// el valor actual de un historial, los datos distintos y las alertas. También escribe la cabecera como YAML (4.1, 4.6)
// para «Ver archivo». Lo que cambia la maqueta (quitar, agregar, datos, estado) cambia solo la copia en memoria.

(function () {
  'use strict';

  const C = window.CODICE;
  // `[[Nombre]]`, `[[Ficha/Página]]` (2.12) o `[[Ficha#Sección]]` (alternativa 9.6), con o sin `|alias`.
  const ENLACE = /^\[\[([^\]|#]+)(?:#([^\]|]*))?(?:\|[^\]]*)?\]\]$/;

  // ── Proyecto en memoria ──────────────────────────────────────────────────────────────────────────────────────────

  function crearProyecto() {
    return {
      fichas: structuredClone(C.fichas),
      paginas: structuredClone(C.paginas),
      carpetas: structuredClone(C.carpetas),
      camposPropios: structuredClone(C.camposPropios),
      camposAlt: {},
      manuscrito: structuredClone(C.manuscrito),
      notas: structuredClone(C.notas),
    };
  }

  const nombreDe = (ruta) => ruta.replace(/^.*\//, '').replace(/\.md$/, '');
  const carpetaDe = (ruta) => ruta.replace(/\/[^/]*$/, '');

  function enlaceA(texto) {
    if (typeof texto !== 'string') return null;
    const m = texto.trim().match(ENLACE);
    return m ? m[1].trim() : null;
  }

  function seccionDe(texto) {
    if (typeof texto !== 'string') return null;
    const m = texto.trim().match(ENLACE);
    return m && m[2] ? m[2].trim() : null;
  }

  // Un enlace con barra apunta a una página de la ficha (2.12): `Personaje1/Pasado`.
  function partirPagina(nombre) {
    const k = nombre.lastIndexOf('/');
    return k > 0 ? { ficha: nombre.slice(0, k), pagina: nombre.slice(k + 1) } : { ficha: nombre, pagina: null };
  }

  // ── Páginas (2.12) ───────────────────────────────────────────────────────────────────────────────────────────────

  const carpetaPaginas = (rutaFicha) => rutaFicha.replace(/\.md$/, '');

  function paginasDe(proyecto, rutaFicha) {
    const base = `${carpetaPaginas(rutaFicha)}/`;
    if (!proyecto.carpetas[carpetaPaginas(rutaFicha)] || !proyecto.carpetas[carpetaPaginas(rutaFicha)].pages) return [];
    return Object.entries(proyecto.paginas || {})
      .filter(([r]) => r.startsWith(base) && !r.slice(base.length).includes('/'))
      .map(([r, p]) => ({ ruta: r, nombre: nombreDe(r), from: p.cab.from, to: p.cab.to }));
  }

  function esCarpetaDePaginas(proyecto, carpeta) {
    return Boolean(proyecto.carpetas[carpeta] && proyecto.carpetas[carpeta].pages);
  }

  // La categoría y el tipo salen de las carpetas (el `.folder.md` más cercano que lo diga).
  function subir(proyecto, ruta, clave) {
    let dir = carpetaDe(ruta);
    while (dir.includes('/')) {
      const c = proyecto.carpetas[dir];
      if (c && c[clave] !== undefined) return { valor: c[clave], carpeta: dir };
      dir = carpetaDe(dir);
    }
    return null;
  }

  function categoriaDe(proyecto, ruta) {
    const r = subir(proyecto, ruta, 'family');
    return r ? r.valor : null;
  }

  function tipoDe(proyecto, ruta) {
    const r = subir(proyecto, ruta, 'type');
    if (r) return r.valor;
    const cat = categoriaDe(proyecto, ruta);
    const base = Object.entries(C.tipos).find(([, t]) => t[1] === cat && t[2] === null);
    return base ? base[0] : null;
  }

  function nombreTipo(tipo) {
    return C.tipos[tipo] ? C.tipos[tipo][0] : tipo;
  }

  function ancestrosTipo(tipo) {
    const lista = [];
    let t = tipo;
    while (t && C.tipos[t]) {
      lista.push(t);
      t = C.tipos[t][2];
    }
    return lista;
  }

  function calzaTipos(proyecto, ruta, tiposPedidos) {
    return ancestrosTipo(tipoDe(proyecto, ruta)).some((t) => tiposPedidos.includes(t));
  }

  // El destino por tipo de un campo (2.2, 6.G) es exacto: «Ciudad, Aldea» no incluye una Vivienda aunque en el árbol de
  // tipos cuelgue de Ciudad. Solo con `conSubtipos` (el anexo D dice «y sus tipos») vale un tipo hijo.
  function calzaDestino(proyecto, ruta, def) {
    if (!def.destinoTipos) return true;
    return def.conSubtipos ? calzaTipos(proyecto, ruta, def.destinoTipos) : def.destinoTipos.includes(tipoDe(proyecto, ruta));
  }

  // Ámbito (2.11): el de la ficha o el que hereda de su carpeta; null = del universo.
  function ambitoDe(proyecto, ruta) {
    const ficha = proyecto.fichas[ruta];
    if (ficha && Array.isArray(ficha.cab.stories) && ficha.cab.stories.length > 0) {
      return { historias: ficha.cab.stories, heredado: null };
    }
    const r = subir(proyecto, ruta, 'stories');
    if (r) return { historias: r.valor, heredado: r.carpeta };
    return null;
  }

  function estadoDe(proyecto, ruta) {
    const ficha = proyecto.fichas[ruta];
    return ficha && typeof ficha.cab.status === 'string' ? ficha.cab.status : '';
  }

  // ── Campos ───────────────────────────────────────────────────────────────────────────────────────────────────────

  function campoDe(proyecto, categoria, clave) {
    const alt = proyecto.camposAlt || {};
    const def = alt[`${categoria}:${clave}`] || C.campos[`${categoria}:${clave}`] || C.campos[clave];
    if (def) return def;
    const propio = proyecto.camposPropios[clave];
    if (propio && propio.kind === 'relation') {
      return {
        nombre: clave,
        tipo: 'relacion',
        propio: true,
        destino: propio.targets || null,
        varios: propio.multiple === true,
        datos: propio.data || [],
        cara: propio.symmetric ? { simetrica: true } : { inversa: propio.inverse || `Lo tiene en «${clave}»` },
        fase: 2,
      };
    }
    return { nombre: clave, tipo: 'texto', desconocido: true };
  }

  // Una relación puede tener varios casos (2.4, regla 4): el primero que calce con el origen y el destino.
  function caraDe(proyecto, def, origen, destino) {
    const casos = Array.isArray(def.cara) ? def.cara : [def.cara];
    for (const caso of casos) {
      if (!caso) continue;
      const si = caso.si;
      if (si && si.origenTipos && !calzaTipos(proyecto, origen, si.origenTipos)) continue;
      if (si && si.destinoCategorias && !(destino && si.destinoCategorias.includes(categoriaDe(proyecto, destino)))) {
        continue;
      }
      return caso;
    }
    return null;
  }

  // Normaliza el valor de un campo de relación a una lista de entradas (4.1): `"[[X]]"`, una lista de esos o de mapas
  // con `card` y los datos del vínculo. Las claves que no son datos conocidos se conservan aparte (`extra`).
  function entradas(valor) {
    if (valor === null || valor === undefined || valor === '') return [];
    const lista = Array.isArray(valor) ? valor : [valor];
    return lista.map((item, i) => {
      if (typeof item === 'string') {
        const nombre = enlaceA(item);
        return nombre ? { i, nombre, seccion: seccionDe(item), datos: {}, extra: {} } : { i, nombre: null, texto: item, datos: {}, extra: {} };
      }
      if (item && typeof item === 'object') {
        const nombre = enlaceA(item.card);
        const datos = {};
        const extra = {};
        for (const [k, v] of Object.entries(item)) {
          if (k === 'card') continue;
          if (C.datosVinculo[k]) datos[k] = v;
          else extra[k] = v;
        }
        return { i, nombre, seccion: seccionDe(item.card), texto: nombre ? null : String(item.card ?? ''), datos, extra };
      }
      return { i, nombre: null, texto: String(item), datos: {}, extra: {} };
    });
  }

  // ── Fechas ───────────────────────────────────────────────────────────────────────────────────────────────────────

  function partesFecha(texto) {
    const m = typeof texto === 'string' ? texto.match(/^(\d+)\.(\d+)\.(-?\d+)$/) : null;
    return m ? { d: Number(m[1]), m: Number(m[2]), a: Number(m[3]) } : null;
  }

  function claveFecha(texto) {
    const p = partesFecha(texto);
    return p ? p.a * 10000 + p.m * 100 + p.d : null;
  }

  // Como la app muestra las fechas del ejemplo: año-mes-día.
  function mostrarFecha(texto) {
    const p = partesFecha(texto);
    if (!p) return String(texto);
    return `${p.a}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  }

  // Un desde/hasta es una fecha o un evento (2.7); en el chip va solo el año o el nombre del evento.
  function cortoFecha(texto) {
    const ev = enlaceA(texto);
    if (ev) return ev;
    const p = partesFecha(texto);
    return p ? String(p.a) : String(texto);
  }

  function eventoDelManuscrito(proyecto, nombre) {
    for (const cap of proyecto.manuscrito) {
      for (const ev of cap.eventos) if (ev.nombre === nombre) return { ...ev, archivo: cap.archivo };
    }
    return null;
  }

  function claveDesdeHasta(proyecto, texto) {
    const ev = enlaceA(texto);
    if (ev) {
      const e = eventoDelManuscrito(proyecto, ev);
      return e ? claveFecha(e.fecha) : null;
    }
    return claveFecha(texto);
  }

  // La última fecha del proyecto (§1.3): la mayor de los eventos del manuscrito.
  function ultimaFecha(proyecto) {
    let mejor = null;
    for (const cap of proyecto.manuscrito) {
      for (const ev of cap.eventos) {
        const k = claveFecha(ev.fecha);
        if (k !== null && (mejor === null || k > mejor.k)) mejor = { k, texto: ev.fecha };
      }
    }
    return mejor;
  }

  // ── Resolución e índice ──────────────────────────────────────────────────────────────────────────────────────────

  function porNombre(proyecto) {
    const mapa = new Map();
    for (const ruta of Object.keys(proyecto.fichas)) {
      const n = nombreDe(ruta);
      if (!mapa.has(n)) mapa.set(n, []);
      mapa.get(n).push(ruta);
    }
    return mapa;
  }

  // La clave es única dentro de lo que el campo puede apuntar (2.1): se mira primero el destino del campo.
  function resolver(proyecto, nombres, nombreEscrito, def) {
    // `[[Carpeta/X]]` elige entre homónimos (§6.1): la ficha cuya ruta termina así. Si no hay, es una página.
    if (nombreEscrito.includes('/')) {
      const conCarpeta = Object.keys(proyecto.fichas).filter((r) => r.endsWith(`/${nombreEscrito}.md`));
      if (conCarpeta.length === 1) return { ruta: conCarpeta[0], estado: 'ok' };
      if (conCarpeta.length > 1) return { ruta: null, estado: 'ambiguo', candidatas: conCarpeta };
    }
    // Un enlace a una página resuelve a su ficha (2.12): cuenta para ella, con el nombre de la página.
    const { ficha: nombre, pagina } = partirPagina(nombreEscrito);
    if (pagina) {
      const r = resolver(proyecto, nombres, nombre, def);
      if (r.estado !== 'ok') return r;
      const existe = paginasDe(proyecto, r.ruta).some((p) => p.nombre === pagina);
      return existe ? { ...r, pagina } : { ruta: null, estado: 'roto' };
    }
    const candidatas = nombres.get(nombre) || [];
    if (candidatas.length === 0) return { ruta: null, estado: 'roto' };
    let dentro = candidatas;
    if (def && def.destino) {
      const d = candidatas.filter((r) => def.destino.includes(categoriaDe(proyecto, r)));
      if (d.length > 0) dentro = d;
    }
    if (dentro.length > 1) return { ruta: null, estado: 'ambiguo', candidatas: dentro };
    return { ruta: dentro[0], estado: 'ok' };
  }

  function fueraDeDestino(proyecto, def, destino) {
    if (!destino || !def) return null;
    const cat = categoriaDe(proyecto, destino);
    if (def.destino && !def.destino.includes(cat)) return 'categoria';
    if (!calzaDestino(proyecto, destino, def)) return 'tipo';
    return null;
  }

  // Valor actual de un campo uno a la vez con historial (2.7): el que contiene la última fecha; si no, el último sin
  // «hasta». Devuelve null si el campo no tiene historial (una sola entrada o ninguna con fechas).
  function historial(proyecto, lista) {
    const conVinculo = lista.filter((e) => e.nombre !== null || e.texto);
    if (conVinculo.length < 2) return null;
    const fechadas = conVinculo.every((e) => e.datos.from !== undefined || e.datos.to !== undefined);
    if (!fechadas) return { actual: null, antes: [], masDeUno: true };
    const ultima = ultimaFecha(proyecto);
    const tramo = (e) => ({ desde: claveDesdeHasta(proyecto, e.datos.from), hasta: claveDesdeHasta(proyecto, e.datos.to) });
    let actual = null;
    if (ultima) {
      actual = conVinculo.find((e) => {
        const t = tramo(e);
        return (t.desde === null || t.desde <= ultima.k) && (t.hasta === null || t.hasta >= ultima.k);
      });
    }
    if (!actual) actual = [...conVinculo].reverse().find((e) => e.datos.to === undefined) || conVinculo.at(-1);
    const antes = conVinculo
      .filter((e) => e !== actual)
      .sort((a, b) => (tramo(b).desde ?? 0) - (tramo(a).desde ?? 0));
    // Tramos que se pisan: alerta «fechas del vínculo» (fase 5).
    const tramos = conVinculo.map(tramo).sort((a, b) => (a.desde ?? 0) - (b.desde ?? 0));
    let seSolapan = false;
    for (let k = 1; k < tramos.length; k++) {
      if (tramos[k - 1].hasta === null || (tramos[k].desde !== null && tramos[k].desde < tramos[k - 1].hasta)) seSolapan = true;
    }
    return { actual, antes, masDeUno: false, seSolapan };
  }

  // El índice de vínculos: cada enlace escrito en un campo de relación, con su campo, sus datos y cómo se ve del otro
  // lado (`cara`). Es lo que ya guarda el índice de la app (`IndexLink.origin = 'field'`) más el mapa inverso (4.4).
  function indexar(proyecto) {
    const nombres = porNombre(proyecto);
    const vinculos = [];
    for (const [ruta, ficha] of Object.entries(proyecto.fichas)) {
      const cat = categoriaDe(proyecto, ruta);
      for (const [clave, valor] of Object.entries(ficha.cab)) {
        const def = campoDe(proyecto, cat, clave);
        if (def.tipo !== 'relacion') continue;
        const lista = entradas(valor);
        const hist = def.unoALaVez ? historial(proyecto, lista) : null;
        for (const e of lista) {
          if (e.nombre === null) {
            vinculos.push({ origen: ruta, clave, def, i: e.i, nombre: null, texto: e.texto, estado: 'suelto', destino: null, datos: e.datos, extra: e.extra });
            continue;
          }
          const r = resolver(proyecto, nombres, e.nombre, def);
          const cara = r.ruta ? caraDe(proyecto, def, ruta, r.ruta) : null;
          vinculos.push({
            origen: ruta,
            clave,
            def,
            i: e.i,
            nombre: e.nombre,
            pagina: r.pagina || null,
            seccion: e.seccion || null,
            estado: r.estado,
            candidatas: r.candidatas || null,
            destino: r.ruta,
            datos: e.datos,
            extra: e.extra,
            cara,
            fueraDestino: fueraDeDestino(proyecto, def, r.ruta),
            descartada: r.ruta ? estadoDe(proyecto, r.ruta) === 'discarded' : false,
            pasado: hist && hist.actual ? hist.actual.i !== e.i : false,
            masDeUno: hist ? hist.masDeUno : false,
          });
        }
      }
    }
    return { vinculos, nombres };
  }

  // ── Parentesco ───────────────────────────────────────────────────────────────────────────────────────────────────

  const kinEscrito = (id) => (C.parentescos[id] ? C.parentescos[id][0].toLowerCase() : String(id));
  const kinVistoDelOtroLado = (id) => (C.parentescos[id] ? C.clasesParentesco[C.parentescos[id][2]] : String(id));
  const kinConocido = (id) => Boolean(C.parentescos[id]);

  // A escribe que B es su `k1`; B escribe que A es su `k2`: calzan si la clase inversa de k1 es la clase de k2.
  function kinCalza(k1, k2) {
    if (!kinConocido(k1) || !kinConocido(k2)) return k1 === k2;
    return C.parentescos[k1][2] === C.parentescos[k2][1];
  }

  // ── La vista de una ficha (lo que se dibuja) ─────────────────────────────────────────────────────────────────────

  // El dato principal que va en el chip (2.5): papel, rango, bando o parentesco y, con fechas, «500–520».
  function resumenDatos(datos, kinTexto) {
    const partes = [];
    if (datos.role) partes.push(String(datos.role));
    if (datos.rank) partes.push(String(datos.rank));
    if (datos.side) partes.push(String(datos.side));
    if (kinTexto) partes.push(kinTexto);
    const desde = datos.from !== undefined ? cortoFecha(datos.from) : null;
    const hasta = datos.to !== undefined ? cortoFecha(datos.to) : null;
    if (desde && hasta) partes.push(`${desde}–${hasta}`);
    else if (desde) partes.push(`desde ${desde}`);
    else if (hasta) partes.push(`hasta ${hasta}`);
    // La nota del vínculo (2.13) va en el chip: es la condición de una cadena de causas.
    if (datos.note) partes.push(`«${datos.note}»`);
    return partes.join(' · ');
  }

  function etiquetaCampo(proyecto, ruta, clave) {
    return campoDe(proyecto, categoriaDe(proyecto, ruta), clave).nombre;
  }

  // Datos que no coinciden entre los dos lados de una pareja (2.5): papel, rango, bando, desde, hasta.
  function datosDistintos(aqui, alla) {
    const distintos = [];
    for (const k of ['role', 'rank', 'side', 'from', 'to']) {
      if (aqui[k] !== undefined && alla[k] !== undefined && String(aqui[k]) !== String(alla[k])) distintos.push(k);
    }
    return distintos;
  }

  function chipDeEntrada(proyecto, ruta, clave, def, e, idx, hist) {
    const vinculo = idx.vinculos.find((v) => v.origen === ruta && v.clave === clave && v.i === e.i);
    const kin = e.datos.kin;
    return {
      clave,
      i: e.i,
      nombre: e.nombre,
      texto: e.texto,
      pagina: vinculo ? vinculo.pagina : null,
      seccion: e.seccion || null,
      ruta: vinculo ? vinculo.destino : null,
      estado: vinculo ? vinculo.estado : 'suelto',
      lado: 'aqui',
      escritoEn: [],
      datos: { ...e.datos },
      extra: e.extra,
      kinTexto: kin !== undefined ? kinEscrito(kin) : null,
      kinDesconocido: kin !== undefined && !kinConocido(kin),
      fueraDestino: vinculo ? vinculo.fueraDestino : null,
      descartada: vinculo ? vinculo.descartada : false,
      pasado: hist && hist.actual ? hist.actual.i !== e.i : false,
      distinto: [],
      def,
    };
  }

  function chipDeVinculo(proyecto, v, opciones = {}) {
    const kin = v.datos.kin;
    return {
      clave: v.clave,
      i: v.i,
      nombre: nombreDe(v.origen),
      ruta: v.origen,
      estado: 'ok',
      lado: 'otro',
      escritoEn: [{ ruta: v.origen, clave: v.clave, etiqueta: v.def.nombre }],
      // Apunta a una página o a una sección de esta ficha: se dice cuál (2.12, 9.6).
      sobre: v.pagina ? { tipo: 'página', nombre: v.pagina } : v.seccion ? { tipo: 'sección', nombre: v.seccion } : null,
      datos: { ...v.datos },
      extra: v.extra,
      kinTexto: kin !== undefined ? kinVistoDelOtroLado(kin) : null,
      kinDesconocido: kin !== undefined && !kinConocido(kin),
      fueraDestino: v.fueraDestino,
      descartada: estadoDe(proyecto, v.origen) === 'discarded',
      pasado: v.pasado,
      distinto: [],
      calculado: opciones.calculado === true,
      def: v.def,
    };
  }

  function vistaFicha(proyecto, ruta, idx) {
    const ficha = proyecto.fichas[ruta];
    if (!ficha) return null;
    const cat = categoriaDe(proyecto, ruta);
    const tipo = tipoDe(proyecto, ruta);
    const filas = [];
    const porClave = new Map();

    for (const [clave, valor] of Object.entries(ficha.cab)) {
      const def = campoDe(proyecto, cat, clave);
      if (def.tipo === 'sistema') continue;
      const fila = { clave, def, etiqueta: def.nombre, valor, chips: null, hist: null };
      if (def.tipo === 'relacion') {
        const lista = entradas(valor);
        fila.hist = def.unoALaVez ? historial(proyecto, lista) : null;
        fila.chips = lista.map((e) => chipDeEntrada(proyecto, ruta, clave, def, e, idx, fila.hist));
      }
      filas.push(fila);
      porClave.set(clave, fila);
    }

    // Lo que llega de otras fichas (2.4): a su fila si es pareja o simétrica y la ficha tiene el campo; si no, abajo.
    const deOtras = [];
    const filaDeOtras = (etiqueta, tipoFila, clave) => {
      let f = deOtras.find((x) => x.etiqueta === etiqueta && x.tipo === tipoFila);
      if (!f) {
        f = { etiqueta, tipo: tipoFila, clave: clave || null, chips: [] };
        deOtras.push(f);
      }
      return f;
    };

    for (const v of idx.vinculos) {
      if (v.destino !== ruta || !v.cara) continue;
      if (v.cara.inversa) {
        filaDeOtras(v.cara.inversa, 'inversa').chips.push(chipDeVinculo(proyecto, v, { calculado: true }));
        continue;
      }
      const claveAqui = v.cara.pareja || (v.cara.simetrica ? v.clave : null);
      if (!claveAqui) continue;
      const fila = porClave.get(claveAqui);
      const nuevo = chipDeVinculo(proyecto, v);
      if (fila && fila.chips) {
        const propio = fila.chips.find((c) => c.lado !== 'otro' && c.ruta === v.origen);
        if (propio) {
          propio.lado = 'ambos';
          propio.escritoEn.push(...nuevo.escritoEn);
          // Lo que solo dice el otro lado se suma; lo que dicen los dos distinto se marca (no se elige uno).
          propio.distinto = datosDistintos(propio.datos, v.datos);
          propio.datosOtro = { ...v.datos };
          for (const [k, val] of Object.entries(v.datos)) if (propio.datos[k] === undefined && k !== 'kin') propio.datos[k] = val;
          if (v.datos.kin !== undefined) {
            if (propio.datos.kin === undefined) propio.kinTexto = kinVistoDelOtroLado(v.datos.kin);
            else if (!kinCalza(v.datos.kin, propio.datos.kin)) {
              propio.distinto.push('kin');
              propio.kinOtro = kinVistoDelOtroLado(v.datos.kin);
            }
          }
        } else {
          fila.chips.push(nuevo);
        }
      } else {
        const etiqueta = etiquetaCampo(proyecto, ruta, claveAqui);
        const f = filaDeOtras(etiqueta, 'pareja', claveAqui);
        f.chips.push(nuevo);
      }
    }

    // «Participa en» suma los presentes de los eventos del manuscrito (§6.2), calculados.
    if (cat === 'characters') {
      const nombre = nombreDe(ruta);
      for (const cap of proyecto.manuscrito) {
        for (const ev of cap.eventos) {
          if (!ev.presentes.includes(nombre)) continue;
          const destino = (idx.nombres.get(ev.nombre) || [])[0] || null;
          filaDeOtras('Participa en', 'inversa').chips.push({
            nombre: ev.nombre,
            ruta: destino,
            estado: destino ? 'ok' : 'roto',
            lado: 'otro',
            escritoEn: [{ ruta: cap.archivo, clave: null, etiqueta: 'presente en el evento' }],
            datos: {},
            extra: {},
            manuscrito: cap.archivo,
            calculado: true,
            distinto: [],
          });
        }
      }
    }

    // Agrupar por categoría de origen cuando una fila calculada junta varias (2.4, regla 7).
    const catDeChip = (c) => (c.manuscrito ? 'events' : categoriaDe(proyecto, c.ruta));
    for (const f of deOtras) {
      const cats = [...new Set(f.chips.map(catDeChip))];
      f.grupos =
        f.tipo === 'inversa' && cats.length > 1
          ? cats.map((k) => ({ categoria: k, chips: f.chips.filter((c) => catDeChip(c) === k) }))
          : [{ categoria: null, chips: f.chips }];
    }

    // Cadena de la jerarquía (2.6) y, en un personaje, dónde vive.
    const cadena = cadenaDe(proyecto, ruta, idx);
    let viveEn = null;
    if (cat === 'characters' && ficha.cab['lives-in'] !== undefined) {
      const lista = entradas(ficha.cab['lives-in']);
      const h = historial(proyecto, lista);
      const actual = h && h.actual ? h.actual : lista[0];
      if (actual && actual.nombre) {
        const r = resolver(proyecto, idx.nombres, actual.nombre, campoDe(proyecto, cat, 'lives-in'));
        viveEn = r.ruta ? [r.ruta, ...cadenaDe(proyecto, r.ruta, idx)] : null;
      }
    }

    return {
      ruta,
      nombre: nombreDe(ruta),
      categoria: cat,
      tipo,
      tipoNombre: nombreTipo(tipo),
      carpeta: carpetaDe(ruta),
      estado: estadoDe(proyecto, ruta),
      fuente: typeof ficha.cab.source === 'string' ? ficha.cab.source : null,
      ambito: ambitoDe(proyecto, ruta),
      filas,
      deOtras,
      cadena,
      viveEn,
      varianteDe: (idx.vinculos.find((v) => v.origen === ruta && v.def.variante && v.destino) || {}).destino || null,
      paginas: paginasDe(proyecto, ruta),
      cuerpo: ficha.cuerpo,
    };
  }

  // Sube por el primer campo padre de la ficha (Dentro de, Pertenece a, Parte de) hasta la raíz; corta los ciclos.
  function cadenaDe(proyecto, ruta, idx) {
    const cadena = [];
    const vistos = new Set([ruta]);
    let actual = ruta;
    for (;;) {
      const v = idx.vinculos.find((x) => x.origen === actual && x.def.jerarquia && x.destino);
      if (!v || vistos.has(v.destino)) break;
      cadena.push(v.destino);
      vistos.add(v.destino);
      actual = v.destino;
    }
    return cadena;
  }

  // «Lo enlazan» (Herramientas): la lista cruda de todo lo que apunta a la ficha, en texto y en campos (3.1).
  // Un enlace a la ficha, a una de sus páginas (`[[X/Pasado]]`) o a una sección (`[[X#Pasado]]`) cuenta para ella.
  function enlacesEnTexto(texto, nombre) {
    const lista = [];
    const re = /\[\[([^\]|#]+)(?:#([^\]|]*))?(?:\|[^\]]*)?\]\]/g;
    let m;
    while ((m = re.exec(texto))) {
      const { ficha, pagina } = partirPagina(m[1].trim());
      if (ficha === nombre) lista.push({ pagina, seccion: m[2] ? m[2].trim() : null });
    }
    return lista;
  }

  // «Lo enlazan» (Herramientas): la lista cruda de todo lo que apunta a la ficha, en texto y en campos (3.1).
  function loEnlazan(proyecto, ruta, idx) {
    const nombre = nombreDe(ruta);
    const porArchivo = new Map();
    const agregar = (archivo, linea) => {
      if (!porArchivo.has(archivo)) porArchivo.set(archivo, []);
      porArchivo.get(archivo).push(linea);
    };
    const sobreDe = (e) => (e.pagina ? `página «${e.pagina}»` : e.seccion ? `sección «${e.seccion}»` : null);
    // Cada línea que enlaza, como su contexto (4c.21: los textos ya tienen varias líneas).
    const porTexto = (archivo, texto) => {
      for (const linea of String(texto || '').split('\n')) {
        const hits = enlacesEnTexto(linea, nombre);
        if (hits.length === 0) continue;
        const sobre = [...new Set(hits.map(sobreDe).filter(Boolean))];
        agregar(archivo, { texto: linea.trim(), sobre: sobre.length ? sobre.join(', ') : null });
      }
    };
    for (const cap of proyecto.manuscrito) porTexto(cap.archivo, cap.texto);
    for (const v of idx.vinculos) {
      if (v.destino === ruta) agregar(v.origen, { campo: v.def.nombre, sobre: sobreDe(v) });
    }
    const propias = `${carpetaPaginas(ruta)}/`;
    for (const [r, f] of Object.entries(proyecto.fichas)) if (r !== ruta) porTexto(r, f.cuerpo);
    for (const [r, f] of Object.entries(proyecto.paginas || {})) if (!r.startsWith(propias)) porTexto(r, f.cuerpo);
    // Las notas también enlazan y se enlazan (7.1).
    for (const [r, f] of Object.entries(proyecto.notas || {})) if (r !== ruta) porTexto(r, f.cuerpo);
    return [...porArchivo.entries()].map(([archivo, lineas]) => ({ archivo, nombre: nombreDe(archivo), lineas }));
  }

  // ── Árbol genealógico (3.2) ──────────────────────────────────────────────────────────────────────────────────────

  // Sale solo de los parentescos escritos (Parientes con su parentesco) y de Pareja; nada se infiere de los papeles.
  function parentescosDelIndice(proyecto, idx) {
    const padres = [];
    const parejas = [];
    const otros = [];
    const ya = new Set();
    // `ordenar`: el par no tiene dirección (pareja u otro parentesco) y se guarda una vez.
    const sumar = (tipo, lista, a, b, extra, ordenar) => {
      const [x, y] = ordenar ? [a, b].sort() : [a, b];
      const clave = `${tipo}|${x}|${y}`;
      if (ya.has(clave)) return;
      ya.add(clave);
      lista.push({ a: x, b: y, ...extra });
    };
    for (const v of idx.vinculos) {
      if (!v.destino || categoriaDe(proyecto, v.origen) !== 'characters') continue;
      if (v.clave === 'partner') sumar('s', parejas, v.origen, v.destino, {}, true);
      if (v.clave !== 'relatives' || v.datos.kin === undefined) continue;
      const p = C.parentescos[v.datos.kin];
      // En `padres`, `a` es hijo de `b`.
      if (p && p[1] === 'progenitor') sumar('p', padres, v.origen, v.destino, {});
      else if (p && p[1] === 'hijo') sumar('p', padres, v.destino, v.origen, {});
      else sumar('o', otros, v.origen, v.destino, { texto: p ? C.clasesParentesco[p[1]] : String(v.datos.kin) }, true);
    }
    return { padres, parejas, otros };
  }

  // Los miembros de un grupo (los dos lados de Miembros y el Fundador) o, en un personaje, sus parientes a dos saltos.
  function arbolGenealogico(proyecto, idx, rutaFicha) {
    const todo = parentescosDelIndice(proyecto, idx);
    let personas;
    if (categoriaDe(proyecto, rutaFicha) === 'characters') {
      personas = new Set([rutaFicha]);
      for (let salto = 0; salto < 2; salto++) {
        for (const e of [...todo.padres, ...todo.parejas]) {
          if (personas.has(e.a)) personas.add(e.b);
          else if (personas.has(e.b)) personas.add(e.a);
        }
      }
    } else {
      const vista = vistaFicha(proyecto, rutaFicha, idx);
      personas = new Set();
      for (const f of vista.filas) {
        if (f.clave !== 'members' && f.clave !== 'founder') continue;
        for (const c of f.chips || []) if (c.ruta && categoriaDe(proyecto, c.ruta) === 'characters') personas.add(c.ruta);
      }
      for (const f of vista.deOtras) {
        if (f.clave !== 'members') continue;
        for (const c of f.chips) if (c.ruta) personas.add(c.ruta);
      }
    }
    const dentro = (e) => personas.has(e.a) && personas.has(e.b);
    const padres = todo.padres.filter(dentro);
    const parejas = todo.parejas.filter(dentro);
    const otros = todo.otros.filter(dentro);
    const conAlguien = new Set([...padres, ...parejas, ...otros].flatMap((e) => [e.a, e.b]));
    const enArbol = [...personas].filter((r) => conAlguien.has(r));
    const sin = [...personas].filter((r) => !conAlguien.has(r));

    // Generación: 0 sin padres en el árbol; si no, la de su padre más profundo + 1. Una pareja comparte generación.
    const gen = new Map(enArbol.map((r) => [r, 0]));
    for (let vuelta = 0; vuelta < enArbol.length + 2; vuelta++) {
      let cambio = false;
      for (const e of padres) {
        if (gen.get(e.a) < gen.get(e.b) + 1) {
          gen.set(e.a, gen.get(e.b) + 1);
          cambio = true;
        }
      }
      for (const e of parejas) {
        const g = Math.max(gen.get(e.a), gen.get(e.b));
        if (gen.get(e.a) !== g || gen.get(e.b) !== g) {
          gen.set(e.a, g);
          gen.set(e.b, g);
          cambio = true;
        }
      }
      if (!cambio) break;
    }
    const niveles = [];
    for (const r of enArbol) (niveles[gen.get(r)] ||= []).push(r);
    // Orden dentro de cada nivel: los hijos bajo sus padres y cada pareja junta.
    const pos = new Map();
    niveles.forEach((nivel, g) => {
      const media = (r) => {
        const ps = padres.filter((e) => e.a === r).map((e) => pos.get(e.b)).filter((x) => x !== undefined);
        return ps.length ? ps.reduce((s, x) => s + x, 0) / ps.length : 0;
      };
      if (g > 0) nivel.sort((x, y) => media(x) - media(y) || nombreDe(x).localeCompare(nombreDe(y), 'es', { numeric: true }));
      for (const e of parejas) {
        const i = nivel.indexOf(e.a);
        const j = nivel.indexOf(e.b);
        if (i >= 0 && j >= 0 && Math.abs(i - j) > 1) {
          nivel.splice(j, 1);
          nivel.splice(nivel.indexOf(e.a) + 1, 0, e.b);
        }
      }
      nivel.forEach((r, k) => pos.set(r, k));
    });
    return { niveles: niveles.filter(Boolean), padres, parejas, otros, sin };
  }

  // ── Alertas (2.9) ────────────────────────────────────────────────────────────────────────────────────────────────

  // Los grupos del panel, como los de la app (Enlaces, Fichas, Fechas, Incoherencias).
  const GRUPO_ALERTA = {
    roto: 'enlaces',
    ambiguo: 'enlaces',
    suelto: 'enlaces',
    'fuera-de-destino': 'enlaces',
    descartada: 'enlaces',
    'fuera-de-ambito': 'enlaces',
    'mas-de-uno': 'fichas',
    ciclo: 'fichas',
    'datos-distintos': 'fichas',
    fechas: 'fechas',
    coherencia: 'incoherencias',
  };

  // Lo que contiene una ubicación hacia arriba por todos sus «Dentro de» (varios padres valen).
  function ancestros(idx, ruta, clave) {
    const vistos = new Set();
    const pendientes = [ruta];
    while (pendientes.length) {
      const r = pendientes.pop();
      for (const v of idx.vinculos) {
        if (v.origen === r && v.clave === clave && v.destino && !vistos.has(v.destino)) {
          vistos.add(v.destino);
          pendientes.push(v.destino);
        }
      }
    }
    return vistos;
  }

  // Ciclos de cada jerarquía (2.6): cada ciclo una vez, con sus fichas en orden de nombre.
  function ciclos(idx) {
    const porClave = new Map();
    for (const v of idx.vinculos) {
      if (!v.def.jerarquia || !v.destino) continue;
      if (!porClave.has(v.clave)) porClave.set(v.clave, { def: v.def, padres: new Map() });
      const p = porClave.get(v.clave).padres;
      if (!p.has(v.origen)) p.set(v.origen, []);
      p.get(v.origen).push(v.destino);
    }
    const lista = [];
    const vistos = new Set();
    for (const [clave, { def, padres }] of porClave) {
      const buscar = (r, camino) => {
        const k = camino.indexOf(r);
        if (k >= 0) {
          const miembros = camino.slice(k).sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), 'es', { numeric: true }));
          const id = `${clave}|${miembros.join('|')}`;
          if (!vistos.has(id)) {
            vistos.add(id);
            lista.push({ clave, campo: def.nombre, rutas: miembros });
          }
          return;
        }
        for (const p of padres.get(r) || []) buscar(p, [...camino, r]);
      };
      for (const r of padres.keys()) buscar(r, []);
    }
    return lista;
  }

  // Los enlaces de un texto que resuelven a una ficha (para «fuera de ámbito» en el manuscrito).
  function fichasEnlazadas(proyecto, idx, texto) {
    const lista = [];
    const re = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g;
    let m;
    while ((m = re.exec(texto))) {
      const r = resolver(proyecto, idx.nombres, m[1].trim(), null);
      if (r.ruta) lista.push(r.ruta);
    }
    return lista;
  }

  // Una ficha que es solo de otras historias (2.11): no es del universo y no incluye la del archivo.
  function soloDeOtra(proyecto, ruta, historias) {
    const a = ambitoDe(proyecto, ruta);
    return Boolean(a) && !a.historias.some((h) => historias.includes(h));
  }

  // Cada alerta lleva `id` (lo que guarda `review.json › alerts.intentional`), `tipo`, `grupo` y lo que su fila
  // necesita; la pantalla arma el texto y las acciones.
  function alertas(proyecto, idx) {
    const lista = [];
    const sumar = (a) => lista.push({ ...a, grupo: GRUPO_ALERTA[a.tipo] });
    const idV = (tipo, v) => `${tipo}|${v.origen}|${v.clave}|${v.i}`;
    for (const v of idx.vinculos) {
      if (v.estado === 'roto') sumar({ id: idV('roto', v), tipo: 'roto', v });
      if (v.estado === 'ambiguo') sumar({ id: idV('ambiguo', v), tipo: 'ambiguo', v });
      if (v.estado === 'suelto') sumar({ id: idV('suelto', v), tipo: 'suelto', v });
      if (v.fueraDestino) sumar({ id: idV('fuera-de-destino', v), tipo: 'fuera-de-destino', v });
      if (v.descartada) sumar({ id: idV('descartada', v), tipo: 'descartada', v });
      const desde = claveDesdeHasta(proyecto, v.datos.from);
      const hasta = claveDesdeHasta(proyecto, v.datos.to);
      if (desde !== null && hasta !== null && hasta < desde) sumar({ id: idV('fechas', v), tipo: 'fechas', motivo: 'al-reves', v });
      // Una ficha de una historia que enlaza en un campo otra que es solo de otras historias.
      const aqui = ambitoDe(proyecto, v.origen);
      if (aqui && v.destino && soloDeOtra(proyecto, v.destino, aqui.historias)) {
        sumar({ id: idV('fuera-de-ambito', v), tipo: 'fuera-de-ambito', v, historias: aqui.historias });
      }
    }
    for (const ruta of Object.keys(proyecto.fichas)) {
      const vista = vistaFicha(proyecto, ruta, idx);
      for (const fila of vista.filas) {
        if (fila.hist && fila.hist.masDeUno) sumar({ id: `mas-de-uno|${ruta}|${fila.clave}`, tipo: 'mas-de-uno', ruta, clave: fila.clave, campo: fila.etiqueta, valores: fila.chips.filter((c) => c.lado !== 'otro') });
        if (fila.hist && fila.hist.seSolapan) sumar({ id: `fechas|${ruta}|${fila.clave}`, tipo: 'fechas', motivo: 'se-pisan', ruta, clave: fila.clave, campo: fila.etiqueta });
        for (const chip of fila.chips || []) {
          // Cada pareja con datos distintos se cuenta una vez (desde el lado que escribe el grupo o la ficha apuntada).
          if (chip.distinto.length > 0 && ruta < chip.ruta) sumar({ id: `datos-distintos|${ruta}|${chip.ruta}|${fila.clave}`, tipo: 'datos-distintos', ruta, clave: fila.clave, campo: fila.etiqueta, chip });
        }
      }
    }
    for (const c of ciclos(idx)) sumar({ id: `ciclo|${c.clave}|${c.rutas.join('|')}`, tipo: 'ciclo', ...c });
    // Un archivo del manuscrito de una historia que enlaza una ficha que es solo de otra (2.11).
    for (const cap of proyecto.manuscrito) {
      for (const destino of new Set(fichasEnlazadas(proyecto, idx, cap.texto))) {
        if (cap.historia && soloDeOtra(proyecto, destino, [cap.historia])) {
          sumar({ id: `fuera-de-ambito|${cap.archivo}|${destino}`, tipo: 'fuera-de-ambito', archivo: cap.archivo, historias: [cap.historia], destino });
        }
      }
    }
    // Coherencia entre campos (2.9, solo estas dos): la capital dentro de su país; el vencedor entre los bandos.
    for (const v of idx.vinculos) {
      if (v.clave === 'capital' && v.destino && !v.pasado && !ancestros(idx, v.destino, 'within').has(v.origen)) {
        sumar({ id: `coherencia|capital|${v.origen}|${v.destino}`, tipo: 'coherencia', regla: 'capital', ruta: v.origen, destino: v.destino });
      }
      if (v.clave === 'victor' && v.destino) {
        const bandos = idx.vinculos.filter((x) => x.origen === v.origen && x.clave === 'sides' && x.destino).map((x) => x.destino);
        if (!bandos.includes(v.destino)) {
          sumar({ id: `coherencia|vencedor|${v.origen}|${v.destino}`, tipo: 'coherencia', regla: 'vencedor', ruta: v.origen, destino: v.destino, bandos });
        }
      }
    }
    return lista;
  }

  // ── Vistas de una carpeta: Planilla, árboles y Diagrama (3.4, 3.5, 3.7) ──────────────────────────────────────────

  const porNombreDeRuta = (a, b) => nombreDe(a).localeCompare(nombreDe(b), 'es', { numeric: true });

  // Las fichas de una carpeta; con `subcarpetas`, también las de adentro (las páginas no son fichas, 2.12).
  function fichasDeCarpeta(proyecto, carpeta, subcarpetas) {
    const base = `${carpeta}/`;
    return Object.keys(proyecto.fichas)
      .filter((r) => r.startsWith(base) && (subcarpetas || !r.slice(base.length).includes('/')))
      .sort(porNombreDeRuta);
  }

  // Ámbito (2.11): en una historia se ve lo del universo más lo de esa historia. Vale para fichas y carpetas.
  function seVeEnHistoria(proyecto, ruta, historia) {
    if (!historia) return true;
    const a = ambitoDe(proyecto, ruta);
    return !a || a.historias.includes(historia);
  }

  // Filtro por estado (2.10): «sin-descartadas», «solo-canon» o un estado (`est:draft`, `est:` = sin estado).
  function pasaEstado(proyecto, ruta, filtro) {
    if (!filtro) return true;
    const st = estadoDe(proyecto, ruta);
    if (filtro === 'sin-descartadas') return st !== 'discarded';
    if (filtro === 'solo-canon') return st === 'canon';
    return st === filtro.replace(/^est:/, '');
  }

  const ORDEN_ESTADO = ['', 'draft', 'proposal', 'unconfirmed', 'canon', 'discarded'];

  // «+ Columna» (3.4): los campos escritos (con su pareja ⇄ aunque la ficha no tenga el campo), la otra cara (←) y lo
  // calculado. Estado, Fuente y Ámbito van aparte, como columnas de toda ficha (3.8).
  function columnasDisponibles(proyecto, idx, rutas) {
    const campos = new Map();
    const inversas = new Map();
    for (const r of rutas) {
      const v = vistaFicha(proyecto, r, idx);
      for (const f of v.filas) campos.set(`campo:${f.clave}`, f.etiqueta);
      for (const f of v.deOtras) {
        if (f.tipo === 'pareja') campos.set(`campo:${f.clave}`, f.etiqueta);
        else inversas.set(`inv:${f.etiqueta}`, f.etiqueta);
      }
    }
    const lista = (m) => [...m].map(([id, nombre]) => ({ id, nombre }));
    return {
      sistema: [
        { id: 'sis:status', nombre: 'Estado' },
        { id: 'sis:source', nombre: 'Fuente' },
        { id: 'sis:stories', nombre: 'Ámbito' },
      ],
      campos: lista(campos),
      inversas: lista(inversas),
      calculados: [
        { id: 'calc:cadena', nombre: 'Cadena' },
        { id: 'calc:enlazan', nombre: 'Lo enlazan' },
      ],
    };
  }

  function nombreColumna(proyecto, idx, rutas, id) {
    const d = columnasDisponibles(proyecto, idx, rutas);
    const c = [...d.sistema, ...d.campos, ...d.inversas, ...d.calculados].find((x) => x.id === id);
    if (!c) return id.replace(/^[^:]*:/, '');
    return id.startsWith('inv:') ? `← ${c.nombre}` : c.nombre;
  }

  const itemDeChip = (c) => ({
    nombre: c.nombre || c.texto,
    ruta: c.ruta,
    lado: c.lado,
    estado: c.estado,
    fuera: Boolean(c.fueraDestino),
    descartada: Boolean(c.descartada),
    calculado: Boolean(c.calculado),
    manuscrito: c.manuscrito || null,
  });

  // Una celda de la planilla: para leer (3.4). Devuelve qué dibujar y con qué ordenar.
  function celda(proyecto, idx, vista, id) {
    const k = id.indexOf(':');
    const tipo = id.slice(0, k);
    const clave = id.slice(k + 1);
    if (tipo === 'sis') {
      if (clave === 'status') return { tipo: 'estado', estado: vista.estado, orden: ORDEN_ESTADO.indexOf(vista.estado) };
      if (clave === 'source') return { tipo: 'texto', texto: vista.fuente || '', orden: (vista.fuente || '').toLowerCase() };
      const h = vista.ambito ? vista.ambito.historias.join(', ') : '';
      return { tipo: 'ambito', ambito: vista.ambito, texto: h, orden: h };
    }
    if (tipo === 'calc') {
      if (clave === 'cadena') {
        const c = vista.viveEn || vista.cadena;
        return { tipo: 'cadena', rutas: c, texto: c.map(nombreDe).join(' › '), viveEn: Boolean(vista.viveEn), orden: c.map(nombreDe).join(' ') };
      }
      const n = loEnlazan(proyecto, vista.ruta, idx).length;
      return { tipo: 'numero', texto: String(n), orden: n };
    }
    if (tipo === 'inv') {
      const f = vista.deOtras.find((x) => x.tipo === 'inversa' && x.etiqueta === clave);
      const items = f ? f.chips.map(itemDeChip) : [];
      return { tipo: 'enlaces', items, orden: items.map((x) => x.nombre).join(' ').toLowerCase() };
    }
    const fila = vista.filas.find((f) => f.clave === clave);
    const otras = vista.deOtras.find((f) => f.tipo === 'pareja' && f.clave === clave);
    if (fila && fila.def.tipo !== 'relacion') {
      const v = fila.valor;
      if (fila.def.tipo === 'opcion') return { tipo: 'texto', texto: fila.def.opciones[v] || String(v || ''), orden: String(v || '') };
      if (fila.def.tipo === 'fecha') return { tipo: 'texto', texto: v ? mostrarFecha(v) : '', orden: claveFecha(v) ?? -Infinity };
      const t = Array.isArray(v) ? v.join(', ') : String(v ?? '');
      return { tipo: 'texto', texto: t, orden: t.toLowerCase() };
    }
    let chips = [...(fila && fila.chips ? fila.chips : []), ...(otras ? otras.chips : [])];
    let antes = 0;
    // Un historial (2.7) muestra el valor actual y cuántos hubo antes.
    if (fila && fila.hist && fila.hist.actual && fila.hist.antes.length) {
      antes = fila.hist.antes.length;
      chips = chips.filter((c) => c.lado === 'otro' || c.i === fila.hist.actual.i);
    }
    const items = chips.map(itemDeChip);
    return { tipo: 'enlaces', items, antes, masDeUno: Boolean(fila && fila.hist && fila.hist.masDeUno), orden: items.map((x) => x.nombre).join(' ').toLowerCase() };
  }

  // Árbol por campo padre (2.6, 3.5), con las reglas de «Por contención» (§6.1): varios padres → bajo cada uno; un
  // padre fuera del conjunto, roto, ambiguo o fuera de destino deja la ficha arriba y marcada; un ciclo se corta por la
  // primera ficha en orden de nombre y se avisa.
  function arbolPorCampo(proyecto, idx, rutas, clave) {
    const dentro = new Set(rutas);
    const padres = new Map(rutas.map((r) => [r, []]));
    const marcas = new Map(rutas.map((r) => [r, []]));
    for (const v of idx.vinculos) {
      if (!dentro.has(v.origen) || v.clave !== clave) continue;
      if (v.destino && dentro.has(v.destino) && !v.fueraDestino) padres.get(v.origen).push(v.destino);
      else if (v.estado !== 'ok') marcas.get(v.origen).push({ tipo: v.estado, nombre: v.nombre || v.texto });
      else if (v.fueraDestino) marcas.get(v.origen).push({ tipo: 'fuera', nombre: v.nombre, ruta: v.destino });
      else marcas.get(v.origen).push({ tipo: 'afuera', nombre: v.nombre, ruta: v.destino });
    }
    const hijos = new Map(rutas.map((r) => [r, []]));
    for (const [r, ps] of padres) for (const p of ps) hijos.get(p).push(r);
    for (const h of hijos.values()) h.sort(porNombreDeRuta);
    const raices = rutas.filter((r) => padres.get(r).length === 0).sort(porNombreDeRuta);
    const alcanzado = new Set();
    const marcar = (r) => {
      if (alcanzado.has(r)) return;
      alcanzado.add(r);
      for (const h of hijos.get(r)) marcar(h);
    };
    raices.forEach(marcar);
    const cortes = [];
    for (const r of [...rutas].sort(porNombreDeRuta)) {
      if (alcanzado.has(r)) continue;
      cortes.push(r);
      raices.push(r);
      marcar(r);
    }
    const nodo = (r, camino) => ({
      ruta: r,
      marcas: marcas.get(r),
      corte: cortes.includes(r),
      variosPadres: padres.get(r).length > 1,
      vuelve: camino.has(r),
      hijos: camino.has(r) ? [] : hijos.get(r).map((h) => nodo(h, new Set([...camino, r]))),
    });
    return { raices: raices.map((r) => nodo(r, new Set())), cortes, total: rutas.length };
  }

  // La línea de eras (2.6, 3.5): Era anterior ⇄ Era siguiente, escrita en un lado o en los dos.
  function lineaEras(proyecto, idx, rutas, claves) {
    const eras = rutas.filter((r) => tipoDe(proyecto, r) === 'era');
    const dentro = new Set(eras);
    const pasos = new Map();
    const unir = (a, b, escritoEn) => {
      const k = `${a}|${b}`;
      if (!pasos.has(k)) pasos.set(k, { desde: a, hasta: b, escritoEn: [] });
      pasos.get(k).escritoEn.push(escritoEn);
    };
    for (const v of idx.vinculos) {
      if (!v.destino || !dentro.has(v.origen) || !dentro.has(v.destino)) continue;
      if (v.clave === claves[0]) unir(v.origen, v.destino, v.origen);
      if (v.clave === claves[1]) unir(v.destino, v.origen, v.origen);
    }
    const sig = new Map();
    const tieneAnterior = new Set();
    for (const p of pasos.values()) {
      if (!sig.has(p.desde)) sig.set(p.desde, []);
      sig.get(p.desde).push(p);
      tieneAnterior.add(p.hasta);
    }
    const lineas = [];
    const usadas = new Set();
    for (const inicio of eras.filter((r) => !tieneAnterior.has(r))) {
      const linea = [{ ruta: inicio, paso: null }];
      usadas.add(inicio);
      let actual = inicio;
      while (sig.has(actual)) {
        const opciones = sig.get(actual);
        const p = opciones[0];
        if (usadas.has(p.hasta)) break;
        linea.push({ ruta: p.hasta, paso: { ...p, ambos: new Set(p.escritoEn).size > 1, ramas: opciones.length } });
        usadas.add(p.hasta);
        actual = p.hasta;
      }
      lineas.push(linea);
    }
    return { lineas, sueltas: eras.filter((r) => !usadas.has(r)) };
  }

  // ── Diagrama (3.7) ───────────────────────────────────────────────────────────────────────────────────────────────

  // Las caras «del efecto» de una pareja se dibujan como su causa (una sola flecha, de causa a efecto).
  const DEL_EFECTO = { 'caused-by': 'leads-to', 'comes-from': 'becomes', 'preceded-by': 'followed-by' };
  const CAUSAS_Y_EFECTOS = ['leads-to', 'becomes', 'produces', 'consumes', 'requires', 'affects'];

  function aristaCanonica(proyecto, v) {
    let desde = v.origen;
    let hasta = v.destino;
    let clave = v.clave;
    const pareja = v.cara && v.cara.pareja;
    if (DEL_EFECTO[clave] || (pareja && !DEL_EFECTO[pareja] && pareja < clave)) {
      clave = DEL_EFECTO[clave] || pareja;
      [desde, hasta] = [hasta, desde];
    }
    const simetrica = Boolean(v.cara && v.cara.simetrica);
    if (simetrica && porNombreDeRuta(desde, hasta) > 0) [desde, hasta] = [hasta, desde];
    const def = campoDe(proyecto, categoriaDe(proyecto, desde), clave);
    return { desde, hasta, clave, nombre: def.nombre, simetrica, variante: Boolean(def.variante) };
  }

  // Los vínculos que se pueden dibujar entre las fichas (`claves` = null: todos), con las de afuera que se enlazan.
  function grafo(proyecto, idx, rutas, opciones = {}) {
    const dentro = new Set(rutas);
    const claves = opciones.claves ? new Set(opciones.claves) : null;
    const aristas = new Map();
    for (const v of idx.vinculos) {
      if (!v.destino || v.estado !== 'ok' || v.origen === v.destino) continue;
      const adentro = dentro.has(v.origen) + dentro.has(v.destino);
      if (adentro === 0 || (opciones.soloDentro && adentro < 2)) continue;
      const a = aristaCanonica(proyecto, v);
      if (claves && !claves.has(a.clave)) continue;
      const k = `${a.desde}|${a.hasta}|${a.clave}`;
      if (!aristas.has(k)) aristas.set(k, { ...a, nota: null, escritoEn: [] });
      const e = aristas.get(k);
      e.escritoEn.push(v.origen);
      if (!e.nota && v.datos.note) e.nota = String(v.datos.note);
    }
    const nodos = new Map();
    const nodo = (r) => {
      if (!nodos.has(r)) {
        nodos.set(r, { ruta: r, nombre: nombreDe(r), categoria: categoriaDe(proyecto, r), tipoNombre: nombreTipo(tipoDe(proyecto, r)), estado: estadoDe(proyecto, r), fuera: !dentro.has(r) });
      }
    };
    rutas.forEach(nodo);
    for (const e of aristas.values()) {
      nodo(e.desde);
      nodo(e.hasta);
    }
    return { nodos: [...nodos.values()], aristas: [...aristas.values()] };
  }

  // Los nombres de vínculo que hay entre las fichas (para el selector del Diagrama).
  function vinculosDelGrafo(proyecto, idx, rutas, opciones = {}) {
    const g = grafo(proyecto, idx, rutas, { ...opciones, claves: null });
    const m = new Map();
    for (const e of g.aristas) m.set(e.clave, e.nombre);
    return [...m].map(([clave, nombre]) => ({ clave, nombre, causa: CAUSAS_Y_EFECTOS.includes(clave) }));
  }

  // Una ficha y sus vecinos a `saltos` vínculos (3.7, «Ver en diagrama»), por los vínculos elegidos.
  function vecinos(proyecto, idx, ruta, saltos, claves) {
    const conjunto = new Set([ruta]);
    let borde = [ruta];
    for (let s = 0; s < saltos; s++) {
      const g = grafo(proyecto, idx, borde, { claves });
      const nuevo = [];
      for (const e of g.aristas) {
        for (const r of [e.desde, e.hasta]) {
          if (!conjunto.has(r)) {
            conjunto.add(r);
            nuevo.push(r);
          }
        }
      }
      borde = nuevo;
    }
    return [...conjunto].sort(porNombreDeRuta);
  }

  // Se ordena solo, de causa a efecto y de arriba abajo (3.7): capas por el camino más largo (los ciclos se cortan),
  // orden en la capa por baricentro y cada caja bajo sus causas. Una «Variante de» cuelga de su base; una simétrica no
  // cambia las capas. Lo que no tiene vínculos dibujados va en una fila aparte, abajo. `fijas` = cajas movidas a mano.
  function ordenarGrafo(g, medidas, fijas = {}) {
    const { ancho, alto, sepX, sepY, margen } = medidas;
    const rutas = g.nodos.map((n) => n.ruta).sort(porNombreDeRuta);
    const dirigidas = g.aristas.filter((e) => !e.simetrica).map((e) => (e.variante ? { a: e.hasta, b: e.desde } : { a: e.desde, b: e.hasta }));
    const salen = new Map(rutas.map((r) => [r, []]));
    for (const d of dirigidas) salen.get(d.a).push(d.b);
    // Cortar los ciclos: una arista que vuelve a un nodo en el camino no cuenta para las capas.
    const estado = new Map();
    const validas = [];
    const recorrer = (r) => {
      estado.set(r, 1);
      for (const b of salen.get(r)) {
        if (estado.get(b) === 1) continue;
        validas.push({ a: r, b });
        if (!estado.has(b)) recorrer(b);
      }
      estado.set(r, 2);
    };
    const entran = new Set(dirigidas.map((d) => d.b));
    for (const r of rutas.filter((x) => !entran.has(x))) if (!estado.has(r)) recorrer(r);
    for (const r of rutas) if (!estado.has(r)) recorrer(r);
    const capa = new Map(rutas.map((r) => [r, 0]));
    for (let vuelta = 0; vuelta < rutas.length; vuelta++) {
      let cambio = false;
      for (const { a, b } of validas) {
        if (capa.get(b) < capa.get(a) + 1) {
          capa.set(b, capa.get(a) + 1);
          cambio = true;
        }
      }
      if (!cambio) break;
    }
    const conVinculo = new Set(g.aristas.flatMap((e) => [e.desde, e.hasta]));
    const sueltas = rutas.filter((r) => !conVinculo.has(r));
    const capas = [];
    for (const r of rutas) {
      if (!conVinculo.has(r)) continue;
      const c = capa.get(r);
      (capas[c] = capas[c] || []).push(r);
    }
    // Una simétrica deja a sus dos fichas en la misma capa si una no tiene otra razón para estar más arriba.
    const lista = capas.filter(Boolean);
    const vecinosDe = (r) => g.aristas.flatMap((e) => (e.desde === r ? [e.hasta] : e.hasta === r ? [e.desde] : []));
    const posicion = new Map();
    lista.forEach((fila) => fila.forEach((r, i) => posicion.set(r, i)));
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      for (const fila of vuelta % 2 === 0 ? lista : [...lista].reverse()) {
        const bari = (r) => {
          const vs = vecinosDe(r).filter((x) => posicion.has(x) && !fila.includes(x));
          return vs.length ? vs.reduce((s, x) => s + posicion.get(x), 0) / vs.length : posicion.get(r);
        };
        const b = new Map(fila.map((r) => [r, bari(r)]));
        fila.sort((x, y) => b.get(x) - b.get(y) || porNombreDeRuta(x, y));
        fila.forEach((r, i) => posicion.set(r, i));
      }
    }
    // Cada caja bajo el promedio de sus causas; si se pisan, se corren y la fila se vuelve a centrar.
    const x = new Map();
    const paso = ancho + sepX;
    lista.forEach((fila, k) => {
      const deseo = fila.map((r) => {
        const arriba = validas.filter((d) => d.b === r && x.has(d.a)).map((d) => x.get(d.a));
        return arriba.length ? arriba.reduce((s, v) => s + v, 0) / arriba.length : k === 0 ? 0 : null;
      });
      const medio = deseo.filter((d) => d !== null);
      const base = medio.length ? medio.reduce((s, v) => s + v, 0) / medio.length : 0;
      const quiere = deseo.map((d, i) => (d === null ? base + (i - (fila.length - 1) / 2) * paso : d));
      const orden = fila.map((r, i) => ({ r, q: quiere[i], i })).sort((a, b) => a.q - b.q || a.i - b.i);
      const puestos = [];
      orden.forEach((o, i) => puestos.push(i === 0 ? o.q : Math.max(o.q, puestos[i - 1] + paso)));
      const corrida = orden.reduce((s, o) => s + o.q, 0) / orden.length - puestos.reduce((s, v) => s + v, 0) / puestos.length;
      orden.forEach((o, i) => x.set(o.r, puestos[i] + corrida));
    });
    sueltas.forEach((r, i) => x.set(r, (i - (sueltas.length - 1) / 2) * paso));
    const y = new Map();
    lista.forEach((fila, k) => fila.forEach((r) => y.set(r, k * (alto + sepY))));
    const ySueltas = lista.length * (alto + sepY) + (lista.length ? sepY / 2 : 0);
    sueltas.forEach((r) => y.set(r, ySueltas));
    // A coordenadas de esquina, con margen; lo movido a mano manda.
    const pos = {};
    const minX = Math.min(...rutas.map((r) => x.get(r) - ancho / 2), 0);
    for (const r of rutas) pos[r] = { x: Math.round(x.get(r) - ancho / 2 - minX + margen), y: Math.round(y.get(r) + margen), capa: conVinculo.has(r) ? capa.get(r) : null };
    for (const [r, p] of Object.entries(fijas)) if (pos[r]) pos[r] = { ...pos[r], x: p.x, y: p.y, movida: true };
    return { pos, sueltas, ySueltas: sueltas.length ? ySueltas + margen : null };
  }

  // ── Cambios en memoria ───────────────────────────────────────────────────────────────────────────────────────────

  // Escribe una lista de entradas en el formato más simple que la conserve (4.1): sin datos, `"[[X]]"` o una lista de
  // esos; con datos, mapas con `card`. Un campo de un valor sin datos vuelve a ser un solo `"[[X]]"`.
  function escribirEntradas(def, lista, valorAntes) {
    const items = lista.map((e) => {
      const tieneDatos = Object.keys(e.datos).length > 0 || Object.keys(e.extra || {}).length > 0;
      const enlace = e.nombre ? `[[${e.nombre}${e.seccion ? `#${e.seccion}` : ''}]]` : e.texto;
      if (!tieneDatos) return enlace;
      return { card: enlace, ...e.datos, ...(e.extra || {}) };
    });
    // Un campo de un valor sin datos queda como un solo `"[[X]]"`; con datos o con historial, como lista de mapas.
    const eraLista = Array.isArray(valorAntes);
    if (!def.varios && !eraLista && items.length === 0) return null;
    if (!def.varios && items.length === 1 && typeof items[0] === 'string') return items[0];
    return items;
  }

  function cabDe(proyecto, ruta) {
    return proyecto.fichas[ruta].cab;
  }

  function quitarEntrada(proyecto, ruta, clave, i) {
    const cab = cabDe(proyecto, ruta);
    const def = campoDe(proyecto, categoriaDe(proyecto, ruta), clave);
    const lista = entradas(cab[clave]).filter((e) => e.i !== i);
    cab[clave] = escribirEntradas(def, lista, cab[clave]);
  }

  // Si la ficha ya tiene el campo, suma el valor; si no, agrega el campo con el valor (3.10).
  function agregarEntrada(proyecto, ruta, clave, nombre, datos = {}) {
    const cab = cabDe(proyecto, ruta);
    const def = campoDe(proyecto, categoriaDe(proyecto, ruta), clave);
    let lista = entradas(cab[clave]);
    if (!def.varios) lista = [];
    if (!lista.some((e) => e.nombre === nombre)) lista.push({ i: lista.length, nombre, datos: { ...datos }, extra: {} });
    if (!(clave in cab)) cab[clave] = def.varios ? [] : null;
    cab[clave] = escribirEntradas(def, lista, def.varios ? [] : cab[clave]);
  }

  // «+ Campo»: agrega un campo vacío al final de la cabecera.
  function agregarCampo(proyecto, ruta, clave) {
    const cab = cabDe(proyecto, ruta);
    if (clave in cab) return;
    const def = campoDe(proyecto, categoriaDe(proyecto, ruta), clave);
    cab[clave] = def.tipo === 'relacion' ? (def.varios ? [] : '') : def.tipo === 'textos' ? [] : '';
  }

  // Un texto suelto de un campo de relación (4.5) pasa a ser un enlace, con los datos que tenía.
  function convertirEnEnlace(proyecto, ruta, clave, i, nombre) {
    const cab = cabDe(proyecto, ruta);
    const def = campoDe(proyecto, categoriaDe(proyecto, ruta), clave);
    const lista = entradas(cab[clave]).map((e) => (e.i === i ? { ...e, nombre, texto: null } : e));
    const eraTexto = typeof cab[clave] === 'string';
    cab[clave] = eraTexto && def.varios && lista.length === 1 && Object.keys(lista[0].datos).length === 0 ? `[[${nombre}]]` : escribirEntradas(def, lista, cab[clave]);
  }

  // La carpeta donde nace una ficha de un tipo: la primera cuyo `.folder.md` dice ese tipo (o el de un hijo suyo).
  function carpetaParaTipos(proyecto, tiposPedidos) {
    for (const [dir, c] of Object.entries(proyecto.carpetas)) {
      if (c.type && ancestrosTipo(c.type).some((t) => tiposPedidos.includes(t))) return dir;
    }
    return null;
  }

  function crearFicha(proyecto, ruta, cab = {}, cuerpo = '') {
    if (!proyecto.fichas[ruta]) proyecto.fichas[ruta] = { cab, cuerpo };
  }

  // Una página nueva (3.9): crea la carpeta con `pages: true` si no estaba.
  function crearPagina(proyecto, rutaFicha, nombre) {
    const carpeta = carpetaPaginas(rutaFicha);
    if (!proyecto.carpetas[carpeta]) proyecto.carpetas[carpeta] = { pages: true };
    const ruta = `${carpeta}/${nombre}.md`;
    if (!proyecto.paginas[ruta]) proyecto.paginas[ruta] = { cab: {}, cuerpo: '' };
    return ruta;
  }

  // Un campo propio de tipo Relación (3.6, 4.3, 3.10): se suma a `.narralith/fields.json`.
  function crearCampoPropio(proyecto, nombre, def) {
    proyecto.camposPropios[nombre] = def;
  }

  // ── Flujo de trabajo: notas, comentarios, pendientes y callouts (7.1 a 7.4) ──────────────────────────────────────

  const esNota = (ruta) => typeof ruta === 'string' && !/^(Manuscrito|Worldbuilding|Imagenes)\//.test(ruta) && /\.md$/.test(ruta);

  // Los comentarios `%%…%%` de un texto (de una línea o de varias). Un `%%` sin cierre no abre nada.
  function comentarios(texto) {
    const lista = [];
    const re = /%%([\s\S]*?)%%/g;
    let m;
    while ((m = re.exec(texto))) {
      lista.push({ inicio: m.index, fin: m.index + m[0].length, texto: m[1], linea: texto.slice(0, m.index).split('\n').length - 1 });
    }
    return lista;
  }

  // El texto con cada comentario cambiado por espacios (los saltos de línea se quedan): para mirar lo demás.
  function sinComentarios(texto) {
    let salida = '';
    let desde = 0;
    for (const c of comentarios(texto)) {
      salida += texto.slice(desde, c.inicio) + texto.slice(c.inicio, c.fin).replace(/[^\n]/g, ' ');
      desde = c.fin;
    }
    return salida + texto.slice(desde);
  }

  const contar = (t) => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;

  // Las palabras de un texto (§4.7): sin los comentarios (7.2), sin la sintaxis de enlaces, casillas y callouts.
  function palabras(texto) {
    const t = String(texto || '');
    const limpio = sinComentarios(t)
      .replace(/^>\s?\[![\w-]+\]-?/gm, '')
      .replace(/^>\s?/gm, '')
      .replace(/^\s*- \[[ xX]\]/gm, '')
      .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/\(\?\)/g, '');
    return { palabras: contar(limpio), enComentarios: comentarios(t).reduce((n, c) => n + contar(c.texto), 0) };
  }

  // Todos los archivos con texto del proyecto, con la ficha a la que pertenecen (la ficha, o la de una página).
  function archivosDeTexto(proyecto) {
    const lista = [];
    for (const cap of proyecto.manuscrito) lista.push({ archivo: cap.archivo, texto: cap.texto, duenio: null });
    for (const [r, f] of Object.entries(proyecto.fichas)) lista.push({ archivo: r, texto: f.cuerpo || '', duenio: r });
    for (const [r, f] of Object.entries(proyecto.paginas || {})) lista.push({ archivo: r, texto: f.cuerpo || '', duenio: `${carpetaDe(r)}.md` });
    for (const [r, f] of Object.entries(proyecto.notas || {})) lista.push({ archivo: r, texto: f.cuerpo || '', duenio: null });
    return lista;
  }

  // Leer y cambiar el texto de un archivo (el cuerpo, en una ficha, una página o una nota).
  function textoDe(proyecto, archivo) {
    const cap = proyecto.manuscrito.find((c) => c.archivo === archivo);
    if (cap) return { texto: cap.texto, poner: (v) => (cap.texto = v) };
    const f = proyecto.fichas[archivo] || (proyecto.paginas || {})[archivo] || (proyecto.notas || {})[archivo];
    if (f) return { texto: f.cuerpo || '', poner: (v) => (f.cuerpo = v) };
    return null;
  }

  function fichasNombradas(proyecto, nombres, texto) {
    const lista = [];
    const re = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g;
    let m;
    while ((m = re.exec(texto))) {
      const r = resolver(proyecto, nombres, m[1].trim(), null);
      if (r.ruta && !lista.includes(r.ruta)) lista.push(r.ruta);
    }
    return lista;
  }

  // Pendientes (7.3): lo que escribe el autor. Casillas `- [ ]` y `- [x]`, marcas `(?)` fuera de los comentarios,
  // comentarios que empiezan por `TODO` o `?` y callouts `> [!pendiente]`. Cada uno con su archivo y su línea.
  function pendientes(proyecto) {
    const nombres = porNombre(proyecto);
    const lista = [];
    for (const { archivo, texto, duenio } of archivosDeTexto(proyecto)) {
      const lineas = sinComentarios(texto).split('\n');
      const crudas = texto.split('\n');
      const sumar = (linea, tipo, que, hecho, deDonde) => {
        const fichas = fichasNombradas(proyecto, nombres, deDonde);
        lista.push({ id: `${archivo}|${linea}|${tipo}`, archivo, linea, tipo, texto: que, hecho, fichas, duenio });
      };
      for (let i = 0; i < lineas.length; i++) {
        const l = lineas[i];
        const callout = l.match(/^>\s?\[!([\w-]+)\]-?\s*(.*)$/);
        if (callout) {
          const cuerpo = [];
          let k = i + 1;
          while (k < lineas.length && /^>/.test(lineas[k])) cuerpo.push(lineas[k++].replace(/^>\s?/, ''));
          if (callout[1].toLowerCase() === 'pendiente') {
            const todo = [callout[2], ...cuerpo].join(' ');
            sumar(i, 'callout', [callout[2].trim(), cuerpo.join(' ').trim()].filter(Boolean).join(' — '), false, todo);
          }
          i = k - 1;
          continue;
        }
        const casilla = l.match(/^\s*- \[([ xX])\]\s+(.*)$/);
        if (casilla) sumar(i, 'casilla', crudas[i].replace(/^\s*- \[[ xX]\]\s+/, '').trim(), casilla[1] !== ' ', l);
        else if (l.includes('(?)')) sumar(i, 'duda', l.replace(/^\s*(-|\d+\.)\s+/, '').trim(), false, l);
      }
      for (const c of comentarios(texto)) {
        const t = c.texto.trim();
        if (/^(TODO\b|\?)/.test(t)) sumar(c.linea, 'comentario', t, false, t);
      }
    }
    return lista.sort((a, b) => (a.archivo === b.archivo ? a.linea - b.linea : 0));
  }

  // Marcar una casilla escribe `- [x]` en su archivo (y desmarcarla, `- [ ]`).
  function marcarCasilla(proyecto, archivo, linea) {
    const t = textoDe(proyecto, archivo);
    if (!t) return;
    const lineas = t.texto.split('\n');
    const l = lineas[linea] || '';
    lineas[linea] = /- \[ \]/.test(l) ? l.replace('- [ ]', '- [x]') : l.replace(/- \[[xX]\]/, '- [ ]');
    t.poner(lineas.join('\n'));
  }

  // Un `(?)` se resuelve quitándolo del texto (7.3).
  function quitarDuda(proyecto, archivo, linea) {
    const t = textoDe(proyecto, archivo);
    if (!t) return;
    const lineas = t.texto.split('\n');
    lineas[linea] = (lineas[linea] || '').replace(/\s?\(\?\)/, '');
    t.poner(lineas.join('\n'));
  }

  function archivoNota(proyecto, ruta) {
    const f = proyecto.notas[ruta];
    const yaml = aYaml(f.cab);
    return `${yaml ? `---\n${yaml}\n---\n` : ''}${f.cuerpo ? f.cuerpo + '\n' : ''}`;
  }

  // «Convertir en ficha…» (7.1): la nota pasa a la carpeta elegida con su cabecera y su texto; sus enlaces siguen
  // funcionando porque se enlaza por nombre.
  function notaAFicha(proyecto, ruta, carpeta) {
    const nota = proyecto.notas[ruta];
    if (!nota) return null;
    const destino = `${carpeta}/${nombreDe(ruta)}.md`;
    if (proyecto.fichas[destino]) return null;
    proyecto.fichas[destino] = { cab: { ...nota.cab }, cuerpo: nota.cuerpo };
    delete proyecto.notas[ruta];
    return destino;
  }

  // ── Mapas: el mundo de un mapa y los portales (7.6) ──────────────────────────────────────────────────────────────

  const rutaDeEnlace = (proyecto, idx, texto) => {
    const n = enlaceA(texto);
    return n ? resolver(proyecto, idx.nombres, n, null).ruta : null;
  };

  // Los mapas cuyo `place` es esta ficha (la otra cara de `place`).
  function mapasDelMundo(proyecto, idx, ruta) {
    return Object.entries(C.mapas)
      .filter(([, m]) => rutaDeEnlace(proyecto, idx, m.map.place) === ruta)
      .map(([id]) => id);
  }

  // Los calendarios que apuntan a esta ficha (`linkedPath`, §5.1).
  function calendariosDelMundo(ruta) {
    return C.calendarios.filter((c) => c.linkedPath === ruta);
  }

  // Las historias que dicen este mundo en su `.folder.md` (`worlds`).
  function historiasDelMundo(proyecto, idx, ruta) {
    return Object.entries(C.historiasCarpeta)
      .filter(([, h]) => (h.worlds || []).some((w) => rutaDeEnlace(proyecto, idx, w) === ruta))
      .map(([carpeta]) => nombreDe(carpeta));
  }

  // Elegir la historia elige su mapa: el primero de su primer mundo (como hoy elige su calendario, §7.5).
  function mapaDeHistoria(proyecto, idx, historia) {
    const h = C.historiasCarpeta[`Manuscrito/${historia}`];
    if (!h || !h.worlds || !h.worlds.length) return null;
    const mundo = rutaDeEnlace(proyecto, idx, h.worlds[0]);
    return mundo ? mapasDelMundo(proyecto, idx, mundo)[0] || null : null;
  }

  function mundoDelMapa(proyecto, idx, id) {
    return C.mapas[id] ? rutaDeEnlace(proyecto, idx, C.mapas[id].map.place) : null;
  }

  // ── Alternativas de la parte 9 que cambian los datos ─────────────────────────────────────────────────────────────

  function aplicarAlternativa(base, id) {
    const p = structuredClone(base);
    if (id === '9.6') {
      // Páginas como secciones `## Título` del cuerpo de la ficha; la etapa queda solo como texto y el enlace es `#`.
      const enCuerpo = new Map();
      for (const [ruta, pag] of Object.entries(p.paginas)) {
        const ficha = `${carpetaDe(ruta)}.md`;
        if (!p.fichas[ficha]) continue;
        const etapa = [pag.cab.from ? `desde ${pag.cab.from}` : '', pag.cab.to ? `hasta ${pag.cab.to}` : ''].filter(Boolean).join(', ');
        const texto = `## ${nombreDe(ruta)}\n${etapa ? `(Etapa: ${etapa}.)\n` : ''}${pag.cuerpo}`;
        enCuerpo.set(ficha, [...(enCuerpo.get(ficha) || []), texto]);
        delete p.carpetas[carpetaDe(ruta)];
      }
      for (const [ficha, secciones] of enCuerpo) p.fichas[ficha].cuerpo = [p.fichas[ficha].cuerpo, ...secciones].join('\n\n');
      p.paginas = {};
      const aSeccion = (s) => (typeof s === 'string' ? s.replace(/\[\[([^\]|#/]+)\/([^\]|#]+)\]\]/g, '[[$1#$2]]') : s);
      for (const f of Object.values(p.fichas)) {
        f.cuerpo = aSeccion(f.cuerpo);
        for (const [k, v] of Object.entries(f.cab)) {
          if (Array.isArray(v)) f.cab[k] = v.map((x) => (x && typeof x === 'object' ? { ...x, card: aSeccion(x.card) } : aSeccion(x)));
          else f.cab[k] = aSeccion(v);
        }
      }
      return p;
    }
    const alt = C.alternativas[id];
    if (alt) {
      p.camposAlt = { ...alt.campos };
      for (const [ruta, cambios] of Object.entries(alt.fichas || {})) {
        if (p.fichas[ruta]) Object.assign(p.fichas[ruta].cab, structuredClone(cambios));
      }
    }
    return p;
  }

  function ponerDato(proyecto, ruta, clave, i, dato, valor) {
    const cab = cabDe(proyecto, ruta);
    const def = campoDe(proyecto, categoriaDe(proyecto, ruta), clave);
    const lista = entradas(cab[clave]);
    const e = lista.find((x) => x.i === i);
    if (!e) return;
    if (valor === '' || valor === null || valor === undefined) delete e.datos[dato];
    else e.datos[dato] = valor;
    // Ordenar los datos como el catálogo (papel, bando, rango, parentesco, desde, hasta, nota).
    const orden = Object.keys(C.datosVinculo);
    e.datos = Object.fromEntries(Object.entries(e.datos).sort((a, b) => orden.indexOf(a[0]) - orden.indexOf(b[0])));
    cab[clave] = escribirEntradas(def, lista, cab[clave]);
  }

  function quitarCampo(proyecto, ruta, clave) {
    delete cabDe(proyecto, ruta)[clave];
  }

  // Estado, fuente y ámbito van antes que los campos, como `aliases` (4.6).
  function ponerSistema(proyecto, ruta, clave, valor) {
    const ficha = proyecto.fichas[ruta];
    const vacio = valor === '' || valor === null || (Array.isArray(valor) && valor.length === 0);
    const orden = ['status', 'source', 'stories', 'variant-of'];
    const resto = Object.fromEntries(Object.entries(ficha.cab).filter(([k]) => !orden.includes(k)));
    const sistema = {};
    for (const k of orden) {
      const v = k === clave ? (vacio ? undefined : valor) : ficha.cab[k];
      if (v !== undefined) sistema[k] = v;
    }
    ficha.cab = { ...sistema, ...resto };
  }

  // ── Escribir el archivo (4.1, 4.6) ───────────────────────────────────────────────────────────────────────────────

  function escalar(v) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    const s = String(v);
    if (/^-?\d+\.\d+\.-?\d+$/.test(s)) return s;
    if (/^(true|false|null|yes|no|on|off|~)$/i.test(s) || /^[-+]?[\d.]+$/.test(s)) return JSON.stringify(s);
    if (/^[\p{L}\p{N}][\p{L}\p{N} _.'()/-]*$/u.test(s) && !/\s$/.test(s)) return s;
    return JSON.stringify(s);
  }

  function esEscalar(v) {
    return v === null || ['string', 'number', 'boolean'].includes(typeof v);
  }

  function yamlValor(v, sangria) {
    const pad = ' '.repeat(sangria);
    if (Array.isArray(v)) {
      if (v.length === 0) return ' []';
      if (v.every(esEscalar)) return ` [${v.map(escalar).join(', ')}]`;
      return (
        '\n' +
        v
          .map((item) => {
            if (esEscalar(item)) return `${pad}- ${escalar(item)}`;
            const lineas = Object.entries(item).map(([k, x], n) => {
              const cuerpo = `${k}:${yamlValor(x, sangria + 4)}`;
              return n === 0 ? `${pad}- ${cuerpo}` : `${pad}  ${cuerpo}`;
            });
            return lineas.join('\n');
          })
          .join('\n')
      );
    }
    if (v && typeof v === 'object') {
      return '\n' + Object.entries(v).map(([k, x]) => `${pad}${k}:${yamlValor(x, sangria + 2)}`).join('\n');
    }
    const e = escalar(v);
    return e === '' ? '' : ` ${e}`;
  }

  function aYaml(cab) {
    return Object.entries(cab)
      .map(([k, v]) => `${/^[\w-]+$/.test(k) ? k : escalar(k)}:${yamlValor(v, 2)}`)
      .join('\n');
  }

  function archivoFicha(proyecto, ruta) {
    const f = proyecto.fichas[ruta];
    const yaml = aYaml(f.cab);
    return `---\n${yaml ? yaml + '\n' : ''}---\n${f.cuerpo ? f.cuerpo + '\n' : ''}`;
  }

  function archivoPagina(proyecto, ruta) {
    const f = proyecto.paginas[ruta];
    const yaml = aYaml(f.cab);
    return `${yaml ? `---\n${yaml}\n---\n` : ''}${f.cuerpo ? f.cuerpo + '\n' : ''}`;
  }

  function archivoCarpeta(proyecto, carpeta) {
    const c = proyecto.carpetas[carpeta] || {};
    const yaml = aYaml(c);
    return `---\n${yaml ? yaml + '\n' : ''}---\n`;
  }

  // `.narralith/fields.json` con el estilo del ejemplo: un campo por línea.
  function archivoCamposPropios(proyecto) {
    const lineas = Object.entries(proyecto.camposPropios).map(
      ([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v).replace(/^\{/, '{ ').replace(/\}$/, ' }').replace(/":/g, '": ').replace(/,"/g, ', "')}`,
    );
    return `{\n  "fields": {\n${lineas.join(',\n')}\n  }\n}\n`;
  }

  window.MODELO = {
    crearProyecto,
    nombreDe,
    carpetaDe,
    enlaceA,
    partirPagina,
    paginasDe,
    carpetaPaginas,
    esCarpetaDePaginas,
    arbolGenealogico,
    agregarCampo,
    convertirEnEnlace,
    carpetaParaTipos,
    crearFicha,
    crearPagina,
    crearCampoPropio,
    aplicarAlternativa,
    archivoPagina,
    categoriaDe,
    tipoDe,
    nombreTipo,
    ambitoDe,
    estadoDe,
    campoDe,
    caraDe,
    entradas,
    mostrarFecha,
    cortoFecha,
    claveFecha,
    eventoDelManuscrito,
    ultimaFecha,
    indexar,
    resolver,
    vistaFicha,
    resumenDatos,
    loEnlazan,
    alertas,
    ancestros,
    cadenaDe,
    fichasDeCarpeta,
    seVeEnHistoria,
    pasaEstado,
    columnasDisponibles,
    nombreColumna,
    celda,
    arbolPorCampo,
    lineaEras,
    grafo,
    vinculosDelGrafo,
    vecinos,
    ordenarGrafo,
    CAUSAS_Y_EFECTOS,
    ORDEN_ESTADO,
    kinEscrito,
    kinVistoDelOtroLado,
    calzaTipos,
    calzaDestino,
    fueraDeDestino,
    quitarEntrada,
    agregarEntrada,
    ponerDato,
    quitarCampo,
    ponerSistema,
    archivoFicha,
    archivoCarpeta,
    archivoCamposPropios,
    // 4c.21
    esNota,
    comentarios,
    sinComentarios,
    palabras,
    archivosDeTexto,
    textoDe,
    pendientes,
    marcarCasilla,
    quitarDuda,
    archivoNota,
    notaAFicha,
    mapasDelMundo,
    calendariosDelMundo,
    historiasDelMundo,
    mapaDeHistoria,
    mundoDelMapa,
  };
})();
