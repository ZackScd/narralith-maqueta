// Maqueta desechable (brief §12 P(c)): navegación, notas y estados simulados. No es código de la app.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const body = document.body;
const EN_PANE = location.search.includes('pane'); // grupo dividido: la misma maqueta dentro de un iframe
const MAX_GRUPOS = 4;
let z = 100;
if (EN_PANE) body.classList.add('en-pane');

function mostrar(id) {
  // «wb2/ruta»: la pantalla es la de antes de la barra; el resto lo lee la vista nueva (wb2.js).
  const pantalla = document.getElementById('s-' + id.split('/')[0]) || $('#s-inicio');
  $$('.screen').forEach((s) => (s.hidden = s !== pantalla));
  body.classList.toggle('en-inicio', pantalla.id === 's-inicio');
  const d = pantalla.dataset;
  $$('.nav [data-mod]').forEach((b) => b.classList.toggle('activo', b.dataset.mod === d.mod));
  ponerPanel(d.panel || 'ninguno');
  app.classList.toggle('sin-exp', d.exp === 'ninguno');
  if (d.exp && d.exp !== 'ninguno') poner('exp', d.exp);
  $$('.tabs .tab').forEach((t) => t.classList.toggle('activa', t.getAttribute('href') === '#' + id));
  const tm = $('#tab-modulo');
  tm.hidden = !d.tab;
  tm.textContent = d.tab || '';
  $$('.arbol a').forEach((a) => a.classList.toggle('activo', a.getAttribute('href') === '#' + id));
  cerrarTodo();
  actualizarPlegar();
  actualizarTodo();
  $('.screens').scrollTop = 0;
  $('.panel').scrollTop = 0;
  if (typeof armarTira === 'function') armarTira();
}

function ponerPanel(nombre) {
  let titulo = 'Herramientas';
  let ancho = null;
  $$('.panel-var').forEach((p) => {
    p.hidden = p.dataset.panel !== nombre;
    if (!p.hidden && p.dataset.titulo) titulo = p.dataset.titulo;
    if (!p.hidden) ancho = p.dataset.ancho;
  });
  $('#panel-titulo').textContent = titulo;
  body.dataset.panelActivo = nombre;
  // Algunos paneles (el editor del calendario) piden más ancho; si no, el que dejó el usuario al arrastrar.
  app.style.setProperty('--panel-w', ancho || app.dataset.panelW || '300px');
  app.classList.toggle('sin-panel', nombre === 'ninguno');
}

const VER = { texto: ['Solo texto', '¶'], etiquetas: ['Etiquetas', '◉'], fuente: ['Fuente', '{}'] };

function poner(clave, valor) {
  body.dataset[clave] = valor;
  $$(`[data-pon^="${clave}:"]`).forEach((b) => b.classList.toggle('activo', b.dataset.pon === `${clave}:${valor}`));
  if (clave === 'exp') actualizarTodo();
  if (clave === 'etiquetas') {
    $$('.ver-actual').forEach((e) => (e.textContent = VER[valor][0]));
    $('#ver-mini').textContent = VER[valor][1];
    $$('details.sec > summary .ver-actual').forEach((e) => (e.closest('summary').querySelector('i').textContent = VER[valor][1]));
  }
}

// Abrir / cerrar evento. Si el final está en medio del texto, «Abrir» lo lleva al final del documento
// (o al inicio del siguiente evento). Si ya llega ahí, «Cerrar» lo trae hasta el cursor.
function alternarEvento() {
  const ev = $('#s-manuscrito .evento');
  const tras = $('#tras-evento');
  const abierto = tras.parentElement === ev;
  if (abierto) ev.after(tras);
  else ev.append(tras);
  actualizarBotonEvento();
}

function actualizarBotonEvento() {
  const abierto = $('#tras-evento').parentElement.classList.contains('evento');
  const b = $('#btn-evento');
  b.querySelector('span').textContent = abierto ? 'Cerrar evento' : 'Abrir evento';
  b.querySelector('i').textContent = abierto ? '⇤' : '⇥';
  b.dataset.nota = abierto
    ? 'El evento llega al final del documento (o al siguiente evento): «Cerrar evento» mueve su final al cursor'
    : 'El final del evento está en medio del texto: «Abrir evento» lo lleva al final del documento o hasta donde empieza el siguiente evento';
}

function cerrarTodo() {
  $$('.pop, .overlay, .flotante').forEach((x) => (x.hidden = true));
}

// Menús y diálogos se cierran entre sí; las vistas previas (flotantes) conviven hasta Esc o ×.
function abrir(id, desde) {
  const el = document.getElementById(id);
  const estaba = !el.hidden;
  $$('.pop, .overlay').forEach((x) => {
    if (!x.contains(desde)) x.hidden = true;
  });
  el.hidden = estaba;
  if (estaba) return;
  if (desde.dataset?.modo) {
    el.querySelector('.fl-titulo').textContent = desde.dataset.modo;
    el.querySelector('.fl-ok').textContent = desde.dataset.modo.startsWith('Cambiar') ? 'Aplicar' : 'Insertar';
  }
  const ancla = desde.dataset.ancla ? $(desde.dataset.ancla) : desde;
  if (el.matches('.pop, .flotante')) {
    const r = ancla.getBoundingClientRect();
    el.style.left = Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 10)) + 'px';
    el.style.top = Math.max(8, Math.min(r.bottom + 4, innerHeight - el.offsetHeight - 10)) + 'px';
  }
  if (el.classList.contains('flotante')) el.style.zIndex = ++z;
  el.querySelector('input')?.focus();
}

// Explorador: carpetas plegables; el botón alterna entre plegar todo y expandir todo según el estado.
const esCarpeta = (li) => li.firstElementChild?.classList.contains('c');
const carpetasVisibles = () => $$('.arbol li').filter((li) => esCarpeta(li) && li.offsetParent !== null);
const hayAbierta = () => carpetasVisibles().some((li) => !li.classList.contains('plegada'));

function actualizarPlegar() {
  const abierta = hayAbierta();
  const b = $('#btn-plegar');
  b.textContent = abierta ? '⇈' : '⇊';
  b.dataset.nota = (abierta ? 'Plegar todo: hay carpetas abiertas' : 'Expandir todo: todo está plegado') + '. El ícono cambia con el estado';
}

function plegarTodo() {
  const plegar = hayAbierta();
  $$('.arbol > li').filter((r) => r.offsetParent !== null).forEach((r) => {
    [r, ...$$('li', r)].filter(esCarpeta).forEach((li) => li.classList.toggle('plegada', plegar));
  });
}

// ▤ Mostrar todo: el explorador pasa a mostrar todo el proyecto. El botón no desaparece: queda como «Ocultar»
// y vuelve a lo de la sección (en Manuscrito, el manuscrito; en Worldbuilding, Worldbuilding).
function alternarTodo() {
  if (body.dataset.exp !== 'todo') return poner('exp', 'todo');
  const seccion = $$('.screens .screen').find((s) => !s.hidden)?.dataset.exp;
  if (seccion && seccion !== 'ninguno') poner('exp', seccion);
  else app.classList.add('sin-exp');
}

function actualizarTodo() {
  const todo = body.dataset.exp === 'todo';
  const b = $('#btn-todo');
  b.classList.toggle('activo', todo);
  b.title = todo ? 'Ocultar' : 'Mostrar todo';
  b.dataset.nota = todo
    ? 'Ocultar: el explorador vuelve a mostrar solo lo de esta sección (en Manuscrito, el manuscrito; en Worldbuilding, Worldbuilding)'
    : 'Mostrar todo: el explorador muestra todo el proyecto, con Imagenes/. No cambia la vista central; el botón queda como «Ocultar»';
}

// Vista dividida: cada grupo extra es la maqueta en un iframe; el borde entre grupos se arrastra.
function dividir(id) {
  if (EN_PANE) parent.postMessage({ dividir: id }, '*');
  else agregarGrupo(id, $('.pane-principal'));
}

function agregarGrupo(id, despuesDe) {
  if ($$('.pane').length >= MAX_GRUPOS) return;
  const divisor = document.createElement('div');
  divisor.className = 'divisor';
  const pane = document.createElement('div');
  pane.className = 'pane';
  pane.innerHTML = `<iframe src="index.html?pane#${id}"></iframe>`;
  despuesDe.after(divisor, pane);
}

window.addEventListener('message', (e) => {
  const marco = $$('.pane iframe').find((f) => f.contentWindow === e.source);
  const pane = marco ? marco.parentElement : $('.pane-principal');
  if (e.data.dividir) agregarGrupo(e.data.dividir, pane);
  if (e.data.cerrar && marco) {
    pane.previousElementSibling.remove();
    pane.remove();
  }
});

