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
});
prueba('el aviso de borde cuenta el Recuerdo del naufragio', () => {
  const d = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  const c = d.contadores.find((x) => x.fila === 0);
  ok(c && c.izq >= 1, 'algo a la izquierda en la fila de la Principal');
  igual(c.sigIzq.nombre, 'Recuerdo del naufragio');
});
prueba('pistas de contexto (pregunta 2) y como hoy, en los carriles', () => {
  const a = TL.disponerCrono(p, ix, vistaObra3(65), metPrueba);
  igual(a.pistas.map((x) => x.id), ['eras', 'sucesos', 'vidas', 'otras', 'calendario']);
  const vidas = a.pistas.find((x) => x.id === 'vidas').elementos.map((e) => e.nombre).sort();
  igual(vidas, ['Personaje2', 'Personaje3', 'Personaje8', 'Personaje9']);
  const suc = a.pistas.find((x) => x.id === 'sucesos').elementos;
  ok(!suc.some((e) => e.nombre === 'Duelo1'), 'la descartada no se ve');
  ok(!suc.some((e) => e.nombre === 'Derrumbe de la puerta'), 'lo de Obra2 no se ve en Obra3');
  igual(suc.find((e) => e.nombre === 'Batalla1').nivel, 2);
  const b = TL.disponerCrono(p, ix, vistaObra3(65, { preguntas: { 2: 'b' } }), metPrueba);
  igual(b.pistas.length, 0);
  ok(b.enCarriles.length > 5, 'el contexto cae en los carriles');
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

console.log(`${total - fallos} de ${total} pruebas en verde${fallos ? ` · ${fallos} fallan` : ''}`);
process.exitCode = fallos ? 1 : 0;
