// Pruebas del modelo de la timeline de la maqueta (timeline.js, `window.TL`), en Node con `vm`: carga datos.js,
// modelo.js y timeline.js con un `window` vacío, como la maqueta en el navegador. Se corre con
//   node prototipos/codice/pruebas-timeline.cjs
// Desechable como la maqueta: fuera de la app, de Vitest y del lint.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = __dirname;
const ventana = {};
const ctx = vm.createContext({ window: ventana, structuredClone, console });
for (const f of ['datos.js', 'modelo.js', 'timeline.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const { CODICE: C, MODELO: M, TL } = ventana;

let fallos = 0;
let total = 0;
function prueba(nombre, fn) {
  total++;
  try {
    fn();
  } catch (e) {
    fallos++;
    console.log(`✗ ${nombre}\n  ${e.message}`);
  }
}
function igual(a, b, msg = '') {
  const ja = JSON.stringify(a);
  const jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(`${msg} esperaba ${jb} y vino ${ja}`);
}
function ok(v, msg) {
  if (!v) throw new Error(msg || 'esperaba verdadero');
}

const abs = (t) => TL.absDe(TL.leerFecha(t, 'principal')).abs;
const base = M.crearProyecto();
const p = TL.proyectoConSumas(base);
const ix = TL.indice(p);
const H = (n) => ix.historias.find((h) => h.nombre === n);
const ev = (h, n) => H(h).eventos.find((e) => e.nombre === n);
const o3 = H('Obra3');
const o1 = H('Obra1');

// ── Datos ──
prueba('las sumas no tocan el proyecto del códice', () => {
  const otro = M.crearProyecto();
  igual(otro.manuscrito.length, 5, 'manuscrito del códice:');
  igual(Object.keys(otro.fichas).length, Object.keys(C.fichas).length, 'fichas del códice:');
  ok(!('when' in otro.fichas['Worldbuilding/Eventos/Guerras/Guerra1.md'].cab), 'Guerra1 sin «when» en el códice');
  igual(base.manuscrito.length, 5, 'la base no cambió:');
});
prueba('las sumas se suman sin pisar nada', () => {
  igual(p.fichas['Worldbuilding/Personajes/Protagonistas/Personaje1.md'].cab.birth, '3.1.480', 'Personaje1 conserva su nacimiento:');
  igual(p.fichas['Worldbuilding/Personajes/Secundarios/Personaje9.md'].cab.death, '20.3.530', 'Personaje9 suma su muerte:');
  igual(p.fichas['Worldbuilding/Personajes/Secundarios/Personaje9.md'].cab.status, 'wip', 'Personaje9 conserva su estado:');
  igual(p.manuscrito.find((a) => a.archivo === 'Manuscrito/Obra1/Capítulo 3A.md').route, 'Ruta A');
  igual(o3.eventos.length, 21, 'eventos de Obra3:');
});

// ── Calendarios ──
prueba('días absolutos y de vuelta', () => {
  igual(abs('1.1.1'), 0);
  for (const t of ['2.3.530', '31.12.499', '1.1.400', '28.2.530', '20.3.530']) {
    const f = TL.deAbs(abs(t), 'principal');
    igual(`${f.d}.${f.m}.${f.a}`, t);
  }
  igual(TL.absDe(TL.leerFecha('6.3.530 18:00', 'principal')).abs - abs('6.3.530'), 0.75, 'la hora:');
});
prueba('una fecha obsoleta va al último día de su mes', () => {
  const r = TL.absDe(TL.leerFecha('30.2.530', 'principal'));
  ok(r.obsoleta, 'obsoleta');
  igual(r.abs, abs('28.2.530'));
});
prueba('Calendario2 pasa al eje «uno tras otro» desde el 1.4.531', () => {
  igual(ev('Obra2', 'El descenso').ancla, abs('3.4.531'));
  const sin = TL.indice(p, { sinVinculo: true });
  igual(sin.historias.find((h) => h.nombre === 'Obra2').eventos[0].ancla, null, 'sin vínculo no se ubica:');
  ok(sin.sinUbicar.some((x) => x.motivo === 'sin-vinculo'), 'va a «Sin ubicar»');
});
prueba('duración en unidades del calendario', () => {
  igual(TL.duracion(abs('2.3.530'), abs('6.5.530'), 'principal').texto, '2 meses y 4 días · 65 días');
  igual(TL.duracion(abs('2.3.530'), abs('5.3.530'), 'principal').texto, '3 días');
});

// ── Rutas ──
prueba('el árbol de rutas de Obra3', () => {
  const madre = Object.fromEntries([...o3.rutas.values()].map((r) => [r.clave, r.madre]));
  igual(madre, {
    principal: null,
    'ruta rebelde': 'principal',
    'ruta imperial': 'principal',
    'ruta neutral': 'principal',
    huida: 'ruta rebelde',
    asedio: 'ruta rebelde',
    lealtad: 'ruta imperial',
    engaño: 'ruta imperial',
  });
  igual(o3.problemas.length, 0, 'sin problemas:');
});
prueba('finales, decisiones y espera', () => {
  igual(o3.finales.map((e) => e.nombre).sort(), ['Caída de la fortaleza', 'El nuevo reino', 'Mar abierto', 'Refugio en Puerto1']);
  ok(o3.rutas.get('principal').terminaEnDecision, 'la Principal termina en El puente cortado');
  ok(o3.rutas.get('ruta rebelde').terminaEnDecision, 'Rebelde termina en Plan de asalto');
  ok(!o3.rutas.get('ruta imperial').terminaEnDecision, 'la Imperial sigue');
  igual(o3.rutas.get('ruta imperial').esperas.map((e) => [e.desde, e.hasta]), [[abs('12.3.530'), abs('19.3.530')]]);
  igual(o1.rutas.get('principal').esperas.map((e) => [e.desde, e.hasta]), [[abs('1.2.516'), abs('14.2.516')]]);
  igual(o1.finales.map((e) => e.nombre), ['Evento7']);
  igual(o1.rutas.get('ruta b').eventos.length, 0, 'Ruta B sin eventos:');
});
prueba('el Eclipse cruza las rutas que existen ese día', () => {
  const t = ev('Obra3', 'Eclipse').ancla;
  const existen = [...o3.rutas.values()].filter((r) => TL.existe(r, t)).map((r) => r.clave).sort();
  igual(existen, ['asedio', 'engaño', 'huida', 'lealtad', 'ruta imperial', 'ruta neutral']);
});
prueba('herencia de ruta y escena compartida', () => {
  igual(ev('Obra3', 'Guardia de honor').rutas, ['lealtad']);
  igual(ev('Obra3', 'Campamento en el bosque').rutas, ['ruta rebelde']);
  igual(ev('Obra3', 'El mercado').rutas, ['ruta rebelde', 'ruta imperial']);
  ok(ev('Obra3', 'La canción').sinFecha, 'La canción sin fecha');
  igual(ev('Obra3', 'Fuga por el río').paradas, [abs('16.3.530')]);
});
prueba('colores de fábrica por orden de nacimiento', () => {
  igual(o3.rutas.get('principal').color, 'var(--color-route-main)');
  igual(o3.rutas.get('ruta rebelde').color, 'var(--color-route-1)');
  igual(o3.rutas.get('ruta neutral').color, 'var(--color-route-3)');
  igual(o3.rutas.get('engaño').color, 'var(--color-route-7)');
  igual(o3.rutas.get('ruta neutral').estado, 'proposal');
});
prueba('el recorrido de Huida', () => {
  igual(
    TL.eventosDelRecorrido(o3, 'huida').map((e) => e.nombre),
    ['Recuerdo del naufragio', 'La carta sellada', 'Consejo en la torre', 'El puente cortado', 'Campamento en el bosque', 'El mercado', 'Plan de asalto', 'Fuga por el río', 'Eclipse', 'Refugio en Puerto1'],
  );
  igual(TL.recorrido(o3, 'lealtad').map((t) => t.ruta), ['principal', 'ruta imperial', 'lealtad', 'ruta imperial']);
});

// ── Filas ──
prueba('filas de la Cronológica: la Principal arriba (pregunta 3)', () => {
  const { fila, n } = TL.filasCrono(o3, 'arriba');
  igual(Object.fromEntries(fila), { principal: 0, 'ruta rebelde': 0, huida: 0, asedio: 1, 'ruta imperial': 2, lealtad: 3, engaño: 4, 'ruta neutral': 5 });
  igual(n, 6, 'ocho rutas en seis filas:');
});
prueba('filas de la Cronológica: la Principal al medio (como hoy)', () => {
  const { fila, n } = TL.filasCrono(o3, 'medio');
  igual(n, 8);
  const f = Object.fromEntries(fila);
  ok(f.principal > 1 && f.principal < 6, `la Principal al medio (${f.principal})`);
  ok(Math.abs(f.huida - f['ruta rebelde']) === 1 && Math.abs(f.asedio - f['ruta rebelde']) === 1, 'cada hija junto a su madre');
});
prueba('filas en abanico del Flujo', () => {
  const { fila } = TL.filasAbanico(o3);
  igual(Object.fromEntries(fila), { principal: 0, 'ruta imperial': 0, lealtad: -1, engaño: 1, 'ruta rebelde': -3, huida: -3, asedio: -2, 'ruta neutral': 2 });
});
prueba('columnas del Flujo de Obra3', () => {
  const { nodos, colFinales } = TL.columnasFlujo(o3);
  const col = (n) => nodos.get(`e:${ev('Obra3', n).id}`).col;
  igual(
    ['La carta sellada', 'Consejo en la torre', 'Recuerdo del naufragio', 'La canción', 'El puente cortado', 'Campamento en el bosque', 'Audiencia con la reina', 'El barco del norte', 'El mercado', 'Plan de asalto', 'El juramento', 'Fuga por el río', 'Asalto a la muralla', 'Guardia de honor', 'La carta falsa', 'Eclipse', 'Coronación'].map(col),
    [0, 1, 2, 3, 4, 5, 5, 5, 6, 7, 7, 8, 8, 8, 8, 9, 10],
  );
  igual(colFinales, 11);
});
prueba('columnas del Flujo de Obra1 (capítulos vacíos y Ruta B)', () => {
  const { nodos } = TL.columnasFlujo(o1);
  const col = (id) => nodos.get(id).col;
  igual([col('e:ev-0001'), col('e:ev-0003'), col('c:Manuscrito/Obra1/Capítulo 3B.md'), col('c:Manuscrito/Obra1/Capítulo 4.md'), col('e:ev-0004'), col('e:ev-0005'), col('e:ev-0006')], [0, 1, 2, 2, 3, 4, 5]);
});

// ── Escala ──
prueba('tramos y cortes de tiempo muerto', () => {
  const t = TL.tramos([0, 50, 300]);
  igual(t, [{ desde: -12, hasta: 63 }, { desde: 288, hasta: 313 }]);
  const m = TL.mapeo(t, 10, 44);
  for (const d of [-20, 0, 30, 63, 100, 200, 290, 400]) ok(Math.abs(m.deU(m.aU(d)) - d) < 1e-6, `ida y vuelta de ${d}`);
  igual(m.aU(288) - m.aU(63), 44, 'el corte mide su ancho fijo:');
});

// ── Disposición de la Cronológica ──
const metPrueba = { ...TL.MET };
const vistaObra3 = (pxPorDia, extra = {}) => ({
  historia: 'Obra3',
  pxPorDia,
  centro: abs('12.3.530'),
  ancho: 1300,
  alto: 800,
  preguntas: { 1: 'a', 2: 'a', 3: 'a', 9: 'a', 13: 'a' },
  mostrar: { minimapa: true, tiempoMuerto: true },
  plegadas: new Set(['eras', 'calendario']),
  rutaActual: 'principal',
  lasDemas: 'mostrar',
  ...extra,
});
function sinChoques(d) {
  // Ningún rótulo pisa a otro en la misma fila de rótulos de un carril, ni una tarjeta a otra.
  const porFila = new Map();
  for (const it of d.items) {
    if (!it.rotulo) continue;
    const k = `${it.historia}|${it.fila}|${it.rotulo.fila}`;
    if (!porFila.has(k)) porFila.set(k, []);
    porFila.get(k).push([it.rotulo.x0, it.rotulo.x1, it.nombre]);
  }
  for (const [k, xs] of porFila) {
    xs.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < xs.length; i++) ok(xs[i][0] >= xs[i - 1][1], `«${xs[i - 1][2]}» pisa a «${xs[i][2]}» (${k})`);
  }
}
prueba('a 65 px por día la vista principal sale en Títulos', () => {
  const d = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  igual(d.nivel, 'titulos');
  for (const n of ['El puente cortado', 'Plan de asalto', 'Coronación', 'El nuevo reino', 'Refugio en Puerto1']) ok(d.items.some((it) => it.nombre === n && it.rotulo), `«${n}» lleva su nombre`);
});
prueba('nada se pisa a ningún zoom', () => {
  for (const px of [0.02, 0.5, 3, 8, 15, 25, 40, 65, 120, 250, 600]) {
    const d = TL.disponerCrono(p, ix, vistaObra3(px), metPrueba);
    sinChoques(d);
    for (const r of d.racimos) ok(r.items.every((it) => !it.estructural), `un racimo con algo estructural a ${px} px/día`);
  }
});
prueba('el nivel crece con el zoom', () => {
  const niveles = [0.05, 4, 20, 65, 400].map((px) => TL.disponerCrono(p, ix, vistaObra3(px), metPrueba).nivel);
  for (let i = 1; i < niveles.length; i++) ok(TL.NIVELES.indexOf(niveles[i]) >= TL.NIVELES.indexOf(niveles[i - 1]), `niveles: ${niveles.join(', ')}`);
  igual(niveles[0], 'panorama');
  igual(niveles.at(-1), 'tarjetas');
});
prueba('espera tenue o nada (pregunta 13)', () => {
  const a = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  ok(a.lineas.some((l) => l.ruta === 'ruta imperial' && l.espera), 'la Imperial espera');
  const b = TL.disponerCrono(p, ix, vistaObra3(65, { preguntas: { 13: 'b' } }), metPrueba);
  ok(!b.lineas.some((l) => l.espera), 'sin espera');
});
prueba('el Eclipse cruza de Huida a Neutral y su nombre va en la cabecera', () => {
  const d = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  const g = d.globales.find((x) => x.ev.nombre === 'Eclipse');
  const filaY = (k) => d.bloques[0].filas.find((f) => f.rutas.includes(k)).yLinea;
  igual([g.y0, g.y1], [filaY('huida'), filaY('ruta neutral')]);
  ok(d.cabeceras[0].globales.some((x) => x.nombre === 'Eclipse'), 'en la cabecera');
  for (const px of [65, 400]) {
    const e = TL.disponerCrono(p, ix, vistaObra3(px), metPrueba);
    ok(e.items.filter((it) => it.forma === 'global').every((it) => !it.rotulo && !it.tarjeta), `sin rótulo en los carriles a ${px} px`);
  }
});
prueba('el aviso de borde cuenta el Recuerdo del naufragio', () => {
  const d = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  const c = d.contadores.find((x) => x.fila === 0);
  ok(c && c.izq >= 1, 'algo a la izquierda en la fila de la Principal');
  igual(c.sigIzq.nombre, 'Recuerdo del naufragio');
});
prueba('pistas de contexto (pregunta 2) y como hoy, en los carriles', () => {
  const a = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  // Rediseño 4d.4: lo que cubre toda la vista va a «Vigente» y una pista sin nada a la vista no ocupa fila.
  igual(a.pistas.map((x) => x.id), ['sucesos', 'vidas', 'calendario']);
  igual(a.vacias, ['Otras fechas']);
  const vidas = a.pistas.find((x) => x.id === 'vidas').elementos.map((e) => e.nombre).sort();
  igual(vidas, ['Personaje9']);
  const suc = a.pistas.find((x) => x.id === 'sucesos').elementos;
  ok(!suc.some((e) => e.nombre === 'Duelo1'), 'la descartada no se ve');
  ok(!suc.some((e) => e.nombre === 'Derrumbe de la puerta'), 'lo de Obra2 no se ve en Obra3');
  // Sus madres cubren toda la vista (van en «Vigente»): la parte se dibuja sin sangría; alejado, vuelve a su nivel.
  igual(suc.find((e) => e.nombre === 'Batalla1').nivel, 0);
  const ancha = TL.disponerCrono(p, ix, vistaObra3(6), metPrueba);
  igual(ancha.pistas.find((x) => x.id === 'sucesos').elementos.find((e) => e.nombre === 'Batalla1').nivel, 2);
  const b = TL.disponerCrono(p, ix, vistaObra3(65, { preguntas: { 2: 'b' } }), metPrueba);
  igual(b.pistas.length, 0);
  ok(b.enCarriles.length > 5, 'el contexto cae en los carriles');
});
prueba('«Vigente»: lo que cubre toda la vista (3.6)', () => {
  const d = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  igual(d.vigente.map((c) => [c.tipo, c.texto]), [['era', 'Era3'], ['suceso', 'Guerra1'], ['suceso', 'Campaña1'], ['vidas', '3 vidas']]);
  igual(d.vigente.find((c) => c.texto === 'Campaña1').sep, ' › ', 'la parte va con «›» tras su madre:');
  const v = d.vigente.find((c) => c.tipo === 'vidas');
  igual(v.ids.map((i) => i.split('/').pop()).sort(), ['Personaje2.md', 'Personaje3.md', 'Personaje8.md']);
  ok(v.titulo.includes('Personaje8 · ') && v.titulo.includes(' años'), 'la lista dice la edad');
  ok(!d.pistas.flatMap((x) => x.elementos).some((e) => e.nombre === 'Era3' || e.nombre === 'Guerra1'), 'lo vigente no se dibuja en su pista');
  ok(d.erasFondo.some((e) => e.nombre === 'Era3'), 'las eras vigentes siguen teñiendo el fondo');
  ok(d.altoVigente > 0 && d.yPistas === d.altoArriba + d.altoVigente, 'la fila de Vigente va arriba de las pistas');
  // Alejado, nada cubre toda la vista: sin «Vigente» y las vidas vuelven a su pista.
  const todo = TL.disponerCrono(p, ix, vistaObra3(0.5, { mostrar: { minimapa: true, tiempoMuerto: true, todasLasVidas: true } }), metPrueba);
  ok(!todo.vigente.some((c) => c.tipo === 'vidas'), 'con todo a la vista no hay vidas vigentes');
  ok(todo.pistas.find((x) => x.id === 'vidas').elementos.length >= 4, 'las vidas en su pista');
});
prueba('las filas de una pista no se pisan, nombre incluido (3.6)', () => {
  for (const px of [65, 20, 6, 2]) {
    const d = TL.disponerCrono(p, ix, vistaObra3(px, { plegadas: new Set(), mostrar: { minimapa: true, tiempoMuerto: true, todasLasVidas: true } }), metPrueba);
    for (const pista of d.pistas) {
      const porFila = new Map();
      for (const e of pista.elementos) porFila.set(e.fila, [...(porFila.get(e.fila) || []), e]);
      for (const [fila, es] of porFila) {
        const lugares = es.map((e) => {
          const nom = metPrueba.medir(e.nombre, 'chico');
          if (e.x1 === null) return [e.x0 - 6, e.x0 + 9 + nom + 8];
          const a0 = Math.max(e.x0, 0);
          return [a0, Math.max(Math.min(e.x1, 1300), a0 + nom + 12)];
        }).sort((x, y) => x[0] - y[0]);
        for (let i = 1; i < lugares.length; i++) ok(lugares[i - 1][1] <= lugares[i][0], `${pista.id} fila ${fila} a ${px} px/día: ${es.map((e) => e.nombre)}`);
      }
    }
  }
});
prueba('la zona de contexto: tope de alto y desplazamiento propio (3.6)', () => {
  const abierta = { plegadas: new Set(), mostrar: { minimapa: true, tiempoMuerto: true, todasLasVidas: true } };
  const d = TL.disponerCrono(p, ix, vistaObra3(2, { ...abierta, alto: 300 }), metPrueba);
  ok(d.contenidoPistas > d.altoVis, 'no caben: hay desplazamiento');
  ok(d.altoPistas <= Math.round(300 * metPrueba.zonaMax), `tope del 30 %: ${d.altoPistas}`);
  const d2 = TL.disponerCrono(p, ix, vistaObra3(2, { ...abierta, alto: 300, panPistas: 40 }), metPrueba);
  igual(d2.panPistas, 40);
  igual(d2.pistas[0].y, d.pistas[0].y - 40, 'las pistas suben con el desplazamiento:');
  igual(d2.yPistas, d.yPistas, '«Vigente» y el borde no se mueven:');
  const d3 = TL.disponerCrono(p, ix, vistaObra3(2, { ...abierta, alto: 300, panPistas: 99999 }), metPrueba);
  igual(d3.panPistas, d3.contenidoPistas - d3.altoVis, 'el desplazamiento no se pasa del final:');
  const d4 = TL.disponerCrono(p, ix, vistaObra3(2, { ...abierta, alto: 300, altoZona: 150 }), metPrueba);
  igual(d4.altoPistas, 150, 'el borde arrastrado cambia el tope:');
  const d5 = TL.disponerCrono(p, ix, vistaObra3(2, { ...abierta, alto: 300, altoZona: 5000 }), metPrueba);
  ok(d5.altoPistas <= 180, 'nunca pasa del 60 % del lienzo');
  igual(d.yCarriles, d.yPistas + d.altoVis + 6, 'los carriles empiezan bajo la zona:');
});
prueba('pista plegada = franja fina, con su cuenta de lo que se ve (3.6)', () => {
  const d = TL.disponerCrono(p, ix, vistaObra3(65, { plegadas: new Set(['sucesos', 'vidas']) }), metPrueba);
  for (const id of ['sucesos', 'vidas']) {
    const pi = d.pistas.find((x) => x.id === id);
    igual(pi.alto, metPrueba.pistaFina, `${id} fina:`);
    igual(pi.cuenta, pi.elementos.length, `${id}: la cuenta es lo que se ve:`);
  }
  const ab = TL.disponerCrono(p, ix, vistaObra3(65, { plegadas: new Set() }), metPrueba);
  ok(ab.pistas.find((x) => x.id === 'vidas').alto > metPrueba.pistaFina, 'abierta, más alta');
});
prueba('las eras terminan donde empieza la siguiente', () => {
  const c = TL.contexto(p, ix);
  const era = (n) => c.find((x) => x.tipo === 'era' && x.nombre === n);
  igual(era('Era2').hasta, abs('1.1.530'));
  ok(era('Era3').abierta, 'Era3 abierta');
  igual(c.find((x) => x.nombre === 'Batalla1').incluye, ['ev-0311']);
});

// ── Regla ──
prueba('la regla elige su unidad y no encima rótulos', () => {
  const medir = TL.MET.medir;
  const casos = [
    [0.05, 'anio'],
    [3, 'mes'],
    [65, 'dia'],
    [900, 'hora'],
  ];
  for (const [px, unidad] of casos) {
    const d = TL.disponerCrono(p, ix, vistaObra3(px), metPrueba);
    const r = TL.regla(d, 'principal', 1300, medir);
    igual(r.unidad, unidad, `a ${px} px/día:`);
    const vis = r.abajo.filter((t) => t.mostrar).sort((a, b) => a.x - b.x);
    for (let i = 1; i < vis.length; i++) ok(vis[i].x >= vis[i - 1].x + medir(vis[i - 1].texto, 'chico'), `rótulos encimados a ${px} px/día`);
  }
  const d = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  ok(TL.regla(d, 'principal', 1300, medir).arriba.some((t) => t.texto === 'marzo 530 · Era de la Corona'), 'el mes con la era arriba');
});

// ── Flujo ──
prueba('el Flujo de Obra3', () => {
  const d = TL.disponerFlujo(p, ix, { historia: 'Obra3', anchoCol: 110, ancho: 1300, alto: 800, preguntas: {} }, metPrueba);
  igual(d.finales.length, 4);
  for (let i = 1; i < d.finales.length; i++) ok(d.finales[i].y0 >= d.finales[i - 1].y1, 'los finales no se pisan');
  const it = (n) => d.items.find((x) => x.ev && x.ev.nombre === n);
  ok(it('Recuerdo del naufragio').atras, '↶ en el salto atrás');
  ok(it('La canción').sinFecha, 'sin fecha');
  igual(it('El puente cortado').forma, 'decision');
  igual(d.cuentas, '7 rutas · 4 finales · 21 escenas · 1 sin fecha');
  ok(d.grupos.some((g) => g.nombre === 'Capítulo 2' && g.items.length === 3), 'el Capítulo 2 agrupa sus tres escenas');
});
prueba('el Flujo por fechas (pregunta 1)', () => {
  const d = TL.disponerFlujo(p, ix, { historia: 'Obra3', anchoCol: 110, ancho: 1300, alto: 800, preguntas: { 1: 'b' } }, metPrueba);
  ok(!d.items.some((x) => x.ev && x.ev.nombre === 'La canción'), 'sin la escena sin fecha');
  const principal = d.items.filter((x) => x.ruta === 'principal').sort((a, b) => a.col - b.col).map((x) => x.ev.nombre);
  igual(principal, ['Recuerdo del naufragio', 'La carta sellada', 'Consejo en la torre', 'El puente cortado']);
});

// ── Parte 2 (4d.3): rutas, contexto e historias ──
prueba('ocultar una ruta y un nivel (3.7)', () => {
  const a = TL.ocultasDe(o3, { rutas: ['ruta neutral', 'principal'] });
  ok(a.efectivas.has('ruta neutral') && !a.efectivas.has('principal'), 'la Principal no se oculta');
  // La Rebelde lleva a Huida y Asedio, que se ven: sigue.
  const b = TL.ocultasDe(o3, { rutas: ['ruta rebelde'] });
  ok(!b.efectivas.has('ruta rebelde') && b.forzadas.has('ruta rebelde'), 'su tramo sigue');
  const c = TL.ocultasDe(o3, { niveles: [3] });
  igual([...c.efectivas].sort(), ['asedio', 'engaño', 'huida', 'lealtad'], 'el nivel 3:');
  const { fila } = TL.filasCrono(o3, 'arriba', a.efectivas);
  ok(!fila.has('ruta neutral'), 'sin carril');
});
prueba('una ruta oculta deja su muñón; la recta, las opciones no tomadas', () => {
  const d = TL.disponerCrono(p, ix, vistaObra3(40, { ocultas: new Set(['ruta neutral']) }), metPrueba);
  igual(d.munones.map((m) => m.nombre), ['Ruta Neutral (oculta)']);
  const r = TL.disponerCrono(p, ix, vistaObra3(40, { lasDemas: 'ocultar', rutaActual: 'huida' }), metPrueba);
  igual(r.bloques[0].n, 1, 'una sola fila:');
  igual(r.munones.map((m) => m.nombre), ['› Ruta Imperial', '› Ruta Neutral', '› Asedio']);
  ok(r.items.every((it) => it.fila === 0), 'todo en la fila de la recta');
  ok(!r.items.some((it) => it.ev.nombre === 'Audiencia con la reina'), 'sin lo de otras rutas');
});
prueba('la línea recta de Lealtad vuelve a la Imperial tras la unión', () => {
  const lr = TL.lineaRecta(o3, 'lealtad');
  igual(lr.camino, ['principal', 'ruta imperial', 'lealtad', 'ruta imperial']);
  igual(lr.munones.map((m) => m.ruta), ['ruta rebelde', 'ruta neutral', 'engaño']);
  igual(lr.rutaEn(ev('Obra3', 'Coronación')), 'ruta imperial');
});
prueba('ordenar a mano (3.7)', () => {
  const base = TL.filasCrono(o3, 'arriba');
  const orden = TL.moverFila(base, base.fila.get('ruta neutral'), 0);
  const o = TL.ordenarFilas(base, orden);
  igual(o.fila.get('ruta neutral'), 0, 'la Neutral arriba:');
  igual(o.fila.get('principal'), o.fila.get('ruta rebelde'), 'las que comparten fila se mueven juntas:');
  igual(o.n, base.n);
});
prueba('los cumpleaños, solo en años con fechas (pregunta 4)', () => {
  const c = TL.contexto(p, ix).find((x) => x.id.startsWith('vida:') && x.nombre === 'Personaje2');
  const cs = TL.cumpleanos(c, TL.aniosConFechas(ix, [o3]), 'principal');
  igual(cs.map((x) => [x.anio, x.edad]), [[512, 7], [530, 25]]);
  const v9 = TL.contexto(p, ix).find((x) => x.id.startsWith('vida:') && x.nombre === 'Personaje9');
  igual(TL.cumpleanos(v9, [530], 'principal').length, 0, 'muere antes de cumplir en 530:');
  const d = TL.disponerCrono(p, ix, vistaObra3(40, { mostrar: { cumpleanos: true, minimapa: true, tiempoMuerto: true }, preguntas: { 4: 'b' } }), metPrueba);
  ok(d.pistas.find((x) => x.id === 'calendario').elementos.some((e) => e.nombre === 'Cumpleaños de Personaje2 (25)'), 'como hoy: un elemento por año');
});
prueba('«Todas», plegar y «Sin vínculo» (3.8)', () => {
  const d = TL.disponerCrono(p, ix, { ...vistaObra3(2), historia: 'todas', historiasPlegadas: new Set(['Obra1']) }, metPrueba);
  igual(d.bloques.map((b) => [b.historia, b.modo]), [['Obra1', 'plegada'], ['Obra2', 'normal'], ['Obra3', 'normal']]);
  igual(d.items.filter((it) => it.historia === 'Obra1').map((it) => it.forma).sort(), ['decision', 'final', 'global', 'union']);
  const ixs = TL.indice(p, { eje: 'principal', sinVinculo: true });
  const s = TL.disponerCrono(p, ixs, { ...vistaObra3(2), historia: 'todas' }, metPrueba);
  igual(s.avisos.map((a) => [a.historia, a.cal]), [['Obra2', 'abajo']]);
  const su = TL.sinUbicarDe(ixs);
  igual(su.map((x) => x.nombre), ['El descenso', 'La puerta de abajo']);
  igual(su[0].accion, { tipo: 'eje', valor: 'abajo', texto: 'Ver con el eje de Calendario2' });
});
prueba('resaltar fichas (3.12)', () => {
  const ids = TL.resaltar([o3], ['Personaje9']);
  // «Caída de la fortaleza» no la tiene entre los presentes, pero su texto la enlaza: también aparece (§7.6).
  igual([...ids].map((id) => o3.eventos.find((e) => e.id === id).nombre), ['Plan de asalto', 'Asalto a la muralla', 'Caída de la fortaleza', 'La carta falsa']);
  ok(!ev('Obra3', 'Caída de la fortaleza').presentes.includes('Personaje9') && ev('Obra3', 'Caída de la fortaleza').enlaces.includes('Personaje9'), 'por el enlace');
  ok(TL.resaltar([o3], ['Bosque1']).size >= 2, 'un lugar también');
  const fs2 = TL.fichasQueAparecen(p, [o3]);
  igual(fs2[0].nombre, 'Personaje2', 'la que más aparece primero:');
});

prueba('diseños de fábrica y cómo se leen los de hoy (3.11, 4.3)', () => {
  igual(Object.keys(TL.DISENOS_FABRICA), ['metro', 'flow', 'infographic', 'compact']);
  igual([TL.DISENOS_FABRICA.metro.view, TL.DISENOS_FABRICA.metro.mode, TL.DISENOS_FABRICA.metro.tracks], ['chrono', 'horizontal', 'top']);
  igual([TL.DISENOS_FABRICA.infographic.view, TL.DISENOS_FABRICA.infographic.mode, TL.DISENOS_FABRICA.infographic.node], ['flow', 'vertical', 'numbered']);
  igual([TL.DISENOS_FABRICA.compact.detail, TL.DISENOS_FABRICA.compact.node, TL.DISENOS_FABRICA.compact.density], ['titles', 'dot', 'compact']);
  // Bandas se lee como Metro con las pistas abajo; Clásica, con «archivo»; spacing uniform es el Flujo.
  const bandas = TL.disenoDeHoy({ layout: 'bands', spacing: 'proportional' });
  ok(bandas.hoy && bandas.diseno.tracks === 'bottom' && bandas.diseno.view === 'chrono', 'Bandas');
  ok(TL.disenoDeHoy({ layout: 'classic' }).diseno.card.includes('file'), 'Clásica');
  igual(TL.disenoDeHoy({ layout: 'classic', spacing: 'uniform' }).diseno.view, 'flow');
  ok(TL.disenoDeHoy({ card: 'double-chip' }).diseno.card.includes('file'), 'el chip doble es archivo');
  igual(TL.disenoDeHoy({ layout: 'compact' }).diseno.node, 'dot');
  // Uno de los nuevos no es «de hoy» y se normaliza con lo que falta.
  const nuevo = TL.disenoDeHoy({ view: 'flow', card: ['date'] });
  ok(!nuevo.hoy && nuevo.diseno.view === 'flow' && nuevo.diseno.density === 'comfortable', 'nuevo');
  // El orden de los campos de tarjeta es estable aunque vengan desordenados.
  igual(TL.disenoNormal({ card: ['present', 'image'] }).card, ['image', 'present']);
});
prueba('un diseño se escribe con claves estables y sin borrar lo de hoy (regla 6)', () => {
  const d = TL.disenoDeHoy({ layout: 'bands', spacing: 'proportional' }).diseno;
  const a = TL.disenoAArchivo(d, { layout: 'bands', spacing: 'proportional' });
  igual(Object.keys(a), ['layout', 'spacing', 'view', 'mode', 'detail', 'node', 'card', 'colorBy', 'tracks', 'eraBackground', 'connector', 'density']);
  igual(a.tracks, 'bottom');
  igual(Object.keys(TL.disenoAArchivo(TL.DISENOS_FABRICA.metro)), TL.CLAVES_DISENO);
});
prueba('color según y numeración (3.11)', () => {
  const o = TL.indice(p).historias.find((h) => h.nombre === 'Obra3');
  const e1 = o.eventos.find((e) => e.nombre === 'El mercado');
  igual(TL.colorSegun(e1, 'route'), null);
  igual(TL.colorSegun(e1, 'one'), 0);
  const c = TL.colorSegun(e1, 'character');
  ok(c >= 1 && c <= 8, 'un color de fábrica');
  igual(TL.colorSegun(e1, 'character'), c, 'estable');
  ok(TL.colorSegun(e1, 'folder') >= 1, 'carpeta');
  const items = o.eventos.filter((e) => e.ancla !== null).map((ev) => ({ ev, abs: ev.ancla }));
  const n = TL.numerar([...items, ...items]);
  igual(n.size, new Set(items.map((i) => i.ev.id)).size, 'la misma escena, un número');
  igual([...n.values()].sort((a, b) => a - b)[0], 1);
  const primero = [...items].sort((a, b) => a.abs - b.abs)[0].ev.id;
  igual(n.get(primero), 1, 'el más temprano es el 1');
});

console.log(`${total - fallos} de ${total} pruebas en verde${fallos ? ` · ${fallos} fallan` : ''}`);
process.exitCode = fallos ? 1 : 0;