document.addEventListener('click', (e) => {
  if (e.target.classList.contains('overlay')) return cerrarTodo();
  const carpeta = e.target.closest('.arbol .c');
  if (carpeta) {
    const li = carpeta.parentElement;
    if (carpeta.tagName === 'A') li.classList.remove('plegada');
    else li.classList.toggle('plegada');
  }
  const t = e.target.closest(
    '[data-abre],[data-cierra],[data-cierra-este],[data-pon],[data-panel-ir],[data-clase],[data-clase-app],[data-ir],[data-ir-sec],[data-dividir],[data-cerrar-pane],[data-plegar],[data-ver-alternar],[data-evento-toggle],[data-expandir-todo],[data-ir-ultima],[data-hv-aplicar],[data-hv-cancelar],[data-ayuda],[data-clase-app-quitar],[data-todo]',
  );
  if (t) {
    const d = t.dataset;
    if (d.todo !== undefined) alternarTodo();
    if (d.irUltima !== undefined) irUltimaFecha();
    if (d.hvAplicar !== undefined) aplicarHoras();
    if (d.hvCancelar !== undefined) cerrarEdicionHoras();
    if (d.ayuda !== undefined) {
      e.preventDefault();
      const cont = t.closest('details, .ed-item');
      if (cont.tagName === 'DETAILS') cont.open = true;
      const txt = cont.querySelector(':scope > .ayuda-txt');
      txt.hidden = !txt.hidden;
    }
    if (d.claseAppQuitar) app.classList.remove(d.claseAppQuitar);
    if (d.verAlternar !== undefined) poner('etiquetas', body.dataset.etiquetas === 'etiquetas' ? 'texto' : 'etiquetas');
    if (d.expandirTodo !== undefined) {
      const secciones = [...t.closest('.panel-var').querySelectorAll(':scope > details')];
      const abrirTodas = secciones.some((s) => !s.open);
      secciones.forEach((s) => (s.open = abrirTodas));
    }
    if (d.eventoToggle !== undefined) alternarEvento();
    if (d.ir) location.hash = d.ir;
    if (d.irSec) document.getElementById(d.irSec).scrollIntoView();
    if (d.abre) abrir(d.abre, t);
    if (d.cierra !== undefined) cerrarTodo();
    if (d.cierraEste !== undefined) t.closest('.flotante').hidden = true;
    if (d.pon) poner(...d.pon.split(':'));
    if (d.pon?.startsWith('exp:')) app.classList.remove('sin-exp');
    if (d.panelIr) ponerPanel(d.panelIr);
    if (d.clase) body.classList.toggle(d.clase);
    if (d.claseApp) app.classList.toggle(d.claseApp);
    if (d.dividir !== undefined) dividir(d.dividir || location.hash.slice(1) || 'manuscrito');
    if (d.cerrarPane !== undefined) parent.postMessage({ cerrar: true }, '*');
    if (d.plegar !== undefined) plegarTodo();
  }
  actualizarPlegar();
});

// Bordes arrastrables: explorador, panel derecho y grupos divididos.
const limitar = (w) => Math.max(160, Math.min(560, w));
document.addEventListener('pointerdown', (e) => {
  const borde = e.target.closest('.rz, .divisor');
  if (!borde) return;
  e.preventDefault();
  const x0 = e.clientX;
  let mover;
  if (borde.classList.contains('divisor')) {
    const a = borde.previousElementSibling;
    const b = borde.nextElementSibling;
    const wa = a.offsetWidth;
    const wb = b.offsetWidth;
    mover = (m) => {
      const dx = Math.max(220 - wa, Math.min(wb - 220, m.clientX - x0));
      a.style.flexGrow = wa + dx;
      b.style.flexGrow = wb - dx;
    };
  } else if (borde.dataset.rz === 'exp') {
    const w0 = $('.explorador').offsetWidth;
    mover = (m) => app.style.setProperty('--exp-w', limitar(w0 + m.clientX - x0) + 'px');
  } else {
    const w0 = $('.panel').offsetWidth;
    mover = (m) => {
      app.dataset.panelW = limitar(w0 - (m.clientX - x0)) + 'px';
      app.style.setProperty('--panel-w', app.dataset.panelW);
    };
  }
  body.classList.add('arrastrando');
  document.addEventListener('pointermove', mover);
  document.addEventListener('pointerup', () => {
    document.removeEventListener('pointermove', mover);
    body.classList.remove('arrastrando');
  }, { once: true });
});

// Clic derecho en el texto: menú contextual (insertar, enlazar ficha, imagen, pegar).
// (En una carpeta de Worldbuilding, el clic derecho lo maneja wb2.js.)
document.addEventListener('contextmenu', (e) => {
  if (!e.target.closest('#s-manuscrito .editor')) return;
  e.preventDefault();
  const menu = $('#pop-contextual');
  $$('.pop, .overlay').forEach((x) => (x.hidden = true));
  menu.hidden = false;
  menu.style.left = Math.min(e.clientX, innerWidth - menu.offsetWidth - 10) + 'px';
  menu.style.top = Math.min(e.clientY, innerHeight - menu.offsetHeight - 10) + 'px';
});

// Notas: al pasar el mouse, la franja "Qué hace"; con N, todas a la vez.
document.addEventListener('mouseover', (e) => {
  const t = e.target.closest('[data-nota]');
  $('#nota').textContent = t ? 'Qué hace: ' + t.dataset.nota : '';
});

const ETIQUETAS = ['etiquetas', 'texto', 'fuente'];
document.addEventListener('keydown', (e) => {
  const enCampo = e.target.matches('input, textarea, select');
  if (e.key === 'Escape') {
    cerrarTodo();
    body.classList.remove('concentracion');
  } else if (e.key === 'F11') {
    e.preventDefault();
    body.classList.toggle('concentracion');
  } else if (e.ctrlKey && e.key.toLowerCase() === 'p') {
    e.preventDefault();
    abrir('ov-paleta', body);
  } else if (e.ctrlKey && e.key.toLowerCase() === 'o') {
    e.preventDefault();
    abrir('ov-abrir', body);
  } else if (e.ctrlKey && e.key.toLowerCase() === 'e') {
    e.preventDefault();
    poner('etiquetas', ETIQUETAS[(ETIQUETAS.indexOf(body.dataset.etiquetas) + 1) % 3]);
  } else if (!enCampo && !e.ctrlKey && e.key.toLowerCase() === 'n') {
    body.classList.toggle('notas');
  }
});

// Ventanas flotantes: se arrastran por la barra; la que tocas pasa al frente.
$$('.flotante').forEach((v) => v.addEventListener('pointerdown', () => (v.style.zIndex = ++z)));
$$('.flotante .barra').forEach((barra) => {
  barra.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const v = barra.parentElement;
    const dx = e.clientX - v.offsetLeft;
    const dy = e.clientY - v.offsetTop;
    const mover = (m) => {
      v.style.left = m.clientX - dx + 'px';
      v.style.top = m.clientY - dy + 'px';
    };
    document.addEventListener('pointermove', mover);
    document.addEventListener('pointerup', () => document.removeEventListener('pointermove', mover), { once: true });
  });
});

// Cuadrículas de días del calendario inventado (semana de 6 días).
const SEMANA = ['Día1', 'Día2', 'Día3', 'Día4', 'Día5', 'Día6'];
$$('[data-dias]').forEach((el) => {
  const lista = (k) => (el.dataset[k] || '').split(',').filter(Boolean).map(Number);
  const marcas = lista('marcas');
  const anuales = lista('anuales');
  const [ei, ef] = lista('estacion');
  const contenido = el.dataset.contenido ? JSON.parse(el.dataset.contenido) : {};
  let html = SEMANA.map((s) => `<span class="cab">${s}</span>`).join('');
  for (let i = 1; i <= Number(el.dataset.dias); i++) {
    const cls = [marcas.includes(i) && 'm', anuales.includes(i) && 'an', i >= ei && i <= ef && 'est', Number(el.dataset.hoy) === i && 'hoy', Number(el.dataset.inicio) === i && 'ini'];
    const chips = (contenido[i] || '').split('|').filter(Boolean).map((c) => `<span class="chip">${c}</span>`);
    html += `<span class="${cls.filter(Boolean).join(' ')}">${i}${chips.join('')}</span>`;
  }
  el.innerHTML = html;
});

// Horas por día: una casilla por día del mes; en negrita los que difieren de las horas del proyecto.
function armarHoras(el, dias, horas, distintos = {}) {
  let html = '';
  for (let i = 1; i <= dias; i++) {
    html += `<label class="${distintos[i] ? 'distinto' : ''}">${i}<input value="${distintos[i] || horas}"></label>`;
  }
  el.innerHTML = html;
}
$$('[data-horas-dias]').forEach((el) => {
  const distintos = Object.fromEntries((el.dataset.distintos || '').split(',').filter(Boolean).map((par) => par.split(':')));
  armarHoras(el, Number(el.dataset.horasDias), el.dataset.horas, distintos);
});

