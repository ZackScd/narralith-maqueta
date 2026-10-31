// Maqueta desechable (brief §12 P(c)): mapa de ejemplo según §8. Dibujo principal, parches por época,
// pins de lugares, zonas que abren dibujos hijo en ventanas flotantes, barra de tiempo y modo edición.
// Usa D, fecha, ULTIMA y camino de maqueta.js, y las fichas de wb2.js. El pincel real es el prototipo P(a).
(() => {
  const lienzo = $('.mapa-lienzo');
  const svg = $('.mapa-svg');
  const DESDE = D(512, 1, 2);
  let dia = ULTIMA;
  let ruta = 'p';
  const v = { s: 0, cx: 800, cy: 500 };

  // Parches: los que empiezan antes del «Desde» se ven de ahí hacia atrás; los demás, hacia adelante.
  const PARCHES = [
    { id: 'marea', nombre: 'Parche1', desde: D(431, 7, 15), capas: ['Capa1', 'Capa2'] },
    { id: 'iel', nombre: 'Parche2', desde: D(511, 10, 20), capas: ['Capa3', 'Capa4'] },
    { id: 'bosque', nombre: 'Parche3', desde: D(512, 3, 12), capas: ['Capa5'] },
    { id: 'puerto', nombre: 'Parche4', desde: D(512, 3, 13), hasta: D(512, 4, 20), capas: ['Capa6'] },
  ];
  const vigente = (p, d = dia) => (p.desde < DESDE ? d <= p.desde : d >= p.desde && (p.hasta === undefined || d <= p.hasta));
  const P = Object.fromEntries(PARCHES.map((p) => [p.id, p]));

  // Pins del mapa Mapa1. Las regiones se rotulan sin punto; una zona abre un dibujo hijo.
  const LUGARES = [
    { n: 'Ciudad1', x: 975, y: 652, zona: 'varn' },
    { n: 'Lugar2', x: 1163, y: 866 },
    { n: 'Ciudad2', x: 250, y: 520, zona: 'iel' },
    { n: 'Región6', x: 520, y: 252 },
    { n: 'Lugar3', x: 300, y: 140 },
    { n: 'Ciudad3', x: 1352, y: 648 },
    { n: 'Región2', x: 640, y: 545, region: true },
    { n: 'Región5', x: 975, y: 235, region: true },
    { n: 'Región1', x: 880, y: 800, region: true },
    { n: 'Región3', x: 640, y: 95, region: true },
    { n: 'Región4', x: 1300, y: 735, region: true },
    { n: 'Reino1', x: 200, y: 640, region: true },
  ];
  const LUGAR = Object.fromEntries(LUGARES.map((l) => [l.n, l]));
  const SIN_FECHA = ['Lugar3', 'Lugar6', 'Ciudad3'];

  // Lo que pasa en cada lugar, desde el manuscrito: [fecha, lugar, evento, ruta].
  const SUCESOS = [
    [D(511, 10, 20), 'Ciudad2', 'Evento1', 'p'],
    [D(512, 1, 2), 'Ciudad2', 'Evento2', 'p'],
    [D(512, 1, 15), 'Región6', 'Evento3', 'p'],
    [D(512, 2, 2), 'Ciudad1', 'Evento4', 'p'],
    [D(512, 2, 8), 'Región1', 'Evento5', 'p'],
    [D(512, 3, 10), 'Ciudad1', 'Evento6', 'p'],
    [D(512, 3, 12), 'Región2', 'Evento7', 'p'],
    [D(512, 3, 12), 'Región2', 'Evento8', 'p'],
    [D(512, 3, 14), 'Región6', 'Evento9', 'orm'],
    [D(512, 3, 20), 'Lugar2', 'Evento10', 'orm'],
    [D(512, 3, 24), 'Región3', 'Evento11', ['orm', 'sela']],
    [D(512, 3, 28), 'Región5', 'Evento12', 'orm'],
    [D(512, 4, 2), 'Lugar2', 'Evento13', 'sela'],
    [D(512, 4, 20), 'Ciudad1', 'Evento14', 'p'],
    [D(512, 4, 26), 'Lugar2', 'Evento15', 'sela'],
  ];
  // El mapa muestra la ruta activa (con lo de su madre antes de separarse) y los sucesos globales.
  const enRuta = ([d, , , r]) => camino(ruta).some((t) => [].concat(r).includes(t.r) && d >= t.desde && d <= t.hasta);
  const sucesos = () => SUCESOS.filter(enRuta);

  // Fechas de la barra de tiempo: solo las que tienen algo (parches que empiezan o terminan, lugares con fecha).
  function fechas() {
    const m = new Map();
    const agregar = (d, t) => m.set(d, [...(m.get(d) || []), t]);
    agregar(DESDE, '«Desde» del mapa (año 0)');
    PARCHES.forEach((p) => {
      agregar(p.desde, `parche «${p.nombre}» ${p.desde < DESDE ? '(se ve de aquí hacia atrás)' : 'empieza'}`);
      if (p.hasta !== undefined) agregar(p.hasta, `parche «${p.nombre}» termina`);
    });
    sucesos().forEach(([d, l, e]) => agregar(d, `${e} · ${l}`));
    return [...m].sort((a, b) => a[0] - b[0]);
  }

  // Dibujos hijo: se abren en ventanas flotantes, con la misma fecha; se pueden anidar.
  const HIJOS = {
    varn: { nombre: 'Plano1', ficha: 'Ciudad1', vb: '0 0 600 400', dibujo: planoVarn },
    cuartel: { nombre: 'Plano2', ficha: 'Lugar1', vb: '0 0 400 260', dibujo: interiorCuartel },
    iel: { nombre: 'Plano3', ficha: 'Ciudad2', vb: '0 0 600 400', dibujo: planoIel },
  };

  const pin = (x, y, n, k, extra = '') => `<g class="m-pin" data-lugar="${n}" data-nota="${n}: clic para ver qué pasa aquí en esta fecha"${extra}><circle cx="${x}" cy="${y}" r="${7 * k}" fill="#fff" stroke="#000" stroke-width="${2 * k}"/><circle cx="${x}" cy="${y}" r="${2.5 * k}"/><text x="${x + 11 * k}" y="${y + 4 * k}" font-size="${14 * k}" class="halo m-nombre">${n}</text></g>`;
  const zona = (forma, hijo, k) => `<g class="m-zona" data-hijo="${hijo}" data-nota="Zona: abre el dibujo hijo «${HIJOS[hijo].nombre}» en una ventana flotante">${forma.replace('/>', ` fill="transparent" stroke="#000" stroke-width="${1.5 * k}" stroke-dasharray="${5 * k} ${4 * k}"/>`)}</g>`;

  function mundo(k) {
    const montes = [];
    for (let x = 140; x < 900; x += 46) {
      if (x > 480 && x < 560) continue; // el paso
      const y = 175 + ((x * 7) % 60);
      montes.push(`<path d="M${x - 18},${y + 14} L${x},${y - 14} L${x + 18},${y + 14}" fill="none" stroke="#000" stroke-width="${1.6 * k}"/>`);
    }
    const arboles = [];
    for (let i = 0; i < 46; i++) {
      const x = 470 + ((i * 53) % 330);
      const y = 445 + ((i * 37) % 190);
      arboles.push(`<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#000" stroke-width="${1.2 * k}"/><line x1="${x}" y1="${y + 9}" x2="${x}" y2="${y + 16}" stroke="#000" stroke-width="${1.2 * k}"/>`);
    }
    return `
      <rect width="1600" height="1000" fill="url(#m-mar)"/>
      <path d="M1600,60 C1520,120 1470,200 1500,300 C1530,400 1460,480 1480,560 C1500,640 1560,700 1600,730 Z" class="m-tierra"/>
      <path d="M1290,585 c25,-15 45,0 40,18 c-5,20 -35,22 -45,8 z M1335,635 c22,-12 40,2 36,20 c-4,18 -32,20 -42,4 z M1255,672 c18,-10 32,0 30,14 c-2,14 -26,16 -34,4 z" class="m-tierra"/>
      ${vigente(P.marea) ? `<path d="M1120,840 C1170,800 1230,740 1280,690 C1300,680 1320,700 1300,720 C1250,780 1200,850 1160,880 Z" class="m-tierra m-parche" data-nota="Parche «Parche1»: el puente de tierra que se hundió en 431"/>` : ''}
      <path d="M0,0 L1050,0 C1080,60 1020,120 1060,170 C1100,220 1150,240 1120,300 C1090,360 1010,380 1020,440 C1030,500 1100,520 1080,580 C1060,620 980,610 960,650 C940,700 1010,720 1060,760 C1110,800 1180,830 1170,870 C1160,900 1100,880 1060,860 C1000,840 980,900 920,930 C860,960 760,940 700,1000 L0,1000 Z" class="m-tierra" stroke-width="${2.5 * k}"/>
      <path d="M0,290 C300,310 600,260 1040,330" fill="none" stroke="#000" stroke-width="${1.2 * k}" stroke-dasharray="${10 * k} ${6 * k}"/>
      <path d="M40,330 C200,360 420,340 600,380 C660,520 620,700 560,820 C400,860 200,880 40,860" fill="none" stroke="#000" stroke-width="${1.2 * k}" stroke-dasharray="${10 * k} ${6 * k}"/>
      ${montes.join('')}
      <ellipse cx="975" cy="250" rx="110" ry="70" fill="url(#m-pantano)" stroke="#000" stroke-width="${1 * k}" stroke-dasharray="${2 * k} ${4 * k}"/>
      ${arboles.join('')}
      ${vigente(P.bosque) ? `<path d="M600,470 C680,450 760,480 770,540 C780,600 700,630 640,610 C590,590 570,500 600,470 Z" fill="url(#m-ceniza)" stroke="#000" stroke-width="${1.5 * k}" class="m-parche" data-nota="Parche «Parche3» (desde 512-03-12)"/>` : ''}
      <path d="M700,270 C720,340 690,400 760,460 C820,520 900,560 958,640" fill="none" stroke="#000" stroke-width="${3 * k}"/>
      <path d="M250,520 C400,540 520,500 640,545 C760,590 880,600 975,652 M975,652 C900,560 760,420 640,330 C580,290 540,270 520,252 M520,252 C640,230 820,230 975,250" fill="none" stroke="#000" stroke-width="${1.5 * k}" stroke-dasharray="${6 * k} ${5 * k}"/>
      ${vigente(P.iel)
        ? `<g class="m-parche" data-nota="Parche «Parche2»: la ciudad en pie (se ve hasta 511-10-20)"><rect x="205" y="478" width="90" height="84" fill="#f1f1f1" stroke="#000" stroke-width="${3 * k}"/><rect x="198" y="471" width="16" height="16" fill="#000"/><rect x="286" y="471" width="16" height="16" fill="#000"/><rect x="198" y="553" width="16" height="16" fill="#000"/><rect x="286" y="553" width="16" height="16" fill="#000"/></g>`
        : `<path d="M205,478 L240,478 M262,478 L295,478 L295,510 M295,535 L295,562 L250,562 M225,562 L205,562 L205,520" fill="none" stroke="#000" stroke-width="${3 * k}" data-nota="Ruinas de Ciudad2 (dibujo principal: el mundo en el «Desde»)"/>`}
      ${vigente(P.puerto) ? `<path d="M1078,588 l-8,18 l10,16 l-8,18 l10,16 l-8,18 l10,16 l-8,18 l10,16 l-8,18 l8,10" fill="none" stroke="#000" stroke-width="${3 * k}" class="m-parche" data-nota="Parche «Parche4» (512-03-13 → 512-04-20): cambia esta zona solo entre esas dos fechas"/>` : ''}`;
  }

  function planoVarn(k) {
    return `<rect width="600" height="400" class="m-tierra" stroke="none"/>
      <path d="M600,110 C520,150 470,260 520,400 L600,400 Z" fill="url(#m-mar)" stroke="#000" stroke-width="2"/>
      <rect x="490" y="200" width="70" height="10" fill="#fff" stroke="#000"/><rect x="470" y="290" width="80" height="10" fill="#fff" stroke="#000"/>
      <text x="505" y="194" font-size="11" class="halo">muelles</text>
      ${[90, 170, 250, 330].map((y) => `<line x1="30" y1="${y}" x2="470" y2="${y}" stroke="#999" stroke-width="7"/>`).join('')}
      ${[90, 190, 290, 390].map((x) => `<line x1="${x}" y1="30" x2="${x}" y2="370" stroke="#999" stroke-width="7"/>`).join('')}
      <rect x="210" y="185" width="70" height="55" fill="#fff" stroke="#000" stroke-width="2"/>
      <rect x="105" y="100" width="75" height="55" fill="url(#m-ceniza)" stroke="#000" stroke-width="2"/>
      ${zona('<rect x="98" y="93" width="89" height="69"/>', 'cuartel', 1)}
      <rect x="405" y="260" width="45" height="28" fill="#fff" stroke="#000" stroke-width="2"/>
      ${vigente(P.puerto) ? '<path d="M565,120 l-10,20 l10,20 l-10,20 l10,20 l-10,20 l10,20 l-10,20 l10,20 l-10,20 l10,20 l-10,20 l10,20 l-10,20" fill="none" stroke="#000" stroke-width="3" data-nota="La cadena del parche «Parche4» también se ve aquí: el hijo usa la misma fecha"/>' : ''}
      ${pin(245, 212, 'Lugar4', k)}${pin(142, 128, 'Lugar1', k)}${pin(427, 274, 'Lugar5', k)}`;
  }
  function interiorCuartel() {
    const sala = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="3"/><text x="${x + 8}" y="${y + 18}" font-size="12">${t}</text>`;
    return `<rect width="400" height="260" class="m-tierra" stroke="none"/>${sala(20, 20, 120, 100, 'Sala1')}${sala(140, 20, 120, 100, 'Sala4')}${sala(260, 20, 120, 100, 'Sala2')}${sala(20, 120, 360, 120, 'Sala3')}<rect x="180" y="232" width="40" height="10" fill="#fff" stroke="#000"/><text x="176" y="256" font-size="10">puerta</text>`;
  }
  function planoIel(k) {
    const enPie = vigente(P.iel);
    return `<rect width="600" height="400" class="m-tierra" stroke="none"/>
      ${enPie
        ? '<rect x="60" y="50" width="480" height="300" fill="none" stroke="#000" stroke-width="6"/><text x="70" y="40" font-size="12">antes del parche del hijo (hasta 511-10-20)</text>'
        : '<path d="M60,50 L200,50 M260,50 L540,50 L540,180 M540,240 L540,350 L330,350 M260,350 L60,350 L60,220" fill="none" stroke="#000" stroke-width="6"/><text x="70" y="40" font-size="12">después del parche del hijo</text>'}
      <circle cx="300" cy="200" r="45" fill="#fff" stroke="#000" stroke-width="2"/><text x="268" y="204" font-size="11">Lugar7</text>
      ${pin(420, 120, 'Lugar6', k)}`;
  }

  function encuadrar() {
    v.s = Math.min(lienzo.clientWidth / 1600, lienzo.clientHeight / 1000) * 0.98;
    v.cx = 800;
    v.cy = 500;
  }
  function vista() {
    const w = lienzo.clientWidth / v.s;
    const h = lienzo.clientHeight / v.s;
    svg.setAttribute('viewBox', `${v.cx - w / 2} ${v.cy - h / 2} ${w} ${h}`);
  }

  const DEFS = `<defs>
    <clipPath id="m-recorte"><rect width="1600" height="1000"/></clipPath>
    <pattern id="m-mar" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="#fff"/><path d="M0,8 q6,-5 12,0 t12,0" fill="none" stroke="#ccc"/></pattern>
    <pattern id="m-pantano" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#f1f1f1"/><circle cx="3" cy="3" r="1.2" fill="#555"/><line x1="5" y1="8" x2="9" y2="8" stroke="#555"/></pattern>
    <pattern id="m-ceniza" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="#000" stroke-width="3"/></pattern>
  </defs>`;
  let trazos = [];

  function dibujar() {
    if (!lienzo.clientWidth) return;
    if (!v.s) encuadrar();
    vista();
    const k = 0.7 / v.s;
    const hoy = sucesos().filter(([d]) => d === dia);
    const marcas = [...new Set(hoy.map(([, l]) => l))].map((l) => {
      const p = LUGAR[l];
      const txt = hoy.filter(([, x]) => x === l).map(([, , e]) => e).join(' · ');
      const w = txt.length * 7.4 * k + 16 * k;
      return `<g class="m-suceso" data-lugar="${l}" data-nota="Pasa aquí en ${fecha(dia)}: ${txt}"><circle cx="${p.x}" cy="${p.y}" r="${20 * k}" fill="none" stroke="#000" stroke-width="${3 * k}"/><rect x="${p.x + 24 * k}" y="${p.y - 36 * k}" width="${w}" height="${22 * k}" fill="#000" rx="${3 * k}"/><text x="${p.x + 32 * k}" y="${p.y - 20 * k}" font-size="${13 * k}" fill="#fff">${txt}</text></g>`;
    });
    const nombres = body.classList.contains('m-sin-nombres') ? ' m-ocultar-nombres' : '';
    // Fuera del lienzo del mapa (raster de tamaño fijo) se ve el área de trabajo.
    const pinceladas = trazos.map((t) => `<polyline points="${t.p.join(' ')}" fill="none" stroke="#000" stroke-width="${t.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    svg.innerHTML = `${DEFS}<rect x="-4000" y="-4000" width="9600" height="9000" fill="#d6d6d6"/>
      <g clip-path="url(#m-recorte)">${mundo(k)}<g class="m-trazos">${pinceladas}</g></g>
      <rect width="1600" height="1000" fill="none" stroke="#000" stroke-width="${1.5 * k}" data-nota="Borde del lienzo del mapa (4000 × 2500 px). Se agranda o se recorta en la ventana Lienzo"/>
      ${zona('<circle cx="975" cy="652" r="46"/>', 'varn', k)}
      ${zona('<path d="M180,470 C230,440 300,450 320,490 C340,540 320,590 260,600 C200,605 170,560 180,470 Z"/>', 'iel', k)}
      <g class="${nombres}">${LUGARES.map((l) => (l.region
        ? `<text x="${l.x}" y="${l.y}" font-size="${16 * k}" font-style="italic" text-anchor="middle" class="halo m-region" data-lugar="${l.n}" data-nota="${l.n}: región (ficha de Ubicación). Clic: qué pasa aquí">${l.n}</text>`
        : pin(l.x, l.y, l.n, k))).join('')}</g>
      ${marcas.join('')}`;
    $('.mapa-fecha').textContent = fecha(dia);
    barraTiempo();
    $('.vc-parches').innerHTML = listaParches();
    $$('.m-hijo').forEach((w) => pintarHijo(w));
  }

  // Barra de tiempo: un punto por fecha (negro el «Desde»); al pasar el mouse lista lo de ese día.
  function barraTiempo() {
    const fs = fechas();
    const puntos = fs.map(([d, cosas]) => `<button class="mt-punto${d === DESDE ? ' desde' : ''}${d === dia ? ' hoy' : ''}" data-dia="${d}" data-cosas="${cosas.join('\n')}">${d === dia || d === DESDE ? `<span>${fecha(d)}</span>` : ''}</button>`).join('');
    $('.mt-fechas').innerHTML = `<div class="mt-linea"></div>${puntos}`;
  }

  function listaParches() {
    const orden = $('.vc-orden')?.value === 'fecha' ? [...PARCHES].sort((a, b) => a.desde - b.desde) : PARCHES;
    const todos = $('.vc-no-vigentes')?.checked;
    return orden.filter((p) => todos || vigente(p)).map((p) => {
      const cuando = p.desde < DESDE ? `hasta ${fecha(p.desde)} <span class="gris">(hacia atrás)</span>` : `${fecha(p.desde)} → ${p.hasta !== undefined ? fecha(p.hasta) : '<span class="gris">sin fin</span>'}`;
      return `<details class="vc-parche${vigente(p) ? '' : ' gris'}"><summary>${vigente(p) ? '◉' : '○'} <b>${p.nombre}</b><br><span class="chico">${cuando}${vigente(p) ? ' · vigente' : ' · no vigente'}</span></summary>${p.capas.map((c) => `<div class="vc-capa">◉ ▢ ${c}</div>`).join('')}</details>`;
    }).join('') + '<div class="vc-capa"><b>Mapa1 — principal</b> <span class="gris">(base, al final)</span></div>';
  }

  // Ventanas de dibujos hijo y de lugares.
  function abrirHijo(id, x, y) {
    const w = document.createElement('div');
    w.className = 'ventana-caja m-hijo';
    w.dataset.hijo = id;
    w.style.left = Math.max(10, Math.min(x, lienzo.clientWidth - 430)) + 'px';
    w.style.top = Math.max(10, Math.min(y, lienzo.clientHeight - 300)) + 'px';
    w.style.zIndex = ++frente;
    lienzo.append(w);
    pintarHijo(w);
  }
  function pintarHijo(w) {
    const h = HIJOS[w.dataset.hijo];
    const editando = body.classList.contains('map-edicion');
    const ficha = window.WB2.ruta(h.ficha);
    w.innerHTML = `<div class="barra"><span>${h.nombre} · ${fecha(dia)}${editando ? ' · editando' : ''}</span><span class="sep"></span>${ficha ? `<a href="#${ficha}" data-nota="La zona es el área de esta Ubicación: su ficha queda a mano">ficha</a>` : `<span class="chico" data-nota="La zona es el área de esta Ubicación">${h.ficha}</span>`}<button class="m-cerrar">×</button></div>
      <svg viewBox="${h.vb}" class="m-hijo-svg">${h.dibujo(0.8)}</svg>
      <div class="contenido chico gris">Dibujo hijo de «${w.dataset.hijo === 'cuartel' ? 'Plano1' : 'Mapa1'}» · misma fecha que el mapa${w.dataset.hijo === 'varn' ? ' · la zona de Lugar1 abre un nieto' : ''}</div>`;
  }

  function verLugar(n, el) {
    const fl = $('#fl-mapa');
    const aqui = sucesos().filter(([d, l]) => l === n && d === dia).map(([, , e]) => e);
    const antes = sucesos().filter(([d, l]) => l === n && d < dia).at(-1);
    const despues = sucesos().find(([d, l]) => l === n && d > dia);
    const viven = window.WB2.fichas().filter((f) => f.campos.some((c) => c.n === 'Vive en' && String(c.v).includes(`[[${n}]]`))).map((f) => f.nombre);
    $('.fl-titulo', fl).textContent = `${n} · ${fecha(dia)}`;
    $('.m-aqui', fl).innerHTML = aqui.length ? aqui.map((e) => `<li>${e}</li>`).join('') : '<li class="gris">nada este día</li>';
    $('.m-antes', fl).textContent = antes ? `${antes[2]} · ${fecha(antes[0])}` : '—';
    $('.m-despues', fl).textContent = despues ? `${despues[2]} · ${fecha(despues[0])}` : '—';
    $('.m-viven', fl).textContent = viven.length ? viven.join(', ') : '—';
    const plano = $('.m-plano', fl);
    plano.hidden = !LUGAR[n]?.zona;
    plano.dataset.hijo = LUGAR[n]?.zona || '';
    const p = window.WB2.ruta(n);
    const ir = $('.m-ficha', fl);
    ir.dataset.ir = p || window.WB2.rutaCategoria('ubicaciones');
    ir.textContent = p ? 'Abrir ficha →' : 'Ver en Ubicaciones →';
    fl.hidden = true;
    abrir('fl-mapa', el);
  }

  // Interacción: arrastrar mueve el mapa (en edición, dibuja; con el botón derecho, mueve); rueda = zoom.
  let gesto = null;
  lienzo.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.ventana-caja')) return;
    const editando = body.classList.contains('map-edicion') && e.button === 0;
    gesto = { x: e.clientX, y: e.clientY, cx: v.cx, cy: v.cy, movio: false, sobre: e.target.closest('[data-lugar],[data-hijo]'), trazo: null };
    if (editando) {
      const r = lienzo.getBoundingClientRect();
      const vb = svg.viewBox.baseVal;
      gesto.trazo = { p: [], w: 4 / v.s, aMapa1: (m) => `${vb.x + (m.clientX - r.left) / v.s},${vb.y + (m.clientY - r.top) / v.s}` };
      gesto.trazo.p.push(gesto.trazo.aMapa1(e));
      trazos.push(gesto.trazo);
      dibujar();
    }
    lienzo.setPointerCapture(e.pointerId);
  });
  lienzo.addEventListener('pointermove', (e) => {
    if (!gesto) return;
    if (Math.abs(e.clientX - gesto.x) + Math.abs(e.clientY - gesto.y) > 3) gesto.movio = true;
    if (!gesto.movio) return;
    if (gesto.trazo) {
      gesto.trazo.p.push(gesto.trazo.aMapa1(e));
      $('.m-trazos polyline:last-child', svg).setAttribute('points', gesto.trazo.p.join(' '));
      return;
    }
    v.cx = gesto.cx - (e.clientX - gesto.x) / v.s;
    v.cy = gesto.cy - (e.clientY - gesto.y) / v.s;
    vista();
  });
  lienzo.addEventListener('pointerup', (e) => {
    const g = gesto;
    gesto = null;
    if (!g || g.movio) return;
    if (g.trazo) trazos.pop();
    if (g.sobre?.dataset.hijo) {
      // La ventana se abre del otro lado del clic, para no tapar la zona.
      const r = lienzo.getBoundingClientRect();
      const x = e.clientX - r.left;
      abrirHijo(g.sobre.dataset.hijo, x > r.width / 2 ? x - 460 : x + 40, e.clientY - r.top - 150);
    }
    else if (g.sobre?.dataset.lugar) verLugar(g.sobre.dataset.lugar, g.sobre);
  });
  lienzo.addEventListener('wheel', (e) => {
    if (e.target.closest('.ventana-caja')) return;
    e.preventDefault();
    const r = lienzo.getBoundingClientRect();
    const mx = e.clientX - r.left - r.width / 2;
    const my = e.clientY - r.top - r.height / 2;
    const wx = v.cx + mx / v.s;
    const wy = v.cy + my / v.s;
    v.s = Math.min(4, Math.max(0.25, v.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
    v.cx = wx - mx / v.s;
    v.cy = wy - my / v.s;
    dibujar();
  }, { passive: false });

  // Ventanas: la que tocas pasa al frente; se arrastran por la barra, se cierran o se pliegan;
  // los hijos abren nietos y lugares.
  let frente = 10;
  lienzo.addEventListener('pointerdown', (e) => {
    const ventana = e.target.closest('.ventana-caja');
    if (ventana) ventana.style.zIndex = ++frente;
    const barra = e.target.closest('.ventana-caja .barra');
    if (!barra || e.target.closest('button, a')) return;
    const w = barra.parentElement;
    const dx = e.clientX - w.offsetLeft;
    const dy = e.clientY - w.offsetTop;
    w.style.right = 'auto';
    w.style.bottom = 'auto';
    const mover = (m) => {
      w.style.left = m.clientX - dx + 'px';
      w.style.top = m.clientY - dy + 'px';
    };
    document.addEventListener('pointermove', mover);
    document.addEventListener('pointerup', () => document.removeEventListener('pointermove', mover), { once: true });
  });
  lienzo.addEventListener('click', (e) => {
    if (e.target.closest('.m-cerrar')) return e.target.closest('.ventana-caja').remove();
    if (e.target.closest('.m-plegar')) return e.target.closest('.ventana-caja').classList.toggle('plegada');
    const enHijo = e.target.closest('.m-hijo');
    if (enHijo) {
      const z = e.target.closest('.m-zona'); // no '[data-hijo]': la ventana también lo tiene y se reabría a sí misma
      const l = e.target.closest('[data-lugar]');
      if (z) abrirHijo(z.dataset.hijo, enHijo.offsetLeft + 36, enHijo.offsetTop + 28);
      else if (l) verLugar(l.dataset.lugar, l);
    }
    const tab = e.target.closest('[data-mapa-tab]');
    if (tab) {
      $$('[data-mapa-tab]').forEach((b) => b.classList.toggle('activo', b === tab));
      $$('[data-mapa-panel]').forEach((p) => (p.hidden = p.dataset.mapaPanel !== tab.dataset.mapaTab));
    }
  });
  lienzo.addEventListener('change', (e) => {
    if (e.target.matches('.vc-orden, .vc-no-vigentes')) $('.vc-parches').innerHTML = listaParches();
    if (e.target.matches('.m-nombres')) {
      body.classList.toggle('m-sin-nombres', !e.target.checked);
      dibujar();
    }
  });

  // Barra superior y barra de tiempo.
  const seccion = $('#s-mapas');
  seccion.addEventListener('click', (e) => {
    const paso = e.target.closest('[data-mapa-paso]');
    const punto = e.target.closest('.mt-punto');
    if (paso) {
      // ‹ › saltan a la fecha anterior o siguiente de la barra (si la actual no está, a la más cercana).
      const fs = fechas().map(([d]) => d);
      const n = Number(paso.dataset.mapaPaso);
      let i = fs.indexOf(dia);
      if (i < 0) {
        const j = fs.findIndex((d) => d > dia);
        i = (j < 0 ? fs.length : j) - (n > 0 ? 1 : 0);
      }
      dia = fs[Math.max(0, Math.min(fs.length - 1, i + n))];
      dibujar();
    }
    if (punto) {
      dia = Number(punto.dataset.dia);
      dibujar();
    }
    if (e.target.closest('.mapa-editar')) setTimeout(() => {
      $('.mapa-editar').textContent = body.classList.contains('map-edicion') ? '✓ Terminar edición' : '✏️ Editar';
      $$('.m-hijo').forEach(pintarHijo);
    });
  });
  seccion.addEventListener('change', (e) => {
    if (e.target.matches('.mapa-ruta')) {
      ruta = e.target.value;
      dibujar();
    }
  });
  const caja = $('.mt-info');
  seccion.addEventListener('mouseover', (e) => {
    const p = e.target.closest('.mt-punto');
    caja.hidden = !p;
    if (!p) return;
    caja.innerHTML = `<b>${fecha(Number(p.dataset.dia))}</b><br>${p.dataset.cosas.split('\n').join('<br>')}`;
    caja.style.left = Math.min(p.offsetLeft, seccion.clientWidth - 260) + 'px';
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.m-plano');
    if (!b) return;
    b.closest('.flotante').hidden = true;
    abrirHijo(b.dataset.hijo, 90, 60);
  });

  $('.mt-siempre').innerHTML = SIN_FECHA.map((n) => `<span class="chip" data-nota="Lugar sin ninguna fecha antes en el texto: se ve siempre">${n}</span>`).join(' ');
  $('.vc-ubicaciones').innerHTML = LUGARES.filter((l) => !l.region).map((l) => `<li><span>⌖ ${l.n}</span><button class="chico" title="Centrar el mapa en el pin">◎</button><button class="chico" title="Mover el pin">✥</button><button class="chico" title="Quitar el pin (la ficha no se borra)">×</button></li>`).join('');
  new ResizeObserver(dibujar).observe(lienzo);
})();
