// Maqueta desechable (brief §12 P(c)): grafo de relaciones (§6.4) armado con las fichas de wb2.js.
// Nodos: fichas, archivos del manuscrito y enlaces rotos. Líneas: campos que nombran otra ficha,
// [[enlaces]] y presentes de los eventos. Filtro por categoría, búsqueda y vecindario de una ficha.
(() => {
  const WB = window.WB2;
  const CATS = WB.categorias();
  const FICHAS = WB.fichas();
  const lienzo = $('.g-lienzo');
  const svg = $('.g-svg');
  const sinTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // Forma y relleno por categoría (la maqueta es en blanco y negro; en la app, colores de las categorías).
  const FORMAS = ['circulo', 'cuadro', 'rombo', 'triangulo'];
  const RELLENOS = ['#000', '#fff', '#999'];
  const ESTILO = {
    ...Object.fromEntries(CATS.map((c, i) => [c.id, [FORMAS[i % 4], RELLENOS[Math.floor(i / 4) % 3]]])),
    manuscrito: ['hoja', '#ddd'], roto: ['circulo', 'none'],
  };
  const NOMBRE_CAT = { ...Object.fromEntries(CATS.map((c) => [c.id, c.nombre])), manuscrito: 'Manuscrito', roto: 'Enlaces rotos' };

  const nodos = new Map();
  FICHAS.forEach((f) => nodos.set(f.nombre, { n: f.nombre, cat: f.fam }));
  for (let i = 1; i <= 10; i++) nodos.set('Capítulo ' + i, { n: 'Capítulo ' + i, cat: 'manuscrito' });
  nodos.set('Personaje5', { n: 'Personaje5', cat: 'roto' });

  const claves = new Set();
  const unir = (a, b) => {
    if (a !== b && nodos.has(a) && nodos.has(b)) claves.add([a, b].sort().join('|'));
  };
  // Campos que nombran otra ficha ([[Ciudad1]] en Vive en, Dentro de, Dueño…) y lo que se calcula del manuscrito:
  // dónde y quiénes en los eventos, el capítulo donde aparecen y de qué evento nace o se une cada ruta.
  FICHAS.forEach((f) => {
    JSON.stringify([f.campos, f.manuscrito || {}]).replace(/\[\[([^\]|]+)/g, (_, n) => unir(f.nombre, n));
    if (f.manuscrito?.cap) unir(f.nombre, f.manuscrito.cap);
    if (f.ruta) [f.ruta.nace, f.ruta.une].forEach((s) => unir(f.nombre, s.split(' · ')[0]));
  });
  // Presentes en la cabecera de cada evento, capítulos de cada ruta y el enlace roto del manuscrito.
  const PRESENTES = {
    'Evento2': ['Personaje1'], 'Evento3': ['Personaje1', 'Objeto2'], 'Evento5': ['Personaje1', 'Personaje2', 'Vehículo1'],
    'Evento1': ['Personaje2', 'Artefacto1', 'Civilización2'], 'Evento4': ['Personaje3', 'Facción5'],
    'Evento6': ['Personaje1', 'Personaje2', 'Personaje3', 'Artefacto1', 'Personaje5'], 'Evento7': ['Personaje1', 'Personaje12', 'Facción1', 'Artefacto1'],
    'Evento8': ['Personaje5', 'Personaje6'], 'Evento9': ['Personaje3'], 'Evento10': ['Personaje4', 'Personaje3', 'Personaje8'], 'Evento12': ['Personaje3', 'Criatura2'],
    'Evento13': ['Personaje4', 'Poder1', 'Facción3'], 'Evento14': ['Personaje1', 'Personaje2', 'Personaje3'], 'Evento15': ['Personaje4', 'Personaje8', 'Religión1'],
    'Evento11': ['Región3', 'Región5'], 'Ruta1': ['Capítulo 5', 'Capítulo 6', 'Capítulo 7'], 'Ruta2': ['Capítulo 8', 'Capítulo 10'], 'Capítulo 3': ['Personaje5'],
  };
  Object.entries(PRESENTES).forEach(([a, bs]) => bs.forEach((b) => unir(a, b)));

  const N = [...nodos.values()];
  const E = [...claves].map((k) => k.split('|').map((n) => nodos.get(n)));
  N.forEach((n) => (n.vec = new Set()));
  E.forEach(([a, b]) => {
    a.vec.add(b);
    b.vec.add(a);
  });

  // Distribución por fuerzas: los nodos se repelen y los enlaces los acercan.
  N.forEach((n, i) => {
    const a = i * 2.39996;
    const r = 18 * Math.sqrt(i + 1);
    Object.assign(n, { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0 });
  });
  for (let it = 0; it < 450; it++) {
    const t = 1 - it / 450;
    for (let i = 0; i < N.length; i++) {
      for (let j = i + 1; j < N.length; j++) {
        const a = N[i];
        const b = N[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy + 0.01;
        const f = 2600 / d2;
        a.vx += dx * f / Math.sqrt(d2);
        a.vy += dy * f / Math.sqrt(d2);
        b.vx -= dx * f / Math.sqrt(d2);
        b.vy -= dy * f / Math.sqrt(d2);
      }
    }
    E.forEach(([a, b]) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - 85) * 0.03;
      a.vx += (dx / d) * f;
      a.vy += (dy / d) * f;
      b.vx -= (dx / d) * f;
      b.vy -= (dy / d) * f;
    });
    N.forEach((n) => {
      n.vx -= n.x * 0.006;
      n.vy -= n.y * 0.006;
      n.x += Math.max(-30, Math.min(30, n.vx)) * t;
      n.y += Math.max(-30, Math.min(30, n.vy)) * t;
      n.vx *= 0.5;
      n.vy *= 0.5;
    });
  }

  const g = { s: 0, cx: 0, cy: 0, ocultas: new Set(), elegido: null, saltos: 0, nombres: 'enlazados', sobre: null };
  const radio = (n) => 5 + Math.sqrt(n.vec.size) * 2.2;

  function forma(n, k) {
    const [tipo, relleno] = ESTILO[n.cat];
    const r = radio(n) * k;
    const borde = `stroke="#000" stroke-width="${1.5 * k}"${n.cat === 'roto' ? ` stroke-dasharray="${3 * k} ${2 * k}"` : ''}`;
    if (tipo === 'circulo') return `<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${relleno}" ${borde}/>`;
    if (tipo === 'cuadro') return `<rect x="${n.x - r * 0.9}" y="${n.y - r * 0.9}" width="${r * 1.8}" height="${r * 1.8}" fill="${relleno}" ${borde}/>`;
    if (tipo === 'rombo') return `<path d="M${n.x},${n.y - r * 1.2} L${n.x + r * 1.2},${n.y} L${n.x},${n.y + r * 1.2} L${n.x - r * 1.2},${n.y} Z" fill="${relleno}" ${borde}/>`;
    if (tipo === 'triangulo') return `<path d="M${n.x},${n.y - r * 1.2} L${n.x + r * 1.1},${n.y + r * 0.8} L${n.x - r * 1.1},${n.y + r * 0.8} Z" fill="${relleno}" ${borde}/>`;
    return `<rect x="${n.x - r * 0.75}" y="${n.y - r}" width="${r * 1.5}" height="${r * 2}" fill="${relleno}" ${borde}/>`;
  }

  // Lo visible: sin las categorías ocultas y, si hay una ficha elegida, solo su vecindario.
  function visibles() {
    let vis = new Set(N.filter((n) => !g.ocultas.has(n.cat)));
    if (g.elegido && g.saltos) {
      let borde = new Set([g.elegido]);
      const cerca = new Set(borde);
      for (let s = 0; s < g.saltos; s++) {
        borde = new Set([...borde].flatMap((n) => [...n.vec].filter((m) => vis.has(m))));
        borde.forEach((n) => cerca.add(n));
      }
      vis = new Set([...vis].filter((n) => cerca.has(n)));
    }
    return vis;
  }

  function encuadrar(ns = N) {
    const xs = ns.map((n) => n.x);
    const ys = ns.map((n) => n.y);
    const w = Math.max(...xs) - Math.min(...xs) + 160;
    const h = Math.max(...ys) - Math.min(...ys) + 160;
    g.s = Math.min(2.5, lienzo.clientWidth / w, lienzo.clientHeight / h);
    g.cx = (Math.max(...xs) + Math.min(...xs)) / 2;
    g.cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  }
  function vista() {
    const w = lienzo.clientWidth / g.s;
    const h = lienzo.clientHeight / g.s;
    svg.setAttribute('viewBox', `${g.cx - w / 2} ${g.cy - h / 2} ${w} ${h}`);
  }

  function dibujar() {
    if (!lienzo.clientWidth) return;
    if (!g.s) encuadrar();
    vista();
    const k = 0.9 / g.s;
    const vis = visibles();
    const foco = g.sobre || g.elegido;
    const cerca = foco ? new Set([foco, ...foco.vec]) : null;
    const lineas = E.filter(([a, b]) => vis.has(a) && vis.has(b));
    const tenue = (n) => (cerca && !cerca.has(n) ? ' g-tenue' : '');
    const conNombre = (n) => g.nombres === 'siempre' || (cerca ? cerca.has(n) : g.nombres === 'enlazados' && n.vec.size >= 5) || n === g.elegido;
    svg.innerHTML = `
      ${lineas.map(([a, b]) => `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#000" stroke-width="${(cerca && cerca.has(a) && cerca.has(b) && (a === foco || b === foco) ? 2 : 0.8) * k}"${a.cat === 'roto' || b.cat === 'roto' ? ` stroke-dasharray="${4 * k} ${3 * k}"` : ''} class="${cerca && !(a === foco || b === foco) ? 'g-tenue' : ''}"/>`).join('')}
      ${[...vis].map((n) => `<g class="g-nodo${tenue(n)}${n === g.elegido ? ' g-elegido' : ''}" data-nodo="${n.n}" data-nota="${n.n} · ${NOMBRE_CAT[n.cat]} · ${n.vec.size} enlaces. Clic: vista previa; arrastra para acomodarlo">${n === g.elegido ? `<circle cx="${n.x}" cy="${n.y}" r="${(radio(n) + 7) * k}" fill="none" stroke="#000" stroke-width="${2 * k}"/>` : ''}${forma(n, k)}${conNombre(n) ? `<text x="${n.x + (radio(n) + 4) * k}" y="${n.y + 4 * k}" font-size="${12 * k}" class="halo">${n.n}</text>` : ''}</g>`).join('')}`;
    const visLineas = lineas.length;
    $('.g-stats').textContent = `${vis.size} nodos · ${visLineas} enlaces${g.elegido && g.saltos ? ` · alrededor de ${g.elegido.n} (${g.saltos} ${g.saltos > 1 ? 'saltos' : 'salto'})` : ''}`;
    $('.g-elegida').textContent = g.elegido ? g.elegido.n : '— (clic en un nodo)';
  }

  function vistaPrevia(n, el) {
    const fl = $('#fl-grafo');
    $('.fl-titulo', fl).textContent = n.n;
    $('.g-que', fl).textContent = `${NOMBRE_CAT[n.cat]} · ${n.vec.size} enlaces${n.cat === 'roto' ? ' · la ficha no existe: crearla arregla los enlaces' : ''}`;
    $('.g-vecinos', fl).innerHTML = [...n.vec].sort((a, b) => a.n.localeCompare(b.n, 'es')).map((m) => `<a class="chip${m.cat === 'roto' ? ' roto' : ''}" data-g-ir="${m.n}">${m.n}</a>`).join(' ');
    const abre = $('.g-abrir', fl);
    const ficha = WB.ruta(n.n);
    abre.dataset.ir = ficha || (n.cat === 'manuscrito' ? 'manuscrito' : n.cat === 'roto' ? 'alertas' : WB.rutaCategoria(n.cat));
    abre.textContent = ficha ? 'Abrir ficha →' : n.cat === 'manuscrito' ? 'Abrir el capítulo →' : n.cat === 'roto' ? 'Ver en Alertas →' : `Ver en ${NOMBRE_CAT[n.cat]} →`;
    $('.g-centrar', fl).dataset.gIr = n.n;
    fl.hidden = true;
    abrir('fl-grafo', el);
  }
  function elegir(nombre) {
    g.elegido = nodos.get(nombre);
    g.cx = g.elegido.x;
    g.cy = g.elegido.y;
    if (g.saltos) encuadrar([...visibles()]);
    dibujar();
  }

  // Arrastrar el fondo mueve la vista; arrastrar un nodo lo acomoda; rueda = zoom.
  let gesto = null;
  lienzo.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const el = e.target.closest('[data-nodo]');
    gesto = { x: e.clientX, y: e.clientY, cx: g.cx, cy: g.cy, nodo: el && nodos.get(el.dataset.nodo), el, movio: false };
    if (gesto.nodo) Object.assign(gesto, { nx: gesto.nodo.x, ny: gesto.nodo.y });
    lienzo.setPointerCapture(e.pointerId);
  });
  lienzo.addEventListener('pointermove', (e) => {
    if (!gesto) {
      const el = e.target.closest('[data-nodo]');
      const n = el ? nodos.get(el.dataset.nodo) : null;
      if (n !== g.sobre) {
        g.sobre = n;
        dibujar();
      }
      return;
    }
    const dx = (e.clientX - gesto.x) / g.s;
    const dy = (e.clientY - gesto.y) / g.s;
    if (Math.abs(dx) + Math.abs(dy) > 3 / g.s) gesto.movio = true;
    if (!gesto.movio) return;
    if (gesto.nodo) {
      gesto.nodo.x = gesto.nx + dx;
      gesto.nodo.y = gesto.ny + dy;
      dibujar();
    } else {
      g.cx = gesto.cx - dx;
      g.cy = gesto.cy - dy;
      vista();
    }
  });
  lienzo.addEventListener('pointerup', () => {
    const a = gesto;
    gesto = null;
    if (a && !a.movio && a.nodo) {
      g.elegido = a.nodo;
      dibujar();
      vistaPrevia(a.nodo, lienzo.querySelector(`[data-nodo="${a.nodo.n}"]`));
    }
  });
  lienzo.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = lienzo.getBoundingClientRect();
    const mx = e.clientX - r.left - r.width / 2;
    const my = e.clientY - r.top - r.height / 2;
    const wx = g.cx + mx / g.s;
    const wy = g.cy + my / g.s;
    g.s = Math.min(6, Math.max(0.15, g.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
    g.cx = wx - mx / g.s;
    g.cy = wy - my / g.s;
    dibujar();
  }, { passive: false });

  // Vista previa: un vecino lleva a ese nodo; «Centrar aquí» muestra solo su vecindario.
  document.addEventListener('click', (e) => {
    const ir = e.target.closest('[data-g-ir]');
    if (!ir) return;
    if (ir.classList.contains('g-centrar') && !g.saltos) {
      g.saltos = 1;
      $('.g-saltos').value = '1';
    }
    elegir(ir.dataset.gIr);
    if (!ir.classList.contains('g-centrar')) vistaPrevia(g.elegido, lienzo.querySelector(`[data-nodo="${ir.dataset.gIr}"]`) || ir);
  });

  // Panel: buscar, categorías, vecindario y nombres.
  const panel = $('.panel-var[data-panel=grafo]');
  const cuenta = (cat) => N.filter((n) => n.cat === cat).length;
  $('.g-cats', panel).innerHTML = Object.keys(ESTILO).map((cat) => {
    const muestra = { n: '', cat, x: 8, y: 8, vec: new Set([1, 2, 3]) };
    return `<label><input type="checkbox" checked data-g-cat="${cat}"> <svg width="16" height="16">${forma(muestra, 0.75)}</svg> ${NOMBRE_CAT[cat]} <span class="gris">${cuenta(cat)}</span></label>`;
  }).join('');
  panel.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.gCat) g.ocultas[t.checked ? 'delete' : 'add'](t.dataset.gCat);
    if (t.matches('.g-saltos')) {
      g.saltos = Number(t.value);
      encuadrar(g.elegido && g.saltos ? [...visibles()] : N);
    }
    if (t.matches('.g-nombres')) g.nombres = t.value;
    dibujar();
  });
  panel.addEventListener('click', (e) => {
    if (e.target.closest('.g-todas')) {
      g.ocultas.clear();
      $$('[data-g-cat]', panel).forEach((c) => (c.checked = true));
      dibujar();
    }
    if (e.target.closest('.g-encuadrar')) {
      g.s = 0;
      dibujar();
    }
  });
  $('.g-buscar', panel).addEventListener('input', (e) => {
    const q = sinTildes(e.target.value.trim());
    if (q.length < 2) return;
    const n = N.find((m) => sinTildes(m.n).startsWith(q)) || N.find((m) => sinTildes(m.n).includes(q));
    if (n) elegir(n.n);
  });

  new ResizeObserver(dibujar).observe(lienzo);
})();