// Horas por día variables: elegir mes → editar → Aplicar lo pasa a la lista de modificados (en orden del calendario).
const MESES = ['Mes1', 'Mes2', 'Mes3', 'Mes4', 'Mes5', 'Mes6', 'Mes7', 'Mes8', 'Mes9', 'Mes10'];
const hvElegir = $('.hv-elegir');
const hvEdicion = $('.hv-edicion');
hvElegir.addEventListener('change', () => {
  hvEdicion.hidden = hvElegir.value === '';
  if (hvEdicion.hidden) return;
  $('.hv-nombre').textContent = MESES[hvElegir.value];
  $('.hv-todo').value = '';
  armarHoras($('.hv-dias'), 30, 20);
});
$('.hv-todo').addEventListener('input', (e) => {
  if (e.target.value) armarHoras($('.hv-dias'), 30, e.target.value, Object.fromEntries([...Array(30)].map((_, i) => [i + 1, e.target.value])));
});
$('.hv-dias').addEventListener('input', (e) => e.target.parentElement.classList.toggle('distinto', e.target.value !== '20'));
function cerrarEdicionHoras() {
  hvEdicion.hidden = true;
  hvElegir.value = '';
}
function aplicarHoras() {
  const idx = Number(hvElegir.value);
  const distintos = $$('.hv-dias label.distinto').length;
  const nuevo = document.createElement('details');
  nuevo.className = 'ed-item hv-mes';
  nuevo.dataset.mes = idx;
  nuevo.innerHTML = `<summary><b>${MESES[idx]}</b> <span class="gris">· ${distintos} días distintos</span></summary>`;
  const grilla = $('.hv-dias').cloneNode(true);
  grilla.classList.remove('hv-dias');
  nuevo.append(grilla);
  const despues = $$('.hv-mes').find((m) => Number(m.dataset.mes) > idx);
  $('.hv-modificados').insertBefore(nuevo, despues || null);
  hvElegir.querySelector(`option[value="${idx}"]`).remove();
  cerrarEdicionHoras();
}

// Tira de años: solo los años con etiquetas; si no caben, el primero y el último se cambian por ‹ ›.
const tira = $('.tira-anios');
const ANIOS = tira.dataset.anios.split(',');
let tiraInicio = null;
function armarTira() {
  if (!tira.offsetParent) return;
  const ancho = tira.clientWidth;
  const ANIO = 46 + 3;
  const FLECHA = 26 + 3;
  const activo = ANIOS.indexOf(tira.dataset.activo);
  const boton = (a) => `<button class="anio${a === tira.dataset.activo ? ' activo' : ''}" data-anio="${a}">${a}</button>`;
  if (ANIOS.length * ANIO <= ancho) {
    tira.innerHTML = ANIOS.map(boton).join('');
    return;
  }
  const caben = Math.max(1, Math.floor((ancho - 2 * FLECHA) / ANIO));
  if (tiraInicio === null) tiraInicio = Math.max(0, activo - Math.floor(caben / 2));
  tiraInicio = Math.max(0, Math.min(tiraInicio, ANIOS.length - caben));
  const visibles = ANIOS.slice(tiraInicio, tiraInicio + caben);
  tira.innerHTML = `<button class="flecha" data-tira="-1" ${tiraInicio === 0 ? 'disabled' : ''}>‹</button>${visibles.map(boton).join('')}<button class="flecha" data-tira="1" ${tiraInicio + caben >= ANIOS.length ? 'disabled' : ''}>›</button>`;
}
tira.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tira) tiraInicio += Number(b.dataset.tira);
  if (b.dataset.anio) tira.dataset.activo = b.dataset.anio;
  armarTira();
});
new ResizeObserver(armarTira).observe(tira);

// Clic en un día de la vista del mes: vista previa de ese día.
document.addEventListener('click', (e) => {
  const dia = e.target.closest('.cal-mes .dias > span:not(.cab)');
  if (!dia || e.target.closest('.chip[data-abre]')) return;
  $('#fl-dia .fl-titulo').textContent = `Día · ${dia.firstChild.textContent} de Mes3, 512`;
  abrir('fl-dia', dia);
});

// «Ir a esa fecha»: la vista va a la última fecha sin cambiar el zoom (en la maqueta, la marca parpadea).
function irUltimaFecha() {
  const zoom = body.dataset.calvista;
  const destino = zoom === 'anio' ? $('.cal-anio .dias .hoy') : zoom === 'mes' ? $('.cal-mes .dias .hoy') : $('.cal-dia .horas');
  tira.dataset.activo = '512';
  armarTira();
  destino.scrollIntoView({ block: 'center' });
  destino.classList.remove('destello');
  void destino.offsetWidth;
  destino.classList.add('destello');
}

// Línea de tiempo: lienzo libre (arrastrar para moverse, rueda para zoom) con las rutas como ramas de Git.
// Datos inventados; el diseño definitivo es P(b) y la etapa 4. Calendario: 10 meses de 30 días, 20 horas.
const D = (a, m, d, h = 0) => a * 300 + (m - 1) * 30 + (d - 1) + h / 20;
const dos = (n) => String(n).padStart(2, '0');
function fecha(d) {
  const dia = Math.floor(d);
  const a = Math.floor(dia / 300);
  const m = Math.floor((dia - a * 300) / 30);
  return `${a}-${dos(m + 1)}-${dos(dia - a * 300 - m * 30 + 1)}`;
}
const INICIO = D(512, 1, 2);
const ULTIMA = D(512, 3, 12);
const RUTAS = [
  { id: 'p', nombre: 'Principal' },
  { id: 'r3', nombre: 'Ruta3', de: 'p', desde: D(512, 2, 8), une: 'p', hasta: D(512, 2, 24) },
  { id: 'orm', nombre: 'Ruta1', de: 'p', desde: D(512, 3, 10), une: 'p', hasta: D(512, 4, 20) },
  { id: 'sela', nombre: 'Ruta2', de: 'orm', desde: D(512, 3, 20) },
];
const RUTA = Object.fromEntries(RUTAS.map((r) => [r.id, r]));
// Nivel: la Principal es 1; las que nacen de una ruta de nivel N son N+1.
const nivel = (r) => (r.de ? nivel(RUTA[r.de]) + 1 : 1);
const TRAZOS = { continua: '', guiones: '9 5', puntos: '2 4', 'guion-punto': '9 4 2 4', largos: '16 6' };
const NOMBRE_TRAZO = { continua: 'Continua', guiones: 'Guiones', puntos: 'Puntos', 'guion-punto': 'Guion y punto', largos: 'Guiones largos' };
const ANUALES = ['cumple', 'fiesta', 'estelar'];
// t: ms (marca del manuscrito) · ficha (ficha con fecha) · cumple · fiesta · estelar.
// r: su ruta; '*' = todas las rutas que existen ese día; una lista = solo esas. orden: orden de escritura.
const TL = [
  { t: 'ficha', d: D(489, 2, 3), r: 'p', titulo: 'Nace Personaje1', de: 'Ficha · Personaje1', ir: 'wb2/personajes.protagonistas.personaje1' },
  { t: 'ficha', d: D(490, 2, 30), r: 'p', titulo: '⚠ Nace Personaje4', txt: '490-02-31', de: 'Ficha · Personaje4', obsoleta: true, ir: 'calendario' },
  { t: 'ms', d: D(511, 10, 20), r: 'p', titulo: 'Evento1', de: 'Capítulo 2 · recuerdo', orden: 3 },
  { t: 'fiesta', d: D(512, 1, 1), r: '*', titulo: 'Festividad1', de: 'Calendario · festividad', ir: 'calendario' },
  { t: 'ms', d: D(512, 1, 2), r: 'p', titulo: 'Evento2', de: 'Capítulo 1', orden: 1 },
  { t: 'ms', d: D(512, 1, 15), r: 'p', titulo: 'Evento3', de: 'Capítulo 1', orden: 2 },
  { t: 'cumple', d: D(512, 2, 3), r: 'p', titulo: 'Cumpleaños de Personaje1 (23)', de: 'Ficha · Personaje1', ir: 'wb2/personajes.protagonistas.personaje1' },
  { t: 'ms', d: D(512, 2, 8), r: 'p', titulo: 'Evento5', de: 'Capítulo 2', orden: 4 },
  { t: 'ms', d: D(512, 2, 16), r: 'r3', titulo: 'Evento16', de: 'Capítulo 11', orden: 14 },
  { t: 'ms', d: D(512, 2, 24), r: 'p', titulo: 'Evento17', de: 'Capítulo 12', orden: 15 },
  { t: 'ms', d: D(512, 3, 10), fin: D(512, 3, 12), r: 'p', titulo: 'Evento6', de: 'Capítulo 3', orden: 5 },
  { t: 'ms', d: D(512, 3, 12, 9), r: 'p', titulo: 'Evento7', de: 'Capítulo 4', orden: 6 },
  { t: 'ms', d: D(512, 3, 12, 14), r: 'p', titulo: 'Evento8', de: 'Capítulo 4', orden: 7 },
  { t: 'ms', d: D(512, 3, 14), r: 'orm', titulo: 'Evento9', de: 'Capítulo 5', orden: 8 },
  { t: 'fiesta', d: D(512, 3, 15), r: '*', titulo: 'Festividad4', de: 'Calendario · festividad', ir: 'calendario' },
  { t: 'ms', d: D(512, 3, 20), r: 'orm', titulo: 'Evento10', de: 'Capítulo 6', orden: 9 },
  { t: 'ficha', d: D(512, 3, 24), r: ['orm', 'sela'], titulo: 'Evento11', de: 'Ficha · evento', ir: 'wb2/eventos' },
  { t: 'ms', d: D(512, 3, 28), r: 'orm', titulo: 'Evento12', de: 'Capítulo 7', orden: 10 },
  { t: 'ms', d: D(512, 4, 2), r: 'sela', titulo: 'Evento13', de: 'Capítulo 8', orden: 11 },
  { t: 'estelar', d: D(512, 4, 5), r: '*', titulo: 'Estelar1', de: 'Calendario · estelar', ir: 'calendario' },
  { t: 'ms', d: D(512, 4, 20), r: 'p', titulo: 'Evento14', de: 'Capítulo 9', orden: 12 },
  { t: 'ms', d: D(512, 4, 26), r: 'sela', titulo: 'Evento15', de: 'Capítulo 10', orden: 13 },
];
const QUE = { ms: 'Marca del manuscrito', ficha: 'Ficha con fecha', cumple: 'Cumpleaños: sale de la fecha de nacimiento de la ficha', fiesta: 'Evento anual · festividad', estelar: 'Evento anual · estelar' };
const tl = { modo: 'horizontal', escala: 0, panX: 0, panY: 0, centrar: true, ocultas: new Set(), tipos: new Set(['ms', 'ficha', ...ANUALES]), foco: 'p', otras: 'mostrar', muerto: true, lados: 'ambos', tarjeta: 'completa', ordenEscritura: false };
// Líneas: cada nivel tiene una por defecto y cada ruta puede tener una propia (lineaRuta) que la pisa.
tl.lineaNivel = { 1: { trazo: 'continua', ancho: 3 }, 2: { trazo: 'guiones', ancho: 2 }, 3: { trazo: 'puntos', ancho: 2 } };
tl.lineaRuta = {};
tl.nivelesOcultos = new Set();
tl.orden = null; // null = acomodadas solas; si el usuario mueve una, la lista de arriba abajo
const lineaNivel = (n) => tl.lineaNivel[n] || { trazo: 'guion-punto', ancho: 1.5 };
const lineaDe = (r) => tl.lineaRuta[r.id] || lineaNivel(nivel(r));
const rutaVisible = (r) => !tl.ocultas.has(r.id) && !tl.nivelesOcultos.has(nivel(r));

// Orden automático de arriba abajo: la Principal y cada ruta, por orden de nacimiento, pegada a su madre
// del lado que tenga menos líneas (si empatan, abajo); las que ya estaban se corren.
function ordenAuto() {
  const lista = ['p'];
  for (const r of RUTAS.filter((x) => x.de).sort((a, b) => a.desde - b.desde)) {
    const m = lista.indexOf(r.de);
    lista.splice(m < lista.length - 1 - m ? m : m + 1, 0, r.id);
  }
  return lista;
}
const orden = () => tl.orden || ordenAuto();
const lienzo = $('.tl-lienzo');
const PAD = 12;
const UMBRAL = 90;
const HUECO = 44;
const REGLA = 48;
let cortes = [];

// Tiempo muerto: los tramos largos sin nada se achican a un hueco de ancho fijo.
function armarCortes() {
  const dias = [...new Set(TL.flatMap((i) => [Math.floor(i.d), Math.floor(i.fin ?? i.d)]))].sort((a, b) => a - b);
  cortes = [];
  if (!tl.muerto) return;
  for (let k = 1; k < dias.length; k++) {
    const desde = dias[k - 1] + PAD;
    const hasta = dias[k] - PAD;
    if (hasta - desde > UMBRAL) cortes.push({ desde, hasta });
  }
}

function X(d) {
  let x = d * tl.escala;
  for (const c of cortes) {
    if (d <= c.desde) break;
    const dentro = Math.min(d, c.hasta) - c.desde;
    x += (HUECO * dentro) / (c.hasta - c.desde) - dentro * tl.escala;
  }
  return x + tl.panX;
}

function diaEn(px) {
  let a = D(400, 1, 1);
  let b = D(600, 1, 1);
  for (let k = 0; k < 60; k++) {
    const m = (a + b) / 2;
    if (X(m) < px) a = m;
    else b = m;
  }
  return a;
}

// Modo: horizontal (el tiempo hacia la derecha, regla arriba) o vertical (cascada hacia abajo, regla a la
// derecha junto al menú). panX es siempre el desplazamiento en el tiempo y panY, entre rutas.
const vertical = () => tl.modo === 'vertical';
const RV = 96; // ancho de la regla en vertical
const largo = () => (vertical() ? lienzo.clientHeight : lienzo.clientWidth);

function centrarEn(d, px = largo() / 2) {
  tl.panX = 0;
  tl.panX = px - X(d);
}

function encuadrar(d0, d1) {
  const dentro = cortes.filter((c) => c.desde >= d0 && c.hasta <= d1);
  const dias = d1 - d0 - dentro.reduce((s, c) => s + c.hasta - c.desde, 0);
  tl.escala = (largo() - 120 - dentro.length * HUECO) / dias;
  centrarEn(d0, 60);
}

// «Ir a la última fecha»: la lleva al centro en el tiempo y, entre rutas, a la altura de la ruta de esa marca.
function irUltimaTL() {
  centrarEn(ULTIMA);
  const marca = TL.filter((i) => i.t === 'ms' && Math.floor(i.d) === ULTIMA).sort((a, b) => b.orden - a.orden)[0];
  const c = tl.ys.find((x) => x.id === marca?.r);
  const medio = vertical() ? (lienzo.clientWidth - RV) / 2 : (REGLA + lienzo.clientHeight) / 2;
  if (c) tl.panY += medio - c.y;
  dibujarTL();
}

// Presets de zoom en días (semana de 6 días). En la app solo aparecen los que sirven según cuánto abarca
// el proyecto; en el ejemplo (23 años) aparecen todos.
const ZOOM = { '10a': 3000, '8a': 2400, '6a': 1800, '4a': 1200, '2a': 600, '1a': 300, medio: 150, mes: 30, semana: 6, dia: 1, horas: 0.3 };
function zoomTL(z) {
  if (z === 'todo') {
    encuadrar(Math.min(...TL.map((i) => i.d)) - 5, Math.max(...TL.map((i) => i.fin ?? i.d)) + 5);
    tl.centrar = true;
  } else {
    const centro = diaEn(largo() / 2);
    tl.escala = (largo() - 80) / ZOOM[z];
    centrarEn(centro);
  }
  $$('[data-tl-zoom]').forEach((b) => b.classList.toggle('activo', b.dataset.tlZoom === z));
  dibujarTL();
}

// Recorrido de una ruta: lo de su ruta madre hasta separarse, lo suyo y, si se une, lo de después.
function camino(id) {
  const r = RUTA[id];
  if (!r.de) return [{ r: id, desde: -Infinity, hasta: Infinity }];
  const recortar = (tramos, a, b) => tramos.map((t) => ({ ...t, desde: Math.max(t.desde, a), hasta: Math.min(t.hasta, b) })).filter((t) => t.desde <= t.hasta);
  const propio = { r: id, desde: r.desde, hasta: r.une ? r.hasta : Infinity };
  return [...recortar(camino(r.de), -Infinity, r.desde), propio, ...(r.une ? recortar(camino(r.une), r.hasta, Infinity) : [])];
}
const existe = (r, d) => !r.de || (d >= r.desde && (!r.une || d <= r.hasta));
// Lo que se dibuja de cada ruta: el recorrido entero de cada ruta visible. De una ruta oculta queda solo
// el tramo que lleva a una visible (hasta donde se separa); el resto se oculta.
function tramosVisibles() {
  const vis = Object.fromEntries(RUTAS.map((r) => [r.id, []]));
  for (const r of RUTAS) if (rutaVisible(r)) for (const t of camino(r.id)) vis[t.r].push([t.desde, t.hasta]);
  for (const id in vis) {
    const unidos = [];
    for (const [a, b] of vis[id].sort((p, q) => p[0] - q[0])) {
      const u = unidos.at(-1);
      if (u && a <= u[1]) u[1] = Math.max(u[1], b);
      else unidos.push([a, b]);
    }
    vis[id] = unidos;
  }
  return vis;
}
function rutasDe(i, vis) {
  const ids = i.r === '*' ? RUTAS.filter((r) => existe(r, i.d)).map((r) => r.id) : [].concat(i.r);
  return orden().filter((id) => ids.includes(id) && vis[id].some(([a, b]) => i.d >= a && i.d <= b));
}

const cuando = (i) => `${i.txt ?? fecha(i.d)}${i.fin ? ' → ' + fecha(i.fin) : ''}${i.d % 1 ? ' · ' + Math.round((i.d % 1) * 20) + ':00' : ''}`;
const sub = (i) => `${cuando(i)} · ${i.de}`;
const ancho = (i) => Math.round(Math.max(i.titulo.length * 6.6, tl.tarjeta === 'completa' ? sub(i).length * 5.4 : 0) + 16);

function nodo(i, x, y, datos, tenue) {
  const forma = i.varias || ANUALES.includes(i.t)
    ? `<rect x="${x - 4.5}" y="${y - 4.5}" width="9" height="9" transform="rotate(45 ${x} ${y})"`
    : `<circle cx="${x}" cy="${y}" r="5"`;
  const relleno = i.t === 'ms' || i.varias ? '#000' : '#fff';
  return `<g class="tl-nodo${tenue}" ${datos}>${forma} fill="${relleno}" stroke="#000" stroke-width="1.5"/></g>`;
}

// Todo se calcula en (t, c): t a lo largo del tiempo y c a lo ancho, entre rutas. En horizontal t es la x;
// en vertical (cascada hacia abajo) t es la y y las rutas se abren hacia los lados. Los textos no se giran.
function dibujarTL() {
  const W = lienzo.clientWidth;
  const H = lienzo.clientHeight;
  if (!W) return;
  const V = vertical();
  const L = V ? H : W;
  const C0 = V ? 0 : REGLA;
  const C1 = V ? W - RV : H;
  const xy = (t, c) => (V ? [c, t] : [t, c]);
  const P = (t, c) => xy(t, c).join(',');
  const recta = (t1, c1, t2, c2, extra) => {
    const [x1, y1] = xy(t1, c1);
    const [x2, y2] = xy(t2, c2);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
  };
  const caja = (t1, t2, c1, c2, extra) => {
    const [x, y] = xy(Math.min(t1, t2), Math.min(c1, c2));
    const [w, h] = xy(Math.abs(t2 - t1), Math.abs(c2 - c1));
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
  };
  if (!tl.escala) {
    armarCortes();
    encuadrar(D(511, 10, 14), D(512, 4, 30));
  }
  const vis = tramosVisibles();
  const rutas = orden().map((id) => RUTA[id]).filter((r) => vis[r.id].length);
  const tramos = camino(tl.foco);
  const enFoco = (id, d) => tramos.some((t) => t.r === id && d >= t.desde && d <= t.hasta);
  // x: posición del evento en el eje del tiempo (en vertical, la altura).
  const items = TL.map((i, n) => ({ ...i, n, rs: rutasDe(i, vis), x: X(i.d), varias: i.r === '*' || Array.isArray(i.r) }))
    .filter((i) => tl.tipos.has(i.t) && i.rs.length)
    .map((i) => ({ ...i, foco: tl.otras === 'mostrar' || i.rs.some((id) => enFoco(id, i.d)) }))
    .filter((i) => i.foco || tl.otras !== 'ocultar');

  // Tarjetas: por ruta, en niveles a cada lado del eje (arriba/abajo o izquierda/derecha). El manuscrito va
  // primero, así queda más cerca; si dos chocan (p. ej. el mismo día), la segunda pasa al nivel siguiente.
  const alto = tl.tarjeta === 'titulo' ? 20 : 32;
  const PASO = alto + 8;
  const TALLO = 20;
  const carril = Object.fromEntries(rutas.map((r) => [r.id, { arriba: [], abajo: [], pref: -1, ancho: { '-1': 0, 1: 0 } }]));
  const conTarjeta = tl.tarjeta === 'puntos' ? [] : [...items].sort((a, b) => (a.t !== 'ms') - (b.t !== 'ms') || a.d - b.d);
  // Vertical (cascada): una sola columna de tarjetas a cada lado; si una choca, baja al primer hueco libre
  // del lado donde menos baje, y un codo la une a su evento. Así las rutas no se separan de más.
  const hueco = (ocupado, arriba) => {
    for (let k = 0; k < ocupado.length; k++) {
      const [p, q] = ocupado[k];
      if (arriba < q + 4 && arriba + alto > p - 4) {
        arriba = q + 4;
        k = -1;
      }
    }
    return arriba;
  };
  for (const i of conTarjeta) {
    const c = carril[i.rs[0]];
    const lados = i.varias ? [-1] : tl.lados === 'separados' ? [i.t === 'ms' ? -1 : 1] : [c.pref, -c.pref];
    i.w = ancho(i);
    if (V) {
      const mejor = lados.map((lado) => ({ lado, arriba: hueco(lado < 0 ? c.arriba : c.abajo, i.x - alto / 2) })).reduce((m, o) => (o.arriba < m.arriba ? o : m));
      (mejor.lado < 0 ? c.arriba : c.abajo).push([mejor.arriba, mejor.arriba + alto]);
      c.ancho[mejor.lado] = Math.max(c.ancho[mejor.lado], i.w);
      Object.assign(i, { lado: mejor.lado, nivel: 0, arriba: mejor.arriba });
    }
    const a = i.x - i.w / 2 - 4;
    const b = i.x + i.w / 2 + 4;
    for (let n = i.t === 'ms' ? 0 : 1; i.lado === undefined; n++) {
      for (const lado of lados) {
        const fila = ((lado < 0 ? c.arriba : c.abajo)[n] ||= []);
        if (fila.every(([p, q]) => b < p || a > q)) {
          fila.push([a, b]);
          Object.assign(i, { nivel: n, lado });
          break;
        }
      }
    }
    if (!i.varias) c.pref = -i.lado;
  }
  // Cuánto ocupa cada lado de una línea: en horizontal, sus niveles de tarjetas; en vertical, la más ancha.
  const tamLado = (c, lado) => {
    if (V) return c.ancho[lado] ? TALLO + c.ancho[lado] + 8 : 26;
    const filas = lado < 0 ? c.arriba : c.abajo;
    return filas.length ? TALLO + filas.length * PASO : 26;
  };
  // Líneas en el orden de orden(): de arriba abajo, o de izquierda a derecha. Al abrir (y con «Todo»), la
  // Principal queda al medio; después se mueve libremente arrastrando.
  let y = 0;
  for (const r of rutas) {
    const c = carril[r.id];
    y += tamLado(c, -1);
    c.y = y;
    y += tamLado(c, 1) + 14;
  }
  // panY es dónde queda la Principal en pantalla: así no se corre al ocultar, mover o cambiar el diseño de
  // las demás. Todas descienden de ella, así que si hay algo visible, su tramo también lo está.
  const ref = rutas.length ? (carril.p ?? carril[rutas[0].id]).y : 0;
  tl.yMin = rutas.length ? carril[rutas[0].id].y - ref : 0;
  tl.yMax = rutas.length ? carril[rutas.at(-1).id].y - ref : 0;
  if (tl.centrar && rutas.length) {
    tl.panY = (C0 + C1) / 2;
    tl.centrar = false;
  }
  for (const r of rutas) carril[r.id].y += tl.panY - ref;
  tl.ys = rutas.map((r) => ({ id: r.id, y: carril[r.id].y }));

  const fondo = [];
  const lineas = [];
  const sobre = [];
  const rotulos = [];
  const frente = [];
  const regla = [];
  const ti = X(INICIO);
  if (ti > 0) fondo.push(caja(0, Math.min(ti, L), C0, C1, 'fill="#f4f4f4"'));

  // Regla: meses, días u horas según el zoom; los cortes se ven como ≈. Arriba en horizontal; en vertical,
  // a la derecha, junto al menú.
  const d0 = diaEn(0);
  const d1 = diaEn(L);
  const enCorte = (d) => cortes.some((c) => d > c.desde && d < c.hasta);
  const mesW = 30 * tl.escala;
  const RX = W - RV; // borde interior de la regla vertical
  let primera = true;
  for (let m = Math.floor(d0 / 30) * 30; m <= d1; m += 30) {
    if (enCorte(m)) {
      primera = true;
      continue;
    }
    const t = X(m);
    const a = Math.floor(m / 300);
    const mi = Math.round((m - a * 300) / 30);
    if (mesW > 8) fondo.push(recta(t, C0, t, C1, `stroke="${mi ? '#eee' : '#ccc'}"`));
    regla.push(V ? `<line x1="${RX}" y1="${t}" x2="${RX + (mi ? 10 : 24)}" y2="${t}" stroke="#000"/>` : `<line x1="${t}" y1="${mi ? 20 : 2}" x2="${t}" y2="28" stroke="#000"/>`);
    const nombre = tl.escala >= 300 ? '' : mesW > (V ? 30 : 80) ? MESES[mi] : !V && mesW > 34 ? MESES[mi].slice(0, 3) : '';
    if (nombre || (!mi && 300 * tl.escala > (V ? 16 : 30))) {
      const texto = `${nombre}${!mi || primera ? ' ' + a : ''}`;
      const peso = mi ? '' : ' font-weight="700"';
      if (V) regla.push(`<text x="${RX + 6}" y="${primera ? Math.min(Math.max(t + 13, 13), X(m + 30) - 4) : t + 13}" font-size="11"${peso}>${texto}</text>`);
      else regla.push(`<text x="${primera ? Math.min(Math.max(t + 4, 4), X(m + 30) - 70) : t + 4}" y="13" font-size="11"${peso}>${texto}</text>`);
    }
    primera = false;
  }
  if (tl.escala >= 5 && tl.escala < 300) {
    for (let d = Math.floor(d0); d <= d1; d++) {
      if (enCorte(d)) continue;
      const t = X(d);
      regla.push(V ? `<line x1="${W - 5}" y1="${t}" x2="${W}" y2="${t}" stroke="#000"/>` : `<line x1="${t}" y1="25" x2="${t}" y2="28" stroke="#000"/>`);
      if (tl.escala >= (V ? 14 : 18)) regla.push(V ? `<text x="${W - 8}" y="${t + tl.escala / 2 + 3}" font-size="9" text-anchor="end">${(d % 30) + 1}</text>` : `<text x="${t + tl.escala / 2}" y="24" font-size="9" text-anchor="middle">${(d % 30) + 1}</text>`);
    }
  }
  if (tl.escala >= 300) {
    for (let h = Math.floor(d0 * 20); h <= d1 * 20; h++) {
      const t = X(h / 20);
      regla.push(V ? `<line x1="${h % 20 ? W - 5 : RX}" y1="${t}" x2="${W}" y2="${t}" stroke="#000"/>` : `<line x1="${t}" y1="${h % 20 ? 25 : 2}" x2="${t}" y2="28" stroke="#000"/>`);
      if (tl.escala / 20 >= (V ? 12 : 18) || h % 5 === 0) regla.push(V ? `<text x="${W - 8}" y="${t + 3}" font-size="9" text-anchor="end">${h % 20}h</text>` : `<text x="${t + 2}" y="24" font-size="9">${h % 20}h</text>`);
      if (h % 20 === 0) regla.push(V ? `<text x="${RX + 6}" y="${t + 13}" font-size="11" font-weight="700">${fecha(h / 20)}</text>` : `<text x="${t + 4}" y="13" font-size="11" font-weight="700">${fecha(h / 20)}</text>`);
    }
  }
  for (const c of cortes) {
    const a = X(c.desde);
    if (a > L || a + HUECO < 0) continue;
    const anios = Math.round((c.hasta - c.desde) / 300);
    sobre.push(caja(a, a + HUECO, C0, C1, `fill="url(#tl-rayas)" opacity=".9" data-nota="Tiempo muerto oculto: de ${fecha(c.desde)} a ${fecha(c.hasta)} no pasa nada (${anios ? anios + ' años' : 'meses'})"`));
    regla.push(V ? `<text x="${RX + RV / 2}" y="${a + HUECO / 2 + 6}" text-anchor="middle" font-size="18">≈</text>` : `<text x="${a + HUECO / 2}" y="20" text-anchor="middle" font-size="18">≈</text>`);
  }
  const especial = (d, texto, trazo, nota) => {
    const t = X(d);
    if (t < -150 || t > L) return;
    fondo.push(recta(t, C0, t, C1, `stroke="#000" stroke-dasharray="${trazo}"`));
    if (V) rotulos.push(`<g data-nota="${nota}"><text x="${RX - 4}" y="${t - 4}" font-size="10" text-anchor="end" class="halo">${texto}</text></g>`);
    else regla.push(`<g data-nota="${nota}"><line x1="${t}" y1="28" x2="${t}" y2="${REGLA}" stroke="#000"/><text x="${t + 4}" y="42" font-size="10" class="halo">${texto}</text></g>`);
  };
  especial(INICIO, 'inicio de la historia · día 0', '', 'Inicio de la historia (día 0): lo de antes es pasado (sombreado); lo de después, futuro');
  especial(ULTIMA, 'última fecha', '5 4', 'Última fecha insertada en el manuscrito');

  // Rutas: la hija sale curvándose de su madre y, si se une, vuelve curvándose, como ramas de Git.
  // Cada ruta se dibuja por tramos: los que deja ver tramosVisibles().
  const dias = (id) => TL.filter((i) => [].concat(i.r).includes(id)).map((i) => i.fin ?? i.d);
  for (const r of rutas) {
    const c = carril[r.id];
    const t0 = r.de ? X(r.desde) : X(Math.min(...TL.map((i) => i.d))) - 40;
    const t1 = r.une ? X(r.hasta) : X(Math.max(...(r.de ? dias(r.id) : TL.map((i) => i.fin ?? i.d)))) + 40;
    const tenue = tl.otras === 'atenuar' && !tramos.some((t) => t.r === r.id) ? ' class="tenue"' : '';
    const linea = lineaDe(r);
    const puntos = (a, b) => recta(a, c.y, b, c.y, 'stroke="#999" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"');
    const rotulo = (x, yy, texto, extra = '') => rotulos.push(`<text x="${x}" y="${yy}" font-size="11" class="halo${tenue ? ' tenue' : ''}"${extra}>${texto}</text>`);
    lineas.push(`<g${tenue}>`);
    vis[r.id].forEach(([a, b], k) => {
      const ta = a <= (r.de ? r.desde : -Infinity) ? t0 : X(a);
      const tb = b === Infinity || (r.une && b >= r.hasta) ? t1 : X(b);
      const madre = r.de && a <= r.desde && carril[r.de];
      const destino = r.une && b >= r.hasta && carril[r.une];
      const curva = madre ? `M${P(ta, madre.y)} C${P(ta + 16, madre.y)} ${P(ta + 10, c.y)} ${P(ta + 26, c.y)}` : `M${P(ta, c.y)}`;
      const fin = destino ? ` L${P(tb - 26, c.y)} C${P(tb - 10, c.y)} ${P(tb - 16, destino.y)} ${P(tb, destino.y)}` : ` L${P(tb, c.y)}`;
      lineas.push(`<path d="${curva}${fin}" stroke="#000" stroke-width="${linea.ancho}" stroke-dasharray="${TRAZOS[linea.trazo]}" fill="none"/>`);
      if (a === -Infinity) lineas.push(puntos(ta - 80, ta));
      if (b === Infinity && !destino) lineas.push(puntos(tb, tb + 80));
      const mover = r.de ? ` class="tl-mover" style="cursor:${V ? 'ew' : 'ns'}-resize" data-tl-mover="${r.id}" data-nota="${r.nombre} (nivel ${nivel(r)}). Arrástrala hacia ${V ? 'los lados' : 'arriba o abajo'} para cambiarla de lugar"` : '';
      const nombre = `<tspan font-weight="700"${mover}>${r.nombre}</tspan>`;
      // Rótulos donde no hay tarjetas: sobre la propia línea, antes de la curva de salida y después de la de llegada.
      if (V) {
        // El nombre va arriba de donde empieza la línea, junto con «se separa»: ahí todavía no hay eventos.
        if (k === 0) rotulo(c.y, Math.max(ta - 6, 14), `${nombre}${madre ? ` · se separa · ${fecha(r.desde)}` : ''}`, ' text-anchor="middle"');
        if (destino) rotulo(c.y, tb + 16, `se une · ${fecha(r.hasta)}`, ' text-anchor="middle"');
        else if (r.de && b === Infinity) rotulo(c.y, tb + 16, 'sigue abierta', ' text-anchor="middle" fill="#555"');
      } else {
        if (k === 0) rotulo(Math.min(Math.max(ta + (madre ? 32 : 4), 8), tb - 40), c.y - 7.5, nombre);
        if (madre) rotulo(ta - 6, c.y + 4, `se separa · ${fecha(r.desde)}`, ' text-anchor="end"');
        if (destino) rotulo(tb + 6, c.y + 4, `se une · ${fecha(r.hasta)}`);
        else if (r.de && b === Infinity) rotulo(tb + 6, c.y - 7.5, 'sigue abierta', ' fill="#555"');
      }
      if (madre) lineas.push(`<path d="${curva}" stroke="transparent" stroke-width="14" fill="none" class="tl-clic" data-tl-ruta="${r.id}" data-nota="Bifurcación: aquí ${r.nombre} se separa de ${RUTA[r.de].nombre}. Clic: la decisión en el texto o la ficha de la ruta"/>`);
    });
    lineas.push('</g>');
  }

  // Eventos: rango como barra; global o de varias rutas como línea que las cruza; tallo, tarjeta y nodo.
  for (const i of items) {
    const ys = i.rs.map((id) => carril[id].y);
    const ye = ys[0];
    const tenue = i.foco ? '' : ' tenue';
    const nota = `${i.titulo} · ${sub(i)}. Clic: vista previa${i.t === 'ms' ? ' · clic derecho: dividir o unir rutas aquí' : ''}`;
    const datos = `data-tl="${i.n}" data-nota="${nota}"`;
    if (i.fin) lineas.push(caja(i.x, X(i.fin), ye - 4, ye + 4, `rx="4" class="${tenue}"`));
    if (ys.length > 1) lineas.push(recta(i.x, ye, i.x, ys.at(-1), `stroke="#000" stroke-width="1.5" stroke-dasharray="4 3" class="${tenue}"`));
    if (i.lado !== undefined) {
      const borde = ye + i.lado * (TALLO + i.nivel * PASO);
      const izq = V ? (i.lado < 0 ? borde - i.w : borde) : i.x - i.w / 2;
      const arriba = V ? i.arriba : i.lado < 0 ? borde - alto : borde;
      lineas.push(V
        ? `<polyline points="${P(i.x, ye)} ${P(i.x, ye + i.lado * 8)} ${P(arriba + alto / 2, borde)}" fill="none" stroke="#000" class="${tenue}"/>`
        : recta(i.x, ye, i.x, borde, `stroke="#000" class="${tenue}"`));
      const clase = `tl-tarjeta k-${ANUALES.includes(i.t) ? 'anual' : i.t}${i.varias ? ' varias' : ''}${i.obsoleta ? ' obsoleta' : ''}${tenue}`;
      const linea2 = tl.tarjeta === 'completa' ? `<text class="t2" x="${izq + 8}" y="${arriba + 26}">${sub(i)}</text>` : '';
      frente.push(`<g class="${clase}" ${datos}><rect x="${izq}" y="${arriba}" width="${i.w}" height="${alto}" rx="3"/><text class="t1" x="${izq + 8}" y="${arriba + 14}">${i.titulo}</text>${linea2}</g>`);
    }
    for (const yy of i.varias ? ys : [ye]) frente.push(nodo(i, ...xy(i.x, yy), datos, tenue));
  }

  const rayas = '<defs><pattern id="tl-rayas" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fff"/><line x1="0" y1="0" x2="0" y2="8" stroke="#ccc" stroke-width="3"/></pattern></defs>';
  const cabecera = V
    ? `<g><rect x="${RX}" width="${RV}" height="${H}" fill="#fff"/>${regla.join('')}<line x1="${RX + 0.5}" y1="0" x2="${RX + 0.5}" y2="${H}" stroke="#000"/></g>`
    : `<g><rect width="${W}" height="${REGLA}" fill="#fff"/>${regla.join('')}<line x1="0" y1="28.5" x2="${W}" y2="28.5" stroke="#ddd"/><line x1="0" y1="${REGLA - 0.5}" x2="${W}" y2="${REGLA - 0.5}" stroke="#000"/></g>`;
  $('svg', lienzo).innerHTML = rayas + fondo.join('') + lineas.join('') + sobre.join('') + rotulos.join('') + frente.join('') + cabecera;
  resaltar(tl.sobre); // redibujar (p. ej. al cambiar de alto el lienzo) no pierde el resaltado
}

function abrirTL(el) {
  if (el.dataset.tlRuta) {
    $('#fl-ruta .barra span').textContent = 'Ruta · ' + RUTA[el.dataset.tlRuta].nombre;
    $('#fl-ruta').hidden = true;
    return abrir('fl-ruta', el);
  }
  const i = TL[el.dataset.tl];
  const fl = $('#fl-tl');
  $('.fl-titulo', fl).textContent = i.titulo.replace('⚠ ', '');
  $('.tl-que', fl).textContent = QUE[i.t] + (i.obsoleta ? ' · ⚠ fecha obsoleta: Mes2 ya no tiene 31 días' : '');
  $('.tl-cuando', fl).textContent = cuando(i);
  $('.tl-rutas', fl).textContent = i.r === '*' ? 'todas las que existen ese día' : [].concat(i.r).map((id) => RUTA[id].nombre).join(', ');
  $('.tl-de', fl).textContent = i.de;
  const ir = $('.tl-ir', fl);
  ir.dataset.ir = i.ir || 'manuscrito';
  ir.textContent = i.t === 'ms' ? 'Ir al párrafo →' : i.ir === 'calendario' ? 'Ver en el calendario →' : 'Abrir ficha →';
  fl.hidden = true;
  abrir('fl-tl', el);
}

let arrastre = null;
lienzo.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const mover = e.target.closest('[data-tl-mover]')?.dataset.tlMover;
  arrastre = { x: e.clientX, y: e.clientY, px: tl.panX, py: tl.panY, movio: false, mover, sobre: e.target.closest('[data-tl],[data-tl-ruta]') };
  lienzo.setPointerCapture(e.pointerId);
});
lienzo.addEventListener('pointermove', (e) => {
  if (!arrastre) return;
  const dx = e.clientX - arrastre.x;
  const dy = e.clientY - arrastre.y;
  if (Math.abs(dx) + Math.abs(dy) > 3) arrastre.movio = true;
  if (!arrastre.movio) return;
  const V = vertical();
  const r = lienzo.getBoundingClientRect();
  if (arrastre.mover) return moverRutaA(arrastre.mover, V ? e.clientX - r.left : e.clientY - r.top);
  tl.panX = arrastre.px + (V ? dy : dx);
  // Entre rutas, libre pero sin perder todo de vista: siempre queda algo de las líneas en pantalla.
  const [cMin, cMax] = V ? [60, r.width - RV - 60] : [REGLA + 60, r.height - 60];
  tl.panY = Math.max(cMin - tl.yMax, Math.min(cMax - tl.yMin, arrastre.py + (V ? dx : dy)));
  dibujarTL();
});
lienzo.addEventListener('pointerup', () => {
  const a = arrastre;
  arrastre = null;
  if (a && !a.movio && a.sobre) abrirTL(a.sobre);
});
lienzo.addEventListener('wheel', (e) => {
  e.preventDefault();
  const r = lienzo.getBoundingClientRect();
  const mx = vertical() ? e.clientY - r.top : e.clientX - r.left;
  const d = diaEn(mx);
  tl.escala = Math.min(8000, Math.max(0.02, tl.escala * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
  centrarEn(d, mx);
  $$('[data-tl-zoom]').forEach((b) => b.classList.remove('activo'));
  dibujarTL();
}, { passive: false });
// Al pasar el mouse por un evento se resalta solo ese (su tarjeta y su nodo). Con el filtro «Orden de
// escritura» (apagado por defecto), también la marca anterior y la siguiente en el orden en que se escribieron.
function resaltar(n) {
  tl.sobre = n;
  const o = TL[n]?.orden;
  $$('[data-tl]', lienzo).forEach((g) => {
    g.classList.toggle('sobre', g.dataset.tl === n);
    g.classList.toggle('vecino', !!(tl.ordenEscritura && o && Math.abs((TL[g.dataset.tl].orden ?? -9) - o) === 1));
  });
}
lienzo.addEventListener('mouseover', (e) => resaltar(e.target.closest('[data-tl]')?.dataset.tl));
lienzo.addEventListener('mouseleave', () => resaltar());

// Acomodar líneas a mano: arrastrando el nombre de una ruta en el lienzo o con ↑ ↓ en el panel.
// La primera vez que se mueve una, el orden automático pasa a ser fijo; «Acomodar solas» lo devuelve.
function ponerOrden(lista) {
  if (lista.join() === orden().join()) return;
  tl.orden = lista;
  dibujarTL();
  panelRutas();
}
function moverRutaA(id, y) {
  const otras = tl.ys.filter((c) => c.id !== id);
  const antes = otras.find((c) => c.y > y)?.id;
  const lista = orden().filter((x) => x !== id);
  lista.splice(antes ? lista.indexOf(antes) : lista.length, 0, id);
  ponerOrden(lista);
}
function moverRuta(id, paso) {
  const vis = tramosVisibles();
  const lista = orden();
  let j = lista.indexOf(id) + paso;
  while (lista[j] && !vis[lista[j]].length) j += paso;
  if (!lista[j]) return;
  [lista[lista.indexOf(id)], lista[j]] = [lista[j], id];
  ponerOrden(lista);
}

// Panel de rutas: niveles (ver u ocultar y su línea por defecto) y cada ruta (ver u ocultar, su línea,
// subir o bajar), en el orden en que se ven de arriba abajo.
const muestra = (l) => `<svg width="28" height="8"><line x1="0" y1="4" x2="28" y2="4" stroke="currentColor" stroke-width="${l.ancho}" stroke-dasharray="${TRAZOS[l.trazo]}"/></svg>`;
function panelRutas() {
  const niveles = [...new Set(RUTAS.map(nivel))].sort((a, b) => a - b);
  $('.tl-niveles').innerHTML = niveles.map((n) => {
    const cuantas = RUTAS.filter((r) => nivel(r) === n).length;
    const que = n === 1 ? 'la Principal' : `${cuantas} ${cuantas === 1 ? 'ruta' : 'rutas'}`;
    return `<div class="tl-fila"><input type="checkbox" data-tl-nivel="${n}"${tl.nivelesOcultos.has(n) ? '' : ' checked'}><button class="tl-muestra" data-tl-linea="nivel:${n}" data-nota="Línea por defecto del nivel ${n}: la usan todas sus rutas que no tengan una propia. Clic para cambiarla">${muestra(lineaNivel(n))}</button><b>Nivel ${n}</b> <span class="gris">${que}</span></div>`;
  }).join('');
  const vis = tramosVisibles();
  $('.tl-rutas-lista').innerHTML = orden().map((id) => {
    const r = RUTA[id];
    const cuando = !r.de ? '' : r.une ? `${fecha(r.desde)} → ${fecha(r.hasta)}` : `desde ${fecha(r.desde)}, abierta`;
    const propia = tl.lineaRuta[id] ? '<span class="gris" title="Línea propia (no sigue la de su nivel)">*</span>' : '';
    const flechas = r.de ? `<span class="sep"></span><button class="tl-flecha" data-tl-sube="${id}" data-nota="Sube esta línea un lugar">↑</button><button class="tl-flecha" data-tl-baja="${id}" data-nota="Baja esta línea un lugar">↓</button>` : '';
    const nota = `${r.nombre} · nivel ${nivel(r)}${cuando ? ' · ' + cuando : ''}${tl.nivelesOcultos.has(nivel(r)) ? ' · oculta porque su nivel está oculto' : ''}`;
    return `<div class="tl-fila${tl.nivelesOcultos.has(nivel(r)) ? ' gris' : ''}" style="padding-left:${(nivel(r) - 1) * 12}px" data-nota="${nota}"><input type="checkbox" data-tl-rama="${id}"${tl.ocultas.has(id) ? '' : ' checked'}><button class="tl-muestra" data-tl-linea="${id}" data-nota="Línea de ${r.nombre}. Clic para cambiarla solo a esta ruta">${muestra(lineaDe(r))}</button>${propia}<b>${r.nombre}</b>${vis[id].length ? flechas : ''}</div>`;
  }).join('');
  $('[data-tl-auto]').hidden = !tl.orden;
}

// Editor de una línea: la de un nivel (por defecto) o la de una ruta (propia).
let lineaEnEdicion = null;
function pintarLinea() {
  const pop = $('#pop-tl-linea');
  const k = lineaEnEdicion;
  const n = k.startsWith('nivel:') ? Number(k.slice(6)) : null;
  const r = RUTA[k];
  const l = n ? lineaNivel(n) : lineaDe(r);
  $('h4', pop).textContent = n ? `Línea del nivel ${n}` : `Línea de ${r.nombre}`;
  $('.tl-l-sub', pop).textContent = n
    ? 'Por defecto para todas las rutas de este nivel que no tengan una propia.'
    : tl.lineaRuta[k] ? `Propia: ya no sigue la del nivel ${nivel(r)}.` : `Sigue la del nivel ${nivel(r)}. Si la cambias, pasa a ser propia de esta ruta.`;
  $('.tl-l-trazos', pop).innerHTML = Object.keys(TRAZOS).map((t) => `<button class="${l.trazo === t ? 'activo' : ''}" data-tl-trazo="${t}" data-nota="${NOMBRE_TRAZO[t]}">${muestra({ trazo: t, ancho: 2 })}</button>`).join('');
  $('.tl-l-anchos', pop).innerHTML = [1, 1.5, 2, 3, 4].map((a) => `<button class="${l.ancho === a ? 'activo' : ''}" data-tl-ancho="${a}">${a}</button>`).join('');
  $('.tl-l-volver', pop).hidden = !r || !tl.lineaRuta[k];
  $('.tl-l-volver', pop).textContent = r ? `↺ Volver a la del nivel ${nivel(r)}` : '';
}
$('#pop-tl-linea').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tl-trazo],[data-tl-ancho],.tl-l-volver');
  if (!b) return;
  const k = lineaEnEdicion;
  const cambio = b.dataset.tlTrazo ? { trazo: b.dataset.tlTrazo } : b.dataset.tlAncho ? { ancho: Number(b.dataset.tlAncho) } : null;
  if (k.startsWith('nivel:')) tl.lineaNivel[k.slice(6)] = { ...lineaNivel(Number(k.slice(6))), ...cambio };
  else if (cambio) tl.lineaRuta[k] = { ...lineaDe(RUTA[k]), ...cambio };
  else delete tl.lineaRuta[k];
  pintarLinea();
  panelRutas();
  dibujarTL();
});

// Clic derecho en una marca del manuscrito: atajos para dividir o unir rutas ahí. No cambian la regla
// (§7.4): escriben `branches` o `joins` en ese evento del manuscrito, que sigue siendo el que manda.
let tlMenu = null;
lienzo.addEventListener('contextmenu', (e) => {
  const g = e.target.closest('[data-tl]');
  if (!g) return;
  e.preventDefault();
  tlMenu = TL[g.dataset.tl];
  const menu = $('#pop-tl-evento');
  $('h4', menu).textContent = tlMenu.titulo.replace('⚠ ', '');
  $('.tl-menu-ms', menu).hidden = tlMenu.t !== 'ms';
  $('.tl-menu-otro', menu).hidden = tlMenu.t === 'ms';
  $$('.pop, .overlay').forEach((x) => (x.hidden = true));
  menu.hidden = false;
  menu.style.left = Math.min(e.clientX, innerWidth - menu.offsetWidth - 10) + 'px';
  menu.style.top = Math.min(e.clientY, innerHeight - menu.offsetHeight - 10) + 'px';
});
const codigoRutas = (campo, nombres) => `${campo}: [${nombres.join(', ')}]`;
function abrirDividir() {
  const i = tlMenu;
  const ov = $('#ov-dividir');
  const nacen = RUTAS.filter((r) => r.de === i.r && r.desde === i.d).map((r) => r.nombre);
  $('.tl-div-ev', ov).textContent = `${i.titulo} · ${sub(i)} · ruta ${RUTA[i.r].nombre}`;
  $('.tl-div-rutas', ov).innerHTML = (nacen.length ? nacen : ['']).map((n) => `<input value="${n}" placeholder="Nombre de la ruta" autocomplete="off">`).join('');
  actualizarDividir();
  $$('.pop, .overlay').forEach((x) => (x.hidden = true));
  ov.hidden = false;
  $('input', ov).focus();
}
function actualizarDividir() {
  const ov = $('#ov-dividir');
  const nombres = $$('.tl-div-rutas input', ov).map((x) => x.value.trim()).filter(Boolean);
  $('.tl-div-codigo', ov).textContent = codigoRutas('branches', nombres);
}
function abrirUnir() {
  const i = tlMenu;
  const ov = $('#ov-unir');
  const otras = RUTAS.filter((r) => r.id !== i.r && r.de && existe(r, i.d));
  $('.tl-un-ev', ov).textContent = `${i.titulo} · ${sub(i)} · ruta ${RUTA[i.r].nombre}`;
  $('.tl-un-rutas', ov).innerHTML = otras.length
    ? otras.map((r) => `<label><input type="checkbox" value="${r.nombre}"${r.une === i.r && r.hasta === i.d ? ' checked' : ''}> ${r.nombre}</label>`).join('')
    : '<span class="gris">Ese día no hay otra ruta que pueda unirse.</span>';
  $('.tl-un-sigue', ov).textContent = RUTA[i.r].nombre;
  actualizarUnir();
  $$('.pop, .overlay').forEach((x) => (x.hidden = true));
  ov.hidden = false;
}
function actualizarUnir() {
  const ov = $('#ov-unir');
  $('.tl-un-codigo', ov).textContent = codigoRutas('joins', $$('.tl-un-rutas input:checked', ov).map((x) => x.value));
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('#pop-tl-evento')) $('#pop-tl-evento').hidden = true;
  if (e.target.closest('[data-tl-dividir]')) abrirDividir();
  if (e.target.closest('[data-tl-unir]')) abrirUnir();
  if (e.target.closest('[data-tl-otra]')) {
    $('#ov-dividir .tl-div-rutas').insertAdjacentHTML('beforeend', '<input placeholder="Nombre de la ruta" autocomplete="off">');
    $('#ov-dividir .tl-div-rutas input:last-child').focus();
  }
});
$('#ov-dividir').addEventListener('input', actualizarDividir);
$('#ov-unir').addEventListener('change', actualizarUnir);

const panelTL = $('.panel-var[data-panel=timeline]');
panelTL.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tl-zoom],[data-tl-ultima],[data-tl-modo],[data-tl-linea],[data-tl-sube],[data-tl-baja],[data-tl-auto]');
  if (!b) return;
  if (b.dataset.tlLinea) {
    lineaEnEdicion = b.dataset.tlLinea;
    pintarLinea();
    const pop = $('#pop-tl-linea');
    pop.hidden = true;
    abrir('pop-tl-linea', b);
    // Al lado del panel, sobre el lienzo, para no tapar la lista de rutas.
    pop.style.left = Math.max(8, panelTL.getBoundingClientRect().left - pop.offsetWidth - 8) + 'px';
    pop.style.top = Math.max(8, Math.min(b.getBoundingClientRect().top - 8, innerHeight - pop.offsetHeight - 10)) + 'px';
  }
  if (b.dataset.tlSube) moverRuta(b.dataset.tlSube, -1);
  if (b.dataset.tlBaja) moverRuta(b.dataset.tlBaja, 1);
  if (b.dataset.tlAuto !== undefined) {
    tl.orden = null;
    dibujarTL();
    panelRutas();
  }
  if (b.dataset.tlZoom) zoomTL(b.dataset.tlZoom);
  if (b.dataset.tlUltima !== undefined) irUltimaTL();
  if (b.dataset.tlModo && b.dataset.tlModo !== tl.modo) {
    // Al cambiar de modo se conserva la fecha del centro y la Principal vuelve al medio.
    const centro = diaEn(largo() / 2);
    tl.modo = b.dataset.tlModo;
    $$('[data-tl-modo]').forEach((x) => x.classList.toggle('activo', x === b));
    centrarEn(centro);
    tl.centrar = true;
    dibujarTL();
  }
});
panelTL.addEventListener('change', (e) => {
  const t = e.target;
  const d = t.dataset;
  if (d.tlTipo) tl.tipos[t.checked ? 'add' : 'delete'](d.tlTipo);
  if (d.tlRama) tl.ocultas[t.checked ? 'delete' : 'add'](d.tlRama);
  if (d.tlNivel) tl.nivelesOcultos[t.checked ? 'delete' : 'add'](Number(d.tlNivel));
  if (d.tlRama || d.tlNivel) panelRutas();
  if (d.tlOrden !== undefined) tl.ordenEscritura = t.checked;
  if (d.tlMuerto !== undefined) {
    const centro = diaEn(lienzo.clientWidth / 2);
    tl.muerto = t.checked;
    armarCortes();
    centrarEn(centro);
  }
  if (d.tlFoco !== undefined) tl.foco = t.value;
  if (d.tlOtras !== undefined) tl.otras = t.value;
  if (d.tlLados !== undefined) tl.lados = t.value;
  if (d.tlTarjeta !== undefined) tl.tarjeta = t.value;
  dibujarTL();
});
new ResizeObserver(dibujarTL).observe(lienzo);
panelRutas();

poner('exp', 'manuscrito');
poner('wbvista', 'tarjetas');
poner('etiquetas', 'etiquetas');
poner('calvista', 'anio');
poner('minimapa', '1');
poner('vinculo', 'conv');
actualizarBotonEvento();
window.addEventListener('hashchange', () => mostrar(location.hash.slice(1)));
mostrar(location.hash.slice(1) || 'inicio');
