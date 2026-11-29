// Maqueta del códice: la pantalla. Dibuja la app de hoy (barra de título, navegación, explorador, ficha, Herramientas,
// barra de estado) con lo que propone docs/BRIEF-CODICE.md, a partir del modelo (modelo.js). Cada pantalla se abre por su
// `#id` (lista en PANTALLAS); desde ahí se navega libre. Lo que se cambia vive en memoria: «Reiniciar» o recargar
// vuelve al ejemplo. Desechable: fuera de la app y de las reglas de lint.

(function () {
  'use strict';

  const C = window.CODICE;
  const M = window.MODELO;
  const ICONOS = window.ICONOS;

  // ── Pantallas de la maqueta (la portada #indice las lista) ───────────────────────────────────────────────────────

  const PARTES = [
    { id: '4c.18', titulo: 'La base y la ficha', lista: true },
    { id: '4c.19', titulo: 'Vínculos, páginas y catálogo', lista: true },
    { id: '4c.20', titulo: 'Vistas, sistemas e integridad', lista: true },
    { id: '4c.21', titulo: 'Flujo de trabajo, mapas y repaso', lista: true },
    // 4d: la timeline nueva (BRIEF-TIMELINE 6.2), en tres tandas; las que faltan salen en gris.
    { id: '4d.2', titulo: 'Timeline: la base', lista: true, timeline: true },
    { id: '4d.3', titulo: 'Timeline: rutas, contexto e historias', lista: true, timeline: true },
    { id: '4d.4', titulo: 'Timeline: diseños, la chica, densidad, lo roto y el repaso', lista: true, timeline: true },
  ];

  const PANTALLAS = [
    {
      id: 'ficha',
      parte: '4c.18',
      titulo: 'La ficha de Personaje1',
      desc: 'Las tres caras de un vínculo (⇄ pareja, ↔ simétrica, ← calculada en «De otras fichas»), el historial de «Vive en», los datos de cada vínculo, la cadena, el estado y el ámbito; un chip roto, uno fuera de destino y uno a una descartada.',
      secciones: '2.2–2.5, 2.7, 2.8, 2.10, 3.1, 3.8, 6.A',
      fases: ['F1', 'F3', 'F4', 'F5'],
    },
    {
      id: 'ficha-editar',
      parte: '4c.18',
      titulo: 'La misma ficha en modo ✎',
      desc: 'Asas, menú y × de cada campo; un chip ⇄ no tiene ×. «Alternativa 9.2»: escribir la otra cara desde aquí.',
      secciones: '3.1, pregunta 9.2',
      fases: ['F1'],
    },
    {
      id: 'vinculo-datos',
      parte: '4c.18',
      titulo: 'Los datos de un vínculo',
      desc: 'El ⋯ de un chip: papel, desde y hasta (fecha o evento), parentesco y nota. Un ⇄ ofrece «Ir a donde está escrito» y «Escribirlo también aquí».',
      secciones: '2.5, 2.5.1, 2.7, 3.3',
      fases: ['F5'],
    },
    {
      id: 'vinculo-parentesco',
      parte: '4c.18',
      titulo: 'El parentesco de un vínculo',
      desc: 'El ⋯ de «Personaje2 · hija» en Parientes: la lista de parentescos. La otra ficha ve el inverso en forma neutra («padre o madre»), salvo que lo haya escrito ella.',
      secciones: '2.5.1, 3.3',
      fases: ['F5'],
    },
    {
      id: 'buscador',
      parte: '4c.18',
      titulo: 'El buscador con destino por tipo',
      desc: 'El «+» de «Familia»: primero los tipos del destino y lo del ámbito; aparte y en gris, las demás de la categoría; las descartadas no se ofrecen.',
      secciones: '2.2, 2.10, 2.11, 3.3',
      fases: ['F3', 'F4'],
    },
    {
      id: 'estado',
      parte: '4c.18',
      titulo: 'Estado, fuente y ámbito',
      desc: 'El menú de la cabecera: sin estado, borrador, propuesta, por confirmar, canon o descartada; de dónde salió la idea; del universo o de ciertas historias.',
      secciones: '2.10, 2.11, 3.8',
      fases: ['F3'],
    },
    {
      id: 'archivo',
      parte: '4c.18',
      titulo: '«Ver archivo»: cómo se guarda',
      desc: 'El .md de la ficha tal como quedaría en disco: un vínculo simple, uno con datos, un historial, estado, fuente y ámbito. Cambia al editar.',
      secciones: '4.1, 4.3, 4.6',
      fases: [],
    },
    {
      id: 'otra-cara',
      parte: '4c.18',
      titulo: 'Lo que se ve desde otras fichas',
      desc: 'Dos fichas lado a lado: Personaje8 recibe Familia1 ⇄ sin tener el campo; Personaje2 dice algo distinto que Familia1 y sabe un secreto desde Evento5, solo en la ruta A.',
      secciones: '2.4, 2.5, 2.7, 2.13, 3.1',
      fases: ['F1', 'F2', 'F5'],
    },
    {
      id: 'paginas',
      parte: '4c.19',
      titulo: 'Páginas y etapas de una ficha',
      desc: 'Personaje1 con sus páginas en pestañas (Pasado hasta Evento1, Ahora desde Evento1…) y en el explorador; «+» crea otra. Un enlace a una página cuenta para la ficha. «Alternativa 9.6»: las mismas páginas como secciones del cuerpo.',
      secciones: '2.12, 3.9, 4.6 · 9.6',
      fases: ['F7'],
    },
    {
      id: 'vinculo-nuevo',
      parte: '4c.19',
      titulo: '«+ Vínculo»',
      desc: 'Proceso2 suma un vínculo nuevo («Absorbe», que Energía1 ve como «Absorbido por») o uno que ya existe («Causas y efectos», «Sabe»), con su nota. Al agregarlo, la otra ficha lo muestra y fields.json lo guarda.',
      secciones: '2.13 (1 y 2), 3.10, 6.J',
      fases: ['F2'],
    },
    {
      id: 'campo-nuevo',
      parte: '4c.19',
      titulo: '«Crear nuevo campo» con relación',
      desc: 'Mentor, de tipo Relación: cómo se ve desde la otra ficha («Discípulos»), si es mutuo y qué datos lleva. «Ver archivo» muestra cómo queda en fields.json.',
      secciones: '3.6, 4.3',
      fases: ['F2'],
    },
    {
      id: 'familia',
      parte: '4c.19',
      titulo: 'Familia1 y su árbol genealógico',
      desc: 'Miembros con papel y desde, uno ⇄ escrito por el personaje, Fundador, Reliquias ⇄ y el árbol [Lista | Árbol] que sale solo de los parentescos escritos, con «Sin parentesco».',
      secciones: '3.2, 2.5.1',
      fases: ['F1', 'F5'],
    },
    {
      id: 'cat-faccion',
      parte: '4c.19',
      titulo: 'Catálogo · Miembros de una facción',
      desc: 'Facción1 con Miembros (rango, desde, hasta) ⇄ Afiliaciones: Personaje2 lo ve sin tener el campo.',
      secciones: '6.A.4',
      fases: ['F5'],
    },
    {
      id: 'cat-ocupacion',
      parte: '4c.19',
      titulo: 'Catálogo · Ocupación como relación',
      desc: 'Personaje5 ejerce Oficio1 desde 500; el oficio lo ve en «Quiénes lo ejercen». «Alternativa 9.10»: Ocupación sigue en texto y se agrega Oficio aparte.',
      secciones: '6.B.5 · 9.10',
      fases: ['F5'],
    },
    {
      id: 'cat-nombres',
      parte: '4c.19',
      titulo: 'Catálogo · Familia y Parientes',
      desc: '«Linaje» se llama Familia y admite varios; la «Familia» de hoy se llama Parientes y lleva parentesco.',
      secciones: '6.B.6, 6.B.7',
      fases: ['F5'],
    },
    {
      id: 'cat-cultura',
      parte: '4c.19',
      titulo: 'Catálogo · Una cultura en dos regiones',
      desc: 'Cultura1 vive en Región1 y Región2; cada región la ve en «Habitantes» ⇄.',
      secciones: '6.B.8, 6.D',
      fases: ['F5'],
    },
    {
      id: 'cat-batalla',
      parte: '4c.19',
      titulo: 'Catálogo · Bandos y comandantes',
      desc: 'Batalla1: Facción1 en el Norte contra Banda1 en el Sur, y un comandante por bando. La facción la ve en «Campañas» ⇄; los comandantes, en «Comandó».',
      secciones: '6.B.9, 6.D',
      fases: ['F5'],
    },
    {
      id: 'cat-bioma',
      parte: '4c.19',
      titulo: 'Catálogo · Bioma sale de las sugerencias',
      desc: '«+ Campo» de Especie1 ya no ofrece Bioma; Planta1, que lo tenía escrito, lo sigue mostrando.',
      secciones: '6.C.10, 4.5',
      fases: ['F5'],
    },
    {
      id: 'cat-habitat',
      parte: '4c.19',
      titulo: 'Catálogo · Una pareja repartida por tipo',
      desc: 'Planta1 y Especie1 dicen su Hábitat: Región1 pone la planta en Flora y el animal en Fauna.',
      secciones: '6.D, 2.4 regla 4',
      fases: ['F1'],
    },
    {
      id: 'cat-parejas',
      parte: '4c.19',
      titulo: 'Catálogo · Otras parejas',
      desc: 'Religión1 junta en Fieles lo que escribe y lo que dicen Personaje1 y Cultura1; las eras forman una línea con Era anterior ⇄ Era siguiente.',
      secciones: '6.D',
      fases: ['F1'],
    },
    {
      id: 'cat-limita',
      parte: '4c.19',
      titulo: 'Catálogo · Una simétrica entre lugares',
      desc: 'Región1 limita con Región2: Región2 lo ve en su propia fila «Limita con».',
      secciones: '6.E',
      fases: ['F1'],
    },
    {
      id: 'cat-capital',
      parte: '4c.19',
      titulo: 'Catálogo · Destino por tipo',
      desc: 'El buscador de Capital de País1: primero ciudades y aldeas; los demás lugares, aparte y en gris.',
      secciones: '6.G, 2.2',
      fases: ['F4'],
    },
    {
      id: 'cat-idiomas',
      parte: '4c.19',
      titulo: 'Catálogo · La misma clave en dos categorías',
      desc: '«Idiomas» de un personaje es «habla» (← en el idioma); el de un lugar es «se habla aquí» (⇄ «Dónde se habla»). Idioma1 junta todo.',
      secciones: '2.4 regla 8, 6.D',
      fases: ['F1'],
    },
    {
      id: 'cat-campo',
      parte: '4c.19',
      titulo: 'Catálogo · «+ Campo» con los bloques nuevos',
      desc: '«Causas y efectos» y, en «Para toda ficha», Estado, Fuente, Ámbito y Variante de; abajo, «Crear nuevo campo».',
      secciones: '6.I, 6.K',
      fases: ['F2', 'F3'],
    },
    {
      id: 'compatibilidad',
      parte: '4c.19',
      titulo: 'Una ficha escrita como hoy',
      desc: 'Personaje9, de antes del códice: un estado desconocido, Linaje de un valor, parientes sin parentesco o con uno fuera de la lista, Ocupación en texto («Convertir en enlace», «Crear la ficha») y una clave desconocida en un vínculo.',
      secciones: '4.1, 4.5, 4.6',
      fases: [],
    },
    {
      id: 'planilla',
      parte: '4c.20',
      titulo: 'La carpeta como planilla',
      desc: 'Personajes con sus subcategorías: columnas de campos (con su pareja ⇄), de la otra cara (← Lidera) y de toda ficha (Estado, Fuente, Ámbito). «+ Columna» elige campos, inversas y calculados; un clic en el título ordena; Herramientas filtra por estado y por ámbito. La descartada va al final.',
      secciones: '3.4, 3.8, 2.10, 2.11',
      fases: ['F6', 'F3'],
    },
    {
      id: 'arboles',
      parte: '4c.20',
      titulo: 'Árboles por campo padre',
      desc: 'Facciones «Por organización» (Facción1 › División1 › Unidad1) y Eventos «Por pertenencia» (Guerra1 › Campaña1 › Batalla1, Batalla2), como hoy «Por contención». Unidad2 y Unidad3 pertenecen una a la otra: el ciclo se corta en Unidad2 y se marca.',
      secciones: '2.6, 3.5',
      fases: ['F6', 'F4'],
    },
    {
      id: 'eras',
      parte: '4c.20',
      titulo: 'La línea de eras',
      desc: 'Historia y lore no arma un árbol: sus eras van en una línea (Era1 → Era2 → Era3), de «Era anterior» ⇄ «Era siguiente», escritas en un lado o en los dos.',
      secciones: '2.6, 3.5, 6.D',
      fases: ['F6'],
    },
    {
      id: 'diagrama',
      parte: '4c.20',
      titulo: 'Diagrama de un sistema de causas',
      desc: 'Sistema1 dibujado solo, de causa a efecto, con las cuatro piezas (Fuente de poder, Recipiente, Proceso, Fase): flechas con su nombre y su nota, «Se opone a» sin punta, cada caja con el color de su categoría y su estado. Arriba se eligen los vínculos («Todos» suma «Variante de»). Una caja se arrastra; un clic abre su vista previa.',
      secciones: '2.13, 3.7, 6.E, 6.I, 6.J',
      fases: ['F2'],
    },
    {
      id: 'nucleo',
      parte: '4c.20',
      titulo: 'Una pieza del sistema y «Ver en diagrama»',
      desc: 'Núcleo2 con «Causas y efectos»: produce Energía2 y viene de Núcleo1 (⇄, escrito en Núcleo1, «al madurar»). Al lado, sus vecinos a 1 o 2 saltos.',
      secciones: '2.13, 3.7, 6.I',
      fases: ['F2'],
    },
    {
      id: 'ambito',
      parte: '4c.20',
      titulo: 'Ámbito, variantes y descartadas',
      desc: 'El explorador en Obra2: lo del universo más lo de Obra2 (Personaje1, de Obra1, no se ve); las descartadas en gris y tachadas («Ocultar descartadas» en Herramientas). Energía1 (Obra2) hereda su ámbito de la carpeta Energías/Obra2 y es «Variante de» Energía1, que la ve en «Variantes».',
      secciones: '2.10, 2.11, 3.8, 6.K',
      fases: ['F3'],
    },
    {
      id: 'alertas',
      parte: '4c.20',
      titulo: 'Alertas: una de cada',
      desc: 'Las tres que ya existen y todas las nuevas (fuera de destino, más de uno, ciclo, fuera de ámbito, apunta a una descartada, datos distintos, fechas del vínculo y las dos de coherencia), cada una con sus acciones. «Intencional» la guarda en review.json y la esconde.',
      secciones: '2.9',
      fases: ['F3', 'F4', 'F5'],
    },
    {
      id: 'notas',
      parte: '4c.21',
      titulo: 'Notas del proyecto',
      desc: 'La sección Notas del explorador con Inicio (la portada del proyecto), Visión y Faro1. Una nota enlaza y se enlaza («Lo enlazan»), tiene cabecera libre que se conserva y no cuenta palabras del manuscrito. Clic derecho en Faro1 o el botón de la barra: «Convertir en ficha…»; el enlace de Inicio sigue funcionando.',
      secciones: '7.1',
      fases: ['W'],
    },
    {
      id: 'comentarios',
      parte: '4c.21',
      titulo: 'Comentarios del autor',
      desc: 'El capítulo 1 en el editor, con un %%comentario%% de una línea y uno de varias, apagados; la barra de estado cuenta las palabras sin ellos. Al lado, Personaje1, con un comentario en su ficha (y otro en su página Pasado y en Visión).',
      secciones: '7.2',
      fases: ['W'],
    },
    {
      id: 'pendientes',
      parte: '4c.21',
      titulo: 'Pendientes',
      desc: 'Lo que escribe el autor: casillas, (?), %%TODO …%% y > [!pendiente], cada uno con dónde, «Ir al texto» y sus fichas. Marcar una casilla escribe - [x] («Ver archivo»); un (?) se resuelve quitándolo. Filtros abiertos o hechos, por archivo y por ficha; contador en la navegación. «Alternativa 9.8»: como pestaña de Alertas.',
      secciones: '7.3 · 9.8',
      fases: ['W'],
    },
    {
      id: 'callouts',
      parte: '4c.21',
      titulo: 'Callouts',
      desc: 'La nota Visión con los seis tipos de fábrica (nota, aviso, pendiente, canon, propuesta, descartado), cada uno con su color y su ícono; «De dónde salió la idea» sale plegado (> [!nota]-) y se abre con un clic.',
      secciones: '7.4',
      fases: ['F3', 'W'],
    },
    {
      id: 'mapas',
      parte: '4c.21',
      titulo: 'Mapas: el mundo de un mapa y los portales',
      desc: 'Boceto sin pincel. Mapa1 dice su mundo (place: Mundo1); elegir la historia elige su mapa (Obra2 → Mapa2). La zona «La puerta de abajo» es un portal: abre Mapa2. Al lado, la ficha de Mundo1 con sus mapas, su calendario y sus historias (la otra cara). «Ver archivo»: map.json y hotspots.json.',
      secciones: '7.6',
      fases: ['M'],
    },
    // ── 4d: la timeline nueva (docs/BRIEF-TIMELINE.md, 6.2). `fuente` cambia el documento que cita la portada. ──
    {
      id: 'tl-metro',
      parte: '4d.2',
      fuente: 'BRIEF-TIMELINE',
      titulo: 'Obra3 en la Cronológica (Metro)',
      desc: 'La vista principal en el nivel Títulos: la columna de nombres con el camino de cada fila, los carriles pegados, separarse y unirse en ángulo recto, los cuatro finales, el tramo en espera de la Imperial, las pistas de contexto, la regla de dos pisos y el minimapa.',
      secciones: '3.2, 3.3 Cronológica, 3.7 (carriles), 3.11 Metro · preguntas 2, 3 y 13',
      fases: [],
    },
    {
      id: 'tl-niveles',
      parte: '4d.2',
      fuente: 'BRIEF-TIMELINE',
      titulo: 'Niveles de detalle con la rueda',
      desc: 'La misma vista desde lejos: la rueda pasa por Panorama, Estructura, Títulos y Tarjetas (con imágenes). Lo que no cabe se junta en un racimo con su número; pasar el mouse lo abre y un clic acerca hasta separarlo.',
      secciones: '3.4',
      fases: [],
    },
    {
      id: 'tl-flujo',
      parte: '4d.2',
      fuente: 'BRIEF-TIMELINE',
      titulo: 'Obra3 en el Flujo',
      desc: 'El orden del libro: capítulos como grupos, la decisión de tres opciones y las anidadas, la unión que espera a la más larga, el Eclipse como columna, los finales con imagen a la derecha, el ↶ del recuerdo y la escena sin fecha.',
      secciones: '3.3 Flujo, 3.11 Flujo · preguntas 1, 9 y 13',
      fases: [],
    },
    {
      id: 'tl-regla',
      parte: '4d.2',
      fuente: 'BRIEF-TIMELINE',
      titulo: 'La regla, el minimapa y el medidor',
      desc: 'La regla de dos pisos con los meses y la era, los cortes ≈ de tiempo muerto, la bandera de inicio y la última fecha, el cursor con su fecha, el minimapa que se arrastra, los avisos de borde, un preset que no cae en el vacío y el medidor (de El puente cortado a la Coronación).',
      secciones: '3.5',
      fases: [],
    },
    {
      id: 'tl-mouse',
      parte: '4d.2',
      fuente: 'BRIEF-TIMELINE',
      titulo: 'Mouse y teclado',
      desc: 'La tarjeta flotante con la distancia al anterior, la guía del contexto, una vida o un suceso que resaltan sus escenas, el foco del teclado (← → por la ruta actual, ↑ ↓ entre carriles, Enter, F, + −) y la vista previa al hacer clic.',
      secciones: '3.9 · pregunta 2',
      fases: [],
    },
    ...[
      ['tl-rutas', 'Rutas: la actual y «las demás»', '3.7', 'La ruta actual (Huida) con «las demás»: Mostrar, Atenuar u Ocultar, que deja el recorrido en una línea recta con muñones («› Asedio») que cambian de camino. Una ruta oculta deja su muñón «(oculta)»; ojo, línea y ↑ ↓ por ruta y por nivel en Rutas, y ordenar arrastrando un nombre.'],
      ['tl-contexto', 'Las cinco pistas de contexto', '3.6 · pregunta 4', 'Eras con fondo, Guerra1 › Campaña1 › Batalla1 y 2 plegables, vidas con sus cumpleaños, otras fechas y el calendario con estaciones. Los estados: propuesta, borrador, por confirmar y descartada; el ámbito.'],
      ['tl-globales', 'Globales y escenas compartidas', '3.7', 'El Eclipse y El mercado en la Cronológica y en el Flujo; la Tormenta de Obra1 con su Ruta B «sin eventos».'],
      ['tl-todas', '«Todas» las historias y el eje', '3.8', 'Obra1, Obra2 (de Calendario2, uno tras otro) y Obra3, cada una en su bloque; plegar una historia a su carril resumen; el eje.'],
      ['tl-sin-ubicar', '«Sin ubicar» y otro eje', '3.8 · alternativa «Sin vínculo»', 'Calendario2 sin vínculo: el bloque de Obra2 lo dice y ofrece verlo con su eje; sus eventos van a «Sin ubicar», con el motivo, la acción y el color de su ruta.'],
      ['tl-menu', 'Clic derecho', '3.10', 'Los menús de un evento, de una ruta, del contexto y del lienzo; «Dividir aquí» y «Unir aquí» con lo que van a escribir; «Suceso global», Destacar, Línea y Color con «Ver archivo».'],
      ['tl-resaltar', 'Resaltar fichas', '3.12 (Resaltar)', 'Personaje2 resaltado (presente, lugar o enlazada) y lo demás atenuado; el buscador de fichas; el bloque «Recorrido» de una ficha lleva de vuelta aquí.'],
    ].map(([id, titulo, secciones, desc]) => ({ id, parte: '4d.3', fuente: 'BRIEF-TIMELINE', titulo, desc, secciones, fases: [] })),
    ...[
      ['tl-vertical', 'Las dos vistas en vertical', '3.3 Vertical, 3.11 Infografía', 'La Cronológica y el Flujo con el tiempo (o el orden) hacia abajo: los carriles son columnas con sus nombres fijos arriba, las pistas a la izquierda, la regla y el minimapa a la derecha, y los títulos a la derecha del nodo. La Infografía: el Flujo vertical con «las demás: ocultar», con tarjetas grandes numeradas a cada lado de una sola línea.'],
      ['tl-disenos', 'Diseños de fábrica y propios', '3.11', 'Herramientas › Diseño: una miniatura de cada diseño (Metro, Flujo, Infografía y Compacta) dibujada con los datos del proyecto, y debajo los propios; «Bandas» es uno de hoy, leído como Metro con las pistas abajo. «Duplicar y ajustar…» abre una ventana flotante con las opciones (vista, orientación, detalle, nodo, campos de la tarjeta, color según, conector, pistas arriba o abajo, fondo de eras y densidad) y el lienzo es la vista previa en vivo. Renombrar, borrar, guardar como preset, exportar e importar muestran «Ver archivo».'],
      ['tl-herramientas', 'Herramientas completo', '3.12', 'El panel de Herramientas entero en su orden nuevo (Vista, Mostrar, Resaltar, Rutas y Diseño) y la columna plegada con lo más usado: Ir a la última fecha, Todo, Vista y Detalle (estos dos abren su lista al lado). Un botón de la barra y el de «Ocultar Herramientas» la pliegan y la abren.'],
      ['tl-chica', 'La timeline chica', '3.13'],
      ['tl-grande', 'Un proyecto grande', '3.14, 3.11 Compacta'],
      ['tl-roto', 'Lo roto', '3.15'],
      ['tl-archivo', '«Ver archivo» de la timeline', '4.3', '«Ver archivo» con lo que guarda la timeline: settings.json › timeline (el diseño elegido, los propios —uno de ellos de hoy— y lo de siempre), el preset de un diseño, cómo se lee un diseño de hoy y cómo queda al editarlo, y ui.json › timeline con las claves nuevas.'],
    ].map(([id, titulo, secciones, desc = '']) => ({ id, parte: '4d.4', fuente: 'BRIEF-TIMELINE', titulo, desc, secciones, fases: [] })),
  ];

  const FASES = [
    ['F1', 'La otra cara: relaciones declaradas, «De otras fichas», chips ⇄, cadena, conteos, «Participa en» con el manuscrito'],
    ['F2', 'Vínculos libres: «+ Vínculo», relaciones propias, nota del vínculo, «Causas y efectos», Diagrama'],
    ['F3', 'Estado y ámbito: estado de canon y fuente, descartada = archivada, ámbito, variantes, callouts'],
    ['F4', 'Integridad: destino por tipo, fuera de destino, más de uno, ciclos, coherencias'],
    ['F5', 'Datos del vínculo y tiempo: papel, bando, rango, parentesco, desde y hasta, historial, árbol, cambios A a C'],
    ['F6', 'Consultas: Planilla y árboles por campo padre'],
    ['F7', 'Páginas y etapas de una ficha'],
    ['W', 'Flujo de trabajo: Notas, comentarios, Pendientes, callouts'],
    ['M', 'Mapas (etapa 5): el mundo de un mapa y los portales'],
  ];

  // ── Estado ───────────────────────────────────────────────────────────────────────────────────────────────────────

  let proyecto = M.crearProyecto();
  let idx = M.indexar(proyecto);

  const ui = {
    pantalla: 'indice',
    panes: [],
    foco: 0,
    pop: null,
    archivo: false,
    fases: false,
    alternativa: false,
    // Alternativa de la parte 9 que tiene la pantalla abierta (9.6, 9.10: cambian los datos); gana sobre la 9.2.
    altId: null,
    base: null,
    // «Cambios»: marca cada cambio de la parte 6 con lo que había antes.
    cambios: false,
    arbolLista: new Set(),
    abiertas: new Set(['Worldbuilding', 'Worldbuilding/Personajes', 'Worldbuilding/Personajes/Protagonistas']),
    expandidas: new Set(),
    plegados: new Set(),
    tema: leerTema(),
    // 4c.20: la vista central (las fichas o el panel Alertas), el filtro de historia del explorador (2.11), «Ocultar
    // descartadas» (3.8), la vista de cada carpeta (lo que guardaría `local/ui.json`) y lo intencional (review.json).
    vista: 'fichas',
    historia: null,
    ocultarDescartadas: false,
    vistas: {},
    diagPos: {},
    diagClaves: {},
    alertasFiltro: 'todas',
    intencionales: new Set(),
    mostrarIntencionales: false,
    alertaAbierta: null,
    // 4c.21: el árbol del explorador (Worldbuilding o Manuscrito), la sección Notas, el panel Pendientes con sus filtros,
    // la línea que «Ir al texto» resalta, los callouts plegados que se abrieron y el mapa a la vista.
    explorador: 'worldbuilding',
    notasAbiertas: true,
    manuscritoAbiertas: new Set(['Manuscrito', 'Manuscrito/Obra1', 'Manuscrito/Obra2']),
    pendFiltro: 'abiertos',
    pendArchivo: '',
    pendFicha: '',
    pendUltimo: null,
    resaltar: null,
    calloutsAbiertos: new Set(),
    mapa: 'Mapa1',
    mapaHistoria: 'Obra1',
    mapaAtras: [],
  };

  function leerTema() {
    try {
      return localStorage.getItem('codice-tema') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }

  function guardarTema() {
    try {
      localStorage.setItem('codice-tema', ui.tema);
    } catch {
      /* sin almacenamiento: el tema vuelve al de fábrica al recargar */
    }
  }

  const rutaDe = (nombre) => Object.keys(proyecto.fichas).find((r) => M.nombreDe(r) === nombre) || null;
  const P_SECUNDARIOS = 'Worldbuilding/Personajes/Secundarios';
  // Un panel muestra una ficha, la ventana de una carpeta (4c.20) o una ficha y sus vecinos en un diagrama (3.7).
  const nuevoPane = (ruta, editando = false, pagina = null) => ({ vista: 'ficha', ruta, carpeta: null, saltos: 1, atras: [], adelante: [], editando, pagina });
  const nuevaCarpeta = (carpeta) => ({ ...nuevoPane(null), vista: 'carpeta', carpeta });
  const nuevosVecinos = (ruta, saltos = 1) => ({ ...nuevoPane(ruta), vista: 'vecinos', saltos });
  // 4c.21: un texto (un archivo del manuscrito o una nota), en el editor.
  const nuevoTexto = (ruta) => ({ ...nuevoPane(ruta), vista: 'texto' });
  // El historial de atrás y adelante guarda lugares: la ruta de una ficha, `carpeta:…`, `vecinos:…` o `texto:…`.
  const lugarDe = (pane) =>
    pane.vista === 'carpeta' ? `carpeta:${pane.carpeta}` : pane.vista === 'vecinos' ? `vecinos:${pane.ruta}` : pane.vista === 'texto' ? `texto:${pane.ruta}` : pane.ruta;
  function irALugar(pane, lugar) {
    pane.pagina = null;
    if (lugar.startsWith('texto:')) {
      pane.vista = 'texto';
      pane.ruta = lugar.slice('texto:'.length);
    } else if (lugar.startsWith('carpeta:')) {
      pane.vista = 'carpeta';
      pane.carpeta = lugar.slice('carpeta:'.length);
    } else if (lugar.startsWith('vecinos:')) {
      pane.vista = 'vecinos';
      pane.ruta = lugar.slice('vecinos:'.length);
    } else {
      pane.vista = 'ficha';
      pane.ruta = lugar;
    }
  }
  function moverA(pane, lugar) {
    const actual = lugarDe(pane);
    if (actual === lugar) return;
    if (actual) pane.atras.push(actual);
    pane.adelante = [];
    irALugar(pane, lugar);
  }

  // El cambio de la parte 6 que trae un campo (o lo que había antes), para el interruptor «Cambios».
  const TIPO_CAMBIO = { A: 'nuevo', B: 'cambia', C: 'ya no se sugiere', D: 'ahora pareja ⇄', E: 'simétrica ↔', G: 'destino por tipo', I: 'nuevo', J: 'tipo nuevo', K: 'nuevo' };
  function cambioDe(def) {
    if (!def) return null;
    if (def.cambio) return def.cambio;
    if (def.antes) return `antes «${def.antes}» · 6.${def.nuevo}`;
    if (def.nuevo) return `${TIPO_CAMBIO[def.nuevo[0]] || 'nuevo'} · 6.${def.nuevo}`;
    return null;
  }
  const marcaCambio = (texto) => (ui.cambios && texto ? `<span class="cambio" title="Cambio que propone BRIEF-CODICE (parte 6)">${esc(texto)}</span>` : '');

  // ── Utilidades de HTML ───────────────────────────────────────────────────────────────────────────────────────────

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function ico(nombre, tam = 'var(--size-icon)') {
    const nodos = ICONOS[nombre];
    if (!nodos) return '';
    const hijos = nodos
      .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}/>`)
      .join('');
    return `<svg class="ico" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="width:${tam};height:${tam}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${hijos}</svg>`;
  }
  const icoChico = (n) => ico(n, 'var(--size-icon-small)');
  const fase = (f) => (f ? ` data-fase="${esc(f)}"` : '');
  const attrs = (o) =>
    Object.entries(o)
      .filter(([, v]) => v !== undefined && v !== null && v !== false)
      .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
      .join('');

  function boton(icono, etiqueta, extra = {}) {
    return `<button type="button" class="icon-button"${attrs({ title: etiqueta, 'aria-label': etiqueta, ...extra })}>${ico(icono)}</button>`;
  }

  const nombreCategoria = (cat) => (C.categorias[cat] ? C.categorias[cat].nombre : cat || '—');
  const listaConY = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} o ${xs.at(-1)}`);

  // ── La timeline nueva (4d.2): la pantalla vive en timeline.js; se crea la primera vez que se usa ─────────────────

  let tlv = null;
  const TLV = () =>
    tlv ||
    (tlv = window.TL_VISTA({
      esc,
      ico,
      icoChico,
      contenedor,
      aviso,
      render,
      proyecto: () => proyecto,
      abrirFicha: (x) => {
        const ruta = proyecto.fichas[x] ? x : rutaDe(x);
        if (!ruta) return;
        ui.vista = 'fichas';
        ui.panes = [nuevoPane(ruta)];
        ui.foco = 0;
        abrirCarpetasDe(ruta);
        render();
      },
      abrirTexto: (archivo) => abrirTexto(0, archivo),
      // 4d.3: abrir «Ver archivo» (lo que escribe el clic derecho) y volver a la timeline desde una ficha.
      verArchivo: () => {
        ui.archivo = true;
        render();
      },
      verTimeline: () => {
        ui.vista = 'timeline';
        ui.pop = null;
        render();
      },
      plegar: (id, si) => (si ? ui.plegados.add(id) : ui.plegados.delete(id)),
    }));
  const enTimeline = () => ui.pantalla === 'app' && ui.vista === 'timeline';

  // ── Raíz ─────────────────────────────────────────────────────────────────────────────────────────────────────────

  // Un campo con foco que se reemplaza dispara su `change` en medio del dibujo: ese pedido se deja para después.
  let dibujando = false;
  let pendiente = false;
  function render() {
    if (dibujando) {
      pendiente = true;
      return;
    }
    dibujando = true;
    try {
      const guardado = guardarFocoYScroll();
      idx = M.indexar(proyecto);
      document.documentElement.dataset.theme = ui.tema;
      document.body.classList.toggle('fases', ui.fases);
      document.getElementById('app').innerHTML = ui.pantalla === 'indice' ? htmlIndice() : htmlApp();
      restaurarFocoYScroll(guardado);
      if (enTimeline()) TLV().dibujar();
    } finally {
      dibujando = false;
    }
    if (pendiente) {
      pendiente = false;
      render();
    }
  }

  function guardarFocoYScroll() {
    const activo = document.activeElement;
    const foco = activo && activo.dataset ? activo.dataset.foco : null;
    const sel = foco && 'selectionStart' in activo ? [activo.selectionStart, activo.selectionEnd] : null;
    const scroll = {};
    document.querySelectorAll('[data-scroll]').forEach((el) => {
      scroll[el.dataset.scroll] = el.scrollTop;
    });
    return { foco, sel, scroll };
  }

  function restaurarFocoYScroll({ foco, sel, scroll }) {
    document.querySelectorAll('[data-scroll]').forEach((el) => {
      if (scroll[el.dataset.scroll] !== undefined) el.scrollTop = scroll[el.dataset.scroll];
    });
    const enfocar = document.querySelector(foco ? `[data-foco="${CSS.escape(foco)}"]` : '[data-autofoco]');
    if (enfocar) {
      enfocar.focus({ preventScroll: true });
      if (sel && 'setSelectionRange' in enfocar) enfocar.setSelectionRange(sel[0], sel[1]);
    }
  }

  function htmlApp() {
    const archivo = ui.archivo ? ' archivo' : '';
    // La timeline va sin explorador, como hoy (3.2).
    const tl = ui.vista === 'timeline';
    // La columna plegada de Herramientas (BRIEF-TIMELINE 3.12): solo en la timeline y sin «Ver archivo».
    const rail = tl && !ui.archivo && TLV().herrPlegada();
    return `<div class="shell${archivo}${tl ? ' sin-explorador' : ''}${rail ? ' herr-plegada' : ''}">
      ${htmlTitlebar()}
      ${htmlNav()}
      ${tl ? '' : `${htmlExplorer()}<div class="divider" style="grid-row:2;grid-column:3"></div>`}
      <main class="central">
        ${tl ? TLV().html() : ui.vista === 'alertas' ? htmlAlertas() : ui.vista === 'pendientes' ? htmlPendientes() : ui.vista === 'mapas' ? htmlMapas() : `<div class="panes">${ui.panes.map(htmlPane).join('')}</div>`}
        ${htmlStatus()}
      </main>
      <div class="divider" style="grid-row:1/-1;grid-column:5"></div>
      ${htmlTools()}
    </div>`;
  }

  // ── Barra de título y barra de la maqueta ────────────────────────────────────────────────────────────────────────

  function alternativaDisponible() {
    if (ui.pantalla === 'indice') return null;
    if (ui.altId) return { id: ui.altId, texto: `Alternativa ${ui.altId}` };
    if (ui.panes.some((p) => p.editando)) return { id: '9.2', texto: 'Alternativa 9.2' };
    return null;
  }

  // Una alternativa con datos distintos trabaja sobre una copia del proyecto; al apagarla vuelve el de antes.
  function ponerAlternativa(encendida) {
    if (ui.altId && encendida && !ui.base) {
      ui.base = proyecto;
      proyecto = M.aplicarAlternativa(proyecto, ui.altId);
    } else if (!encendida && ui.base) {
      proyecto = ui.base;
      ui.base = null;
    }
    ui.alternativa = encendida;
    for (const p of ui.panes) {
      if (p.vista === 'carpeta' || p.vista === 'texto') continue;
      if (!proyecto.fichas[p.ruta]) p.ruta = p.atras.find((r) => proyecto.fichas[r]) || Object.keys(proyecto.fichas)[0];
      if (p.pagina && !M.paginasDe(proyecto, p.ruta).some((x) => x.nombre === p.pagina)) p.pagina = null;
    }
  }

  function htmlTitlebar() {
    const enApp = ui.pantalla !== 'indice';
    // En la timeline no hay fases ni cambios del códice: la barra trae los interruptores de sus preguntas (6.1).
    const tl = enTimeline();
    const alt = alternativaDisponible();
    const b = (act, icono, texto, pulsado) =>
      `<button type="button" data-act="${act}"${pulsado === undefined ? '' : ` aria-pressed="${pulsado}"`}>${icoChico(icono)}${esc(texto)}</button>`;
    return `<header class="titlebar">
      <span class="emblem">${ico('book-open', 'var(--size-titlebar-emblem)')}</span>
      <span class="text">Códice de ejemplo — NarraLith</span>
      <div class="maqueta-bar" title="Controles de la maqueta: no son parte de la app">
        <span class="label">Maqueta</span>
        ${b('ir-indice', 'list', 'Índice', ui.pantalla === 'indice')}
        ${b('tema', ui.tema === 'dark' ? 'sun' : 'moon', ui.tema === 'dark' ? 'Claro' : 'Oscuro')}
        ${enApp && !tl ? b('fases', 'layers', 'Fases', ui.fases) : ''}
        ${enApp && !tl ? b('cambios', 'diff', 'Cambios', ui.cambios) : ''}
        ${tl ? TLV().htmlBarra() : ''}
        ${alt ? b('alternativa', 'lightbulb', alt.texto, ui.alternativa) : ''}
        ${enApp ? b('archivo', 'file-code', 'Ver archivo', ui.archivo) : ''}
        ${b('reiniciar', 'rotate-ccw', 'Reiniciar')}
      </div>
    </header>`;
  }

  // ── Navegación ───────────────────────────────────────────────────────────────────────────────────────────────────

  // Las alertas que cuentan: las intencionales no suman al contador (como hoy, §6.6).
  const alertasActivas = () => M.alertas(proyecto, idx).filter((a) => !ui.intencionales.has(a.id));

  // Pendientes (7.3): lo que escribe el autor. Los abiertos cuentan; los hechos no.
  const pendientesAbiertos = () => M.pendientes(proyecto).filter((x) => !x.hecho);
  // Alternativa 9.8: Pendientes no tiene botón propio; va como pestaña de Alertas.
  const comoPestana = () => ui.altId === '9.8' && ui.alternativa;

  function htmlNav() {
    const n = alertasActivas().length;
    const np = pendientesAbiertos().length;
    const pronto = (texto) => ({ 'data-act': 'aviso', 'data-texto': texto });
    const enTexto = ui.vista === 'fichas';
    const alertasPulsado = ui.vista === 'alertas' || (comoPestana() && ui.vista === 'pendientes');
    const badgeAlertas = comoPestana() ? `<span class="badge wide"${fase('9.8')}>${n} · ${np}</span>` : `<span class="badge">${n}</span>`;
    const tituloAlertas = comoPestana() ? `Alertas (${n}) y Pendientes (${np})` : 'Alertas';
    const pendientesBoton = comoPestana()
      ? ''
      : `<button type="button" class="icon-button" title="Pendientes (${np})" aria-label="Pendientes" aria-pressed="${ui.vista === 'pendientes'}" data-act="vista-pendientes"${fase('W')}>${ico('list-checks')}<span class="badge">${np}</span></button>`;
    return `<nav class="nav" aria-label="Navegación">
      <div class="head">${boton('menu', 'Mostrar u ocultar el explorador', { 'aria-pressed': 'true' })}</div>
      <div class="group">
        ${boton('pen-line', 'Manuscrito', { 'aria-pressed': String(enTexto && ui.explorador === 'manuscrito'), 'data-act': 'vista-manuscrito' })}
        ${boton('globe', 'Worldbuilding', { 'aria-pressed': String(enTexto && ui.explorador === 'worldbuilding'), 'data-act': 'vista-fichas' })}
        ${boton('git-commit-horizontal', 'Línea de tiempo', { 'aria-pressed': String(ui.vista === 'timeline'), 'data-act': 'vista-timeline' })}
        ${boton('calendar', 'Calendario', pronto('El calendario no cambia con el códice (las fases lunares quedan para más adelante, 7.7). Su vínculo con el mundo (linkedPath) se ve en la ficha de Mundo1 y en «Ver archivo» de Mapas.'))}
        ${boton('map', 'Mapas', { 'aria-pressed': String(ui.vista === 'mapas'), 'data-act': 'vista-mapas' })}
        ${boton('network', 'Grafo', pronto('El grafo del proyecto es la etapa 7. El Diagrama de un sistema está en la ventana de su carpeta (Herramientas › Ver › Diagrama) y en «Ver en diagrama» de una ficha (3.7).'))}
      </div>
      <div class="group bottom">
        ${pendientesBoton}
        <button type="button" class="icon-button" title="${esc(tituloAlertas)}" aria-label="Alertas" aria-pressed="${alertasPulsado}" data-act="vista-alertas">${ico('triangle-alert')}${badgeAlertas}</button>
        ${boton('git-branch', 'Versiones', pronto('Versiones es la etapa 6: no cambia con el códice.'))}
        ${boton('settings', 'Ajustes', pronto('Ajustes no cambia en esta parte de la maqueta.'))}
      </div>
    </nav>`;
  }

  // ── Explorador de Worldbuilding ──────────────────────────────────────────────────────────────────────────────────

  function arbol() {
    const hijos = new Map();
    const asegurar = (dir) => {
      if (hijos.has(dir)) return;
      hijos.set(dir, { carpetas: [], fichas: [] });
      if (dir.includes('/')) {
        const padre = M.carpetaDe(dir);
        asegurar(padre);
        if (!hijos.get(padre).carpetas.includes(dir)) hijos.get(padre).carpetas.push(dir);
      }
    };
    // La carpeta de páginas de una ficha (2.12) no es una carpeta más: sus páginas cuelgan de la fila de la ficha.
    for (const dir of Object.keys(proyecto.carpetas)) if (!M.esCarpetaDePaginas(proyecto, dir)) asegurar(dir);
    for (const ruta of Object.keys(proyecto.fichas)) {
      asegurar(M.carpetaDe(ruta));
      hijos.get(M.carpetaDe(ruta)).fichas.push(ruta);
    }
    for (const h of hijos.values()) h.fichas.sort((a, b) => M.nombreDe(a).localeCompare(M.nombreDe(b), 'es', { numeric: true }));
    return hijos;
  }

  // La sección Notas del explorador (7.1): toda .md fuera de Manuscrito, Worldbuilding e Imagenes. Va en los dos árboles.
  function filasNotas(seleccion) {
    const rutas = Object.keys(proyecto.notas).sort((a, b) => (a === 'Notas/Inicio.md' ? -1 : b === 'Notas/Inicio.md' ? 1 : a.localeCompare(b, 'es')));
    const abierta = ui.notasAbiertas;
    const cabeza = `<div class="tree-row section-row" style="--depth:0" data-act="notas-plegar" title="Notas del proyecto (7.1): ni manuscrito ni ficha"${fase('W')}><span class="twist">${icoChico(abierta ? 'chevron-down' : 'chevron-right')}</span><span class="icon">${icoChico('sticky-note')}</span><span class="name">Notas</span><span class="row-count">${rutas.length}</span></div>`;
    if (!abierta) return [cabeza];
    return [
      cabeza,
      ...rutas.map((r) => {
        const sel = r === seleccion;
        const inicio = r === 'Notas/Inicio.md';
        return `<div class="tree-row${sel ? ' selected' : ''}" style="--depth:1" data-act="abrir-texto" data-ruta="${esc(r)}" data-nota="${esc(r)}" title="${esc(inicio ? 'La portada del proyecto: los proyectos nuevos la traen (7.1). Clic derecho: «Convertir en ficha…»' : `${M.nombreDe(r)}.md · clic derecho: «Convertir en ficha…»`)}"><span class="guide" style="--level:0"></span><span class="twist"></span><span class="icon">${icoChico(inicio ? 'book-open' : 'file-text')}</span><span class="name">${esc(M.nombreDe(r))}.md</span></div>`;
      }),
    ];
  }

  // El árbol del manuscrito (como hoy), con sus historias; los archivos abren en el editor (4c.21).
  function htmlExplorerManuscrito() {
    const paneFoco = ui.vista === 'fichas' ? ui.panes[ui.foco] : null;
    const seleccion = paneFoco && paneFoco.vista === 'texto' ? paneFoco.ruta : null;
    const filas = [];
    const guias = (depth) => Array.from({ length: depth }, (_, l) => `<span class="guide" style="--level:${l}"></span>`).join('');
    const carpetas = [...new Set(proyecto.manuscrito.map((c) => M.carpetaDe(c.archivo)))];
    const raizAbierta = ui.manuscritoAbiertas.has('Manuscrito');
    filas.push(`<div class="tree-row" style="--depth:0" data-act="ms-carpeta" data-ruta="Manuscrito"><span class="twist">${icoChico(raizAbierta ? 'chevron-down' : 'chevron-right')}</span><span class="icon">${icoChico(raizAbierta ? 'folder-open' : 'folder')}</span><span class="name">Manuscrito</span></div>`);
    if (raizAbierta) {
      for (const dir of carpetas) {
        const abierta = ui.manuscritoAbiertas.has(dir);
        const hist = C.historiasCarpeta[dir];
        filas.push(
          `<div class="tree-row" style="--depth:1" data-act="ms-carpeta" data-ruta="${esc(dir)}" title="${esc(hist ? `Historia ${M.nombreDe(dir)} (§7.5)` : dir)}">${guias(1)}<span class="twist">${icoChico(abierta ? 'chevron-down' : 'chevron-right')}</span><span class="icon">${icoChico('book-open')}</span><span class="name">${esc(M.nombreDe(dir))}</span></div>`,
        );
        if (!abierta) continue;
        for (const cap of proyecto.manuscrito.filter((c) => M.carpetaDe(c.archivo) === dir)) {
          const sel = cap.archivo === seleccion;
          filas.push(
            `<div class="tree-row${sel ? ' selected' : ''}" style="--depth:2" data-act="abrir-texto" data-ruta="${esc(cap.archivo)}">${guias(2)}<span class="twist"></span><span class="icon">${icoChico('file-text')}</span><span class="name">${esc(M.nombreDe(cap.archivo))}.md</span></div>`,
          );
        }
      }
    }
    filas.push(...filasNotas(seleccion));
    const pronto = (t) => ({ 'data-act': 'aviso', 'data-texto': t });
    return `<aside class="explorer">
      <div class="bar"><span class="title">Manuscrito</span>
        ${boton('file-plus', 'Nuevo archivo', pronto('Crear archivos no es parte de esta maqueta.'))}
        ${boton('chevrons-down-up', 'Plegar todo', { 'data-act': 'ms-plegar-todo' })}
      </div>
      <div class="tree" data-scroll="arbol-ms">${filas.join('')}</div>
    </aside>`;
  }

  function htmlExplorer() {
    if (ui.explorador === 'manuscrito') return htmlExplorerManuscrito();
    const hijos = arbol();
    const paneFoco = ui.vista === 'fichas' ? ui.panes[ui.foco] : null;
    const seleccion = paneFoco ? (paneFoco.vista === 'carpeta' ? paneFoco.carpeta : paneFoco.vista === 'texto' ? null : paneFoco.ruta) : null;
    // El filtro de historia (2.11) y «Ocultar descartadas» (3.8): lo que no pasa no se dibuja.
    const seVe = (ruta, esCarpeta) =>
      M.seVeEnHistoria(proyecto, esCarpeta ? `${ruta}/x.md` : ruta, ui.historia) && (esCarpeta || !ui.ocultarDescartadas || M.estadoDe(proyecto, ruta) !== 'discarded');
    const filas = [];
    const guiasDe = (depth) => Array.from({ length: depth }, (_, l) => `<span class="guide" style="--level:${l}"></span>`).join('');
    const filaPaginas = (ruta, depth) => {
      for (const p of M.paginasDe(proyecto, ruta)) {
        const sel = paneFoco && paneFoco.ruta === ruta && paneFoco.pagina === p.nombre;
        filas.push(
          `<div class="tree-row${sel ? ' selected' : ''}" style="--depth:${depth}" data-act="abrir" data-ruta="${esc(ruta)}" data-pagina="${esc(p.nombre)}" title="${esc(`Página de ${M.nombreDe(ruta)} (2.12)`)}">${guiasDe(depth)}<span class="twist"></span><span class="icon">${icoChico('file-text')}</span><span class="name"${fase('F7')}>${esc(p.nombre)}.md</span></div>`,
        );
      }
    };
    const fila = (ruta, depth, esCarpeta) => {
      const cat = M.categoriaDe(proyecto, esCarpeta ? `${ruta}/x.md` : ruta);
      const guias = Array.from({ length: depth }, (_, l) => `<span class="guide" style="--level:${l}"></span>`).join('');
      const abierta = ui.abiertas.has(ruta);
      let icono;
      if (ruta === 'Worldbuilding') icono = `<span class="icon">${icoChico(abierta ? 'folder-open' : 'folder')}</span>`;
      else if (esCarpeta && depth === 1) icono = `<span class="icon family" style="--family-color:var(--color-family-${cat})">${icoChico(C.categorias[cat] ? C.categorias[cat].icono : 'shapes')}</span>`;
      else if (esCarpeta) icono = `<span class="icon family" style="--family-color:var(--color-family-${cat})">${icoChico(abierta ? 'folder-open' : 'folder')}</span>`;
      else icono = `<span class="icon family" style="--family-color:var(--color-family-${cat})">${icoChico('file-text')}</span>`;
      const descartada = !esCarpeta && M.estadoDe(proyecto, ruta) === 'discarded';
      const nombre = esCarpeta ? ruta.replace(/^.*\//, '') : `${M.nombreDe(ruta)}.md`;
      const conPaginas = !esCarpeta && M.paginasDe(proyecto, ruta).length > 0;
      const twist = esCarpeta
        ? `<span data-act="carpeta" data-ruta="${esc(ruta)}" title="Abrir o cerrar">${icoChico(abierta ? 'chevron-down' : 'chevron-right')}</span>`
        : conPaginas
          ? `<span data-act="carpeta" data-ruta="${esc(ruta)}" title="Mostrar u ocultar sus páginas"${fase('F7')}>${icoChico(abierta ? 'chevron-down' : 'chevron-right')}</span>`
          : '';
      const sel = ruta === seleccion && !(paneFoco && paneFoco.pagina);
      filas.push(
        `<div class="tree-row${sel ? ' selected' : ''}${descartada ? ' discarded' : ''}" style="--depth:${depth}" data-act="${esCarpeta ? (ruta === 'Worldbuilding' ? 'carpeta' : 'abrir-carpeta') : 'abrir'}" data-ruta="${esc(ruta)}" title="${esc(descartada ? `${nombre}: descartada (2.10)` : nombre)}">${guias}<span class="twist">${twist}</span>${icono}<span class="name"${descartada ? fase('F3') : ''}>${esc(nombre)}</span></div>`,
      );
      if (conPaginas && abierta) filaPaginas(ruta, depth + 1);
      if (esCarpeta && abierta) {
        const h = hijos.get(ruta);
        for (const c of h.carpetas) if (seVe(c, true)) fila(c, depth + 1, true);
        // Las descartadas van al final de las listas (2.10).
        const fichas = h.fichas.filter((f) => seVe(f, false));
        const ultima = (f) => (M.estadoDe(proyecto, f) === 'discarded' ? 1 : 0);
        for (const f of [...fichas].sort((a, b) => ultima(a) - ultima(b))) fila(f, depth + 1, false);
      }
    };
    fila('Worldbuilding', 0, true);
    filas.push(...filasNotas(paneFoco && paneFoco.vista === 'texto' ? paneFoco.ruta : null));
    const pronto = (t) => ({ 'data-act': 'aviso', 'data-texto': t });
    const historiaAbierta = ui.pop && ui.pop.tipo === 'historia';
    const opcion = (valor, texto, ayuda) =>
      `<button type="button" class="pop-item" role="menuitemradio" aria-checked="${(ui.historia || '') === valor}" data-act="poner-historia" data-valor="${esc(valor)}">${esc(texto)}${ayuda ? `<span class="help">${esc(ayuda)}</span>` : ''}</button>`;
    const popHistoria = historiaAbierta
      ? `<div class="pop" data-pop>
          <p class="pop-title"${fase('F3')}>Historia</p>
          <div class="pop-list">${opcion('', 'Todas las historias', 'como hoy')}${C.historias.map((h) => opcion(h, h, 'lo del universo + lo de esta historia')).join('')}</div>
          <p class="pop-note">El mismo filtro de historia del manuscrito (§7.5), ahora también en Worldbuilding (2.11).</p>
        </div>`
      : '';
    return `<aside class="explorer">
      <div class="bar"><span class="title">Worldbuilding</span>
        ${boton('list-tree', 'Por carpetas o por campo padre', pronto('Los árboles por campo padre están en la ventana de cada carpeta: «Por organización», «Por pertenencia», «Por contención» (3.5).'))}
        ${boton('file-plus', 'Nueva ficha', pronto('Crear fichas no es parte de esta maqueta.'))}
        ${boton('chevrons-down-up', 'Plegar todo', { 'data-act': 'plegar-todo' })}
      </div>
      <div class="story-row"><span class="story-label">Historia</span><span class="anchor"><button type="button" class="story-button${ui.historia ? ' on' : ''}" data-act="pop-historia" aria-expanded="${historiaAbierta}" title="Filtro de historia (2.11): en una historia, lo del universo más lo de esa historia"${fase('F3')}>${icoChico('book-open')}${esc(ui.historia || 'Todas')}${icoChico('chevron-down')}</button>${popHistoria}</span></div>
      <div class="tree" data-scroll="arbol">${filas.join('')}</div>
      <div class="foot"><button type="button" class="wide-button" data-act="aviso" data-texto="«Añadir» no cambia con el códice; sus bloques nuevos se ven en «+ Campo» (4c.19).">+ Añadir</button></div>
    </aside>`;
  }

  // ── Un panel con su ficha ────────────────────────────────────────────────────────────────────────────────────────

  // Las migas: cada carpeta abre su ventana (4c.20); la última es donde se está.
  function htmlMigas(partes, extra) {
    return (
      partes
        .map((p, k) => {
          if (k === partes.length - 1 && !extra) return `<b class="here">${esc(p)}</b>`;
          if (k === 0) return `<span class="crumb root">${esc(p)}</span>`;
          return `<button type="button" class="crumb" data-act="abrir-carpeta" data-ruta="${esc(partes.slice(0, k + 1).join('/'))}">${esc(p)}</button>`;
        })
        .join('<span class="sep">/</span>') + (extra ? `<span class="sep">/</span><b class="here">${esc(extra)}</b>` : '')
    );
  }

  function htmlPane(pane, n) {
    const dos = ui.panes.length > 1;
    let migas;
    let cuerpo;
    let editar = '';
    if (pane.vista === 'carpeta') {
      migas = htmlMigas(pane.carpeta.split('/'));
      cuerpo = htmlCarpeta(pane, n);
    } else if (pane.vista === 'vecinos') {
      migas = htmlMigas(pane.ruta.replace(/\.md$/, '').split('/'), 'Diagrama');
      cuerpo = htmlVecinos(pane, n);
    } else if (pane.vista === 'texto') {
      // Las migas de un texto no abren ventanas de carpeta (eso es de Worldbuilding).
      const partes = pane.ruta.replace(/\.md$/, '').split('/');
      migas = partes.map((p, k) => (k === partes.length - 1 ? `<b class="here">${esc(p)}</b>` : `<span class="crumb root">${esc(p)}</span>`)).join('<span class="sep">/</span>');
      cuerpo = htmlTexto(pane, n);
      if (M.esNota(pane.ruta) && proyecto.notas[pane.ruta]) {
        const abierto = ui.pop && ui.pop.tipo === 'convertir' && ui.pop.pane === n;
        editar = `<span class="anchor">${boton('folder-input', 'Convertir en ficha…', { 'data-act': 'pop-convertir', 'data-pane': n, 'aria-expanded': String(abierto) })}${abierto ? htmlPopConvertir(pane, n) : ''}</span>`;
      }
    } else {
      const vista = M.vistaFicha(proyecto, pane.ruta, idx);
      const partes = pane.ruta.replace(/\.md$/, '').split('/');
      if (pane.pagina) partes.push(pane.pagina);
      migas = htmlMigas(partes);
      editar = boton('pencil', 'Editar la ficha', { 'data-act': 'editar', 'aria-pressed': String(pane.editando) });
      cuerpo = vista ? htmlFicha(vista, pane, n) : `<p class="summary">No existe la ficha.</p>`;
    }
    return `<section class="pane${dos && n === ui.foco ? ' focused' : ''}" data-pane="${n}">
      <div class="bar">
        ${boton('arrow-left', 'Atrás', { 'data-act': 'atras', disabled: pane.atras.length === 0 })}
        ${boton('arrow-right', 'Adelante', { 'data-act': 'adelante', disabled: pane.adelante.length === 0 })}
        <nav class="crumbs">${migas}</nav>
        ${editar}
        ${dos ? '' : boton('columns-2', 'Dividir', { 'data-act': 'dividir' })}
        ${dos ? boton('x', 'Cerrar este lado', { 'data-act': 'cerrar-pane' }) : ''}
      </div>
      <div class="body" data-scroll="pane-${n}-${esc(lugarDe(pane))}">
        ${cuerpo}
      </div>
    </section>`;
  }

  function htmlFicha(vista, pane, n) {
    const pop = (tipo) => ui.pop && ui.pop.tipo === tipo && ui.pop.pane === n;
    const cabeza = `<h1 class="card-title">${esc(vista.nombre)}</h1>
      ${htmlResumen(vista, pane, n)}
      ${htmlPestanas(vista, pane, n)}
      ${htmlBannerAlternativa(vista)}`;
    if (pane.pagina) return cabeza + htmlPagina(vista, pane);
    return `${cabeza}
      <div class="card">
        <div class="fields">${vista.filas.map((f) => htmlFila(f, vista, pane, n)).join('')}</div>
        <div class="add-row">
          <button type="button" class="action" data-act="pop-campo" data-pane="${n}" aria-expanded="${pop('campo') || pop('campo-nuevo')}">+ Campo</button>
          <button type="button" class="action" data-act="pop-vinculo" data-pane="${n}" aria-expanded="${pop('vinculo')}"${fase('F2')}>+ Vínculo</button>
          <button type="button" class="action ver-diagrama" data-act="ver-diagrama" data-pane="${n}" title="La ficha y sus vecinos, dibujados (3.7)"${fase('F2')}>${icoChico('network')}Ver en diagrama</button>
          ${pane.editando ? `<button type="button" class="action" data-act="aviso" data-texto="«+ Sección» funciona como hoy (4c.13): agrupa campos en la cabecera.">+ Sección</button>` : ''}
          ${pop('campo') ? htmlPopCampo(vista, n) : ''}${pop('campo-nuevo') ? htmlPopCampoNuevo(vista, n) : ''}${pop('vinculo') ? htmlPopVinculo(vista, n) : ''}
        </div>
        ${htmlDeOtras(vista, pane, n)}${ui.sinSumas ? TLV().htmlRecorrido(vista.ruta) : ''}
        ${htmlArbol(vista, n)}
        <h2 class="notes-title">Notas</h2>
        <div class="card-body">${htmlCuerpo(vista.cuerpo, { archivo: vista.ruta, ficha: true })}</div>
      </div>`;
  }

  // ── Un texto en el editor: un archivo del manuscrito o una nota (7.1, 7.2) ───────────────────────────────────────

  function htmlTexto(pane, n) {
    const t = M.textoDe(proyecto, pane.ruta);
    if (!t) return '<p class="summary">No existe el archivo (¿se convirtió en ficha?).</p>';
    const ctx = { archivo: pane.ruta, ficha: false };
    if (!M.esNota(pane.ruta)) {
      // El manuscrito: la página del editor, con Literata, como hoy.
      return `<div class="manuscript-page"><div class="texto manuscript-text">${htmlCuerpo(t.texto, ctx)}</div></div>`;
    }
    const nota = proyecto.notas[pane.ruta];
    const cab = Object.entries(nota.cab || {});
    const cabecera = cab.length
      ? `<div class="free-header" title="Cabecera libre (7.1): la nota no tiene campos; lo que traiga se conserva tal cual"${fase('W')}><span class="free-header-title">Cabecera libre · se conserva</span>${cab.map(([k, v]) => `<span class="free-header-row"><span class="k">${esc(k)}</span> ${esc(Array.isArray(v) ? v.join(', ') : v)}</span>`).join('')}</div>`
      : '';
    const inicio = pane.ruta === 'Notas/Inicio.md';
    return `<h1 class="card-title">${esc(M.nombreDe(pane.ruta))}</h1>
      <div class="summary"><span${fase('W')}>Nota</span><span class="sep">·</span><span>${esc(M.carpetaDe(pane.ruta))}</span>${inicio ? `<span class="sep">·</span><span class="muted">la portada del proyecto</span>` : ''}<span class="sep">·</span><span class="muted">sin campos; no cuenta palabras del manuscrito ni crea eventos</span></div>
      ${cabecera}
      <div class="card"><div class="card-body note-body">${htmlCuerpo(nota.cuerpo, ctx)}</div></div>`;
  }

  // «Convertir en ficha…» (7.1): elegir la carpeta de Worldbuilding.
  function htmlPopConvertir(pane, n) {
    const carpetas = Object.keys(proyecto.carpetas)
      .filter((d) => !M.esCarpetaDePaginas(proyecto, d))
      .sort((a, b) => a.localeCompare(b, 'es'));
    const actual = ui.pop.carpeta || 'Worldbuilding/Ubicaciones/Edificios';
    const nombre = M.nombreDe(pane.ruta);
    const destino = `${actual}/${nombre}.md`;
    const choca = Boolean(proyecto.fichas[destino]);
    return `<div class="pop pop-right" data-pop>
      <p class="pop-title"${fase('W')}>Convertir en ficha</p>
      <p class="pop-note">Mueve «${esc(nombre)}» a una carpeta de Worldbuilding: toma su categoría y su tipo, conserva su cabecera y su texto, y sus enlaces siguen funcionando.</p>
      <label class="pop-label">Carpeta<select class="select" autocomplete="off" data-ui="convertir-carpeta">${carpetas.map((d) => `<option value="${esc(d)}"${d === actual ? ' selected' : ''}>${esc(d.replace(/^Worldbuilding\/?/, '') || 'Worldbuilding')}</option>`).join('')}</select></label>
      <p class="pop-note">Queda: ${esc(destino.replace(/^Worldbuilding\//, ''))}${choca ? ' · <b>ya existe una ficha con ese nombre ahí</b>' : ''}</p>
      <div class="pop-actions"><button type="button" class="action" data-act="convertir-nota" data-pane="${n}"${choca ? ' disabled' : ''}>Convertir</button><button type="button" class="action ghost" data-act="cerrar-pop">Cancelar</button></div>
    </div>`;
  }

  // Pestañas de las páginas (3.9): con páginas, o en ✎ para crear la primera. Cada una con su etapa (2.12).
  function htmlPestanas(vista, pane, n) {
    if (vista.paginas.length === 0 && !pane.editando) return '';
    const etapa = (p) => {
      const d = p.from !== undefined ? M.cortoFecha(p.from) : null;
      const h = p.to !== undefined ? M.cortoFecha(p.to) : null;
      return d && h ? `${d}–${h}` : d ? `desde ${d}` : h ? `hasta ${h}` : '';
    };
    const tab = (nombre, pagina, extra) =>
      `<button type="button" class="page-tab" role="tab" aria-selected="${(pane.pagina || null) === pagina}" data-act="abrir" data-ruta="${esc(vista.ruta)}"${pagina ? ` data-pagina="${esc(pagina)}"` : ''}>${esc(nombre)}${extra ? ` <span class="stage"${fase('F7')}>· ${esc(extra)}</span>` : ''}</button>`;
    const nueva = ui.pop && ui.pop.tipo === 'pagina-nueva' && ui.pop.pane === n;
    const popNueva = nueva
      ? `<div class="pop" data-pop>
          <p class="pop-title"${fase('F7')}>Página nueva</p>
          <input class="field" placeholder="Nombre de la página" autocomplete="off" spellcheck="false" data-input="pagina-nombre" data-enter="crear-pagina" data-foco="pagina-nombre" data-autofoco value="${esc(ui.pop.nombre || '')}">
          <p class="pop-note">Se guarda como ${esc(M.nombreDe(vista.ruta))}/${esc(ui.pop.nombre || '<nombre>')}.md, al lado de la ficha.</p>
          <div class="pop-buttons"><button type="button" class="small" data-act="cerrar-pop">Cancelar</button><button type="button" class="small primary" data-act="crear-pagina" data-pane="${n}">Crear</button></div>
        </div>`
      : '';
    return `<div class="page-tabs" role="tablist"${fase('F7')}>
      ${tab('Ficha', null)}
      ${vista.paginas.map((p) => tab(p.nombre, p.nombre, etapa(p))).join('')}
      <span class="anchor"><button type="button" class="page-tab plus-tab" title="Crear una página (2.12)" data-act="pop-pagina" data-pane="${n}" aria-expanded="${nueva}">${icoChico('plus')}</button>${popNueva}</span>
    </div>`;
  }

  // Una página: otro archivo, un editor de texto como el cuerpo de la ficha, con su etapa (3.9).
  function htmlPagina(vista, pane) {
    const ruta = `${M.carpetaPaginas(vista.ruta)}/${pane.pagina}.md`;
    const pag = proyecto.paginas[ruta];
    if (!pag) return '<p class="summary">No existe la página.</p>';
    const tramo = [];
    if (pag.cab.from !== undefined) tramo.push(`desde ${M.cortoFecha(pag.cab.from)}`);
    if (pag.cab.to !== undefined) tramo.push(`hasta ${M.cortoFecha(pag.cab.to)}`);
    const etapa = tramo.length
      ? `<div class="row"><span class="name"><span${fase('F7')}>Etapa</span></span><div class="value"><span class="chip" title="${esc('Su tramo (2.12): fecha o evento, como los datos de un vínculo. «En esta fecha» mostraría la que vale (⏳).')}"><span class="name">${esc(tramo.join(' · '))}</span></span></div></div>`
      : `<div class="row"><span class="name"><span${fase('F7')}>Etapa</span></span><div class="value"><button type="button" class="small ghost" data-act="aviso" data-texto="La etapa se elige como el desde y hasta de un vínculo: una fecha o un evento (2.12).">+ desde / hasta</button></div></div>`;
    return `<div class="card">
      <div class="fields">${etapa}</div>
      <p class="file-hint">${icoChico('file-text')}Otro archivo, con su propio guardado: ${esc(ruta.replace(/^Worldbuilding\//, ''))}</p>
      <div class="card-body page-body">${htmlCuerpo(pag.cuerpo, { archivo: ruta, ficha: true })}</div>
    </div>`;
  }

  function htmlBannerAlternativa(vista) {
    if (!ui.alternativa || !ui.altId) return '';
    if (ui.altId === '9.6') {
      return `<p class="pop-note warn alt-banner"${fase('9.6')}>Alternativa 9.6: las páginas son secciones <code>## Título</code> del cuerpo de la ficha (abajo, en Notas). Un solo archivo; la etapa queda como texto y el enlace es <code>[[${esc(vista.nombre)}#Pasado]]</code>. No es lo mismo que «+ Sección» de hoy, que agrupa campos en la cabecera.</p>`;
    }
    if (ui.altId === '9.10') {
      return `<p class="pop-note warn alt-banner"${fase('9.10')}>Alternativa 9.10: Ocupación queda como texto libre y la relación con el oficio es un campo aparte, «Oficio».</p>`;
    }
    return '';
  }

  // Cabecera (3.8): categoría · tipo, estado, ámbito y la cadena (2.6) o dónde vive.
  function htmlResumen(vista, pane, n) {
    const tipoNuevo = C.tiposNuevos[vista.tipo];
    const partes = [
      `<span>${esc(nombreCategoria(vista.categoria))}</span>`,
      `<span class="sep">·</span>`,
      `<span${tipoNuevo ? ` title="Tipo nuevo (BRIEF-CODICE 6.${tipoNuevo}); sale de su carpeta, como todos los tipos"` : ''}>${esc(vista.tipoNombre)}</span>${tipoNuevo ? marcaCambio(`tipo nuevo · 6.${tipoNuevo}`) : ''}`,
    ];
    const abierto = ui.pop && ui.pop.tipo === 'estado' && ui.pop.pane === n;
    const st = vista.estado;
    if (st || pane.editando) {
      const conocido = C.estados[st] !== undefined;
      const texto = st ? (conocido ? C.estados[st].nombre : `${st} (estado desconocido)`) : 'Estado…';
      const marca = st === 'unconfirmed' ? ' ?' : '';
      partes.push(
        `<span class="anchor"><button type="button" class="status-chip${st ? '' : ' ghost'}" data-status="${esc(conocido ? st : 'unknown')}" data-act="pop-estado" data-ancla="estado" title="${esc(st && conocido ? C.estados[st].ayuda : 'Cambiar el estado')}${vista.fuente ? ` · Fuente: ${esc(vista.fuente)}` : ''}"${fase('F3')}>${esc(texto)}${marca}</button>${abierto && ui.pop.ancla === 'estado' ? htmlPopEstado(vista, n) : ''}</span>`,
      );
    }
    if (vista.ambito || pane.editando) {
      const texto = vista.ambito ? vista.ambito.historias.join(', ') : 'Ámbito…';
      const ayuda = vista.ambito
        ? vista.ambito.heredado
          ? `Solo de ${texto}: lo hereda de la carpeta «${vista.ambito.heredado.replace(/^.*\//, '')}»`
          : `Solo de ${texto} (sin ámbito sería del universo)`
        : 'Del universo: cambiar el ámbito';
      partes.push(
        `<span class="anchor"><button type="button" class="scope-chip${vista.ambito ? '' : ' ghost'}" data-act="pop-estado" data-ancla="ambito" title="${esc(ayuda)}"${fase('F3')}>${icoChico('book-open')}${esc(texto)}</button>${abierto && ui.pop.ancla === 'ambito' ? htmlPopEstado(vista, n) : ''}</span>`,
      );
    }
    const cadena = vista.viveEn || (vista.cadena.length ? vista.cadena : null);
    if (cadena) {
      const enlaces = cadena
        .map((r) => `<button type="button" class="chain-link" data-act="abrir" data-ruta="${esc(r)}">${esc(M.nombreDe(r))}</button>`)
        .join(' › ');
      partes.push(`<span class="sep">·</span><span${fase('F1')}>${vista.viveEn ? 'vive en' : 'en'}</span> ${enlaces}`);
    }
    // 2.11: una variante dice de qué ficha es variante (no es «estar dentro de», así que no va en la cadena).
    if (vista.varianteDe) {
      partes.push(`<span class="sep">·</span><span${fase('F3')}>variante de</span> <button type="button" class="chain-link" data-act="abrir" data-ruta="${esc(vista.varianteDe)}">${esc(M.nombreDe(vista.varianteDe))}</button>`);
    }
    return `<div class="summary">${partes.join(' ')}</div>`;
  }

  // Los callouts de fábrica (7.4): los de 2.10 más nota, aviso y pendiente. Colores e íconos, tokens del tema.
  const CALLOUTS = {
    nota: { nombre: 'Nota', icono: 'info' },
    aviso: { nombre: 'Aviso', icono: 'triangle-alert' },
    pendiente: { nombre: 'Pendiente', icono: 'list-todo' },
    canon: { nombre: 'Canon', icono: 'badge-check' },
    propuesta: { nombre: 'Propuesta', icono: 'lightbulb' },
    descartado: { nombre: 'Descartado', icono: 'archive' },
  };

  // El texto, línea a línea: enlaces (a una ficha, una página `X/Página`, una sección `X#Sección` o una nota),
  // títulos, comentarios `%%…%%` apagados (7.2), casillas que se marcan y `(?)` (7.3), y callouts (7.4).
  // `ctx.archivo` es el archivo del texto (para marcar casillas y resaltar la línea de «Ir al texto»); `ctx.ficha`
  // marca los títulos con la fase de la 9.6 (secciones de una ficha).
  function htmlCuerpo(texto, ctx = {}) {
    if (!texto) return `<span class="summary">Sin notas.</span>`;
    const lineas = texto.split('\n');
    const mascara = M.sinComentarios(texto).split('\n');
    const coms = M.comentarios(texto);
    let acum = 0;
    const inicios = lineas.map((l) => {
      const s = acum;
      acum += l.length + 1;
      return s;
    });
    const enlaces = (t) =>
      esc(t)
        .replace(/\[\[([^\]]+)\]\]/g, (_, n) => `<span class="link" data-act="abrir-nombre" data-nombre="${n}">${n.replace(/\|.*$/, '').replace(/[/#]/, ' › ')}</span>`)
        .replace(/\(\?\)/g, `<mark class="doubt" title="Pendiente (7.3): se resuelve quitándolo del texto"${fase('W')}>(?)</mark>`);
    // Una línea desde `quitar` caracteres: lo que cae dentro de un comentario va apagado y sin enlaces.
    const linea = (i, quitar = 0) => {
      const s = inicios[i] + quitar;
      const e = inicios[i] + lineas[i].length;
      let pos = s;
      let html = '';
      for (const c of coms) {
        if (c.fin <= s || c.inicio >= e) continue;
        const a = Math.max(c.inicio, s);
        const b = Math.min(c.fin, e);
        if (a > pos) html += enlaces(texto.slice(pos, a));
        const trozo = texto.slice(a, b);
        html += `<span class="comment" title="Comentario del autor (7.2): no cuenta palabras ni entra en las menciones ni en lo que se exporte"${a === c.inicio ? fase('W') : ''}>${esc(trozo)}</span>`;
        pos = b;
      }
      if (pos < e) html += enlaces(texto.slice(pos, e));
      return html;
    };
    const hl = (i) => (ui.resaltar && ui.resaltar.archivo === ctx.archivo && ui.resaltar.linea === i ? ' hl' : '');
    const salida = [];
    for (let i = 0; i < lineas.length; i++) {
      const m = mascara[i];
      const callout = m.match(/^>\s?\[!([\w-]+)\](-?)\s*(.*)$/);
      if (callout) {
        const tipo = callout[1].toLowerCase();
        const def = CALLOUTS[tipo] || { nombre: callout[1], icono: 'info' };
        const plegable = callout[2] === '-';
        const id = `${ctx.archivo}:${i}`;
        const abierto = !plegable || ui.calloutsAbiertos.has(id);
        const titulo = callout[3] ? linea(i, callout[0].length - callout[3].length) : esc(def.nombre);
        const cuerpo = [];
        let k = i + 1;
        while (k < lineas.length && /^>/.test(mascara[k])) {
          cuerpo.push(`<div class="tl${hl(k)}">${linea(k, mascara[k].match(/^>\s?/)[0].length)}</div>`);
          k++;
        }
        const cabeza = `${ico(def.icono, 'var(--size-icon-small)')}<span class="callout-title">${titulo}</span>${plegable ? `<span class="callout-fold">${icoChico(abierto ? 'chevron-down' : 'chevron-right')}</span>` : ''}`;
        const fasesCallout = tipo === 'pendiente' ? 'W' : ['canon', 'propuesta', 'descartado'].includes(tipo) ? 'F3' : 'W';
        salida.push(
          `<div class="callout${hl(i)}" data-tipo="${esc(CALLOUTS[tipo] ? tipo : 'nota')}" title="${esc(`> [!${callout[1]}]${plegable ? '-' : ''}: ${def.nombre}${plegable ? ' (sale plegado)' : ''}${tipo === 'pendiente' ? ' · entra en Pendientes' : ''}`)}"${fase(fasesCallout)}>${
            plegable ? `<button type="button" class="callout-head" data-act="callout" data-id="${esc(id)}" aria-expanded="${abierto}">${cabeza}</button>` : `<div class="callout-head">${cabeza}</div>`
          }${abierto && cuerpo.length ? `<div class="callout-body">${cuerpo.join('')}</div>` : ''}</div>`,
        );
        i = k - 1;
        continue;
      }
      const casilla = m.match(/^\s*- \[([ xX])\]\s+/);
      if (casilla) {
        const hecho = casilla[1] !== ' ';
        salida.push(
          `<div class="tl task${hecho ? ' done' : ''}${hl(i)}"><input type="checkbox" class="task-box" data-act="casilla" data-archivo="${esc(ctx.archivo || '')}" data-linea="${i}"${hecho ? ' checked' : ''}${ctx.archivo ? '' : ' disabled'} title="Marcarla escribe - [x] en el archivo (7.3)"${fase('W')}><span>${linea(i, casilla[0].length)}</span></div>`,
        );
        continue;
      }
      const titulo = m.match(/^(#{1,3}) /);
      if (titulo) {
        salida.push(`<div class="tl${hl(i)}"><span class="body-heading"${ctx.ficha ? fase('9.6') : ''}>${linea(i, titulo[0].length)}</span></div>`);
        continue;
      }
      salida.push(`<div class="tl${hl(i)}">${linea(i)}</div>`);
    }
    return salida.join('');
  }

  // ── Filas de la ficha ────────────────────────────────────────────────────────────────────────────────────────────

  // Cómo se ve un campo de relación desde la ficha apuntada (2.4): ← calculada, ⇄ pareja, ↔ simétrica.
  function describirCara(def, categoria) {
    if (def.tipo !== 'relacion' || !def.cara) return '';
    const casos = Array.isArray(def.cara) ? def.cara : [def.cara];
    const textos = casos.map((c) => {
      const cuando = c.si && c.si.origenTipos ? ' (si esta ficha es de linaje)' : c.si && c.si.destinoCategorias ? ` (si apunta a ${listaConY(c.si.destinoCategorias.map(nombreCategoria))})` : casos.length > 1 ? ' (si no)' : '';
      if (c.inversa) return `← la otra ficha lo ve calculado, en «${c.inversa}»${cuando}`;
      if (c.simetrica) return `↔ simétrica: la otra ficha lo ve en su propia fila «${def.nombre}»`;
      const destinoCat = def.destino ? def.destino[0] : null;
      const otro = destinoCat ? M.campoDe(proyecto, destinoCat, c.pareja).nombre : c.pareja;
      return `⇄ pareja: la otra ficha lo ve en su «${otro}», y lo que escriba ahí se ve aquí${cuando}`;
    });
    return textos.join('; ');
  }

  // Dónde se ve un chip escrito aquí, desde la otra ficha.
  function dondeSeVe(c, vista) {
    if (!c.ruta || c.lado === 'otro' || !c.def || c.def.tipo !== 'relacion') return '';
    const cara = M.caraDe(proyecto, c.def, vista.ruta, c.ruta);
    if (!cara) return '';
    if (cara.inversa) return `En ${c.nombre} se ve en «${cara.inversa}» (calculado)`;
    const clave = cara.pareja || c.clave;
    const etiqueta = M.campoDe(proyecto, M.categoriaDe(proyecto, c.ruta), clave).nombre;
    return `En ${c.nombre} se ve en «${etiqueta}» ⇄`;
  }

  function htmlEtiqueta(f, extra = '') {
    const def = f.def;
    const cambio = def.antes ? `Antes «${def.antes}» (BRIEF-CODICE 6.${def.nuevo})` : def.nuevo ? `Nuevo en el catálogo (BRIEF-CODICE 6.${def.nuevo})` : '';
    const titulo = [cambio, def.sale ? 'Ya no se sugiere en «+ Campo»; lo escrito se sigue leyendo y mostrando (4.5)' : '', describirCara(def)].filter(Boolean).join('. ');
    const fs = def.propio ? 'F2' : def.fase ? `F${def.fase}` : def.nuevo ? 'F5' : '';
    return `<span class="name"${titulo ? ` title="${esc(titulo)}"` : ''}><span${fase(fs)}>${esc(f.etiqueta)}</span>${def.propio ? '<b class="own">propio</b>' : ''}${extra}${marcaCambio(cambioDe(def))}</span>`;
  }

  function htmlFila(f, vista, pane, n) {
    const ed = pane.editando;
    const herramientasIzq = ed
      ? `<div class="row-tools"><button type="button" class="tool handle" title="Arrastrar «${esc(f.etiqueta)}»">${ico('grip-vertical')}</button></div>`
      : '';
    const herramientasDer = ed
      ? `<div class="row-tools">
          <button type="button" class="tool" title="Menú de «${esc(f.etiqueta)}»" data-act="aviso" data-texto="Cambiar nombre o tipo de un campo funciona como hoy (4c.12).">${ico('ellipsis')}</button>
          <button type="button" class="tool" title="Quitar el campo «${esc(f.etiqueta)}»: sus vínculos desaparecen de las dos caras (2.9)" data-act="quitar-campo" data-pane="${n}" data-clave="${esc(f.clave)}">${ico('x')}</button>
        </div>`
      : '';
    const cuenta = f.chips && f.chips.length >= 4 ? ` <span class="count"${fase('F1')}>(${f.chips.length})</span>` : '';
    return `<div class="row" data-clave="${esc(f.clave)}">${herramientasIzq}${htmlEtiqueta(f, cuenta)}<div class="value">${htmlValor(f, vista, pane, n)}</div>${herramientasDer}</div>`;
  }

  function htmlValor(f, vista, pane, n) {
    const def = f.def;
    const v = f.valor;
    const dn = `data-pane="${n}" data-clave="${esc(f.clave)}"`;
    switch (def.tipo) {
      case 'textos': {
        const lista = Array.isArray(v) ? v : v ? [v] : [];
        return `<div class="chips">${lista
          .map((x, i) => `<span class="chip"><span>${esc(x)}</span><button type="button" class="remove" title="Quitar «${esc(x)}»" data-act="quitar-texto" ${dn} data-i="${i}">${icoChico('x')}</button></span>`)
          .join('')}<input class="field add-input" placeholder="Agregar valor" autocomplete="off" spellcheck="false" data-enter="agregar-texto" ${dn} data-foco="txt-${n}-${esc(f.clave)}"></div>`;
      }
      case 'opcion': {
        const ops = Object.entries(def.opciones)
          .map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`)
          .join('');
        return `<select class="select" autocomplete="off" data-cambio="valor" ${dn}><option value="">Sin elegir</option>${ops}</select>`;
      }
      case 'fecha':
        return v
          ? `<span class="date-chip" title="${esc(v)}">${esc(M.mostrarFecha(v))}<button type="button" class="remove" title="Quitar la fecha" data-act="aviso" data-texto="Las fechas funcionan como hoy (ventana «Insertar fecha», §5.3).">${icoChico('x')}</button></span><button type="button" class="small" data-act="aviso" data-texto="Las fechas funcionan como hoy.">+ hasta</button>`
          : `<button type="button" class="small">Elegir fecha…</button>`;
      case 'largo':
        return `<textarea class="field" autocomplete="off" data-cambio="valor" ${dn} data-foco="largo-${n}-${esc(f.clave)}">${esc(v || '')}</textarea>`;
      case 'relacion':
        return htmlEnlaces(f, vista, pane, n);
      default:
        if (def.desconocido) {
          return `<span class="raw">${esc(typeof v === 'string' ? v : JSON.stringify(v))}</span><span class="summary" title="Un dato que la app no entiende se conserva tal cual y se muestra en solo lectura (principio 8)">dato desconocido · solo lectura</span>`;
        }
        return `<input class="field" value="${esc(v ?? '')}" autocomplete="off" data-cambio="valor" ${dn} data-foco="txt-${n}-${esc(f.clave)}">`;
    }
  }

  // Los enlaces de un campo propio de la ficha: lo escrito aquí más lo que llega del otro lado (⇄), con historial.
  function htmlEnlaces(f, vista, pane, n) {
    const ctx = { pane: n, clave: f.clave, enOtras: false, vista };
    let chips = f.chips;
    let historia = '';
    if (f.hist && f.hist.actual && f.hist.antes.length > 0) {
      const clave = `${n}|hist|${f.clave}`;
      const abierto = ui.expandidas.has(clave);
      const actual = chips.find((c) => c.lado !== 'otro' && c.i === f.hist.actual.i);
      const antes = chips.filter((c) => c !== actual && c.lado !== 'otro');
      const resumenAntes =
        antes.length === 1 ? `antes: ${antes[0].nombre} (${M.resumenDatos({ from: antes[0].datos.from, to: antes[0].datos.to }, null)})` : `antes: ${antes.length}`;
      historia = `<button type="button" class="history" data-act="expandir" data-clave-ui="${esc(clave)}" title="Historial: el valor actual es el que contiene la última fecha (2.7)"${fase('F5')}>${esc(resumenAntes)} ${icoChico(abierto ? 'chevron-down' : 'chevron-right')}</button>`;
      chips = [actual, ...(abierto ? antes : []), ...chips.filter((c) => c.lado === 'otro')];
    }
    const masDeUno = f.hist && f.hist.masDeUno ? `<span class="note" title="Un campo de un valor con varios sin fechas (2.7)"${fase('F4')}>más de uno</span>` : '';
    const buscando = ui.pop && ui.pop.tipo === 'buscar' && ui.pop.pane === n && ui.pop.clave === f.clave && !ui.pop.alla;
    return `<div class="links">${chips.map((c) => htmlChip(c, ctx)).join('')}${historia}${masDeUno}<button type="button" class="plus" title="Agregar a «${esc(f.etiqueta)}»" aria-expanded="${buscando}" data-act="pop-buscar" data-pane="${n}" data-clave="${esc(f.clave)}">${icoChico('plus')}</button>${buscando ? htmlPopBuscar(vista, pane, n, f.clave, f.def) : ''}</div>`;
  }

  function otroDato(c, k) {
    const x = c.datosOtro ? c.datosOtro[k] : undefined;
    if (x === undefined) return '';
    return k === 'from' || k === 'to' ? M.cortoFecha(x) : String(x);
  }

  function tooltipChip(c, ctx) {
    const partes = [];
    const donde = (e) => `${M.nombreDe(e.ruta)} › ${e.etiqueta}`;
    if (c.manuscrito) partes.push(`Presente en el evento (${M.nombreDe(c.manuscrito)}), calculado del manuscrito (§6.2)`);
    else if (c.calculado) partes.push(`Calculado: está escrito en ${c.escritoEn.map(donde).join(', ')}`);
    else if (c.lado === 'otro') partes.push(`Escrito en ${c.escritoEn.map(donde).join(', ')}`);
    else if (c.lado === 'ambos') partes.push(`Escrito aquí y en ${c.escritoEn.map(donde).join(', ')}: se ve una vez`);
    if (c.sobre) partes.push(`Apunta a la ${c.sobre.tipo} «${c.sobre.nombre}» de esta ficha: cuenta para la ficha`);
    if (c.pagina && c.lado !== 'otro') partes.push(`Enlace a una página (2.12): cuenta para ${M.partirPagina(c.nombre).ficha}`);
    if (c.seccion && c.lado !== 'otro') partes.push(`Enlace a una sección del cuerpo (alternativa 9.6)`);
    if (c.estado === 'roto') partes.push(`No existe la ficha «${c.nombre}». Si vuelve (por ejemplo, de la papelera), el enlace se arregla solo`);
    if (c.estado === 'suelto') partes.push('No es un enlace: «Convertir en enlace» o «Crear la ficha»');
    if (c.fueraDestino) {
      const def = c.def;
      const espera = def && def.destinoTipos ? listaConY(def.destinoTipos.map(M.nombreTipo)) : def && def.destino ? listaConY(def.destino.map(nombreCategoria)) : '';
      const ruta = c.lado === 'otro' ? null : c.ruta;
      const es = ruta ? `${M.nombreTipo(M.tipoDe(proyecto, ruta))}` : '';
      partes.push(`Fuera de destino${es ? `: «${c.nombre}» es ${es}` : ''}; «${def ? def.nombre : ''}» espera ${espera}`);
    }
    if (c.descartada) partes.push(`«${c.nombre}» está descartada: sigue enlazada, pero no se sugiere ni se exporta`);
    if (c.distinto && c.distinto.length) {
      const k = c.distinto[0];
      const aqui = k === 'kin' ? c.kinTexto : k === 'from' || k === 'to' ? M.cortoFecha(c.datos[k]) : c.datos[k];
      const alla = k === 'kin' ? c.kinOtro : otroDato(c, k);
      partes.push(`Los dos lados no coinciden: aquí dice «${aqui}»; en ${c.escritoEn.map(donde).join(', ')}, «${alla}»`);
    }
    const ev = c.datos && M.enlaceA(c.datos.from);
    if (ev) {
      const e = M.eventoDelManuscrito(proyecto, ev);
      if (e) partes.push(`Vale desde ${ev} y solo en las rutas que lo contienen: ${e.rutas.join(', ')}`);
    }
    if (c.datos && c.datos.note) partes.push(`Nota: ${c.datos.note}`);
    if (ctx && ctx.vista) partes.push(dondeSeVe(c, ctx.vista));
    return partes.filter(Boolean).join('. ');
  }

  function htmlChip(c, ctx) {
    if (!c) return '';
    const marcas = {
      class: 'chip',
      'data-lado': c.lado,
      'data-estado': c.estado,
      'data-fuera': Boolean(c.fueraDestino),
      'data-descartada': Boolean(c.descartada),
      'data-distinto': Boolean(c.distinto && c.distinto.length),
      'data-calculado': Boolean(c.calculado),
      'data-pasado': Boolean(c.pasado),
      title: tooltipChip(c, ctx),
    };
    const lado = c.lado === 'otro' || c.lado === 'ambos';
    const ladoIco = lado && !c.calculado ? `<span class="side"${fase('F1')}>${icoChico('arrow-left-right')}</span>` : '';
    // Un enlace a una página o a una sección se ve «Ficha › Página» y abre esa pestaña (2.12, 9.6).
    const pagina = c.lado !== 'otro' && c.pagina ? M.partirPagina(c.nombre).pagina : null;
    const visible = c.lado !== 'otro' && c.nombre ? (pagina ? `${M.partirPagina(c.nombre).ficha} › ${pagina}` : c.seccion ? `${c.nombre} › ${c.seccion}` : c.nombre) : c.nombre;
    const nombre = c.ruta
      ? `<button type="button" class="name" data-act="abrir" data-ruta="${esc(c.ruta)}"${pagina ? ` data-pagina="${esc(pagina)}"` : ''}>${esc(visible)}</button>`
      : `<span class="name">${esc(c.nombre || c.texto)}</span>`;
    const resumen = M.resumenDatos(c.datos || {}, c.kinTexto);
    const sobre = c.sobre ? `<span class="dato"${fase(c.sobre.tipo === 'página' ? 'F7' : '9.6')}>· ${esc(c.sobre.tipo)} ${esc(c.sobre.nombre)}</span>` : '';
    const dato = (resumen ? `<span class="dato"${fase('F5')}>· ${esc(resumen)}</span>` : '') + sobre;
    let distinto = '';
    if (c.distinto && c.distinto.length) {
      const otros = c.distinto.map((k) => (k === 'kin' ? c.kinOtro : otroDato(c, k))).filter(Boolean);
      distinto = `<span class="dato distinto"${fase('F5')}>≠ ${esc(otros.join(' · '))}</span>`;
    }
    const notas = [];
    if (c.manuscrito) notas.push(`<span class="dato"${fase('F1')}>(manuscrito)</span>`);
    if (c.estado === 'roto') notas.push(`<span class="warn">no existe</span>`);
    if (c.estado === 'suelto') notas.push(`<span class="warn">no es un enlace</span>`);
    if (c.kinDesconocido && c.lado !== 'otro') notas.push(`<span class="note" title="Un parentesco que no está en la lista (2.5.1): se conserva y se muestra tal cual">parentesco fuera de la lista</span>`);
    if (c.extra && Object.keys(c.extra).length && c.lado !== 'otro') {
      notas.push(`<span class="note" title="${esc(`Clave desconocida en el vínculo: ${Object.entries(c.extra).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ')}. Se conserva tal cual y se ve en solo lectura (principio 8)`)}">${esc(Object.entries(c.extra).map(([k, v]) => `${k}: ${v}`).join(' · '))} · desconocido</span>`);
    }
    if (c.fueraDestino) notas.push(`<span class="note"${fase('F4')}>fuera de destino</span>`);
    if (c.descartada) notas.push(`<span class="dato"${fase('F3')}>descartada</span>`);
    const ev = c.datos && M.enlaceA(c.datos.from);
    if (ev) {
      const e = M.eventoDelManuscrito(proyecto, ev);
      if (e && e.rutas.length && !e.rutas.includes('Principal')) notas.push(`<span class="note"${fase('F5')}>solo en ${esc(e.rutas.join(', '))}</span>`);
    }
    const abierto = esteChipAbierto(c, ctx);
    const mas =
      !c.calculado || (ui.alternativa && ctx.enOtras)
        ? `<button type="button" class="more" title="Datos del vínculo" aria-expanded="${abierto}" data-act="pop-chip" data-pane="${ctx.pane}" data-clave="${esc(ctx.clave)}" data-i="${c.lado === 'otro' ? '' : c.i}" data-origen="${c.lado === 'otro' ? esc(c.escritoEn[0].ruta) : ''}" data-origen-clave="${c.lado === 'otro' ? esc(c.escritoEn[0].clave || '') : ''}">${icoChico('ellipsis')}</button>`
        : '';
    let quitar = '';
    if (!c.calculado && c.lado !== 'otro') {
      quitar = `<button type="button" class="remove" title="Quitar «${esc(c.nombre || c.texto)}»" data-act="quitar" data-pane="${ctx.pane}" data-clave="${esc(ctx.clave)}" data-i="${c.i}">${icoChico('x')}</button>`;
    } else if (c.calculado && ui.alternativa && ctx.enOtras && !c.manuscrito) {
      const e = c.escritoEn[0];
      quitar = `<button type="button" class="remove" title="Alternativa 9.2: se quita en ${esc(M.nombreDe(e.ruta))} › ${esc(e.etiqueta)}" data-act="quitar-alla" data-ruta="${esc(e.ruta)}" data-clave="${esc(e.clave)}" data-i="${c.i}"${fase('9.2')}>${icoChico('x')}</button>`;
    }
    const pop = abierto ? htmlPopChip(c, ctx) : '';
    return `<span class="anchor"><span${attrs(marcas)}>${ladoIco}${nombre}${dato}${distinto}${notas.join('')}${mas}${quitar}</span>${pop}</span>`;
  }

  function esteChipAbierto(c, ctx) {
    const p = ui.pop;
    if (!p || p.tipo !== 'chip' || p.pane !== ctx.pane || p.clave !== ctx.clave) return false;
    if (c.lado === 'otro') return p.origen === c.escritoEn[0].ruta && (p.origenClave || '') === (c.escritoEn[0].clave || '');
    return !p.origen && p.i === c.i;
  }

  // ── «De otras fichas» (3.1) ──────────────────────────────────────────────────────────────────────────────────────

  // 7.6: la ficha de un mundo ve sus mapas (`place` en map.json), su calendario (`linkedPath`) y las historias que lo
  // dicen (`worlds`): la otra cara de lo que se escribe fuera de las fichas.
  function filasMundo(vista) {
    const mapas = M.mapasDelMundo(proyecto, idx, vista.ruta);
    const cals = M.calendariosDelMundo(vista.ruta);
    const hist = M.historiasDelMundo(proyecto, idx, vista.ruta);
    const chip = (texto, act, extra, ayuda) =>
      `<span class="anchor"><span class="chip" data-lado="otro" data-calculado="true" title="${esc(ayuda)}"><button type="button" class="name" data-act="${act}"${extra}>${esc(texto)}</button></span></span>`;
    const fila = (etiqueta, ayuda, chips) =>
      chips.length ? `<div class="row calc"><span class="name" title="${esc(ayuda)}"><span${fase('M')}>${esc(etiqueta)}</span></span><div class="value"><div class="links">${chips.join('')}</div></div></div>` : '';
    return [
      fila('Mapas', 'Los mapas que dicen este lugar en su map.json (place, 7.6)', mapas.map((id) => chip(id, 'abrir-mapa', ` data-mapa="${esc(id)}"`, `.narralith/maps/${id}/map.json › place`))),
      fila('Calendario', 'Los calendarios que apuntan a este lugar (linkedPath, §5.1)', cals.map((c) => chip(c.name, 'aviso', ` data-texto="${esc(`${c.name} (código ${c.code}) dice linkedPath: ${vista.ruta}. El calendario no cambia con el códice.`)}"`, `.narralith/calendar.json › ${c.code} › linkedPath`))),
      fila('Historias', 'Las historias que dicen este mundo en su .folder.md (worlds, 7.6)', hist.map((h) => chip(h, 'abrir-mapa-historia', ` data-historia="${esc(h)}"`, `Manuscrito/${h}/.folder.md › worlds · elegirla elige su mapa`))),
    ].join('');
  }

  function htmlDeOtras(vista, pane, n) {
    const mundo = vista.categoria === 'locations' ? filasMundo(vista) : '';
    if (vista.deOtras.length === 0 && !mundo) return '';
    const alt = ui.alternativa && pane.editando;
    const filas = vista.deOtras.map((f) => {
      const ctx = { pane: n, clave: f.clave || `inv:${f.etiqueta}`, enOtras: true, vista };
      const claveUi = `${n}|mas|${f.etiqueta}`;
      const abierto = ui.expandidas.has(claveUi);
      const tope = 3;
      let visibles = 0;
      const grupos = f.grupos
        .map((g) => {
          const chips = g.chips.filter(() => abierto || visibles++ < tope);
          if (chips.length === 0) return '';
          const etiqueta = g.categoria ? `<span class="group-label">${esc(nombreCategoria(g.categoria))}:</span>` : '';
          return `${etiqueta}${chips.map((c) => htmlChip(c, ctx)).join('')}`;
        })
        .filter(Boolean)
        .join('<span class="group-sep">·</span>');
      const resto = f.chips.length - tope;
      const mas = resto > 0 ? `<button type="button" class="history" data-act="expandir" data-clave-ui="${esc(claveUi)}">${abierto ? 'menos' : `+${resto}`} ${icoChico(abierto ? 'chevron-down' : 'chevron-right')}</button>` : '';
      const cuenta = f.chips.length >= 4 ? ` <span class="count"${fase('F1')}>(${f.chips.length})</span>` : '';
      const esPareja = f.tipo === 'pareja';
      const buscando = ui.pop && ui.pop.tipo === 'buscar' && ui.pop.pane === n && ui.pop.clave === ctx.clave;
      let plus = '';
      if (esPareja) {
        plus = `<button type="button" class="plus" title="Agregar el campo «${esc(f.etiqueta)}» a esta ficha: la fila sube con el resto" data-act="pop-buscar" data-pane="${n}" data-clave="${esc(f.clave)}" data-pareja="1">${icoChico('plus')}</button>`;
      } else if (alt) {
        plus = `<button type="button" class="plus" title="Alternativa 9.2: se escribiría en la otra ficha" data-act="pop-buscar" data-pane="${n}" data-clave="${esc(ctx.clave)}" data-alla="1"${fase('9.2')}>${icoChico('plus')}</button>`;
      }
      const pop = buscando ? htmlPopBuscar(vista, pane, n, ctx.clave, null, f) : '';
      const defCambio = esPareja ? M.campoDe(proyecto, vista.categoria, f.clave) : f.chips[0] && f.chips[0].def;
      const etiqueta = `<span class="name" title="${esc(esPareja ? 'La otra ficha lo escribe en su campo pareja; esta ficha no tiene el campo' : 'Calculado del índice: no tiene campo escrito aquí')}"><span>${esc(f.etiqueta)}</span>${cuenta}${marcaCambio(cambioDe(defCambio))}</span>`;
      return `<div class="row calc">${etiqueta}<div class="value"><div class="links">${grupos}${mas}${plus}${pop}</div></div></div>`;
    });
    const banner = alt
      ? `<p class="pop-note warn"${fase('9.2')}>Alternativa 9.2: aquí también se escribe. Cada × o + cambia la otra ficha (la que tiene el campo escrito).</p>`
      : '';
    return `<section class="otras">
      <div class="otras-head"><h2 class="otras-title"${fase('F1')}>De otras fichas</h2><span class="otras-hint">${icoChico('sigma')}calculado del índice · siempre al día · no se guarda aquí</span></div>
      ${banner}
      ${filas.join('')}
      ${mundo}
    </section>`;
  }

  // ── Ventanas emergentes ──────────────────────────────────────────────────────────────────────────────────────────

  function eventosDelManuscrito() {
    return proyecto.manuscrito.flatMap((cap) => cap.eventos.map((e) => ({ ...e, archivo: cap.archivo })));
  }

  function htmlPopChip(c, ctx) {
    const filaDef = c.def;
    if (c.lado === 'otro') {
      const e = c.escritoEn[0];
      const datos = Object.entries(c.datos || {}).filter(([k]) => k !== 'kin');
      const lineas = [
        ...(c.kinTexto ? [`<span class="muted">Parentesco</span><span>${esc(c.kinTexto)} <span class="muted">(lo que escribió la otra ficha, visto desde aquí)</span></span>`] : []),
        ...datos.map(([k, v]) => `<span class="muted">${esc(C.datosVinculo[k] || k)}</span><span>${esc(k === 'from' || k === 'to' ? `${M.cortoFecha(v)} (${v})` : v)}</span>`),
        ...Object.entries(c.extra || {}).map(([k, v]) => `<span class="muted">${esc(k)}</span><span>${esc(JSON.stringify(v))} <span class="muted">(desconocido: se conserva)</span></span>`),
      ];
      const fila = ctx.vista.filas.find((f) => f.clave === ctx.clave);
      const puedeAqui = !c.calculado;
      return `<div class="pop" data-pop>
        <p class="pop-title">Escrito en otra ficha</p>
        <p class="pop-note">${esc(M.nombreDe(e.ruta))} › ${esc(e.etiqueta)}${c.calculado ? '' : ' (pareja de esta fila)'}</p>
        ${lineas.length ? `<div class="pop-form">${lineas.join('')}</div>` : ''}
        <hr>
        <ul class="pop-list">
          <li><button type="button" class="pop-item" data-act="abrir" data-ruta="${esc(e.ruta)}">${icoChico('external-link')}Ir a donde está escrito</button></li>
          ${puedeAqui ? `<li><button type="button" class="pop-item" data-act="escribir-aqui" data-pane="${ctx.pane}" data-clave="${esc(ctx.clave)}" data-nombre="${esc(c.nombre)}" title="${esc(fila ? `Se suma a «${fila.etiqueta}» de esta ficha; se seguirá viendo una vez` : 'Agrega el campo a esta ficha con este valor')}"${fase('F1')}>${icoChico('plus')}Escribirlo también aquí</button></li>` : ''}
        </ul>
      </div>`;
    }
    // Escrito aquí (o en los dos lados): sus datos se editan desde el chip (3.3). Solo los que ofrece el campo; la nota siempre.
    const ofrecidos = [...((filaDef && filaDef.datos) || []), 'note'];
    const dn = `data-pane="${ctx.pane}" data-clave="${esc(ctx.clave)}" data-i="${c.i}"`;
    const eventos = eventosDelManuscrito();
    const campos = ofrecidos
      .map((k) => {
        const v = c.datos[k];
        if (k === 'kin') {
          const conocido = v === undefined || C.parentescos[v];
          const ops = Object.entries(C.parentescos)
            .map(([id, p]) => `<option value="${esc(id)}"${id === v ? ' selected' : ''}>${esc(p[0])}</option>`)
            .join('');
          return `<label>Parentesco</label><select class="select" data-dato="kin" ${dn}${fase('F5')}><option value="">Sin parentesco</option>${conocido ? '' : `<option selected value="${esc(v)}">${esc(v)} (no está en la lista)</option>`}${ops}</select>`;
        }
        if (k === 'from' || k === 'to') {
          const esEvento = M.enlaceA(v);
          const ops = eventos
            .map((e) => `<option value="[[${esc(e.nombre)}]]"${esEvento === e.nombre ? ' selected' : ''}>${esc(e.nombre)}</option>`)
            .join('');
          return `<label>${esc(C.datosVinculo[k])}</label><div class="pair"><input class="field" placeholder="Elegir fecha…" title="Una fecha día.mes.año (con la ventana «Insertar fecha», §5.3)" autocomplete="off" data-dato="${k}" ${dn} data-foco="dato-${k}" value="${esc(esEvento ? '' : v || '')}"><select class="select" data-dato="${k}" ${dn} title="O un evento del manuscrito: vale solo en las rutas que lo contienen (2.7)"><option value="">o un evento…</option>${ops}</select></div>`;
        }
        return `<label>${esc(C.datosVinculo[k] || k)}</label><input class="field" autocomplete="off" data-dato="${k}" ${dn} data-foco="dato-${k}" value="${esc(v || '')}"${k === 'note' ? ' placeholder="Una condición o explicación"' : ''}>`;
      })
      .join('')
      // Una clave que la app no conoce (4.5): se conserva y se ve, sin editarla.
      .concat(
        Object.entries(c.extra || {})
          .map(([k, v]) => `<label>${esc(k)}</label><span class="raw" title="Clave desconocida: se conserva tal cual (principio 8)">${esc(JSON.stringify(v))} <span class="muted">· desconocido, solo lectura</span></span>`)
          .join(''),
      );
    let avisos = '';
    if (c.lado === 'ambos') {
      avisos += `<p class="pop-note"${fase('F1')}>También escrito en ${c.escritoEn.map((e) => `${esc(M.nombreDe(e.ruta))} › ${esc(e.etiqueta)}`).join(', ')}: se ve una vez.</p>`;
    }
    if (c.distinto && c.distinto.length) {
      avisos += `<p class="pop-note warn"${fase('F5')}>No coincide con el otro lado (${esc(c.distinto.map((k) => (k === 'kin' ? 'parentesco' : (C.datosVinculo[k] || k).toLowerCase())).join(', '))}): se ven los dos y sale en Alertas, «Datos distintos».</p>`;
    }
    if (c.estado === 'roto') {
      avisos += `<p class="pop-note warn">No existe «${esc(c.nombre)}». Si vuelve (de la papelera), el enlace se arregla solo.</p>`;
    }
    if (c.fueraDestino) {
      avisos += `<p class="pop-note warn"${fase('F4')}>${esc(tooltipChip({ ...c, descartada: false, distinto: [], datos: {}, lado: 'aqui', escritoEn: [] }, null))}. Sale en Alertas: «Elegir otra» o «Es intencional».</p>`;
    }
    if (c.estado === 'suelto') {
      avisos += `<p class="pop-note warn">«${esc(c.texto)}» es texto, no un enlace: se conserva tal cual. Se puede convertir en enlace a una ficha que exista o crear la ficha (4.5).</p>`;
    }
    const acciones = [];
    if (c.ruta) acciones.push(`<li><button type="button" class="pop-item" data-act="abrir" data-ruta="${esc(c.ruta)}">${icoChico('external-link')}Abrir ${esc(c.nombre)}</button></li>`);
    if (c.estado === 'roto') acciones.push(`<li><button type="button" class="pop-item" data-act="aviso" data-texto="Crear la ficha: como hoy.">${icoChico('file-plus')}Crear la ficha</button></li>`);
    if (c.estado === 'suelto') {
      acciones.push(`<li><button type="button" class="pop-item" data-act="convertir" ${dn} data-nombre="${esc(c.texto)}">${icoChico('link')}Convertir en enlace</button></li>`);
      acciones.push(`<li><button type="button" class="pop-item" data-act="crear-ficha-suelta" ${dn} data-nombre="${esc(c.texto)}">${icoChico('file-plus')}Crear la ficha «${esc(c.texto)}»</button></li>`);
    }
    acciones.push(`<li><button type="button" class="pop-item" data-act="quitar" ${dn}>${icoChico('x')}Quitar</button></li>`);
    return `<div class="pop wide" data-pop>
      <p class="pop-title">${esc(c.nombre || c.texto)}</p>
      ${avisos}
      <div class="pop-form">${campos}</div>
      <hr>
      <ul class="pop-list">${acciones.join('')}</ul>
    </div>`;
  }

  // El buscador del «+» (3.3): primero los tipos del destino y lo del ámbito; aparte y en gris, las demás de la
  // categoría (2.2); las descartadas no se ofrecen (2.10).
  function htmlPopBuscar(vista, pane, n, clave, defFila, filaOtras) {
    let def = defFila;
    let escribeEn = null;
    if (!def && filaOtras && filaOtras.tipo === 'pareja') def = M.campoDe(proyecto, vista.categoria, filaOtras.clave);
    if (!def && filaOtras) {
      // Alternativa 9.2: «+» en una fila calculada escribe en la otra ficha, en el campo que arma esa cara.
      const e = filaOtras.chips[0] && filaOtras.chips[0].escritoEn[0];
      if (e && e.clave) {
        const cat = M.categoriaDe(proyecto, e.ruta);
        escribeEn = { clave: e.clave, categorias: [cat], etiqueta: e.etiqueta };
        def = { nombre: filaOtras.etiqueta, destino: [cat] };
      }
    }
    if (!def) return '';
    const q = (ui.pop.query || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const yaEsta = new Set(
      (vista.filas.find((f) => f.clave === clave) || { chips: [] }).chips.map((c) => c.ruta).concat(
        filaOtras ? filaOtras.chips.map((c) => c.ruta) : [],
      ),
    );
    const destino = def.destino || Object.keys(C.categorias);
    const solo = ui.pop.solo || null;
    const ambito = vista.ambito ? vista.ambito.historias : null;
    const descartadas = [];
    const candidatas = Object.keys(proyecto.fichas).filter((r) => {
      if (r === vista.ruta) return false;
      const cat = M.categoriaDe(proyecto, r);
      if (!destino.includes(cat)) return false;
      if (solo && cat !== solo) return false;
      const nombre = M.nombreDe(r).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (q && !nombre.includes(q)) return false;
      if (M.estadoDe(proyecto, r) === 'discarded') {
        descartadas.push(M.nombreDe(r));
        return false;
      }
      return true;
    });
    const deOtraHistoria = (r) => {
      const a = M.ambitoDe(proyecto, r);
      return ambito && a && !a.historias.some((h) => ambito.includes(h)) ? a.historias : null;
    };
    const ordenar = (lista) =>
      lista.sort((a, b) => (deOtraHistoria(a) ? 1 : 0) - (deOtraHistoria(b) ? 1 : 0) || M.nombreDe(a).localeCompare(M.nombreDe(b), 'es', { numeric: true }));
    const delDestino = ordenar(candidatas.filter((r) => M.calzaDestino(proyecto, r, def)));
    const otras = def.destinoTipos ? ordenar(candidatas.filter((r) => !M.calzaDestino(proyecto, r, def))) : [];
    const item = (r, gris) => {
      const otra = deOtraHistoria(r);
      const ya = yaEsta.has(r);
      return `<li><button type="button" class="pop-item${gris ? ' other' : ''}" data-act="elegir" data-pane="${n}" data-clave="${esc(clave)}" data-nombre="${esc(M.nombreDe(r))}"${escribeEn ? ` data-alla-ruta="${esc(r)}" data-alla-clave="${esc(escribeEn.clave)}"` : ''}${ya ? ' disabled' : ''}>${esc(M.nombreDe(r))} <span class="help">· ${esc(nombreCategoria(M.categoriaDe(proyecto, r)))} · ${esc(M.nombreTipo(M.tipoDe(proyecto, r)))}${ya ? ' · ya está' : ''}</span>${otra ? `<span class="tag"${fase('F3')}>solo ${esc(otra.join(', '))}</span>` : ''}</button></li>`;
    };
    const familias =
      destino.length > 1
        ? `<div class="families">${destino
            .map((cat) => `<button type="button" class="family-filter" aria-pressed="${solo === cat}" data-act="solo" data-cat="${esc(cat)}">${esc(nombreCategoria(cat))}</button>`)
            .join('')}</div>`
        : '';
    const cabeza = def.destinoTipos
      ? `<div class="group-head"${fase('F4')}>${esc(listaConY(def.destinoTipos.map(M.nombreTipo)))}${ambito ? ` · primero lo de ${esc(ambito.join(', '))} y del universo` : ''}</div>`
      : ambito
        ? `<div class="group-head"${fase('F3')}>Primero lo de ${esc(ambito.join(', '))} y del universo</div>`
        : '';
    const cabezaOtras = otras.length
      ? `<div class="group-head"${fase('F4')}>Otras de ${esc(listaConY([...new Set(otras.map((r) => nombreCategoria(M.categoriaDe(proyecto, r))))]))} (fuera de destino: se pueden elegir y quedan marcadas)</div>`
      : '';
    return `<div class="pop wide" data-pop>
      ${escribeEn ? `<p class="pop-note warn"${fase('9.2')}>Alternativa 9.2: lo que elijas se escribe en esa ficha, en «${esc(escribeEn.etiqueta)}».</p>` : ''}
      <input class="field" placeholder="Buscar fichas" autocomplete="off" spellcheck="false" data-input="buscar" data-foco="buscar" data-autofoco value="${esc(ui.pop.query || '')}">
      ${familias}
      <div class="results">
        ${cabeza}
        <ul class="pop-list">${delDestino.map((r) => item(r, false)).join('') || '<li class="pop-note">Sin resultados.</li>'}</ul>
        ${cabezaOtras}
        ${otras.length ? `<ul class="pop-list">${otras.map((r) => item(r, true)).join('')}</ul>` : ''}
      </div>
      ${descartadas.length ? `<p class="pop-note"${fase('F3')}>Las descartadas no se ofrecen: ${esc(descartadas.join(', '))}.</p>` : ''}
    </div>`;
  }

  // Estado, fuente y ámbito (2.10, 2.11, 3.8).
  function htmlPopEstado(vista, n) {
    const st = vista.estado;
    const items = Object.entries(C.estados)
      .map(([k, e]) => {
        const muestra = k ? `<span class="status-chip" data-status="${esc(k)}">${esc(e.nombre)}${k === 'unconfirmed' ? ' ?' : ''}</span>` : `<span>${esc(e.nombre)}</span>`;
        return `<li><button type="button" class="pop-item" role="menuitemradio" aria-checked="${k === st}" data-act="poner-estado" data-pane="${n}" data-valor="${esc(k)}">${muestra}<span class="help">${esc(e.ayuda)}</span></button></li>`;
      })
      .join('');
    const propio = proyecto.fichas[vista.ruta].cab.stories;
    const heredado = vista.ambito && vista.ambito.heredado;
    const historias = C.historias
      .map((h) => {
        const marcado = Array.isArray(propio) && propio.includes(h);
        return `<li><button type="button" class="pop-item" role="menuitemcheckbox" aria-checked="${marcado}" data-act="ambito-historia" data-pane="${n}" data-valor="${esc(h)}">${icoChico(marcado ? 'square-check' : 'book-open')}${esc(h)}</button></li>`;
      })
      .join('');
    return `<div class="pop wide" data-pop>
      <p class="pop-title"${fase('F3')}>Estado</p>
      <ul class="pop-list">${items}</ul>
      <div class="pop-form" style="margin-top:var(--space-2)"><label>Fuente</label><input class="field" autocomplete="off" placeholder="De dónde salió la idea" data-cambio="fuente" data-pane="${n}" data-foco="fuente" value="${esc(vista.fuente || '')}"></div>
      <hr>
      <p class="pop-title"${fase('F3')}>Ámbito</p>
      <ul class="pop-list">
        <li><button type="button" class="pop-item" role="menuitemradio" aria-checked="${!Array.isArray(propio) || propio.length === 0}" data-act="ambito-universo" data-pane="${n}">${icoChico('globe')}Del universo <span class="help">sirve a todas las historias</span></button></li>
        ${historias}
      </ul>
      ${heredado ? `<p class="pop-note">Sin ámbito propio, hereda el de la carpeta «${esc(heredado.replace(/^.*\//, ''))}».</p>` : ''}
    </div>`;
  }

  // ── Árbol genealógico (3.2) ──────────────────────────────────────────────────────────────────────────────────────

  // Lo muestran los grupos de linaje (abierto) y los personajes con parientes (plegado, a dos saltos).
  function htmlArbol(vista, n) {
    const esGrupo = vista.categoria === 'character-groups' && M.calzaTipos(proyecto, vista.ruta, C.LINAJE);
    const esPersonaje = vista.categoria === 'characters';
    if (!esGrupo && !esPersonaje) return '';
    const a = M.arbolGenealogico(proyecto, idx, vista.ruta);
    if (a.niveles.length === 0 && (esPersonaje || a.sin.length === 0)) return '';
    const clave = `${n}|arbol|${vista.ruta}`;
    const abierto = esPersonaje ? ui.expandidas.has(clave) : !ui.expandidas.has(clave);
    const lista = ui.arbolLista.has(vista.ruta);
    const modo = (texto, enLista) =>
      `<button type="button" class="seg" aria-pressed="${lista === enLista}" data-act="arbol-modo" data-ruta="${esc(vista.ruta)}" data-lista="${enLista ? '1' : ''}">${esc(texto)}</button>`;
    const cuerpo = abierto ? (lista ? htmlArbolLista(a, vista) : htmlArbolDibujo(a, vista)) : '';
    const sin = abierto && a.sin.length
      ? `<p class="tree-loose"><span class="muted">Sin parentesco:</span> ${a.sin.map((r) => `<button type="button" class="inline-link" data-act="abrir" data-ruta="${esc(r)}">${esc(M.nombreDe(r))}</button>`).join(', ')}</p>`
      : '';
    const otros = abierto && a.otros.length
      ? `<p class="tree-loose"><span class="muted">Otros parentescos (no se dibujan):</span> ${a.otros.map((e) => `${esc(M.nombreDe(e.a))} — ${esc(e.texto)} — ${esc(M.nombreDe(e.b))}`).join(' · ')}</p>`
      : '';
    const ayuda = esPersonaje
      ? 'sus parientes a dos saltos · calculado de los parentescos escritos'
      : 'calculado de los parentescos escritos entre los miembros · los papeles no crean parentesco';
    return `<section class="otras genealogy-section">
      <div class="otras-head">
        <button type="button" class="fold-head" data-act="expandir" data-clave-ui="${esc(clave)}">${icoChico(abierto ? 'chevron-down' : 'chevron-right')}<h2 class="otras-title"${fase('F5')}>Árbol genealógico</h2></button>
        <span class="otras-hint">${icoChico('sigma')}${esc(ayuda)}</span>
        ${abierto ? `<span class="segmented">${modo('Lista', true)}${modo('Árbol', false)}</span>` : ''}
      </div>
      ${cuerpo}${sin}${otros}
    </section>`;
  }

  function htmlArbolDibujo(a, vista) {
    const W = 118;
    const H = 30;
    const GX = 32;
    const GY = 46;
    const PAD = 6;
    const ancho = (k) => k * W + (k - 1) * GX;
    const maximo = Math.max(...a.niveles.map((l) => ancho(l.length)));
    const pos = new Map();
    a.niveles.forEach((nivel, g) => {
      const x0 = PAD + (maximo - ancho(nivel.length)) / 2;
      nivel.forEach((r, i) => pos.set(r, { x: x0 + i * (W + GX), y: PAD + g * (H + GY) }));
    });
    const lineas = [];
    const parejas = new Set();
    for (const e of a.parejas) {
      const p = pos.get(e.a);
      const q = pos.get(e.b);
      if (!p || !q || p.y !== q.y) continue;
      const [izq, der] = p.x < q.x ? [p, q] : [q, p];
      const y = izq.y + H / 2;
      lineas.push(`<path class="couple" d="M${izq.x + W} ${y - 2}H${der.x}M${izq.x + W} ${y + 2}H${der.x}"/>`);
      parejas.add([e.a, e.b].sort().join('|'));
    }
    // Los hijos de los mismos padres cuelgan de una sola línea: de la pareja (desde la mitad de ══) o del padre solo.
    const grupos = new Map();
    for (const hijo of new Set(a.padres.map((e) => e.a))) {
      const ps = a.padres.filter((e) => e.a === hijo).map((e) => e.b).filter((r) => pos.has(r)).sort();
      if (!pos.has(hijo) || ps.length === 0) continue;
      const k = ps.join('|');
      grupos.set(k, [...(grupos.get(k) || []), hijo]);
    }
    for (const [k, hijos] of grupos) {
      const ps = k.split('|').map((r) => pos.get(r));
      let sx;
      let sy;
      if (ps.length === 2 && parejas.has(k)) {
        const [izq, der] = ps[0].x < ps[1].x ? ps : [ps[1], ps[0]];
        sx = (izq.x + W + der.x) / 2;
        sy = izq.y + H / 2 + 2;
      } else {
        sx = ps.reduce((s, p) => s + p.x + W / 2, 0) / ps.length;
        sy = ps[0].y + H;
      }
      const cs = hijos.map((h) => pos.get(h));
      const busY = cs[0].y - GY / 2;
      const xs = [sx, ...cs.map((c) => c.x + W / 2)];
      let d = `M${sx} ${sy}V${busY}M${Math.min(...xs)} ${busY}H${Math.max(...xs)}`;
      for (const c of cs) d += `M${c.x + W / 2} ${busY}V${c.y}`;
      lineas.push(`<path class="descent" d="${d}"/>`);
    }
    const nodos = [...pos.entries()]
      .map(
        ([r, p]) =>
          `<g class="tnode${r === vista.ruta ? ' here' : ''}" data-act="abrir" data-ruta="${esc(r)}"><title>${esc(M.nombreDe(r))}</title><rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="6"/><text x="${p.x + W / 2}" y="${p.y + H / 2}">${esc(M.nombreDe(r))}</text></g>`,
      )
      .join('');
    const w = maximo + 2 * PAD;
    const h = a.niveles.length * (H + GY) - GY + 2 * PAD;
    return `<svg class="genealogy" viewBox="0 0 ${w} ${h}" style="width:${w}px" role="img" aria-label="Árbol genealógico">${lineas.join('')}${nodos}</svg>`;
  }

  function htmlArbolLista(a, vista) {
    const personas = a.niveles.flat();
    const nombres = (rs) => rs.map((r) => `<button type="button" class="inline-link" data-act="abrir" data-ruta="${esc(r)}">${esc(M.nombreDe(r))}</button>`).join(', ');
    const filas = personas.map((r) => {
      const partes = [];
      const padres = a.padres.filter((e) => e.a === r).map((e) => e.b);
      const hijos = a.padres.filter((e) => e.b === r).map((e) => e.a);
      const pareja = a.parejas.filter((e) => e.a === r || e.b === r).map((e) => (e.a === r ? e.b : e.a));
      if (padres.length) partes.push(`hijo/a de ${nombres(padres)}`);
      if (pareja.length) partes.push(`pareja de ${nombres(pareja)}`);
      if (hijos.length) partes.push(`padre o madre de ${nombres(hijos)}`);
      return `<div class="row"><span class="name">${r === vista.ruta ? `<b>${esc(M.nombreDe(r))}</b>` : nombres([r])}</span><div class="value">${partes.join(' · ')}</div></div>`;
    });
    return `<div class="fields">${filas.join('')}</div>`;
  }

  // ── «+ Campo», «Crear nuevo campo» y «+ Vínculo» ─────────────────────────────────────────────────────────────────

  const sinTildes = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // «+ Campo» (6.C, 6.I, 6.K): los bloques de la categoría y los de toda ficha; abajo, «Crear nuevo campo».
  function htmlPopCampo(vista, n) {
    const q = sinTildes(ui.pop.query);
    const cab = proyecto.fichas[vista.ruta].cab;
    const ayudaTipo = (def) =>
      def.tipo === 'relacion' ? (def.destino ? `→ ${listaConY(def.destino.map(nombreCategoria))}` : '→ cualquier ficha') : def.tipo === 'sistema' ? 'para toda ficha' : '';
    const item = (k, nuevo) => {
      const def = M.campoDe(proyecto, vista.categoria, k);
      const nombre = def.desconocido ? k : def.nombre;
      if (q && !sinTildes(nombre).includes(q)) return '';
      const ya = k in cab;
      const marca = nuevo ? `<span class="tag"${fase(nuevo === 'I' ? 'F2' : 'F3')}>6.${esc(nuevo)}</span>` : '';
      return `<li><button type="button" class="pop-item" data-act="agregar-campo" data-pane="${n}" data-clave="${esc(k)}"${ya ? ' disabled' : ''}>${esc(nombre)} <span class="help">${esc(ayudaTipo(def))}${ya ? ' · ya está' : ''}</span>${marca}</button></li>`;
    };
    const bloque = (b, nuevoDe) => {
      const items = b.campos.map((k) => item(k, nuevoDe(k))).join('');
      if (!items && !b.sale) return '';
      const sale = b.sale
        ? `<p class="pop-note"${fase('F5')}>Ya no se sugiere: ${esc(b.sale.map((k) => M.campoDe(proyecto, vista.categoria, k).nombre).join(', '))} (6.C.10; lo cubre Hábitat). Una ficha que ya lo tiene escrito lo sigue mostrando.</p>`
        : '';
      return `<div class="group-head">${esc(b.nombre)}${b.nuevo ? ` <span class="tag"${fase('F2')}>nuevo · 6.${esc(b.nuevo)}</span>` : ''}</div><ul class="pop-list">${items}</ul>${sale}`;
    };
    const deCategoria = (C.bloques[vista.categoria] || []).map((b) => bloque(b, () => null)).join('');
    const deToda = C.bloquesDeToda.map((b) => bloque(b, (k) => (b.nuevo ? b.nuevo : b.nuevos && b.nuevos.includes(k) ? 'K' : null))).join('');
    return `<div class="pop wide" data-pop>
      <input class="field" placeholder="Buscar campos" autocomplete="off" spellcheck="false" data-input="buscar" data-foco="buscar-campo" data-autofoco value="${esc(ui.pop.query || '')}">
      <div class="results" data-scroll="campo-${n}">
        ${deCategoria ? `<p class="pop-title">${esc(nombreCategoria(vista.categoria))}</p>${deCategoria}` : ''}
        <p class="pop-title" data-de-toda>De toda ficha, sin importar la categoría</p>
        ${deToda}
      </div>
      <hr>
      <ul class="pop-list"><li><button type="button" class="pop-item" data-act="campo-nuevo" data-pane="${n}">${icoChico('plus')}Crear nuevo campo…</button></li></ul>
    </div>`;
  }

  // Lo que «Crear nuevo campo» escribiría en fields.json (4.3), en el orden del ejemplo.
  function defDeFormulario(f) {
    const def = { kind: f.clase };
    if (f.clase !== 'relation') return def;
    if (f.destino) def.targets = [f.destino];
    if (f.varios) def.multiple = true;
    if (f.mutuo) def.symmetric = true;
    else if (f.inversa && f.inversa.trim()) def.inverse = f.inversa.trim();
    const datos = [...(f.papel ? ['role'] : []), ...(f.fechas ? ['from', 'to'] : [])];
    if (datos.length) def.data = datos;
    return def;
  }

  function htmlPopCampoNuevo(vista, n) {
    const f = ui.pop;
    const check = (campo, texto, ayuda = '') =>
      `<label class="check"><input type="checkbox" data-form="${campo}"${f[campo] ? ' checked' : ''}><span class="nowrap">${esc(texto)}</span>${ayuda ? `<span class="help">${esc(ayuda)}</span>` : ''}</label>`;
    const tipos = [
      ['text', 'Texto'],
      ['long', 'Texto largo'],
      ['number', 'Número'],
      ['date', 'Fecha'],
      ['list', 'Lista'],
      ['relation', 'Relación'],
    ];
    const relacion = f.clase === 'relation';
    const otraCara = relacion
      ? `<hr>
        <p class="pop-title"${fase('F2')}>La otra cara <span class="tag">nuevo · 3.6</span></p>
        <div class="pop-form">
          <label>Desde la otra ficha se ve como</label><input class="field" autocomplete="off" spellcheck="false" data-form="inversa" data-foco="cn-inversa" placeholder="Lo tiene en «${esc(f.nombre || 'campo')}»" value="${esc(f.inversa || '')}"${f.mutuo ? ' disabled' : ''}>
          <span></span>${check('mutuo', 'Es mutuo', 'simétrica: el mismo nombre en las dos fichas')}
          <label>Datos del vínculo</label><span class="checks">${check('papel', 'Papel')}${check('fechas', 'Desde / hasta')}</span>
        </div>
        <p class="pop-note">La nota del vínculo está siempre.</p>`
      : '<p class="pop-note">Los otros tipos funcionan como hoy (§6.1).</p>';
    return `<div class="pop wide" data-pop>
      <p class="pop-title">Crear nuevo campo</p>
      <div class="pop-form">
        <label>Nombre</label><input class="field" autocomplete="off" spellcheck="false" data-form="nombre" data-foco="cn-nombre" value="${esc(f.nombre || '')}">
        <label>Tipo</label><select class="select" data-form="clase">${tipos.map(([k, t]) => `<option value="${k}"${k === f.clase ? ' selected' : ''}>${t}</option>`).join('')}</select>
        ${relacion ? `<label>Apunta a</label><select class="select" data-form="destino"><option value="">Cualquier ficha</option>${Object.entries(C.categorias).map(([k, c]) => `<option value="${k}"${k === f.destino ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select>` : ''}
        <span></span>${check('varios', 'Varios valores')}
      </div>
      ${otraCara}
      <div class="pop-buttons"><button type="button" class="small" data-act="cerrar-pop">Cancelar</button><button type="button" class="small primary" data-act="crear-campo" data-pane="${n}"${f.nombre && f.nombre.trim() ? '' : ' disabled'}>Crear</button></div>
    </div>`;
  }

  // Los vínculos que ya hay en el proyecto (2.13): «Causas y efectos» y los propios de tipo Relación.
  function vinculosDelProyecto() {
    const causas = C.bloquesDeToda[0].campos.map((k) => ({ clave: k, nombre: C.campos[k].nombre, grupo: 'Causas y efectos' }));
    const propios = Object.entries(proyecto.camposPropios)
      .filter(([, d]) => d.kind === 'relation')
      .map(([k]) => ({ clave: k, nombre: k, grupo: 'Propios' }));
    return [...causas, ...propios];
  }

  function htmlPopVinculo(vista, n) {
    const f = ui.pop;
    const conocidos = vinculosDelProyecto();
    const buscado = sinTildes((f.nombre || '').trim());
    const existe = buscado ? conocidos.find((v) => sinTildes(v.nombre) === buscado || sinTildes(v.clave) === buscado) : null;
    const nuevo = buscado && !existe;
    const porCat = new Map();
    for (const r of Object.keys(proyecto.fichas)) {
      if (r === vista.ruta || M.estadoDe(proyecto, r) === 'discarded') continue;
      const cat = M.categoriaDe(proyecto, r);
      porCat.set(cat, [...(porCat.get(cat) || []), r]);
    }
    const opciones = [...porCat.entries()]
      .map(([cat, rs]) => `<optgroup label="${esc(nombreCategoria(cat))}">${rs.sort((x, y) => M.nombreDe(x).localeCompare(M.nombreDe(y), 'es', { numeric: true })).map((r) => `<option value="${esc(r)}"${r === f.con ? ' selected' : ''}>${esc(M.nombreDe(r))} — ${esc(M.nombreTipo(M.tipoDe(proyecto, r)))}</option>`).join('')}</optgroup>`)
      .join('');
    const chips = ['Causas y efectos', 'Propios']
      .map((g) => {
        const vs = conocidos.filter((v) => v.grupo === g);
        return `<span class="muted">${esc(g)}:</span> ${vs.map((v) => `<button type="button" class="seg" aria-pressed="${existe === v}" data-act="vinculo-elegir" data-nombre="${esc(v.nombre)}">${esc(v.nombre)}</button>`).join('')}`;
      })
      .join('<br>');
    let detalle = '';
    if (existe) {
      const def = M.campoDe(proyecto, vista.categoria, existe.clave);
      const cara = f.con ? M.caraDe(proyecto, def, vista.ruta, f.con) : Array.isArray(def.cara) ? def.cara[0] : def.cara;
      const otro = cara && (cara.inversa ? `← «${cara.inversa}» (calculado)` : cara.simetrica ? `↔ su propia fila «${def.nombre}»` : `⇄ «${M.campoDe(proyecto, f.con ? M.categoriaDe(proyecto, f.con) : vista.categoria, cara.pareja).nombre}»`);
      const ya = existe.clave in proyecto.fichas[vista.ruta].cab;
      detalle = `<p class="pop-note"${fase('F2')}>«${esc(def.nombre)}» ya existe (${esc(existe.grupo)}): la otra ficha lo ve en ${esc(otro || '—')}. ${ya ? `${esc(vista.nombre)} ya tiene el campo: se suma el valor.` : 'Se agrega el campo con el valor.'}</p>`;
    } else if (nuevo) {
      const check = (campo, texto) => `<label class="check"><input type="checkbox" data-form="${campo}"${f[campo] ? ' checked' : ''}> ${esc(texto)}</label>`;
      detalle = `<hr>
        <p class="pop-title"${fase('F2')}>«${esc(f.nombre.trim())}» es nuevo</p>
        <div class="pop-form">
          <label>Desde la otra ficha se ve como</label><input class="field" autocomplete="off" spellcheck="false" data-form="inversa" data-foco="vn-inversa" placeholder="Lo tiene en «${esc(f.nombre.trim())}»" value="${esc(f.inversa || '')}"${f.mutuo ? ' disabled' : ''}>
          <span></span><span class="checks">${check('mutuo', 'Es mutuo')}${check('varios', 'Admite varios')}</span>
        </div>
        <p class="pop-note">Por debajo es un campo propio de tipo Relación: se guarda en .narralith/fields.json (4.3), sin pasar por «Crear nuevo campo».</p>`;
    }
    const listo = f.con && buscado;
    return `<div class="pop wide" data-pop>
      <p class="pop-title"${fase('F2')}>+ Vínculo</p>
      <div class="pop-form">
        <label>Con</label><select class="select" data-form="con"><option value="">Elegir ficha…</option>${opciones}</select>
        <label>Vínculo</label><input class="field" autocomplete="off" spellcheck="false" data-form="nombre" data-foco="vn-nombre" placeholder="Uno de los que hay o uno nuevo" value="${esc(f.nombre || '')}">
        <label>Nota</label><input class="field" autocomplete="off" data-form="nota" data-foco="vn-nota" placeholder="Una condición: «al morir su dueño», «+»" value="${esc(f.nota || '')}">
      </div>
      <p class="pop-note known">${chips}</p>
      ${detalle}
      <div class="pop-buttons"><button type="button" class="small" data-act="cerrar-pop">Cancelar</button><button type="button" class="small primary" data-act="agregar-vinculo" data-pane="${n}"${listo ? '' : ' disabled'}>Agregar</button></div>
    </div>`;
  }

  // ── Herramientas y «Ver archivo» ─────────────────────────────────────────────────────────────────────────────────

  // ── Ventana de una carpeta (4c.20): Tarjetas, Lista, Planilla, Diagrama y árboles por campo padre ────────────────

  const MODOS = [
    ['tarjetas', 'Tarjetas', 'layout-grid', ''],
    ['lista', 'Lista', 'list', ''],
    ['planilla', 'Planilla', 'table', 'F6'],
    ['diagrama', 'Diagrama', 'network', 'F2'],
  ];

  // Lo que guardaría `local/ui.json › worldbuilding.views` para cada carpeta (3.4, 3.7).
  function vistaDe(carpeta) {
    if (!ui.vistas[carpeta]) {
      ui.vistas[carpeta] = { modo: 'tarjetas', subcarpetas: false, arreglo: 'carpetas', columnas: null, orden: null, estado: '', ambito: '', agrupar: 'carpeta' };
    }
    return ui.vistas[carpeta];
  }

  const categoriaDeCarpeta = (carpeta) => M.categoriaDe(proyecto, `${carpeta}/x.md`);
  const ultimaSiDescartada = (r) => (M.estadoDe(proyecto, r) === 'discarded' ? 1 : 0);

  // Las fichas que muestra la ventana: con o sin subcategorías, filtradas por estado y ámbito; las descartadas al
  // final (2.10).
  function fichasVisibles(carpeta, v, todas = v.subcarpetas) {
    return M.fichasDeCarpeta(proyecto, carpeta, todas)
      .filter((r) => M.pasaEstado(proyecto, r, v.estado) && M.seVeEnHistoria(proyecto, r, v.ambito || null))
      .sort((a, b) => ultimaSiDescartada(a) - ultimaSiDescartada(b));
  }

  const plural = (k, uno, varios) => `${k} ${k === 1 ? uno : varios}`;

  function htmlCarpeta(pane, n) {
    const carpeta = pane.carpeta;
    const v = vistaDe(carpeta);
    const cat = categoriaDeCarpeta(carpeta);
    const c = proyecto.carpetas[carpeta] || {};
    const amb = M.ambitoDe(proyecto, `${carpeta}/x.md`);
    const jer = C.jerarquias[cat];
    const resumen = [`<span>${esc(nombreCategoria(cat))}</span>`];
    if (c.type) resumen.push(`<span class="sep">·</span><span>${esc(M.nombreTipo(c.type))}</span>`);
    if (amb) {
      const ayuda = amb.heredado && amb.heredado !== carpeta ? `Solo de ${amb.historias.join(', ')}: lo hereda de «${amb.heredado.replace(/^.*\//, '')}»` : `Solo de ${amb.historias.join(', ')}: todo lo de adentro lo hereda (stories en su .folder.md)`;
      resumen.push(`<span class="scope-chip" title="${esc(ayuda)}"${fase('F3')}>${icoChico('book-open')}${esc(amb.historias.join(', '))}</span>`);
    }
    resumen.push(`<span class="sep">·</span><span>${plural(M.fichasDeCarpeta(proyecto, carpeta, true).length, 'ficha', 'fichas')}</span>`);
    const pronto = (t) => `data-act="aviso" data-texto="${esc(t)}"`;
    const tabs = `<div class="folder-tabs" role="tablist">
      <button type="button" class="folder-tab" role="tab" aria-selected="true">Fichas</button>
      <button type="button" class="folder-tab" role="tab" aria-selected="false" ${pronto('La pestaña Campos funciona como hoy.')}>Campos</button>
      <button type="button" class="folder-tab" role="tab" aria-selected="false" ${pronto('La pestaña Ajustes funciona como hoy; «stories» (2.11) se elige ahí o en el .folder.md.')}>Ajustes</button>
    </div>`;
    const conArbol = jer && (v.modo === 'tarjetas' || v.modo === 'lista');
    const arreglos = conArbol
      ? `<div class="arranges" role="group">
          <button type="button" class="action" aria-pressed="${v.arreglo === 'carpetas'}" data-act="arreglo" data-carpeta="${esc(carpeta)}" data-valor="carpetas" title="Cómo lo guardaste: las carpetas">Por carpetas</button>
          <button type="button" class="action" aria-pressed="${v.arreglo === 'jerarquia'}" data-act="arreglo" data-carpeta="${esc(carpeta)}" data-valor="jerarquia" title="Calculado de los campos padre (2.6): no se guarda ni mueve archivos"${jer.clave === 'within' ? '' : fase('F6')}>${esc(jer.nombre)}</button>
        </div>`
      : '';
    const acciones = `<div class="folder-actions">
      <button type="button" class="action" ${pronto('Crear fichas funciona como hoy.')}>+ Ficha</button>
      <button type="button" class="action" ${pronto('Crear subcategorías funciona como hoy.')}>+ Subcategoría</button>
      ${arreglos}
    </div>`;
    let cuerpo;
    if (conArbol && v.arreglo === 'jerarquia') cuerpo = jer.linea ? htmlLinea(carpeta, v, jer) : htmlArbolCampo(carpeta, v, jer);
    else if (v.modo === 'planilla') cuerpo = htmlPlanilla(n, carpeta, v);
    else if (v.modo === 'diagrama') cuerpo = htmlDiagrama(`carpeta:${carpeta}`, fichasVisibles(carpeta, v), n, {});
    else cuerpo = htmlTarjetas(carpeta, v);
    return `<h1 class="card-title">${esc(carpeta.replace(/^.*\//, ''))}</h1><div class="summary">${resumen.join(' ')}</div>${tabs}${acciones}<div class="folder-body">${cuerpo}</div>`;
  }

  const metaFicha = (r) => {
    const st = M.estadoDe(proyecto, r);
    return [M.nombreTipo(M.tipoDe(proyecto, r)), st ? (C.estados[st] ? C.estados[st].nombre : st) : null].filter(Boolean).join(' · ');
  };

  function htmlTarjetas(carpeta, v) {
    const subs = v.subcarpetas
      ? []
      : Object.keys(proyecto.carpetas).filter((d) => M.carpetaDe(d) === carpeta && !M.esCarpetaDePaginas(proyecto, d) && M.seVeEnHistoria(proyecto, `${d}/x.md`, v.ambito || null));
    const fichas = fichasVisibles(carpeta, v);
    const cat = categoriaDeCarpeta(carpeta);
    const icono = `<span class="tile-icon" style="--family-color:var(--color-family-${cat})">`;
    const tileCarpeta = (d) =>
      `<button type="button" class="tile" data-act="abrir-carpeta" data-ruta="${esc(d)}">${icono}${icoChico('folder')}</span><span class="text"><b class="name">${esc(d.replace(/^.*\//, ''))}</b><span class="meta">${plural(M.fichasDeCarpeta(proyecto, d, true).length, 'ficha', 'fichas')}</span></span></button>`;
    const descartada = (r) => (M.estadoDe(proyecto, r) === 'discarded' ? ' discarded' : '');
    const resumen = (r) => {
      const f = proyecto.fichas[r];
      return f.cab.summary || (f.cuerpo || '').replace(/\[\[([^\]]+)\]\]/g, '$1');
    };
    const subsHtml = subs.length ? `<h2 class="folder-heading">Subcategorías</h2><div class="tiles">${subs.map(tileCarpeta).join('')}</div>` : '';
    let fichasHtml;
    if (v.modo === 'lista') {
      fichasHtml = `<div class="rows">${fichas.map((r) => `<button type="button" class="list-row${descartada(r)}" data-act="abrir" data-ruta="${esc(r)}"><b class="name">${esc(M.nombreDe(r))}</b><span class="meta">${esc(metaFicha(r))}</span><span class="meta resumen">${esc(resumen(r))}</span></button>`).join('')}</div>`;
    } else {
      fichasHtml = `<div class="tiles">${fichas.map((r) => `<button type="button" class="tile${descartada(r)}" data-act="abrir" data-ruta="${esc(r)}">${icono}${icoChico('file-text')}</span><span class="text"><b class="name">${esc(M.nombreDe(r))}</b><span class="meta">${esc(metaFicha(r))}</span><span class="meta resumen">${esc(resumen(r))}</span></span></button>`).join('')}</div>`;
    }
    return `${subsHtml}${fichas.length ? `<h2 class="folder-heading">Fichas</h2>${fichasHtml}` : subs.length ? '' : '<p class="summary">Ninguna ficha coincide con el filtro.</p>'}`;
  }

  // ── Planilla (3.4) ──

  function columnasDe(v, rutas) {
    if (v.columnas) return v.columnas;
    const d = M.columnasDisponibles(proyecto, idx, rutas);
    return [...d.campos.slice(0, 3).map((c) => c.id), 'sis:status'];
  }

  function htmlCelda(c) {
    switch (c.tipo) {
      case 'estado': {
        if (!c.estado) return '';
        const conocido = C.estados[c.estado] !== undefined;
        return `<span class="status-chip small" data-status="${esc(conocido ? c.estado : 'unknown')}">${esc(conocido ? C.estados[c.estado].nombre : c.estado)}${c.estado === 'unconfirmed' ? ' ?' : ''}</span>`;
      }
      case 'ambito':
        return c.ambito
          ? `<span class="scope-chip small" title="${esc(c.ambito.heredado ? `Lo hereda de «${c.ambito.heredado.replace(/^.*\//, '')}»` : 'Escrito en la ficha')}">${icoChico('book-open')}${esc(c.texto)}</span>`
          : `<span class="muted">universo</span>`;
      case 'cadena':
        return c.rutas.length
          ? `${c.viveEn ? '<span class="muted">vive en</span> ' : ''}${c.rutas.map((r) => `<button type="button" class="cell-link" data-act="abrir" data-ruta="${esc(r)}">${esc(M.nombreDe(r))}</button>`).join(' › ')}`
          : '';
      case 'enlaces': {
        const items = c.items.map((x) => {
          const marcas = attrs({ 'data-lado': x.lado, 'data-estado': x.estado, 'data-fuera': x.fuera, 'data-descartada': x.descartada });
          const lado = (x.lado === 'otro' || x.lado === 'ambos') && !x.calculado ? `<span class="side" title="Escrito en la otra ficha">${icoChico('arrow-left-right')}</span>` : '';
          if (!x.ruta) return `<span class="cell-link"${marcas} title="${esc(x.estado === 'suelto' ? 'No es un enlace' : x.estado === 'ambiguo' ? 'Ambiguo: hay varias' : 'No existe')}">${esc(x.nombre)}</span>`;
          return `<button type="button" class="cell-link"${marcas} data-act="abrir" data-ruta="${esc(x.ruta)}">${lado}${esc(x.nombre)}</button>`;
        });
        const extra = [];
        if (c.antes) extra.push(`<span class="muted" title="Historial (2.7): se ve el valor actual">· antes ${c.antes}</span>`);
        if (c.masDeUno) extra.push(`<span class="note">más de uno</span>`);
        return items.join('<span class="muted">, </span>') + (extra.length ? ` ${extra.join(' ')}` : '');
      }
      default:
        return esc(c.texto);
    }
  }

  function htmlPlanilla(n, carpeta, v) {
    const todas = M.fichasDeCarpeta(proyecto, carpeta, v.subcarpetas);
    const rutas = fichasVisibles(carpeta, v);
    const cols = columnasDe(v, todas);
    const celdas = new Map(
      rutas.map((r) => {
        const vista = M.vistaFicha(proyecto, r, idx);
        return [r, Object.fromEntries(cols.map((c) => [c, M.celda(proyecto, idx, vista, c)]))];
      }),
    );
    const o = v.orden;
    const vacio = (x) => x === '' || x === null || x === undefined || x === -Infinity || x === -1;
    const comparar = (a, b) => {
      const ultima = ultimaSiDescartada(a) - ultimaSiDescartada(b);
      if (ultima) return ultima;
      if (!o || o.col === 'nombre') return (o && o.desc ? -1 : 1) * M.nombreDe(a).localeCompare(M.nombreDe(b), 'es', { numeric: true });
      const x = celdas.get(a)[o.col].orden;
      const y = celdas.get(b)[o.col].orden;
      if (vacio(x) !== vacio(y)) return vacio(x) ? 1 : -1;
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true });
      return (o.desc ? -1 : 1) * r || M.nombreDe(a).localeCompare(M.nombreDe(b), 'es', { numeric: true });
    };
    const grupos = new Map();
    for (const r of rutas) {
      const k = v.agrupar === 'carpeta' && v.subcarpetas ? M.carpetaDe(r) : '';
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(r);
    }
    const flecha = (col) => (o && o.col === col ? icoChico(o.desc ? 'arrow-down' : 'arrow-up') : (!o && col === 'nombre' ? icoChico('arrow-up') : ''));
    const th = (col, texto, quitar, fs, titulo) =>
      `<th${fs ? fase(fs) : ''}><span class="th"><button type="button" class="th-sort" data-act="ordenar" data-carpeta="${esc(carpeta)}" data-col="${esc(col)}" title="${esc(titulo || 'Ordenar por esta columna')}">${esc(texto)}${flecha(col)}</button>${quitar ? `<button type="button" class="th-remove" data-act="columna" data-carpeta="${esc(carpeta)}" data-col="${esc(col)}" title="Quitar la columna">${icoChico('x')}</button>` : ''}</span></th>`;
    const faseCol = (c) => (c.startsWith('sis:') ? 'F3' : c.startsWith('inv:') || c.startsWith('calc:') ? 'F1' : '');
    const tituloCol = (c) =>
      c.startsWith('inv:') ? 'La otra cara (←): calculada del índice' : c.startsWith('calc:') ? 'Calculado: no se escribe' : c.startsWith('sis:') ? 'De toda ficha (3.8)' : 'Un campo: con lo escrito en la otra ficha (⇄)';
    const cabeza = `<tr>${th('nombre', 'Nombre', false)}${cols.map((c) => th(c, M.nombreColumna(proyecto, idx, todas, c), true, faseCol(c), tituloCol(c))).join('')}</tr>`;
    const filas = [...grupos]
      .map(([k, rs]) => {
        const titulo = k ? `<tr class="group-row"><td colspan="${cols.length + 1}">${esc(k.replace(`${carpeta}/`, ''))}</td></tr>` : '';
        return (
          titulo +
          [...rs]
            .sort(comparar)
            .map((r) => {
              const desc = M.estadoDe(proyecto, r) === 'discarded';
              return `<tr class="${desc ? 'discarded' : ''}"><td class="first"><button type="button" class="cell-link name" data-act="abrir" data-ruta="${esc(r)}">${esc(M.nombreDe(r))}</button></td>${cols.map((c) => `<td>${htmlCelda(celdas.get(r)[c])}</td>`).join('')}</tr>`;
            })
            .join('')
        );
      })
      .join('');
    const abierto = ui.pop && ui.pop.tipo === 'columna' && ui.pop.pane === n;
    return `<div class="sheet-bar">
        <span class="muted">${plural(rutas.length, 'ficha', 'fichas')} · las celdas son para leer: un clic abre la ficha (editar en la celda queda para más adelante)</span>
        <span class="anchor"><button type="button" class="action" data-act="pop-columna" data-pane="${n}" aria-expanded="${abierto}"${fase('F6')}>+ Columna</button>${abierto ? htmlPopColumna(carpeta, todas, cols) : ''}</span>
      </div>
      <div class="sheet-wrap" data-scroll="planilla-${esc(carpeta)}"><table class="sheet"${fase('F6')}><thead>${cabeza}</thead><tbody>${filas}</tbody></table></div>`;
  }

  function htmlPopColumna(carpeta, rutas, cols) {
    const d = M.columnasDisponibles(proyecto, idx, rutas);
    const item = (c, prefijo = '') =>
      `<button type="button" class="pop-item" role="menuitemcheckbox" aria-checked="${cols.includes(c.id)}" data-act="columna" data-carpeta="${esc(carpeta)}" data-col="${esc(c.id)}">${cols.includes(c.id) ? icoChico('check') : '<span class="ico-space"></span>'}${esc(prefijo + c.nombre)}</button>`;
    const grupo = (titulo, lista, prefijo, ayuda) => (lista.length ? `<div class="results-group"><p class="pop-title">${esc(titulo)}</p>${ayuda ? `<p class="pop-note">${esc(ayuda)}</p>` : ''}${lista.map((c) => item(c, prefijo)).join('')}</div>` : '');
    return `<div class="pop right wide" data-pop>
      <div class="results col-groups">
        ${grupo('De toda ficha', d.sistema, '', 'Estado, fuente y ámbito (3.8)')}
        ${grupo('Campos', d.campos, '', 'Lo escrito en las fichas, con su pareja ⇄')}
        ${grupo('La otra cara', d.inversas, '← ', 'Calculadas del índice: lo que otras fichas escriben de estas')}
        ${grupo('Calculados', d.calculados, '', 'Cadena: dónde vive o dentro de qué está · Lo enlazan: cuántos archivos la nombran')}
      </div>
      <p class="pop-note">Las columnas elegidas se guardan por carpeta, con el resto de la vista (local/ui.json).</p>
    </div>`;
  }

  // ── Árboles por campo padre y línea de eras (2.6, 3.5) ──

  function htmlArbolCampo(carpeta, v, jer) {
    const rutas = fichasVisibles(carpeta, v, true);
    const a = M.arbolPorCampo(proyecto, idx, rutas, jer.clave);
    const campo = M.campoDe(proyecto, categoriaDeCarpeta(carpeta), jer.clave).nombre;
    const marca = (m) => {
      if (m.tipo === 'afuera') return `<span class="meta">en ${esc(m.nombre)}</span>`;
      const texto = m.tipo === 'roto' ? `«${m.nombre}» no existe` : m.tipo === 'ambiguo' ? `«${m.nombre}» es ambiguo` : m.tipo === 'suelto' ? `«${m.nombre}» no es un enlace` : `«${m.nombre}» fuera de destino`;
      return `<span class="issue">${esc(texto)}</span>`;
    };
    const nodo = (x) => {
      const marcas = x.marcas.map(marca);
      if (x.corte && !x.vuelve) marcas.push(`<span class="issue" title="Una jerarquía que se muerde la cola: se corta por la primera ficha en orden de nombre y se avisa (2.6, alerta «Ciclo»)"${fase('F4')}>ciclo: se corta aquí</span>`);
      if (x.vuelve) marcas.push(`<span class="issue" title="Es la misma ficha de más arriba: aquí se corta la vuelta"${fase('F4')}>↺ vuelve arriba (ciclo)</span>`);
      if (x.variosPadres && !x.vuelve) marcas.push(`<span class="meta">también bajo otra</span>`);
      const desc = M.estadoDe(proyecto, x.ruta) === 'discarded' ? ' discarded' : '';
      const fila = `<div class="h-row${desc}">${x.vuelve ? `<span class="h-open muted">${esc(M.nombreDe(x.ruta))}</span>` : `<button type="button" class="h-open" data-act="abrir" data-ruta="${esc(x.ruta)}">${esc(M.nombreDe(x.ruta))}</button>`}<span class="meta">${esc(M.nombreTipo(M.tipoDe(proyecto, x.ruta)))}</span>${marcas.join('')}</div>`;
      return `<li>${fila}${x.hijos.length ? `<ul class="h-tree">${x.hijos.map(nodo).join('')}</ul>` : ''}</li>`;
    };
    return `<p class="muted note"${fase('F6')}>Calculado de los campos «${esc(campo)}»: cada ficha cuelga de la que nombra (2.6). No se guarda ni mueve archivos. Con varios, sale bajo cada uno.</p>
      <ul class="h-tree top">${a.raices.map(nodo).join('')}</ul>`;
  }

  function htmlLinea(carpeta, v, jer) {
    const rutas = fichasVisibles(carpeta, v, true);
    const l = M.lineaEras(proyecto, idx, rutas, jer.linea);
    const nombres = jer.linea.map((k) => M.campoDe(proyecto, categoriaDeCarpeta(carpeta), k).nombre);
    const caja = (r) => `<button type="button" class="era-box" data-act="abrir" data-ruta="${esc(r)}"><b>${esc(M.nombreDe(r))}</b><span class="meta">${esc(metaFicha(r))}</span></button>`;
    const paso = (p) => {
      const donde = p.ambos ? 'escrito en las dos' : `escrito en ${[...new Set(p.escritoEn)].map(M.nombreDe).join(', ')}`;
      return `<span class="era-step" title="${esc(`«${nombres[1]}» ⇄ «${nombres[0]}»: ${donde}`)}"><span class="arrow">${p.ambos ? '⇄' : '→'}</span><span class="muted">${esc(donde)}</span>${p.ramas > 1 ? `<span class="issue">${p.ramas} siguientes</span>` : ''}</span>`;
    };
    const lineas = l.lineas.map((linea) => `<div class="era-line"${fase('F6')}>${linea.map((x) => (x.paso ? paso(x.paso) : '') + caja(x.ruta)).join('')}</div>`).join('');
    const otras = rutas.filter((r) => M.tipoDe(proyecto, r) !== 'era');
    return `<p class="muted note">Calculado de «${esc(nombres[1])}» ⇄ «${esc(nombres[0])}» (2.6): las eras van en una línea, no en un árbol. Basta con escribirlo en un lado.</p>
      ${lineas}
      ${l.sueltas.length ? `<p class="muted">Sin anterior ni siguiente: ${esc(l.sueltas.map(M.nombreDe).join(', '))}</p>` : ''}
      ${otras.length ? `<p class="muted">No son eras (no entran en la línea): ${esc(otras.map(M.nombreDe).join(', '))}.</p>` : ''}`;
  }

  // ── Diagrama (3.7) ──

  const MEDIDAS = { ancho: 136, alto: 44, sepX: 84, sepY: 66, margen: 24 };
  const ultimoDiagrama = {};

  function clavesDeDiagrama(key, rutas, opciones) {
    if (ui.diagClaves[key] !== undefined) return ui.diagClaves[key];
    const hay = M.vinculosDelGrafo(proyecto, idx, rutas, opciones);
    return hay.some((x) => x.causa) ? [...M.CAUSAS_Y_EFECTOS] : null;
  }

  function etiquetaClaves(claves, hay) {
    if (!claves) return 'Todos';
    const causas = hay.filter((x) => x.causa).map((x) => x.clave);
    if (claves.length === M.CAUSAS_Y_EFECTOS.length && M.CAUSAS_Y_EFECTOS.every((k) => claves.includes(k))) return 'Causas y efectos';
    const elegidos = hay.filter((x) => claves.includes(x.clave));
    if (elegidos.length === 0) return 'Ninguno';
    if (causas.length && causas.every((k) => claves.includes(k)) && elegidos.length === causas.length) return 'Causas y efectos';
    return elegidos.map((x) => x.nombre).join(', ');
  }

  function htmlSelectorVinculos(key, rutas, opciones) {
    const hay = M.vinculosDelGrafo(proyecto, idx, rutas, opciones);
    const claves = clavesDeDiagrama(key, rutas, opciones);
    const abierto = ui.pop && ui.pop.tipo === 'vinculos' && ui.pop.key === key;
    const item = (x) => {
      const on = !claves || claves.includes(x.clave);
      return `<button type="button" class="pop-item" role="menuitemcheckbox" aria-checked="${on}" data-act="diag-clave" data-key="${esc(key)}" data-clave="${esc(x.clave)}">${on ? icoChico('check') : '<span class="ico-space"></span>'}${esc(x.nombre)}${x.causa ? '<span class="help">Causas y efectos</span>' : ''}</button>`;
    };
    const pop = abierto
      ? `<div class="pop" data-pop>
          <p class="pop-title">Vínculos que se dibujan</p>
          <div class="pop-buttons left"><button type="button" class="small" data-act="diag-todos" data-key="${esc(key)}">Todos</button><button type="button" class="small" data-act="diag-causas" data-key="${esc(key)}">Solo Causas y efectos</button></div>
          <div class="pop-list">${hay.map(item).join('')}</div>
        </div>`
      : '';
    return `<span class="anchor"><button type="button" class="action nowrap" data-act="pop-vinculos" data-key="${esc(key)}" aria-expanded="${abierto}"${fase('F2')}>Vínculos: ${esc(etiquetaClaves(claves, hay))} ${icoChico('chevron-down')}</button>${pop}</span>`;
  }

  // Un punto de la curva (cúbica con tangentes verticales) para poner el nombre de la flecha cerca de su destino.
  function puntoCurva(x1, y1, x2, y2, t) {
    const ym = (y1 + y2) / 2;
    const u = 1 - t;
    return { x: u * u * u * x1 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x2, y: u * u * u * y1 + 3 * u * u * t * ym + 3 * u * t * t * ym + t * t * t * y2 };
  }

  const anchoTexto = (s, px) => Math.ceil(String(s).length * px);

  function svgDiagrama(key, rutas, n, opciones) {
    const claves = clavesDeDiagrama(key, rutas, opciones);
    const g = M.grafo(proyecto, idx, rutas, { ...opciones, claves });
    const o = M.ordenarGrafo(g, MEDIDAS, ui.diagPos[key] || {});
    const { ancho: A, alto: H, margen } = MEDIDAS;
    const pos = o.pos;
    const ps = Object.values(pos);
    const W = Math.max(...ps.map((p) => p.x + A), 300) + margen;
    const Ht = Math.max(...ps.map((p) => p.y + H), 100) + margen;
    const marcador = `flecha-${n}`;
    const aristas = g.aristas
      .map((e) => {
        const a = pos[e.desde];
        const b = pos[e.hasta];
        if (!a || !b) return '';
        const ca = { x: a.x + A / 2, y: a.y + H / 2 };
        const cb = { x: b.x + A / 2, y: b.y + H / 2 };
        let d;
        let lx;
        let ly;
        if (Math.abs(ca.y - cb.y) < H) {
          const izq = ca.x < cb.x;
          const x1 = izq ? a.x + A : a.x;
          const x2 = izq ? b.x : b.x + A;
          d = `M ${x1} ${ca.y} L ${x2} ${cb.y}`;
          lx = (x1 + x2) / 2;
          ly = (ca.y + cb.y) / 2 - 14;
        } else {
          const baja = ca.y < cb.y;
          const y1 = baja ? a.y + H : a.y;
          const y2 = baja ? b.y : b.y + H;
          d = `M ${ca.x} ${y1} C ${ca.x} ${(y1 + y2) / 2}, ${cb.x} ${(y1 + y2) / 2}, ${cb.x} ${y2}`;
          const p = puntoCurva(ca.x, y1, cb.x, y2, 0.62);
          lx = p.x;
          ly = p.y;
        }
        const nota = e.nota ? `«${e.nota}»` : '';
        const w = Math.max(anchoTexto(e.nombre, 6.4), anchoTexto(nota, 6)) + 10;
        const h = nota ? 30 : 17;
        const escrito = `Escrito en ${[...new Set(e.escritoEn)].map(M.nombreDe).join(' y ')}`;
        const titulo = `${M.nombreDe(e.desde)} · ${e.nombre}${e.nota ? ` · «${e.nota}»` : ''} · ${M.nombreDe(e.hasta)}. ${e.simetrica ? 'Simétrica: sin punta. ' : ''}${escrito}`;
        return `<g class="dedge${e.simetrica ? ' sym' : ''}${e.variante ? ' variant' : ''}"><title>${esc(titulo)}</title><path d="${d}"${e.simetrica ? '' : ` marker-end="url(#${marcador})"`}/><g class="dlabel" transform="translate(${Math.round(lx)},${Math.round(ly)})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4"/><text y="${nota ? -6 : 0}">${esc(e.nombre)}</text>${nota ? `<text class="dnote" y="8">${esc(nota)}</text>` : ''}</g></g>`;
      })
      .join('');
    const centro = opciones.centro || null;
    const nodos = g.nodos
      .map((nd) => {
        const p = pos[nd.ruta];
        if (!p) return '';
        const st = nd.estado;
        const nombre = `${nd.nombre}${st === 'unconfirmed' ? ' ?' : ''}`;
        const meta = nd.fuera ? `${nd.tipoNombre} · otra carpeta` : nd.tipoNombre;
        const titulo = `${nd.nombre} · ${nombreCategoria(nd.categoria)} · ${nd.tipoNombre}${st ? ` · ${C.estados[st] ? C.estados[st].nombre : st}` : ''}${nd.fuera ? ' · fuera de la carpeta' : ''}. Clic: vista previa; arrastrar: mover.`;
        return `<g class="dnode" data-pop data-drag-key="${esc(key)}" data-drag-ruta="${esc(nd.ruta)}" data-pane-n="${n}" data-estado="${esc(st || 'none')}"${nd.fuera ? ' data-fuera' : ''}${nd.ruta === centro ? ' data-centro' : ''} transform="translate(${p.x},${p.y})" style="--family-color:var(--color-family-${nd.categoria})"><title>${esc(titulo)}</title><rect width="${A}" height="${H}" rx="6"/><text class="dname" x="${A / 2}" y="18">${esc(nombre)}</text><text class="dmeta" x="${A / 2}" y="34">${esc(meta)}</text></g>`;
      })
      .join('');
    const sueltas = o.ySueltas !== null ? `<text class="dsueltas" x="${margen}" y="${o.ySueltas - 10}">Sin vínculos dibujados con lo elegido:</text>` : '';
    return `<svg class="diagram" data-diagrama="${esc(key)}" width="${W}" height="${Ht + (o.ySueltas !== null ? 0 : 0)}" viewBox="0 0 ${W} ${Ht}" xmlns="http://www.w3.org/2000/svg">
      <defs><marker id="${marcador}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs>
      ${sueltas}${aristas}${nodos}
    </svg>`;
  }

  function htmlPrevia(key, n) {
    if (!ui.pop || ui.pop.tipo !== 'previa' || ui.pop.key !== key) return '';
    const r = ui.pop.ruta;
    const p = (M.ordenarGrafo(M.grafo(proyecto, idx, ultimoDiagrama[key].rutas, { ...ultimoDiagrama[key].opciones, claves: clavesDeDiagrama(key, ultimoDiagrama[key].rutas, ultimoDiagrama[key].opciones) }), MEDIDAS, ui.diagPos[key] || {}).pos || {})[r];
    if (!p || !proyecto.fichas[r]) return '';
    const vista = M.vistaFicha(proyecto, r, idx);
    const st = vista.estado;
    const cuerpo = (vista.cuerpo || '').replace(/\[\[([^\]]+)\]\]/g, '$1');
    return `<div class="pop preview" data-pop style="left:${p.x}px;top:${p.y + MEDIDAS.alto + 6}px">
      <p class="pop-title">${esc(nombreCategoria(vista.categoria))} · ${esc(vista.tipoNombre)}</p>
      <b class="preview-name">${esc(vista.nombre)}</b>${st ? ` <span class="status-chip small" data-status="${esc(C.estados[st] ? st : 'unknown')}">${esc(C.estados[st] ? C.estados[st].nombre : st)}</span>` : ''}
      ${cuerpo ? `<p class="preview-body">${esc(cuerpo)}</p>` : ''}
      <div class="pop-buttons"><button type="button" class="small" data-act="cerrar-pop">Cerrar</button><button type="button" class="small" data-act="ver-diagrama-de" data-ruta="${esc(r)}" data-pane="${n}">Ver en diagrama</button><button type="button" class="small primary" data-act="abrir" data-ruta="${esc(r)}" data-pane-destino="${n}">Abrir</button></div>
    </div>`;
  }

  function htmlDiagrama(key, rutas, n, opciones) {
    ultimoDiagrama[key] = { rutas, opciones, n };
    const movidas = ui.diagPos[key] && Object.keys(ui.diagPos[key]).length;
    return `<div class="diagram-bar">
        ${htmlSelectorVinculos(key, rutas, opciones)}
        ${movidas ? `<button type="button" class="action" data-act="diag-ordenar" data-key="${esc(key)}" title="Olvidar lo movido a mano">Ordenar de nuevo</button>` : ''}
        <span class="muted">Solo para leer: un vínculo se cambia en su ficha · arrastra una caja para moverla (se recuerda)</span>
      </div>
      <p class="diagram-legend muted">Cada caja con el color de su categoría · relleno: canon · borde punteado: propuesta · «?»: por confirmar · gris: borrador · línea cortada y tenue: otra carpeta · sin punta: simétrica</p>
      <div class="diagram-wrap" data-scroll="diagrama-${esc(key)}">${svgDiagrama(key, rutas, n, opciones)}${htmlPrevia(key, n)}</div>`;
  }

  function htmlVecinos(pane, n) {
    const key = `vecinos:${pane.ruta}`;
    const claves = ui.diagClaves[key] !== undefined ? ui.diagClaves[key] : [...M.CAUSAS_Y_EFECTOS];
    const rutas = M.vecinos(proyecto, idx, pane.ruta, pane.saltos, claves);
    const seg = [1, 2].map((s) => `<button type="button" class="seg" aria-pressed="${pane.saltos === s}" data-act="saltos" data-valor="${s}">${plural(s, 'salto', 'saltos')}</button>`).join('');
    return `<h1 class="card-title">${esc(M.nombreDe(pane.ruta))} <span class="muted title-sub">y sus vecinos</span></h1>
      <div class="summary"><span${fase('F2')}>«Ver en diagrama» (3.7): la ficha y lo que se enlaza con ella</span><span class="sep">·</span><span class="segmented-inline">${seg}</span></div>
      ${htmlDiagrama(key, rutas, n, { soloDentro: true, centro: pane.ruta })}`;
  }

  // ── Panel Alertas (2.9) ──────────────────────────────────────────────────────────────────────────────────────────

  const TIPOS_ALERTA = {
    roto: { nombre: 'Enlace roto', nueva: null },
    ambiguo: { nombre: 'Enlace ambiguo', nueva: null },
    suelto: { nombre: 'Nombre suelto', nueva: null },
    'fuera-de-destino': { nombre: 'Fuera de destino', nueva: 'F4' },
    'mas-de-uno': { nombre: 'Más de uno', nueva: 'F4' },
    ciclo: { nombre: 'Ciclo', nueva: 'F4' },
    'fuera-de-ambito': { nombre: 'Fuera de ámbito', nueva: 'F3' },
    descartada: { nombre: 'Apunta a una descartada', nueva: 'F3' },
    'datos-distintos': { nombre: 'Datos distintos', nueva: 'F5' },
    fechas: { nombre: 'Fechas del vínculo', nueva: 'F5' },
    coherencia: { nombre: 'Coherencia entre campos', nueva: 'F4' },
  };
  const ORDEN_ALERTAS = Object.keys(TIPOS_ALERTA);
  const FILTROS_ALERTA = [
    ['todas', 'Todas'],
    ['enlaces', 'Enlaces'],
    ['fichas', 'Fichas'],
    ['fechas', 'Fechas'],
    ['incoherencias', 'Incoherencias'],
  ];

  const irBoton = (ruta, texto) => `<button type="button" data-act="alerta-ir" data-ruta="${esc(ruta)}">${esc(texto || `Ir a ${M.nombreDe(ruta)}`)}</button>`;
  const intencionalBoton = (a) => `<button type="button" data-act="alerta-intencional" data-id="${esc(a.id)}">${ui.intencionales.has(a.id) ? 'Ya no es intencional' : 'Intencional'}</button>`;

  // Dónde, qué pasa y las acciones de cada alerta (2.9).
  function filaAlerta(a) {
    const v = a.v;
    const enCampo = v ? `<button type="button" class="inline-link" data-act="alerta-ir" data-ruta="${esc(v.origen)}">${esc(M.nombreDe(v.origen))}</button> › ${esc(v.def.nombre)}` : '';
    const enFicha = (r, campo) => `<button type="button" class="inline-link" data-act="alerta-ir" data-ruta="${esc(r)}">${esc(M.nombreDe(r))}</button>${campo ? ` › ${esc(campo)}` : ''}`;
    const dv = v ? `data-ruta="${esc(v.origen)}" data-clave="${esc(v.clave)}" data-i="${v.i}"` : '';
    let donde = enCampo;
    let que = '';
    let acciones = '';
    switch (a.tipo) {
      case 'roto':
        que = `[[${v.nombre}]] no existe`;
        acciones = `<button type="button" data-act="alerta-crear" ${dv} data-nombre="${esc(v.nombre)}">Crear la ficha</button><button type="button" data-act="alerta-buscar" ${dv}>Corregir</button>`;
        break;
      case 'ambiguo': {
        const cands = v.candidatas || [];
        que = `[[${v.nombre}]]: hay ${cands.length} fichas con ese nombre dentro de lo que «${v.def.nombre}» puede apuntar (${cands.map((r) => M.carpetaDe(r).replace(/^.*\//, '')).join(', ')})`;
        const abierta = ui.alertaAbierta === a.id;
        acciones = `<button type="button" data-act="alerta-elegir" data-id="${esc(a.id)}" aria-expanded="${abierta}">Elegir cuál</button>${abierta ? `<div class="options">${cands.map((r) => `<button type="button" data-act="alerta-elegir-cual" ${dv} data-nombre="${esc(`${M.carpetaDe(r).replace(/^.*\//, '')}/${M.nombreDe(r)}`)}">${esc(`${M.carpetaDe(r).replace(/^.*\//, '')}/${M.nombreDe(r)}`)}</button>`).join('')}<span class="muted">el enlace queda [[Carpeta/${esc(v.nombre)}]]</span></div>` : ''}`;
        break;
      }
      case 'suelto': {
        que = `«${v.texto}» no es un enlace`;
        const existe = rutaDe(v.texto);
        acciones = existe ? `<button type="button" data-act="alerta-convertir" ${dv} data-nombre="${esc(v.texto)}">Convertir en enlace</button>` : `<button type="button" data-act="alerta-convertir" ${dv} data-nombre="${esc(v.texto)}">Crear la ficha y enlazar</button>`;
        break;
      }
      case 'fuera-de-destino': {
        const espera = v.def.destinoTipos ? listaConY(v.def.destinoTipos.map(M.nombreTipo)) : listaConY((v.def.destino || []).map(nombreCategoria));
        que = `${v.nombre} es ${M.nombreTipo(M.tipoDe(proyecto, v.destino))}; «${v.def.nombre}» espera ${espera}`;
        acciones = `<button type="button" data-act="alerta-buscar" ${dv}>Elegir otra</button>${intencionalBoton(a)}`;
        break;
      }
      case 'descartada':
        que = `${v.nombre} está descartada: el enlace sigue, pero no se sugiere ni se exporta`;
        acciones = `${irBoton(v.origen, 'Ir al texto')}${intencionalBoton(a)}`;
        break;
      case 'fuera-de-ambito': {
        const destino = a.v ? a.v.destino : a.destino;
        const solo = M.ambitoDe(proyecto, destino).historias.join(', ');
        if (a.archivo) {
          donde = `${esc(a.archivo.replace(/^Manuscrito\//, ''))} <span class="muted">(${esc(a.historias.join(', '))})</span>`;
          que = `Enlaza a ${M.nombreDe(destino)}, que es solo de ${solo}`;
          acciones = `<button type="button" data-act="aviso" data-texto="«Ir al texto» abre ${esc(a.archivo.replace(/^.*\//, ''))} en el enlace (el manuscrito no es parte de esta maqueta).">Ir al texto</button>${intencionalBoton(a)}`;
        } else {
          que = `${M.nombreDe(v.origen)} es de ${a.historias.join(', ')} y ${M.nombreDe(destino)} es solo de ${solo}`;
          acciones = `${irBoton(v.origen, 'Ir al texto')}${intencionalBoton(a)}`;
        }
        break;
      }
      case 'mas-de-uno':
        donde = enFicha(a.ruta, a.campo);
        que = `«${a.campo}» es de un valor y tiene ${a.valores.length} sin fechas: ${a.valores.map((c) => c.nombre).join(', ')}`;
        acciones = `${a.valores.filter((c) => c.ruta).map((c) => irBoton(c.ruta)).join('')}${intencionalBoton(a)}`;
        break;
      case 'ciclo':
        donde = `${a.rutas.map((r) => enFicha(r)).join(', ')} › ${esc(a.campo)}`;
        que = `«${a.campo}» da la vuelta: ${[...a.rutas, a.rutas[0]].map(M.nombreDe).join(' › ')}. El árbol la corta en ${M.nombreDe(a.rutas[0])}`;
        acciones = a.rutas.map((r) => irBoton(r)).join('');
        break;
      case 'datos-distintos': {
        const c = a.chip;
        donde = `${enFicha(a.ruta, a.campo)} ⇄ ${enFicha(c.ruta)}`;
        const k = c.distinto[0];
        const aqui = k === 'kin' ? c.kinTexto : c.datos[k];
        const alla = k === 'kin' ? c.kinOtro : c.datosOtro ? c.datosOtro[k] : '';
        que = `${M.nombreDe(a.ruta)} dice «${aqui}» y ${M.nombreDe(c.ruta)} dice «${alla}»`;
        acciones = `${irBoton(a.ruta)}${irBoton(c.ruta)}`;
        break;
      }
      case 'fechas':
        if (a.motivo === 'al-reves') {
          que = `${v.nombre}: hasta ${M.cortoFecha(v.datos.to)} es antes que desde ${M.cortoFecha(v.datos.from)}`;
          acciones = `<button type="button" data-act="alerta-corregir" ${dv}>Corregir</button>`;
        } else {
          donde = enFicha(a.ruta, a.campo);
          que = `«${a.campo}» tiene tramos que se pisan`;
          acciones = irBoton(a.ruta, 'Corregir');
        }
        break;
      case 'coherencia':
        if (a.regla === 'capital') {
          donde = enFicha(a.ruta, 'Capital');
          const dentro = M.cadenaDe(proyecto, a.destino, idx).map(M.nombreDe).join(' › ');
          que = `Su capital, ${M.nombreDe(a.destino)}, no está dentro de ${M.nombreDe(a.ruta)}${dentro ? ` (está en ${dentro})` : ''}`;
        } else {
          donde = enFicha(a.ruta, 'Vencedor');
          que = `El vencedor, ${M.nombreDe(a.destino)}, no es uno de los bandos (${a.bandos.map(M.nombreDe).join(', ')})`;
        }
        acciones = `${irBoton(a.ruta, 'Ir a la ficha')}${intencionalBoton(a)}`;
        break;
      default:
        que = a.tipo;
    }
    const t = TIPOS_ALERTA[a.tipo];
    const kind = `${esc(t.nombre)}<span class="kind-sub"${t.nueva ? fase(t.nueva) : ''}>${t.nueva ? `nueva · fase ${t.nueva.slice(1)}` : 'ya existe'}</span>`;
    return `<tr data-kind="${esc(a.tipo)}" data-intentional="${ui.intencionales.has(a.id)}"><td>${kind}</td><td>${donde}</td><td>${esc(que)}</td><td class="actions">${acciones}</td></tr>`;
  }

  function htmlAlertas() {
    const todas = M.alertas(proyecto, idx).sort((a, b) => ORDEN_ALERTAS.indexOf(a.tipo) - ORDEN_ALERTAS.indexOf(b.tipo));
    const activas = todas.filter((a) => !ui.intencionales.has(a.id));
    const intencionales = todas.length - activas.length;
    const visibles = (ui.mostrarIntencionales ? todas : activas).filter((a) => ui.alertasFiltro === 'todas' || a.grupo === ui.alertasFiltro);
    const filtros = FILTROS_ALERTA.map(([id, t]) => `<button type="button" class="filter" aria-pressed="${ui.alertasFiltro === id}" data-act="alertas-filtro" data-valor="${id}">${esc(t)}</button>`).join('');
    return `<section class="alerts-view" data-scroll="alertas">
      ${htmlPestanasRevision()}
      <header class="alerts-head">
        <h1>Alertas (${activas.length})</h1>
        <div class="filters" role="group">${filtros}</div>
        <label class="check"><input type="checkbox" data-ui="intencionales"${ui.mostrarIntencionales ? ' checked' : ''}> Mostrar intencionales (${intencionales})</label>
      </header>
      <p class="muted">Se recalculan solas unos segundos después de cada cambio. Solo avisan, nunca prohíben. <span class="maq-note">Maqueta: una de cada tipo; «nueva» marca las que propone BRIEF-CODICE 2.9 y su fase.</span></p>
      ${visibles.length ? `<table class="alerts-table"><thead><tr><th>Tipo</th><th>Dónde</th><th>Qué pasa</th><th>Acciones</th></tr></thead><tbody>${visibles.map(filaAlerta).join('')}</tbody></table>` : '<p class="muted">No hay alertas en este grupo.</p>'}
    </section>`;
  }

  // ── Panel Pendientes (7.3) ───────────────────────────────────────────────────────────────────────────────────────

  // Alternativa 9.8: Alertas y Pendientes como pestañas de un mismo panel.
  function htmlPestanasRevision() {
    if (!comoPestana()) return '';
    const na = alertasActivas().length;
    const np = pendientesAbiertos().length;
    return `<div class="view-tabs" role="tablist"${fase('9.8')}>
      <button type="button" role="tab" class="view-tab" aria-selected="${ui.vista === 'alertas'}" data-act="pestana" data-valor="alertas">${icoChico('triangle-alert')}Alertas <span class="count">${na}</span></button>
      <button type="button" role="tab" class="view-tab" aria-selected="${ui.vista === 'pendientes'}" data-act="pestana" data-valor="pendientes">${icoChico('list-checks')}Pendientes <span class="count">${np}</span></button>
    </div>`;
  }

  const TIPOS_PENDIENTE = {
    casilla: { nombre: 'Casilla', icono: 'square-check', ayuda: '- [ ] en cualquier archivo' },
    duda: { nombre: 'Duda (?)', icono: 'circle-question-mark', ayuda: '(?) en el texto: se resuelve quitándolo' },
    comentario: { nombre: 'Comentario', icono: 'message-square', ayuda: '%%TODO …%% o %%? …%%' },
    callout: { nombre: 'Callout', icono: 'list-todo', ayuda: '> [!pendiente]' },
  };

  // Cómo se nombra un archivo en las listas: la ficha, «Ficha › Página», «Obra1/Capítulo 1» o «Notas/Inicio».
  function nombreArchivo(archivo) {
    if (proyecto.fichas[archivo]) return M.nombreDe(archivo);
    if (proyecto.paginas[archivo]) return `${M.nombreDe(M.carpetaDe(archivo))} › ${M.nombreDe(archivo)}`;
    return archivo.replace(/^Manuscrito\//, '').replace(/\.md$/, '');
  }

  function pendientesFiltrados() {
    return M.pendientes(proyecto).filter(
      (x) =>
        (ui.pendFiltro === 'todos' || (ui.pendFiltro === 'hechos' ? x.hecho : !x.hecho)) &&
        (!ui.pendArchivo || x.archivo === ui.pendArchivo) &&
        (!ui.pendFicha || x.fichas.includes(ui.pendFicha) || x.duenio === ui.pendFicha),
    );
  }

  // El texto de un pendiente, con sus enlaces (sin abrir el editor).
  const textoConEnlaces = (t) =>
    esc(t)
      .replace(/\[\[([^\]]+)\]\]/g, (_, n) => `<span class="link" data-act="abrir-nombre" data-nombre="${n}">${n.replace(/\|.*$/, '').replace(/[/#]/, ' › ')}</span>`)
      .replace(/\(\?\)/g, '<mark class="doubt">(?)</mark>');

  function filaPendiente(x) {
    const t = TIPOS_PENDIENTE[x.tipo];
    const da = `data-archivo="${esc(x.archivo)}" data-linea="${x.linea}"`;
    const casilla = x.tipo === 'casilla' ? `<input type="checkbox" class="task-box" data-act="casilla" ${da}${x.hecho ? ' checked' : ''} title="Marcarla escribe - [${x.hecho ? ' ' : 'x'}] en ${esc(x.archivo)}">` : '';
    const fichas = [...new Set([...(x.duenio ? [x.duenio] : []), ...x.fichas])];
    const chips = fichas.map((r) => `<button type="button" class="inline-link" data-act="abrir-o-ficha" data-ruta="${esc(r)}" title="${esc(r === x.duenio ? 'Está escrito en su ficha' : 'Lo nombra')}">${esc(M.nombreDe(r))}${r === x.duenio ? ' <span class="muted">(en su ficha)</span>' : ''}</button>`).join('');
    const acciones = [`<button type="button" data-act="pend-ir" ${da}>Ir al texto</button>`];
    if (x.tipo === 'duda') acciones.push(`<button type="button" data-act="quitar-duda" ${da} title="Un (?) se resuelve quitándolo del texto">Quitar (?)</button>`);
    return `<tr data-tipo="${esc(x.tipo)}" data-hecho="${x.hecho}">
      <td><span class="kind-ico">${icoChico(t.icono)}${esc(t.nombre)}</span><span class="kind-sub">${esc(t.ayuda)}</span></td>
      <td class="pend-text">${casilla}<span>${textoConEnlaces(x.texto)}</span></td>
      <td>${esc(nombreArchivo(x.archivo))}<span class="kind-sub">línea ${x.linea + 1}</span></td>
      <td class="pend-cards">${chips || '<span class="muted">—</span>'}</td>
      <td class="actions">${acciones.join('')}</td>
    </tr>`;
  }

  function htmlPendientes() {
    const todos = M.pendientes(proyecto);
    const abiertos = todos.filter((x) => !x.hecho).length;
    const visibles = pendientesFiltrados();
    const filtros = [
      ['abiertos', `Abiertos (${abiertos})`],
      ['hechos', `Hechos (${todos.length - abiertos})`],
      ['todos', 'Todos'],
    ]
      .map(([id, t]) => `<button type="button" class="filter" aria-pressed="${ui.pendFiltro === id}" data-act="pend-filtro" data-valor="${id}">${esc(t)}</button>`)
      .join('');
    const archivos = [...new Set(todos.map((x) => x.archivo))];
    const fichas = [...new Set(todos.flatMap((x) => [...x.fichas, ...(x.duenio ? [x.duenio] : [])]))].sort((a, b) => M.nombreDe(a).localeCompare(M.nombreDe(b), 'es', { numeric: true }));
    const sel = (que, opciones, actual, todas) =>
      `<select class="select" autocomplete="off" data-ui="${que}"><option value="">${esc(todas)}</option>${opciones.map(([k, t]) => `<option value="${esc(k)}"${k === actual ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    return `<section class="alerts-view pend-view" data-scroll="pendientes">
      ${htmlPestanasRevision()}
      <header class="alerts-head">
        <h1${fase('W')}>Pendientes (${abiertos})</h1>
        <div class="filters" role="group">${filtros}</div>
        <label class="pend-select">Archivo ${sel('pend-archivo', archivos.map((a) => [a, nombreArchivo(a)]), ui.pendArchivo, 'Todos')}</label>
        <label class="pend-select">Ficha ${sel('pend-ficha', fichas.map((r) => [r, M.nombreDe(r)]), ui.pendFicha, 'Todas')}</label>
      </header>
      <p class="muted">Junta lo que escribe el autor (Alertas junta lo que calcula la app): casillas, (?), comentarios que empiezan por TODO o ? y callouts «pendiente». <span class="maq-note">Maqueta: lo nuevo de BRIEF-CODICE 7.3.</span></p>
      ${visibles.length ? `<table class="alerts-table pend-table"><thead><tr><th>Tipo</th><th>Qué</th><th>Dónde</th><th>Fichas</th><th>Acciones</th></tr></thead><tbody>${visibles.map(filaPendiente).join('')}</tbody></table>` : '<p class="muted">Nada pendiente con estos filtros.</p>'}
    </section>`;
  }

  // ── Mapas: boceto sin pincel (7.6) ───────────────────────────────────────────────────────────────────────────────

  const TIERRA = {
    Mapa1: 'M300,700 C350,400 700,250 1000,300 C1300,350 1500,250 1750,450 C1950,620 1900,900 1800,1100 C1700,1300 1400,1400 1100,1350 C800,1300 500,1350 380,1150 C260,950 260,850 300,700 Z',
    Mapa2: 'M200,300 C500,150 900,250 1200,200 C1500,150 1850,350 1850,700 C1850,1050 1600,1350 1200,1300 C800,1250 400,1400 250,1100 C120,850 100,500 200,300 Z',
  };

  function htmlMapaDibujo(id) {
    const m = C.mapas[id];
    const zonas = m.hotspots
      .map((z) => {
        const portal = Boolean(z.opens.map);
        const ayuda = portal ? `Portal (7.6): abre ${z.opens.map}` : `Abre el dibujo hijo «${z.opens.drawing}» (§8.4, como hoy)`;
        const forma =
          z.shape === 'circle'
            ? `<circle cx="${z.circle[0]}" cy="${z.circle[1]}" r="${z.circle[2]}"/>`
            : `<rect x="${z.rect[0]}" y="${z.rect[1]}" width="${z.rect[2]}" height="${z.rect[3]}" rx="16"/>`;
        // La etiqueta va bajo un círculo y sobre un recuadro (así no pisa los lugares de alrededor).
        const [lx, ly] = z.shape === 'circle' ? [z.circle[0], z.circle[1] + z.circle[2] + 64] : [z.rect[0] + z.rect[2] / 2, z.rect[1] - 24];
        return `<g class="zone${portal ? ' portal' : ''}" data-act="mapa-zona" data-zona="${esc(z.id)}"${portal ? fase('M') : ''}><title>${esc(ayuda)}</title>${forma}<text x="${lx}" y="${ly}" class="zone-label">${esc(portal ? `${z.name} → ${z.opens.map}` : z.name)}</text></g>`;
      })
      .join('');
    const lugares = Object.entries(m.places)
      .map(([n, [x, y]]) => `<g class="place"><circle cx="${x}" cy="${y}" r="14"/><text x="${x + 26}" y="${y + 10}" class="place-label">${esc(n)}</text></g>`)
      .join('');
    return `<svg class="map-svg" viewBox="0 0 ${m.map.size[0]} ${m.map.size[1]}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(`Boceto de ${id}`)}">
      <rect class="sea" x="0" y="0" width="${m.map.size[0]}" height="${m.map.size[1]}"/>
      <path class="land${id === 'Mapa2' ? ' below' : ''}" d="${TIERRA[id] || TIERRA.Mapa1}"/>
      ${lugares}${zonas}
    </svg>`;
  }

  function htmlMapas() {
    const id = ui.mapa;
    const mundo = M.mundoDelMapa(proyecto, idx, id);
    const opcion = (v, t, actual) => `<option value="${esc(v)}"${v === actual ? ' selected' : ''}>${esc(t)}</option>`;
    const atras = ui.mapaAtras.length
      ? `<button type="button" class="small ghost" data-act="mapa-atras" title="Volver al mapa de donde se cruzó">${icoChico('arrow-left')}${esc(ui.mapaAtras.at(-1))}</button>`
      : '';
    const ficha = ui.panes[0] && ui.panes[0].vista === 'ficha' ? htmlPane(ui.panes[0], 0) : '';
    return `<div class="panes">
      <section class="pane map-pane" data-scroll="mapa">
        <div class="bar map-bar">
          ${atras}
          <label class="map-field">Mapa <select class="select" autocomplete="off" data-ui="mapa">${Object.keys(C.mapas).map((k) => opcion(k, k, id)).join('')}</select></label>
          <label class="map-field"${fase('M')}>Historia <select class="select" autocomplete="off" data-ui="mapa-historia" title="Elegir la historia elige su mapa (7.6), como hoy elige su calendario">${C.historias.map((h) => opcion(h, h, ui.mapaHistoria)).join('')}</select></label>
          <span class="map-date" title="El selector de fecha del mapa (§8.5), como hoy">${icoChico('chevron-left')}515-02-04${icoChico('chevron-right')}</span>
          <span class="map-world"${fase('M')}>${icoChico('globe')}Mundo: ${mundo ? `<button type="button" class="inline-link" data-act="mapa-mundo" data-ruta="${esc(mundo)}">${esc(M.nombreDe(mundo))}</button>` : '—'}</span>
        </div>
        <div class="map-canvas">${htmlMapaDibujo(id)}</div>
        <p class="map-note maq-note">Boceto sin pincel: solo lo que cambia el códice. Las zonas abren un dibujo hijo (como hoy) o, nuevo, otro mapa.</p>
      </section>
      ${ficha}
    </div>`;
  }

  // ── Herramientas ─────────────────────────────────────────────────────────────────────────────────────────────────

  function htmlTools() {
    const pane = ui.panes[ui.foco];
    const enTl = ui.vista === 'timeline';
    if (enTl && !ui.archivo && TLV().herrPlegada()) return `<aside class="tools plegada">${TLV().htmlRail()}</aside>`;
    const cuerpo = ui.archivo ? htmlArchivo(pane) : htmlHerramientas(pane);
    return `<aside class="tools">
      <div class="bar"><span class="title">${ui.archivo ? 'Archivo · maqueta' : 'Herramientas'}</span>${boton('panel-right-close', 'Ocultar Herramientas', enTl ? { 'data-act': 'tl-herr-plegar' } : { 'data-act': 'aviso', 'data-texto': 'El panel se oculta como hoy.' })}</div>
      ${cuerpo}
      <div class="tools-foot">${boton('panel-bottom', 'Barra de estado')}</div>
    </aside>`;
  }

  function contenedor(id, titulo, cuerpo) {
    const plegado = ui.plegados.has(id);
    return `<section class="container"><button type="button" class="container-head" data-act="plegar" data-id="${esc(id)}">${icoChico(plegado ? 'chevron-right' : 'chevron-down')}${esc(titulo)}</button>${plegado ? '' : `<div class="container-body">${cuerpo}</div>`}</section>`;
  }

  // «Ocultar descartadas» del explorador (3.8), en Herramientas.
  function htmlContenedorExplorador() {
    return contenedor(
      'explorador',
      'Explorador',
      `<label class="check"${fase('F3')}><input type="checkbox" data-ui="ocultar-descartadas"${ui.ocultarDescartadas ? ' checked' : ''}> Ocultar descartadas</label>
      <p class="pop-note">Si no, se ven en gris y tachadas, al final de su carpeta (2.10). Historia: ${esc(ui.historia || 'todas')} (el filtro está en la barra del explorador).</p>`,
    );
  }

  function htmlHerramientasCarpeta(pane) {
    const carpeta = pane.carpeta;
    const v = vistaDe(carpeta);
    const dc = `data-carpeta="${esc(carpeta)}"`;
    const modos = MODOS.map(([id, t, icono, fs]) => `<button type="button" class="seg" aria-pressed="${v.modo === id}" data-act="modo" ${dc} data-valor="${id}"${fs ? fase(fs) : ''}>${icoChico(icono)}${esc(t)}</button>`).join('');
    const opcionesEstado = [
      ['', 'Todos'],
      ['sin-descartadas', 'Ocultar descartadas'],
      ['solo-canon', 'Solo canon'],
      ...Object.entries(C.estados).map(([k, e]) => [`est:${k}`, `Solo «${e.nombre.toLowerCase()}»`]),
    ];
    const sel = (ui_, opciones, actual) => `<select class="select" autocomplete="off" data-ui="${ui_}" ${dc}>${opciones.map(([k, t]) => `<option value="${esc(k)}"${k === actual ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    const cuerpo = `<div class="tool-form">
        <input class="field" placeholder="Filtrar en esta carpeta…" autocomplete="off" spellcheck="false" title="Funciona como hoy">
        <label class="check"><input type="checkbox" data-ui="subcarpetas" ${dc}${v.subcarpetas ? ' checked' : ''}> Incluir las subcategorías</label>
        <span class="tool-label">Ver</span>
        <div class="seg-group">${modos}</div>
        <span class="tool-label"${fase('F3')}>Estado</span>
        ${sel('estado', opcionesEstado, v.estado)}
        <span class="tool-label"${fase('F3')}>Ámbito</span>
        ${sel('ambito', [['', 'Todas las historias'], ...C.historias.map((h) => [h, `${h} (y lo del universo)`])], v.ambito)}
        <span class="tool-label">Agrupar</span>
        ${sel('agrupar', [['carpeta', 'Por subcategoría'], ['ninguno', 'Sin agrupar']], v.agrupar)}
      </div>`;
    return `<div class="tools-body" data-scroll="herramientas">
      ${contenedor('vista-carpeta', 'Vista de las fichas', cuerpo)}
      ${htmlContenedorExplorador()}
    </div>`;
  }

  // «Pendientes (N)» de una ficha o de un archivo (7.3): lo escrito en ella (o en sus páginas) y lo que la nombra.
  function htmlContenedorPendientes(ruta, esArchivo) {
    const lista = M.pendientes(proyecto).filter((x) => !x.hecho && (esArchivo ? x.archivo === ruta : x.duenio === ruta || x.fichas.includes(ruta)));
    const filas = lista.length
      ? lista
          .map(
            (x) =>
              `<div class="linked-file"><span class="kind-ico">${icoChico(TIPOS_PENDIENTE[x.tipo].icono)}</span><button type="button" class="inline-link" data-act="pend-ir" data-archivo="${esc(x.archivo)}" data-linea="${x.linea}">${esc(nombreArchivo(x.archivo))}</button></div><div class="linked-line text">${textoConEnlaces(x.texto)}</div>`,
          )
          .join('')
      : '<span class="summary">Nada pendiente.</span>';
    const pie = esArchivo ? '' : `<button type="button" class="small ghost" data-act="pend-de-ficha" data-ruta="${esc(ruta)}">Ver en Pendientes</button>`;
    return contenedor('pendientes-ficha', `Pendientes (${lista.length})`, `${filas}${pie}`).replace('<section class="container">', `<section class="container"${fase('W')}>`);
  }

  // «Lo enlazan»: la lista cruda de todo lo que apunta aquí (texto y campos), también para una nota (7.1).
  function htmlLoEnlazan(ruta) {
    const lista = M.loEnlazan(proyecto, ruta, idx);
    const cuerpo = lista.length
      ? lista
          .map(
            (x) =>
              `<div class="linked-file"><span class="inline-link" data-act="abrir-ruta-o-aviso" data-ruta="${esc(x.archivo)}">${esc(x.nombre)}</span></div>${x.lineas
                .map((l) => {
                  const sobre = l.sobre ? ` <span class="muted"${fase('F7')}>· ${esc(l.sobre)}</span>` : '';
                  return l.campo ? `<div class="linked-line">${esc(l.campo)}${sobre}</div>` : `<div class="linked-line text">${esc(l.texto)}${sobre}</div>`;
                })
                .join('')}`,
          )
          .join('')
      : `<span class="summary">Nadie enlaza ${M.esNota(ruta) ? 'esta nota' : 'esta ficha'}.</span>`;
    return contenedor('enlazan', `Lo enlazan (${lista.length})`, `<p class="pop-note">${M.esNota(ruta) ? 'Una nota tiene backlinks como una ficha (7.1).' : 'La lista cruda de todo lo que apunta aquí (texto y campos); la ficha muestra lo mismo ordenado por significado.'}</p>${cuerpo}`);
  }

  function htmlHerramientasMapa() {
    const id = ui.mapa;
    const m = C.mapas[id];
    const mundo = M.mundoDelMapa(proyecto, idx, id);
    const hist = mundo ? M.historiasDelMundo(proyecto, idx, mundo) : [];
    const cals = mundo ? M.calendariosDelMundo(mundo) : [];
    const este = `<div class="tool-form">
        <span class="tool-label"${fase('M')}>Mundo (place)</span>
        ${mundo ? `<button type="button" class="inline-link" data-act="mapa-mundo" data-ruta="${esc(mundo)}">${esc(M.nombreDe(mundo))}</button>` : '<span class="muted">—</span>'}
        <span class="tool-label">Historias de ese mundo</span><span>${esc(hist.join(', ') || '—')}</span>
        <span class="tool-label">Calendario de ese mundo</span><span>${esc(cals.map((c) => c.name).join(', ') || '—')}</span>
        <p class="pop-note">La ficha, el mapa, el calendario y la historia de un mundo quedan unidos (7.6).</p>
      </div>`;
    const zonas = m.hotspots
      .map((z) => `<div class="linked-file"><button type="button" class="inline-link" data-act="mapa-zona" data-zona="${esc(z.id)}">${esc(z.name)}</button></div><div class="linked-line"${z.opens.map ? fase('M') : ''}>${z.opens.map ? `portal → ${esc(z.opens.map)}` : `dibujo hijo «${esc(z.opens.drawing)}»`}</div>`)
      .join('');
    return `<div class="tools-body" data-scroll="herramientas">
      ${contenedor('mapa-este', `Este mapa: ${id}`, este)}
      ${contenedor('mapa-zonas', `Zonas (${m.hotspots.length})`, zonas)}
    </div>`;
  }

  function htmlHerramientas(pane) {
    if (ui.vista === 'timeline') return TLV().htmlHerramientas();
    if (ui.vista === 'alertas') {
      return `<div class="tools-body" data-scroll="herramientas">${contenedor('alertas-info', 'Alertas', '<p class="pop-note">«Intencional» guarda la alerta en .narralith/review.json (alerts.intentional) y la saca del contador; se ve con «Mostrar intencionales». «Ver archivo» muestra cómo queda.</p>')}${htmlContenedorExplorador()}</div>`;
    }
    if (ui.vista === 'pendientes') {
      const texto = comoPestana()
        ? 'Alternativa 9.8: Pendientes es una pestaña de Alertas; la navegación tiene un solo botón y su contador dice las dos cosas.'
        : 'Panel aparte, hermano de Alertas, con su propio botón y contador en la navegación. «Alternativa 9.8» lo muestra como pestaña de Alertas.';
      return `<div class="tools-body" data-scroll="herramientas">${contenedor('pend-info', 'Pendientes', `<p class="pop-note">Marcar una casilla escribe - [x] en su archivo: «Ver archivo» lo muestra. Un (?) se resuelve quitándolo del texto.</p><p class="pop-note"${fase('9.8')}>${esc(texto)}</p>`)}</div>`;
    }
    if (ui.vista === 'mapas') return htmlHerramientasMapa();
    if (!pane) return '<div class="tools-body"></div>';
    if (pane.vista === 'carpeta') return htmlHerramientasCarpeta(pane);
    if (pane.vista === 'texto') {
      const nota = M.esNota(pane.ruta);
      const t = M.textoDe(proyecto, pane.ruta);
      const w = t ? M.palabras(t.texto) : { palabras: 0, enComentarios: 0 };
      const info = nota
        ? ''
        : contenedor('comentarios-info', 'Comentarios', `<p class="pop-note"${fase('W')}>%%…%% se ve apagado y no cuenta: ${w.palabras} palabras en este archivo, ${w.enComentarios} más en comentarios. Tampoco entra en las menciones ni en lo que se exporte (7.2).</p>`);
      return `<div class="tools-body" data-scroll="herramientas">
        ${nota ? htmlLoEnlazan(pane.ruta) : ''}
        ${htmlContenedorPendientes(pane.ruta, true)}
        ${info}
      </div>`;
    }
    const lista = M.loEnlazan(proyecto, pane.ruta, idx);
    const cuerpo = lista.length
      ? lista
          .map(
            (x) =>
              `<div class="linked-file"><span class="inline-link" data-act="abrir-ruta-o-aviso" data-ruta="${esc(x.archivo)}">${esc(x.nombre)}</span></div>${x.lineas
                .map((l) => {
                  const sobre = l.sobre ? ` <span class="muted"${fase('F7')}>· ${esc(l.sobre)}</span>` : '';
                  return l.campo ? `<div class="linked-line">${esc(l.campo)}${sobre}</div>` : `<div class="linked-line text">${esc(l.texto)}${sobre}</div>`;
                })
                .join('')}`,
          )
          .join('')
      : '<span class="summary">Nadie enlaza esta ficha.</span>';
    return `<div class="tools-body" data-scroll="herramientas">
      ${contenedor('enlazan', `Lo enlazan (${lista.length})`, `<p class="pop-note">La lista cruda de todo lo que apunta aquí (texto y campos); la ficha muestra lo mismo ordenado por significado.</p>${cuerpo}`)}
      ${contenedor('menciones', 'Menciones sin enlace (0)', '<span class="summary">Nadie nombra a esta ficha sin enlace.</span>')}
      ${htmlContenedorPendientes(pane.ruta, false)}
      ${htmlContenedorExplorador()}
    </div>`;
  }

  // La vista de una carpeta como la guardaría `local/ui.json › worldbuilding.views` (3.4, 3.7). 🔧 la forma.
  function uiJsonDe(carpeta) {
    const v = vistaDe(carpeta);
    const modo = { tarjetas: 'cards', lista: 'list', planilla: 'table', diagrama: 'diagram' }[v.modo];
    const o = { mode: modo, subfolders: v.subcarpetas };
    if (v.arreglo !== 'carpetas') o.arrange = 'hierarchy';
    if (v.modo === 'planilla') {
      const rutas = M.fichasDeCarpeta(proyecto, carpeta, v.subcarpetas);
      o.columns = columnasDe(v, rutas).map((c) => {
        const k = c.indexOf(':');
        const tipo = c.slice(0, k);
        const clave = c.slice(k + 1);
        return tipo === 'inv' ? { inverse: clave } : tipo === 'calc' ? { calc: clave === 'cadena' ? 'chain' : 'backlinks' } : { field: clave };
      });
      if (v.orden) o.sort = { column: v.orden.col === 'nombre' ? 'name' : v.orden.col.replace(/^[^:]*:/, ''), descending: Boolean(v.orden.desc) };
    }
    if (v.estado) o.status = v.estado;
    if (v.ambito) o.story = v.ambito;
    if (v.agrupar !== 'carpeta') o.group = 'none';
    const key = `carpeta:${carpeta}`;
    if (v.modo === 'diagrama') {
      const claves = ui.diagClaves[key] !== undefined ? ui.diagClaves[key] : clavesDeDiagrama(key, fichasVisibles(carpeta, v), {});
      o.links = claves || 'all';
      const pos = ui.diagPos[key];
      if (pos && Object.keys(pos).length) o.positions = Object.fromEntries(Object.entries(pos).map(([r, p]) => [r.replace(`${carpeta}/`, ''), [p.x, p.y]]));
    }
    return JSON.stringify({ worldbuilding: { views: { [carpeta]: o } } }, null, 2);
  }

  function htmlArchivoCarpeta(pane) {
    const carpeta = pane.carpeta;
    const tieneFolder = proyecto.carpetas[carpeta];
    return `<div class="file-view" data-scroll="archivo">
      <p class="file-name">${esc(carpeta)}/.folder.md</p>
      <p class="file-help">${tieneFolder && proyecto.carpetas[carpeta].stories ? '«stories» deja todo lo de adentro en esas historias (2.11, se hereda como «route»).' : 'La carpeta: categoría, tipo y, si se pone, su ámbito (stories, 2.11).'}</p>
      <pre>${colorearYaml(M.archivoCarpeta(proyecto, carpeta))}</pre>
      <p class="file-name">.narralith/local/ui.json</p>
      <p class="file-help">La vista de esta carpeta (3.4, 3.7): local, no viaja con el proyecto. Cambia al elegir columnas, ordenar, filtrar o mover una caja.</p>
      <pre>${esc(uiJsonDe(carpeta))}</pre>
    </div>`;
  }

  function htmlArchivoAlertas() {
    const json = JSON.stringify({ alerts: { intentional: [...ui.intencionales] } }, null, 2);
    return `<div class="file-view" data-scroll="archivo">
      <p class="file-name">.narralith/review.json</p>
      <p class="file-help">Lo intencional de las alertas (§6.6): una id por alerta; el resto del archivo se conserva. Los tipos nuevos de 2.9 usan el mismo mecanismo.</p>
      <pre>${esc(json)}</pre>
    </div>`;
  }

  function colorearYaml(texto) {
    return esc(texto)
      .split('\n')
      .map((l) => {
        if (l === '---') return `<span class="y-sep">---</span>`;
        return l
          .replace(/^(\s*(?:-\s+)?)([^\s:"][^:]*?):(?=\s|$)/, '$1<span class="y-key">$2</span>:')
          .replace(/(&quot;\[\[[^\]]*\]\]&quot;)/g, '<span class="y-link">$1</span>');
      })
      .join('\n');
  }

  // El archivo de cualquier texto tal como quedaría en disco (ficha, página, nota o manuscrito).
  function archivoDeTexto(archivo) {
    if (proyecto.fichas[archivo]) return M.archivoFicha(proyecto, archivo);
    if (proyecto.paginas[archivo]) return M.archivoPagina(proyecto, archivo);
    if (proyecto.notas[archivo]) return M.archivoNota(proyecto, archivo);
    const t = M.textoDe(proyecto, archivo);
    return t ? `${t.texto}\n` : '';
  }

  // El `.folder.md` de la historia de un archivo del manuscrito (§7.5), con `worlds` (7.6).
  function htmlFolderHistoria(carpeta) {
    const h = C.historiasCarpeta[carpeta];
    if (!h) return '';
    const yaml = Object.entries(h)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.map((x) => JSON.stringify(x)).join(', ')}]` : v}`)
      .join('\n');
    return `<p class="file-name">${esc(carpeta)}/.folder.md</p>
      <p class="file-help">La historia (§7.5): story y calendar como hoy; worlds, sus mundos (7.6, 🔧): elegir la historia elige su mapa.</p>
      <pre>${colorearYaml(`---\n${yaml}\n---`)}</pre>`;
  }

  function htmlArchivoTexto(pane) {
    const nota = M.esNota(pane.ruta);
    const ayuda = nota
      ? 'Una nota es un .md libre (7.1): sin campos; su cabecera, si la tiene, se conserva tal cual.'
      : 'El archivo del manuscrito: los comentarios %%…%% se guardan en el texto como cualquier otra cosa (7.2).';
    return `<div class="file-view" data-scroll="archivo">
      <p class="file-name">${esc(pane.ruta)}</p>
      <p class="file-help">${esc(ayuda)} Cambia al marcar una casilla o quitar un (?).</p>
      <pre>${colorearYaml(archivoDeTexto(pane.ruta))}</pre>
      ${nota ? '' : htmlFolderHistoria(M.carpetaDe(pane.ruta))}
    </div>`;
  }

  function htmlArchivoPendientes() {
    const archivo = ui.pendUltimo || ui.pendArchivo || 'Notas/Inicio.md';
    return `<div class="file-view" data-scroll="archivo">
      <p class="file-name">${esc(archivo)}</p>
      <p class="file-help">Pendientes no se guarda en ningún lado: sale de los textos. Marcar una casilla escribe - [x] en su archivo (se ve aquí el último que se tocó).</p>
      <pre>${colorearYaml(archivoDeTexto(archivo))}</pre>
    </div>`;
  }

  function htmlArchivoMapa() {
    const id = ui.mapa;
    const m = C.mapas[id];
    const json = (o) => esc(JSON.stringify(o, null, 2));
    const indice = { maps: Object.keys(C.mapas), open: 'last-viewed' };
    return `<div class="file-view" data-scroll="archivo">
      <p class="file-name">.narralith/maps/${esc(id)}/map.json</p>
      <p class="file-help">«place» (7.6, 🔧): la ficha de Ubicaciones que es este mapa. Esa ficha lo ve en su fila «Mapas».</p>
      <pre>${json(m.map)}</pre>
      <p class="file-name">.narralith/maps/${esc(id)}/hotspots.json</p>
      <p class="file-help">Cada zona abre un dibujo hijo («drawing», como hoy, §8.4) u otro mapa («map», nuevo: un portal).</p>
      <pre>${json({ hotspots: m.hotspots })}</pre>
      ${htmlFolderHistoria(`Manuscrito/${ui.mapaHistoria}`)}
      <p class="file-name">.narralith/calendar.json <span class="muted">(solo lo de aquí)</span></p>
      <p class="file-help">linkedPath ya existe (§5.1): el calendario dice su mundo.</p>
      <pre>${json({ calendars: C.calendarios })}</pre>
      <p class="file-name">.narralith/maps/index.json</p>
      <pre>${json(indice)}</pre>
    </div>`;
  }

  function htmlArchivo(pane) {
    if (ui.vista === 'timeline') return TLV().htmlArchivo();
    if (ui.vista === 'alertas') return htmlArchivoAlertas();
    if (ui.vista === 'pendientes') return htmlArchivoPendientes();
    if (ui.vista === 'mapas') return htmlArchivoMapa();
    if (!pane) return '';
    if (pane.vista === 'carpeta') return htmlArchivoCarpeta(pane);
    if (pane.vista === 'texto') return htmlArchivoTexto(pane);
    if (pane.pagina) {
      const carpeta = M.carpetaPaginas(pane.ruta);
      const ruta = `${carpeta}/${pane.pagina}.md`;
      return `<div class="file-view" data-scroll="archivo">
        <p class="file-name">${esc(ruta)}</p>
        <p class="file-help">Una página es un .md libre: sin campos obligatorios; la cabecera, si la tiene, dice su etapa (from, to) y lo que se quiera, que se conserva (4.6).</p>
        <pre>${colorearYaml(M.archivoPagina(proyecto, ruta))}</pre>
        <p class="file-name">${esc(carpeta)}/.folder.md</p>
        <p class="file-help">«pages: true» la distingue de una subcategoría (2.12).</p>
        <pre>${colorearYaml(M.archivoCarpeta(proyecto, carpeta))}</pre>
      </div>`;
    }
    const ficha = proyecto.fichas[pane.ruta];
    const propios = Object.keys(ficha.cab).filter((k) => proyecto.camposPropios[k]);
    const carpeta = M.carpetaDe(pane.ruta);
    const conCarpeta = proyecto.carpetas[carpeta];
    // Mientras «Crear nuevo campo» está abierto, fields.json se ve como quedaría al crear (4.3).
    const creando = ui.pop && ui.pop.tipo === 'campo-nuevo' && ui.panes[ui.pop.pane] === pane && ui.pop.nombre && ui.pop.nombre.trim();
    let campos = '';
    if (creando) {
      const vista = { ...proyecto, camposPropios: { ...proyecto.camposPropios, [ui.pop.nombre.trim()]: defDeFormulario(ui.pop) } };
      campos = `<p class="file-name">.narralith/fields.json</p><p class="file-help warn">Así quedaría al crear «${esc(ui.pop.nombre.trim())}» (4.3). Sin «inverse», la otra cara se llama «Lo tiene en «${esc(ui.pop.nombre.trim())}»».</p><pre>${esc(M.archivoCamposPropios(vista))}</pre>`;
    } else if (propios.length) {
      campos = `<p class="file-name">.narralith/fields.json</p><p class="file-help">Los campos propios del proyecto (4.3): «${esc(propios.join('», «'))}» ${propios.length > 1 ? 'son propios' : 'es propio'}.</p><pre>${esc(M.archivoCamposPropios(proyecto))}</pre>`;
    }
    const paginas = M.paginasDe(proyecto, pane.ruta);
    return `<div class="file-view" data-scroll="archivo">
      <p class="file-name">${esc(pane.ruta)}</p>
      <p class="file-help">Así quedaría en disco (BRIEF-CODICE 4.1 y 4.6). Lo de «De otras fichas» y los chips ⇄ no se escriben aquí: salen del índice. Cambia al editar la ficha.</p>
      <pre>${colorearYaml(M.archivoFicha(proyecto, pane.ruta))}</pre>
      ${conCarpeta ? `<p class="file-name">${esc(carpeta)}/.folder.md</p><pre>${colorearYaml(M.archivoCarpeta(proyecto, carpeta))}</pre>` : ''}
      ${paginas.length ? `<p class="file-name">${esc(M.carpetaPaginas(pane.ruta))}/</p><p class="file-help">Sus páginas, cada una en su archivo: ${esc(paginas.map((p) => `${p.nombre}.md`).join(', '))} (abre una pestaña para verla).</p>` : ''}
      ${campos}
    </div>`;
  }

  function htmlStatus() {
    const n = alertasActivas().length;
    if (ui.vista === 'timeline') return `<footer class="status">${TLV().htmlEstado()}<span class="item" title="Alertas">${icoChico('triangle-alert')} ${n}</span></footer>`;
    const ultima = M.ultimaFecha(proyecto);
    // 7.2: con un texto a la vista, sus palabras sin los comentarios.
    const pane = ui.vista === 'fichas' ? ui.panes[ui.foco] : null;
    const t = pane && pane.vista === 'texto' && !M.esNota(pane.ruta) ? M.textoDe(proyecto, pane.ruta) : null;
    const w = t ? M.palabras(t.texto) : null;
    const archivo = w
      ? `<span class="item" title="Los comentarios %%…%% no cuentan (7.2)"${fase('W')}>Archivo: ${w.palabras} palabras <span class="muted">· ${w.enComentarios} en comentarios, sin contar</span></span>`
      : '';
    return `<footer class="status">
      <span class="item">Proyecto: 12.480 palabras</span>
      ${archivo}
      <span class="item">Hoy 0</span>
      <span class="item">Última fecha: ${esc(ultima ? M.mostrarFecha(ultima.texto) : '—')}</span>
      <span class="item">Historia: Obra1 ${icoChico('chevron-down')}</span>
      <span class="item">Ruta: Principal ${icoChico('chevron-down')}</span>
      <span class="item" title="Alertas">${icoChico('triangle-alert')} ${n}</span>
    </footer>`;
  }

  // ── Portada (#indice) ────────────────────────────────────────────────────────────────────────────────────────────

  // El repaso (4c.21): cada sección de BRIEF-CODICE con sus pantallas, o por qué no tiene. [sección, título,
  // pantallas | null, nota]. Se cruza con los encabezados del documento (script en el scratchpad).
  const COBERTURA = [
    ['0', 'En una página', null, 'Resumen de lo mismo: sin pantalla propia.'],
    ['1', 'Vocabulario', null, 'Vocabulario de lo mismo: sin pantalla propia.'],
    ['2.1', 'Tablas, registros y clave', ['ficha', 'buscador', 'cat-idiomas']],
    ['2.2', 'Claves foráneas', ['ficha', 'buscador', 'cat-capital']],
    ['2.3', 'Cardinalidad', ['ficha', 'alertas'], 'Pareja (1:1) en la ficha; «más de uno» en Alertas.'],
    ['2.4', 'La otra cara de un vínculo', ['ficha', 'otra-cara', 'cat-habitat', 'cat-idiomas']],
    ['2.5', 'Datos del vínculo', ['vinculo-datos', 'otra-cara', 'cat-faccion', 'cat-batalla']],
    ['2.5.1', 'Parentesco', ['vinculo-parentesco', 'familia']],
    ['2.6', 'Jerarquías (campo padre)', ['arboles', 'eras', 'ficha']],
    ['2.7', 'Vínculos en el tiempo', ['ficha', 'vinculo-datos', 'otra-cara'], '«En esta fecha» queda ⏳.'],
    ['2.8', 'Campos calculados', ['ficha', 'planilla'], 'Edad y sumas quedan ⏳.'],
    ['2.9', 'Integridad referencial', ['alertas', 'ficha']],
    ['2.10', 'Estado de canon y fuente', ['estado', 'ficha', 'planilla', 'ambito']],
    ['2.11', 'Ámbito: el universo y cada historia', ['ambito', 'buscador', 'estado', 'planilla']],
    ['2.12', 'Páginas y etapas de una ficha', ['paginas']],
    ['2.13', 'Vínculos propios sin enredarse', ['vinculo-nuevo', 'otra-cara', 'diagrama', 'nucleo']],
    ['3.1', 'La ficha de un personaje', ['ficha', 'ficha-editar', 'otra-cara']],
    ['3.2', 'La ficha de un grupo y el árbol genealógico', ['familia']],
    ['3.3', 'Editar un vínculo y sus datos', ['vinculo-datos', 'vinculo-parentesco', 'buscador']],
    ['3.4', 'La carpeta como planilla', ['planilla']],
    ['3.5', 'Árboles por campo padre', ['arboles', 'eras']],
    ['3.6', '«Crear nuevo campo» con relación', ['campo-nuevo']],
    ['3.7', 'Vista Diagrama', ['diagrama', 'nucleo']],
    ['3.8', 'Estado y ámbito en pantalla', ['estado', 'ambito', 'planilla']],
    ['3.9', 'Páginas de una ficha', ['paginas']],
    ['3.10', '«+ Vínculo»', ['vinculo-nuevo']],
    ['4.1', 'En la ficha', ['archivo', 'compatibilidad']],
    ['4.2', 'El catálogo', null, 'El catálogo por dentro: va al brief en la 4c.22. Lo que cambia se ve en «+ Campo» y en las pantallas cat-*.'],
    ['4.3', 'Campos propios', ['campo-nuevo', 'archivo']],
    ['4.4', 'El índice', null, 'El índice por dentro: va al brief en la 4c.22. Lo que calcula se ve en «De otras fichas», «Lo enlazan», Alertas y Pendientes.'],
    ['4.5', 'Compatibilidad', ['compatibilidad', 'cat-bioma']],
    ['4.6', 'Estado, ámbito, páginas y notas de vínculo', ['archivo', 'paginas', 'compatibilidad']],
    ['5', 'Diagrama de las relaciones principales', null, 'Un dibujo del modelo: sin pantalla propia (el Diagrama de 3.7 es otra cosa).'],
    ['6.A', 'Campos nuevos o que se reutilizan', ['ficha', 'cat-faccion']],
    ['6.B', 'Campos que cambian', ['cat-ocupacion', 'cat-nombres', 'cat-cultura', 'cat-batalla']],
    ['6.C', 'Sale de las sugerencias', ['cat-bioma']],
    ['6.D', 'Relaciones que pasan a ser pareja', ['cat-habitat', 'cat-parejas', 'cat-cultura', 'cat-batalla', 'cat-idiomas', 'eras'], 'Un ejemplo de cada variante, no las 25.'],
    ['6.E', 'Simétricas', ['cat-limita', 'ficha', 'diagrama']],
    ['6.F', 'Jerarquías', ['arboles', 'eras']],
    ['6.G', 'Destino por tipo', ['cat-capital', 'buscador'], 'Un ejemplo de cada variante, no los 65.'],
    ['6.H', 'Lo que queda como texto', null, 'No cambia nada.'],
    ['6.I', 'Bloque «Causas y efectos»', ['cat-campo', 'nucleo', 'diagrama']],
    ['6.J', 'Piezas de Sistemas de poder', ['diagrama', 'vinculo-nuevo']],
    ['6.K', 'Para toda ficha', ['cat-campo', 'ambito', 'estado']],
    ['7.1', 'Notas del proyecto', ['notas']],
    ['7.2', 'Comentarios del autor', ['comentarios']],
    ['7.3', 'Pendientes', ['pendientes']],
    ['7.4', 'Callouts', ['callouts']],
    ['7.5', 'Etiquetas', null, '✅ Descartadas por el usuario.'],
    ['7.6', 'Mapas', ['mapas'], '«El mapa en una fecha» queda ⏳.'],
    ['7.7', 'Calendario', null, '⏳ Fases lunares y otros ciclos; lo demás ya cabe.'],
    ['7.8', 'Exportar el códice', null, '⏳'],
    ['7.9', 'Responsable (en equipo)', null, '⏳'],
    ['7.10', 'El estado de la historia', null, '⏳'],
    ['7.11', 'Traer una bóveda de Obsidian', null, 'Descartado (se reescriben dentro de NarraLith).'],
    ['7.12', 'Guion', null, '⏳'],
    ['8', 'Fases y lugar en el plan', null, 'En todas las pantallas: el interruptor «Fases» marca cada cosa con su fase. El lugar en el plan se decide en la 4c.22.'],
    ['9', 'Preguntas abiertas', ['ficha-editar', 'paginas', 'pendientes', 'cat-ocupacion'], 'Las que tienen dos caminos traen «Alternativa» (9.2, 9.6, 9.8, 9.10); la 9.13 se ve en toda la maqueta. Se responden en la 4c.22.'],
    ['A', 'Anexo A. Lo que muestran tus proyectos', null, 'El análisis de donde sale todo: sin pantalla.'],
    ['D', 'Anexo D. Diccionario de datos', null, 'Los datos de las 17 categorías: los usan «+ Campo», el buscador y las pantallas cat-*.'],
  ];

  function htmlCobertura() {
    const ids = new Set(PANTALLAS.map((s) => s.id));
    const con = COBERTURA.filter((c) => c[2]).length;
    const filas = COBERTURA.map(([sec, titulo, pantallas, nota]) => {
      const links = pantallas
        ? pantallas.map((id) => (ids.has(id) ? `<a href="#${esc(id)}">#${esc(id)}</a>` : `<span class="warn">#${esc(id)} (no existe)</span>`)).join(' ')
        : '<span class="muted">sin pantalla</span>';
      return `<tr${pantallas ? '' : ' class="no-screen"'}><td class="cov-sec">${esc(sec)}</td><td>${esc(titulo)}</td><td class="cov-links">${links}</td><td class="muted">${esc(nota || '')}</td></tr>`;
    }).join('');
    return `<h2 id="cobertura">Cobertura de BRIEF-CODICE</h2>
      <p class="lead">Cada sección del documento, con las pantallas donde se ve o por qué no tiene: ${con} con pantalla y ${COBERTURA.length - con} sin pantalla (resumen, cosas por dentro, ⏳ o descartadas).</p>
      <table class="coverage"><thead><tr><th>Sección</th><th>Título</th><th>Pantallas</th><th>Nota</th></tr></thead><tbody>${filas}</tbody></table>`;
  }

  function htmlIndice() {
    const partes = PARTES.map((p) => {
      const pantallas = PANTALLAS.filter((s) => s.parte === p.id)
        .map((s) => {
          const fases = s.fases.map((f) => `<span class="phase">${esc(f)}</span>`).join('');
          const meta = `<span class="screen-meta"><span>${esc(s.fuente || 'BRIEF-CODICE')} ${esc(s.secciones)}</span>${fases}</span>`;
          if (!p.lista) {
            return `<div class="screen pending"><span class="screen-id">#${esc(s.id)}</span><span class="screen-title">${esc(s.titulo)}</span>${meta}</div>`;
          }
          return `<a class="screen" href="#${esc(s.id)}"><span class="screen-id">#${esc(s.id)}</span><span class="screen-title">${esc(s.titulo)}</span><span class="screen-desc">${esc(s.desc)}</span>${meta}</a>`;
        })
        .join('');
      return `<h2>Parte ${PARTES.indexOf(p) + 1}: ${esc(p.titulo)} <span class="summary" style="display:inline">· ${esc(p.id)} · ${p.lista ? 'lista' : 'pendiente'}</span></h2><div class="screens">${pantallas}</div>`;
    }).join('');
    const leyenda = FASES.map(([f, t]) => `<span class="phase">${esc(f)}</span><span>${esc(t)}</span>`).join('');
    return `<div class="shell">
      ${htmlTitlebar()}
      <div class="index-page" data-scroll="indice"><div class="index-doc">
        <h1>Maqueta del códice</h1>
        <p class="lead">Lo que propone <code>docs/BRIEF-CODICE.md</code>, con al menos un ejemplo de cada cosa, sobre el aspecto de la app de hoy. Es para verlo antes de decidir (pregunta por pregunta, en la parte 9): nada de esto está en la app.</p>
        <h2>Cómo se usa</h2>
        <ul>
          <li>Cada pantalla abre en un estado preparado y desde ahí se navega libre: un chip abre su ficha, <b>⋯</b> abre los datos del vínculo, <b>×</b> quita y <b>+</b> agrega. El otro lado se actualiza al tiro.</li>
          <li>Nada se guarda: lo que cambies vive en memoria. <b>Reiniciar</b> (o recargar) vuelve al ejemplo.</li>
          <li>La franja <b>Maqueta</b> de la barra de título no es parte de la app: tema claro u oscuro; <b>Fases</b> marca cada cosa con la fase de la parte 8 en que llegaría; <b>Alternativa</b> aparece cuando una pregunta de la parte 9 tiene dos caminos; <b>Ver archivo</b> muestra el <code>.md</code> tal como quedaría en disco.</li>
          <li>Los chips: <b>⇄</b> está escrito en la otra ficha (sin fondo y sin ×); borde punteado ámbar, fuera de destino; borde rojo, roto; tachado, descartada; en «De otras fichas», en gris, calculado. Pasa el mouse por un chip para ver dónde está escrito.</li>
        </ul>
        ${partes}
        <h2>Fases (BRIEF-CODICE parte 8)</h2>
        <div class="legend">${leyenda}</div>
        ${htmlCobertura()}
      </div></div>
    </div>`;
  }

  // ── Pantallas ────────────────────────────────────────────────────────────────────────────────────────────────────

  function abrirCarpetasDe(ruta) {
    let dir = M.carpetaDe(ruta);
    while (dir) {
      ui.abiertas.add(dir);
      if (!dir.includes('/')) break;
      dir = M.carpetaDe(dir);
    }
  }

  // Las pantallas de la timeline que ya están hechas (su parte está lista).
  const esPantallaTimeline = (id) => PANTALLAS.some((s) => s.id === id && s.fuente === 'BRIEF-TIMELINE' && PARTES.some((p) => p.id === s.parte && p.lista));

  function mostrar(id) {
    ponerAlternativa(false);
    // La timeline trabaja sobre el ejemplo con las sumas de BRIEF-TIMELINE parte 5 (una copia); las demás pantallas
    // vuelven al proyecto del códice, que no cambia.
    const tl = esPantallaTimeline(id);
    if (tl && !ui.sinSumas) {
      ui.sinSumas = proyecto;
      proyecto = TL.proyectoConSumas(proyecto);
    } else if (!tl && ui.sinSumas) {
      proyecto = ui.sinSumas;
      ui.sinSumas = null;
    }
    ui.pop = null;
    ui.archivo = false;
    ui.altId = null;
    ui.cambios = /^cat-/.test(id);
    ui.expandidas.clear();
    ui.arbolLista.clear();
    ui.foco = 0;
    ui.vista = 'fichas';
    ui.historia = null;
    ui.ocultarDescartadas = false;
    ui.alertaAbierta = null;
    ui.alertasFiltro = 'todas';
    ui.explorador = 'worldbuilding';
    ui.pendFiltro = 'abiertos';
    ui.pendArchivo = '';
    ui.pendFicha = '';
    ui.pendUltimo = null;
    ui.resaltar = null;
    ui.calloutsAbiertos = new Set();
    ui.mapa = 'Mapa1';
    ui.mapaHistoria = 'Obra1';
    ui.mapaAtras = [];
    const p1 = rutaDe('Personaje1');
    const dos = (a, b) => {
      ui.panes = [nuevoPane(rutaDe(a)), nuevoPane(rutaDe(b))];
    };
    ui.pantalla = 'app';
    // Las pantallas de la parte 3 parten de una vista de carpeta conocida (lo demás que se tocó se olvida).
    const carpetaCon = (carpeta, vista) => {
      ui.vistas[carpeta] = { ...vistaDe(carpeta), ...vista };
      ui.abiertas.add(carpeta);
      return nuevaCarpeta(carpeta);
    };
    switch (id) {
      case 'planilla':
        ui.vistas = {};
        ui.panes = [
          carpetaCon('Worldbuilding/Personajes', {
            modo: 'planilla',
            subcarpetas: true,
            columnas: ['campo:role', 'campo:lives-in', 'campo:lineage', 'sis:status', 'sis:source', 'sis:stories', 'inv:Lidera'],
          }),
        ];
        break;
      case 'arboles':
        ui.vistas = {};
        ui.panes = [carpetaCon('Worldbuilding/Facciones', { arreglo: 'jerarquia' }), carpetaCon('Worldbuilding/Eventos', { arreglo: 'jerarquia' })];
        break;
      case 'eras':
        ui.vistas = {};
        ui.panes = [carpetaCon('Worldbuilding/Historia y lore', { arreglo: 'jerarquia' }), nuevoPane(rutaDe('Era3'))];
        break;
      case 'diagrama':
        ui.vistas = {};
        ui.diagPos = {};
        ui.diagClaves = {};
        ui.panes = [carpetaCon('Worldbuilding/Sistemas de poder/Sistema1', { modo: 'diagrama', subcarpetas: true })];
        ui.abiertas.add('Worldbuilding/Sistemas de poder');
        break;
      case 'nucleo':
        ui.diagPos = {};
        ui.diagClaves = {};
        ui.panes = [nuevoPane(rutaDe('Núcleo2')), nuevosVecinos(rutaDe('Núcleo2'), 1)];
        break;
      case 'ambito':
        ui.historia = 'Obra2';
        ui.panes = [nuevoPane(rutaDe('Energía1 (Obra2)')), nuevoPane(rutaDe('Energía1'))];
        abrirCarpetasDe(`${P_SECUNDARIOS}/x.md`);
        abrirCarpetasDe('Worldbuilding/Grupos de personajes/Clanes/x.md');
        break;
      case 'alertas':
        ui.intencionales = new Set();
        ui.mostrarIntencionales = false;
        ui.vista = 'alertas';
        ui.panes = [nuevoPane(p1)];
        break;
      case 'paginas':
        ui.panes = [nuevoPane(p1, false, 'Pasado')];
        ui.abiertas.add(p1);
        ui.altId = '9.6';
        break;
      case 'vinculo-nuevo':
        dos('Proceso2', 'Energía1');
        ui.pop = { tipo: 'vinculo', pane: 0, con: rutaDe('Energía1'), nombre: 'Absorbe', nota: 'si hay otra energía cerca', inversa: 'Absorbido por', mutuo: false, varios: true };
        break;
      case 'campo-nuevo':
        ui.panes = [nuevoPane(rutaDe('Personaje3'))];
        ui.archivo = true;
        ui.pop = { tipo: 'campo-nuevo', pane: 0, nombre: 'Mentor', clase: 'relation', destino: 'characters', varios: false, inversa: 'Discípulos', mutuo: false, papel: false, fechas: true };
        break;
      case 'familia':
        ui.panes = [nuevoPane(rutaDe('Familia1'))];
        break;
      case 'cat-faccion':
        dos('Facción1', 'Personaje2');
        break;
      case 'cat-ocupacion':
        dos('Personaje5', 'Oficio1');
        ui.altId = '9.10';
        break;
      case 'cat-nombres':
        ui.panes = [nuevoPane(rutaDe('Personaje3'))];
        break;
      case 'cat-cultura':
        dos('Cultura1', 'Región1');
        break;
      case 'cat-batalla':
        dos('Batalla1', 'Facción1');
        break;
      case 'cat-bioma':
        dos('Especie1', 'Planta1');
        ui.pop = { tipo: 'campo', pane: 0, query: '' };
        break;
      case 'cat-habitat':
        dos('Región1', 'Planta1');
        break;
      case 'cat-parejas':
        dos('Religión1', 'Era2');
        break;
      case 'cat-limita':
        dos('Región1', 'Región2');
        break;
      case 'cat-capital':
        ui.panes = [nuevoPane(rutaDe('País1'))];
        ui.pop = { tipo: 'buscar', pane: 0, clave: 'capital', query: '' };
        break;
      case 'cat-idiomas':
        dos('Idioma1', 'Región1');
        break;
      case 'cat-campo':
        ui.panes = [nuevoPane(rutaDe('Evento2'))];
        ui.pop = { tipo: 'campo', pane: 0, query: '' };
        break;
      case 'compatibilidad':
        ui.panes = [nuevoPane(rutaDe('Personaje9'))];
        ui.archivo = true;
        break;
      case 'ficha':
        ui.panes = [nuevoPane(p1)];
        break;
      case 'ficha-editar':
        ui.panes = [nuevoPane(p1, true)];
        break;
      case 'vinculo-datos':
        ui.panes = [nuevoPane(p1)];
        ui.pop = { tipo: 'chip', pane: 0, clave: 'affiliations', i: 0 };
        break;
      case 'vinculo-parentesco':
        ui.panes = [nuevoPane(p1)];
        ui.pop = { tipo: 'chip', pane: 0, clave: 'relatives', i: 0 };
        break;
      case 'buscador':
        ui.panes = [nuevoPane(p1)];
        ui.pop = { tipo: 'buscar', pane: 0, clave: 'lineage', query: '' };
        break;
      case 'estado':
        ui.panes = [nuevoPane(p1)];
        ui.pop = { tipo: 'estado', pane: 0, ancla: 'estado' };
        break;
      case 'archivo':
        ui.panes = [nuevoPane(p1)];
        ui.archivo = true;
        break;
      case 'otra-cara':
        ui.panes = [nuevoPane(rutaDe('Personaje8')), nuevoPane(rutaDe('Personaje2'))];
        ui.foco = 1;
        break;
      // ── 4c.21 ──
      case 'notas':
        ui.notasAbiertas = true;
        ui.panes = [nuevoTexto('Notas/Inicio.md'), nuevoTexto('Notas/Faro1.md')];
        ui.foco = 1;
        break;
      case 'comentarios':
        ui.explorador = 'manuscrito';
        ui.panes = [nuevoTexto('Manuscrito/Obra1/Capítulo 1.md'), nuevoPane(p1)];
        break;
      case 'pendientes':
        ui.vista = 'pendientes';
        ui.altId = '9.8';
        ui.panes = [nuevoPane(p1)];
        break;
      case 'callouts':
        ui.notasAbiertas = true;
        ui.panes = [nuevoTexto('Notas/Visión.md')];
        break;
      case 'mapas':
        ui.vista = 'mapas';
        ui.panes = [nuevoPane(rutaDe('Mundo1'))];
        break;
      default:
        if (tl) {
          ui.vista = 'timeline';
          ui.panes = [];
          TLV().mostrar(id);
          // #tl-archivo llega con «Ver archivo» abierto (4.3).
          if (id === 'tl-archivo') ui.archivo = true;
        } else {
          ui.pantalla = 'indice';
          ui.panes = [];
        }
    }
    for (const p of ui.panes) {
      if (p.ruta && p.vista !== 'texto') abrirCarpetasDe(p.ruta);
      if (p.carpeta) abrirCarpetasDe(`${p.carpeta}/x.md`);
    }
    render();
    // «+ Campo» de Evento2 abre mostrando los bloques nuevos (6.I, 6.K), que van al final de la lista.
    // #comentarios: el lado de Personaje1 baja hasta sus Notas, donde está su comentario.
    // Se mide con las fuentes ya cargadas (antes, el contenido es más bajo).
    if (id === 'comentarios') {
      document.fonts.ready.then(() => {
        const cuerpo = document.querySelector('.pane[data-pane="1"] .body');
        const notas = cuerpo && cuerpo.querySelector('.card > .card-body');
        if (notas) cuerpo.scrollTop += notas.getBoundingClientRect().top - cuerpo.getBoundingClientRect().top - 48;
      });
    }
    if (id === 'cat-campo') {
      const lista = document.querySelector('[data-pop] .results');
      const toda = document.querySelector('[data-de-toda]');
      if (lista && toda) lista.scrollTop = toda.offsetTop - lista.offsetTop;
    }
  }

  function navegar(n, ruta, pagina = null) {
    const pane = ui.panes[n];
    if (!pane || !proyecto.fichas[ruta]) return;
    // En Mapas, la ficha de al lado navega sin dejar el mapa (7.6).
    if (ui.vista !== 'mapas') ui.vista = 'fichas';
    moverA(pane, ruta);
    pane.pagina = pagina && M.paginasDe(proyecto, ruta).some((p) => p.nombre === pagina) ? pagina : null;
    if (pane.pagina) ui.abiertas.add(ruta);
    ui.foco = n;
    ui.pop = null;
    abrirCarpetasDe(ruta);
    render();
  }

  // 4c.21: abrir un texto (manuscrito o nota) en un panel; con `linea`, resaltarla («Ir al texto»).
  function abrirTexto(n, ruta, linea = null) {
    if (!M.textoDe(proyecto, ruta)) return;
    ui.vista = 'fichas';
    if (ui.panes.length === 0) ui.panes = [nuevoTexto(ruta)];
    else moverA(ui.panes[Math.min(n, ui.panes.length - 1)], `texto:${ruta}`);
    if (!M.esNota(ruta)) ui.explorador = 'manuscrito';
    ui.foco = Math.min(n, ui.panes.length - 1);
    ui.resaltar = linea === null ? null : { archivo: ruta, linea };
    ui.pop = null;
    render();
  }

  // «Ir al texto» de un pendiente: el archivo en su línea (una ficha o una página se abren como ficha).
  function irAlTexto(archivo, linea) {
    ui.vista = 'fichas';
    if (proyecto.fichas[archivo] || proyecto.paginas[archivo]) {
      const ficha = proyecto.fichas[archivo] ? archivo : `${M.carpetaDe(archivo)}.md`;
      const pagina = proyecto.paginas[archivo] ? M.nombreDe(archivo) : null;
      if (ui.panes.length === 0) ui.panes = [nuevoPane(ficha)];
      ui.explorador = 'worldbuilding';
      navegar(0, ficha, pagina);
      ui.resaltar = { archivo, linea };
      render();
      return;
    }
    abrirTexto(0, archivo, linea);
  }

  // «Ver en diagrama» (3.7): la ficha y sus vecinos, en el otro lado (si hay uno solo, se divide).
  function abrirVecinos(n, ruta) {
    if (ui.panes.length === 1) {
      ui.panes.push(nuevosVecinos(ruta));
      ui.foco = 1;
    } else {
      const otro = n === 0 ? 1 : 0;
      moverA(ui.panes[otro], `vecinos:${ruta}`);
      ui.foco = otro;
    }
    ui.pop = null;
    render();
  }

  // Desde el panel Alertas: vuelve a las fichas con la ficha abierta en el primer lado.
  function irDesdeAlerta(ruta) {
    ui.vista = 'fichas';
    if (ui.panes.length === 0) {
      ui.panes = [nuevoPane(ruta)];
      render();
      return;
    }
    navegar(0, ruta);
  }

  // Dónde nace la ficha de un campo: la carpeta del tipo de destino o la de su categoría.
  function carpetaPara(def) {
    return (def.destinoTipos && M.carpetaParaTipos(proyecto, def.destinoTipos)) || Object.keys(proyecto.carpetas).find((d) => proyecto.carpetas[d].family === (def.destino || [])[0]) || null;
  }

  // «+» de las pestañas (3.9): pide el nombre y abre la página nueva.
  function crearPagina() {
    const n = ui.pop.pane;
    const nombre = (ui.pop.nombre || '').trim();
    if (!nombre || /[/#\\[\]]/.test(nombre)) {
      aviso('Un nombre de página no puede estar vacío ni llevar / # \\ [ ].');
      return;
    }
    const pane = ui.panes[n];
    M.crearPagina(proyecto, pane.ruta, nombre);
    ui.pop = null;
    navegar(n, pane.ruta, nombre);
  }

  // ── Aviso (toast) ────────────────────────────────────────────────────────────────────────────────────────────────

  let temporizador = null;
  function aviso(texto) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = texto;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => el.remove(), 4000);
  }

  // ── Eventos ──────────────────────────────────────────────────────────────────────────────────────────────────────

  const paneDe = (el) => {
    const sec = el.closest('[data-pane]');
    return sec ? Number(sec.dataset.pane) : ui.foco;
  };

  const acciones = {
    abrir: (el) => navegar(paneDe(el), el.dataset.ruta, el.dataset.pagina || null),
    // Un enlace del texto: a una ficha, a una de sus páginas (`X/Página`) o a una sección (`X#Sección`).
    'abrir-nombre': (el) => {
      const sinSeccion = el.dataset.nombre.replace(/#.*$/, '');
      const { ficha, pagina } = M.partirPagina(sinSeccion);
      const ruta = rutaDe(ficha);
      // Una nota se enlaza igual que una ficha (7.1).
      const nota = Object.keys(proyecto.notas).find((r) => M.nombreDe(r) === ficha);
      if (ruta) {
        if (ui.vista === 'pendientes' || ui.vista === 'alertas') ui.vista = 'fichas';
        navegar(ui.vista === 'mapas' ? 0 : paneDe(el), ruta, pagina);
      } else if (nota) abrirTexto(ui.vista === 'fichas' ? paneDe(el) : 0, nota);
      else aviso(`No existe la ficha «${ficha}».`);
    },
    // ── 4c.21: textos, notas, pendientes, callouts y mapas ──
    'abrir-texto': (el) => abrirTexto(ui.vista === 'fichas' ? paneDe(el) : 0, el.dataset.ruta),
    'abrir-o-ficha': (el) => {
      ui.vista = 'fichas';
      if (ui.panes.length === 0) ui.panes = [nuevoPane(el.dataset.ruta)];
      ui.explorador = 'worldbuilding';
      navegar(0, el.dataset.ruta);
    },
    casilla: (el) => {
      M.marcarCasilla(proyecto, el.dataset.archivo, Number(el.dataset.linea));
      ui.pendUltimo = el.dataset.archivo;
      aviso(`Escrito en ${el.dataset.archivo.replace(/^.*\//, '')}: «Ver archivo» lo muestra.`);
      render();
    },
    'quitar-duda': (el) => {
      M.quitarDuda(proyecto, el.dataset.archivo, Number(el.dataset.linea));
      ui.pendUltimo = el.dataset.archivo;
      aviso('El (?) se quitó del texto: ya no está pendiente.');
      render();
    },
    'pend-ir': (el) => irAlTexto(el.dataset.archivo, Number(el.dataset.linea)),
    'pend-filtro': (el) => {
      ui.pendFiltro = el.dataset.valor;
      render();
    },
    'pend-de-ficha': (el) => {
      ui.vista = 'pendientes';
      ui.pendFicha = el.dataset.ruta;
      ui.pendArchivo = '';
      ui.pop = null;
      render();
    },
    'vista-pendientes': () => {
      ui.vista = ui.vista === 'pendientes' ? 'fichas' : 'pendientes';
      ui.pop = null;
      render();
    },
    pestana: (el) => {
      ui.vista = el.dataset.valor;
      render();
    },
    'vista-manuscrito': () => {
      ui.vista = 'fichas';
      ui.explorador = 'manuscrito';
      ui.pop = null;
      if (!ui.panes.some((p) => p.vista === 'texto' && !M.esNota(p.ruta))) {
        abrirTexto(ui.foco, proyecto.manuscrito[0].archivo);
        return;
      }
      render();
    },
    'ms-carpeta': (el) => {
      const r = el.dataset.ruta;
      if (ui.manuscritoAbiertas.has(r)) ui.manuscritoAbiertas.delete(r);
      else ui.manuscritoAbiertas.add(r);
      render();
    },
    'ms-plegar-todo': () => {
      ui.manuscritoAbiertas = new Set(['Manuscrito']);
      render();
    },
    'notas-plegar': () => {
      ui.notasAbiertas = !ui.notasAbiertas;
      render();
    },
    callout: (el) => {
      const id = el.dataset.id;
      if (ui.calloutsAbiertos.has(id)) ui.calloutsAbiertos.delete(id);
      else ui.calloutsAbiertos.add(id);
      render();
    },
    'pop-convertir': (el) => {
      const n = Number(el.dataset.pane);
      const abierto = ui.pop && ui.pop.tipo === 'convertir' && ui.pop.pane === n;
      ui.pop = abierto ? null : { tipo: 'convertir', pane: n, carpeta: 'Worldbuilding/Ubicaciones/Edificios' };
      render();
    },
    'convertir-nota': (el) => {
      const n = Number(el.dataset.pane);
      const pane = ui.panes[n];
      const destino = M.notaAFicha(proyecto, pane.ruta, ui.pop.carpeta);
      if (!destino) {
        aviso('Ya hay una ficha con ese nombre en esa carpeta.');
        return;
      }
      ui.pop = null;
      ui.explorador = 'worldbuilding';
      aviso(`${M.nombreDe(destino)} ahora es una ficha en ${M.carpetaDe(destino).replace(/^Worldbuilding\//, '')}: el enlace de Inicio sigue funcionando.`);
      navegar(n, destino);
    },
    'vista-mapas': () => {
      ui.vista = ui.vista === 'mapas' ? 'fichas' : 'mapas';
      ui.pop = null;
      render();
    },
    'abrir-mapa': (el) => {
      ui.vista = 'mapas';
      ui.mapa = el.dataset.mapa;
      ui.mapaAtras = [];
      ui.pop = null;
      render();
    },
    'abrir-mapa-historia': (el) => {
      const h = el.dataset.historia;
      ui.vista = 'mapas';
      ui.mapaHistoria = h;
      ui.mapa = M.mapaDeHistoria(proyecto, idx, h) || ui.mapa;
      ui.mapaAtras = [];
      aviso(`Historia ${h}: su mapa es ${ui.mapa} (el de su mundo).`);
      render();
    },
    'mapa-zona': (el) => {
      const z = C.mapas[ui.mapa].hotspots.find((x) => x.id === el.dataset.zona);
      if (!z) return;
      if (z.opens.map) {
        ui.mapaAtras.push(ui.mapa);
        ui.mapa = z.opens.map;
        const mundo = M.mundoDelMapa(proyecto, idx, ui.mapa);
        aviso(`Portal: «${z.name}» abre ${ui.mapa}${mundo ? `, el mapa de ${M.nombreDe(mundo)}` : ''} (7.6).`);
        render();
      } else {
        aviso(`«${z.name}» abre su dibujo hijo en una ventana flotante, como hoy (§8.4).`);
      }
    },
    'mapa-atras': () => {
      if (ui.mapaAtras.length) ui.mapa = ui.mapaAtras.pop();
      render();
    },
    'mapa-mundo': (el) => {
      if (ui.panes.length === 0) ui.panes = [nuevoPane(el.dataset.ruta)];
      navegar(0, el.dataset.ruta);
    },
    'cerrar-pop': () => {
      ui.pop = null;
      render();
    },
    'pop-campo': (el) => {
      const n = Number(el.dataset.pane);
      const abierto = ui.pop && (ui.pop.tipo === 'campo' || ui.pop.tipo === 'campo-nuevo') && ui.pop.pane === n;
      ui.pop = abierto ? null : { tipo: 'campo', pane: n, query: '' };
      render();
    },
    'pop-vinculo': (el) => {
      const n = Number(el.dataset.pane);
      const abierto = ui.pop && ui.pop.tipo === 'vinculo' && ui.pop.pane === n;
      ui.pop = abierto ? null : { tipo: 'vinculo', pane: n, con: '', nombre: '', nota: '', inversa: '', mutuo: false, varios: true };
      render();
    },
    'pop-pagina': (el) => {
      const n = Number(el.dataset.pane);
      const abierto = ui.pop && ui.pop.tipo === 'pagina-nueva' && ui.pop.pane === n;
      ui.pop = abierto ? null : { tipo: 'pagina-nueva', pane: n, nombre: '' };
      render();
    },
    'crear-pagina': () => crearPagina(),
    'agregar-campo': (el) => {
      const n = Number(el.dataset.pane);
      const pane = ui.panes[n];
      const clave = el.dataset.clave;
      const def = M.campoDe(proyecto, M.categoriaDe(proyecto, pane.ruta), clave);
      if (def.desconocido) {
        aviso(`«${clave}» funciona como hoy: es un campo del catálogo que esta maqueta no dibuja.`);
        return;
      }
      if (def.tipo === 'sistema') {
        // Estado, fuente y ámbito se ponen en su ventana de la cabecera (3.8).
        ui.pop = { tipo: 'estado', pane: n, ancla: clave === 'stories' ? 'ambito' : 'estado' };
        if (clave === 'stories' || clave === 'status') pane.editando = true;
        if (clave === 'source') pane.editando = true;
        render();
        return;
      }
      M.agregarCampo(proyecto, pane.ruta, clave);
      ui.pop = def.tipo === 'relacion' ? { tipo: 'buscar', pane: n, clave, query: '' } : null;
      render();
    },
    'campo-nuevo': (el) => {
      ui.pop = { tipo: 'campo-nuevo', pane: Number(el.dataset.pane), nombre: '', clase: 'relation', destino: '', varios: false, inversa: '', mutuo: false, papel: false, fechas: false };
      render();
    },
    'crear-campo': (el) => {
      const n = Number(el.dataset.pane);
      const pane = ui.panes[n];
      const nombre = ui.pop.nombre.trim();
      if (proyecto.camposPropios[nombre] || C.campos[nombre]) {
        aviso(`Ya hay un campo «${nombre}».`);
        return;
      }
      M.crearCampoPropio(proyecto, nombre, defDeFormulario(ui.pop));
      M.agregarCampo(proyecto, pane.ruta, nombre);
      const def = M.campoDe(proyecto, M.categoriaDe(proyecto, pane.ruta), nombre);
      ui.pop = def.tipo === 'relacion' ? { tipo: 'buscar', pane: n, clave: nombre, query: '' } : null;
      aviso(`Campo «${nombre}» creado: se guarda en .narralith/fields.json.`);
      render();
    },
    'vinculo-elegir': (el) => {
      ui.pop.nombre = el.dataset.nombre;
      render();
    },
    'agregar-vinculo': (el) => {
      const n = Number(el.dataset.pane);
      const pane = ui.panes[n];
      const f = ui.pop;
      const nombre = f.nombre.trim();
      const existe = vinculosDelProyecto().find((v) => sinTildes(v.nombre) === sinTildes(nombre) || sinTildes(v.clave) === sinTildes(nombre));
      let clave = existe ? existe.clave : nombre;
      if (!existe) {
        const def = { kind: 'relation' };
        if (f.varios) def.multiple = true;
        if (f.mutuo) def.symmetric = true;
        else if (f.inversa && f.inversa.trim()) def.inverse = f.inversa.trim();
        M.crearCampoPropio(proyecto, nombre, def);
        clave = nombre;
      }
      M.agregarEntrada(proyecto, pane.ruta, clave, M.nombreDe(f.con), f.nota && f.nota.trim() ? { note: f.nota.trim() } : {});
      const def = M.campoDe(proyecto, M.categoriaDe(proyecto, pane.ruta), clave);
      const cara = M.caraDe(proyecto, def, pane.ruta, f.con);
      const donde = cara ? (cara.inversa ? `«${cara.inversa}» (calculado)` : cara.simetrica ? `su fila «${def.nombre}»` : `«${M.campoDe(proyecto, M.categoriaDe(proyecto, f.con), cara.pareja).nombre}» ⇄`) : '—';
      aviso(`Agregado. ${M.nombreDe(f.con)} lo ve en ${donde}.`);
      ui.pop = null;
      render();
    },
    'arbol-modo': (el) => {
      if (el.dataset.lista) ui.arbolLista.add(el.dataset.ruta);
      else ui.arbolLista.delete(el.dataset.ruta);
      render();
    },
    // Un texto suelto (4.5): se convierte en enlace si la ficha existe; si no, se ofrece crearla.
    convertir: (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      const nombre = el.dataset.nombre;
      if (!rutaDe(nombre)) {
        aviso(`No hay una ficha «${nombre}»: «Crear la ficha» la crea y deja el enlace.`);
        return;
      }
      M.convertirEnEnlace(proyecto, pane.ruta, el.dataset.clave, Number(el.dataset.i), nombre);
      ui.pop = null;
      render();
    },
    'crear-ficha-suelta': (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      const nombre = el.dataset.nombre;
      const clave = el.dataset.clave;
      const def = M.campoDe(proyecto, M.categoriaDe(proyecto, pane.ruta), clave);
      const carpeta = (def.destinoTipos && M.carpetaParaTipos(proyecto, def.destinoTipos)) || Object.keys(proyecto.carpetas).find((d) => proyecto.carpetas[d].family === (def.destino || [])[0]);
      if (!carpeta) {
        aviso('No hay una carpeta para esa ficha.');
        return;
      }
      M.crearFicha(proyecto, `${carpeta}/${nombre}.md`);
      M.convertirEnEnlace(proyecto, pane.ruta, clave, Number(el.dataset.i), nombre);
      aviso(`Ficha creada en ${carpeta.replace(/^Worldbuilding\//, '')}/${nombre}.md y el texto pasó a enlace.`);
      ui.pop = null;
      render();
    },
    'abrir-ruta-o-aviso': (el) => {
      const r = el.dataset.ruta;
      if (proyecto.fichas[r]) navegar(ui.foco, r);
      else if (proyecto.paginas[r]) navegar(ui.foco, `${M.carpetaDe(r)}.md`, M.nombreDe(r));
      else if (M.textoDe(proyecto, r)) abrirTexto(ui.foco, r);
      else aviso('Ese archivo no es parte de esta maqueta.');
    },
    atras: (el) => {
      const pane = ui.panes[paneDe(el)];
      if (!pane || pane.atras.length === 0) return;
      pane.adelante.push(lugarDe(pane));
      irALugar(pane, pane.atras.pop());
      ui.pop = null;
      render();
    },
    adelante: (el) => {
      const pane = ui.panes[paneDe(el)];
      if (!pane || pane.adelante.length === 0) return;
      pane.atras.push(lugarDe(pane));
      irALugar(pane, pane.adelante.pop());
      ui.pop = null;
      render();
    },
    // ── 4c.20: carpetas, planilla, diagrama, ámbito y alertas ──
    'abrir-carpeta': (el) => {
      const carpeta = el.dataset.ruta;
      const n = ui.vista === 'alertas' ? 0 : paneDe(el);
      ui.vista = 'fichas';
      if (ui.panes.length === 0) ui.panes = [nuevaCarpeta(carpeta)];
      else moverA(ui.panes[n], `carpeta:${carpeta}`);
      ui.foco = Math.min(n, ui.panes.length - 1);
      ui.abiertas.add(carpeta);
      ui.pop = null;
      render();
    },
    modo: (el) => {
      vistaDe(el.dataset.carpeta).modo = el.dataset.valor;
      // La planilla y el diagrama de un sistema miran también las subcategorías (las piezas van en subcarpetas).
      if (el.dataset.valor === 'diagrama' || el.dataset.valor === 'planilla') vistaDe(el.dataset.carpeta).subcarpetas = true;
      ui.pop = null;
      render();
    },
    arreglo: (el) => {
      vistaDe(el.dataset.carpeta).arreglo = el.dataset.valor;
      render();
    },
    ordenar: (el) => {
      const v = vistaDe(el.dataset.carpeta);
      const col = el.dataset.col;
      const actual = v.orden || { col: 'nombre', desc: false };
      v.orden = actual.col === col ? { col, desc: !actual.desc } : { col, desc: false };
      render();
    },
    'pop-columna': (el) => {
      const n = Number(el.dataset.pane);
      const abierto = ui.pop && ui.pop.tipo === 'columna' && ui.pop.pane === n;
      ui.pop = abierto ? null : { tipo: 'columna', pane: n };
      render();
    },
    columna: (el) => {
      const v = vistaDe(el.dataset.carpeta);
      const cols = [...columnasDe(v, M.fichasDeCarpeta(proyecto, el.dataset.carpeta, v.subcarpetas))];
      const col = el.dataset.col;
      v.columnas = cols.includes(col) ? cols.filter((c) => c !== col) : [...cols, col];
      if (v.orden && !v.columnas.includes(v.orden.col)) v.orden = null;
      render();
    },
    'pop-historia': () => {
      ui.pop = ui.pop && ui.pop.tipo === 'historia' ? null : { tipo: 'historia' };
      render();
    },
    'poner-historia': (el) => {
      ui.historia = el.dataset.valor || null;
      ui.pop = null;
      render();
    },
    'ver-diagrama': (el) => {
      const n = Number(el.dataset.pane);
      abrirVecinos(n, ui.panes[n].ruta);
    },
    'ver-diagrama-de': (el) => {
      const n = Number(el.dataset.pane);
      ui.pop = null;
      moverA(ui.panes[n], `vecinos:${el.dataset.ruta}`);
      render();
    },
    saltos: (el) => {
      const pane = ui.panes[paneDe(el)];
      pane.saltos = Number(el.dataset.valor);
      ui.pop = null;
      render();
    },
    'pop-vinculos': (el) => {
      const key = el.dataset.key;
      ui.pop = ui.pop && ui.pop.tipo === 'vinculos' && ui.pop.key === key ? null : { tipo: 'vinculos', key };
      render();
    },
    'diag-clave': (el) => {
      const key = el.dataset.key;
      const d = ultimoDiagrama[key];
      const hay = M.vinculosDelGrafo(proyecto, idx, d.rutas, d.opciones).map((x) => x.clave);
      const actual = clavesDeDiagrama(key, d.rutas, d.opciones) || hay;
      const k = el.dataset.clave;
      const nuevas = actual.includes(k) ? actual.filter((x) => x !== k) : [...actual, k];
      ui.diagClaves[key] = hay.every((x) => nuevas.includes(x)) ? null : nuevas;
      render();
    },
    'diag-todos': (el) => {
      ui.diagClaves[el.dataset.key] = null;
      render();
    },
    'diag-causas': (el) => {
      ui.diagClaves[el.dataset.key] = [...M.CAUSAS_Y_EFECTOS];
      render();
    },
    'diag-ordenar': (el) => {
      delete ui.diagPos[el.dataset.key];
      render();
    },
    'vista-fichas': () => {
      ui.vista = 'fichas';
      ui.explorador = 'worldbuilding';
      ui.pop = null;
      render();
    },
    'vista-alertas': () => {
      ui.vista = ui.vista === 'alertas' ? 'fichas' : 'alertas';
      ui.pop = null;
      render();
    },
    'alertas-filtro': (el) => {
      ui.alertasFiltro = el.dataset.valor;
      render();
    },
    'alerta-ir': (el) => irDesdeAlerta(el.dataset.ruta),
    'alerta-intencional': (el) => {
      const id = el.dataset.id;
      if (ui.intencionales.has(id)) ui.intencionales.delete(id);
      else {
        ui.intencionales.add(id);
        aviso('Marcada como intencional: sale del contador y se guarda en .narralith/review.json.');
      }
      render();
    },
    'alerta-elegir': (el) => {
      ui.alertaAbierta = ui.alertaAbierta === el.dataset.id ? null : el.dataset.id;
      render();
    },
    'alerta-elegir-cual': (el) => {
      M.convertirEnEnlace(proyecto, el.dataset.ruta, el.dataset.clave, Number(el.dataset.i), el.dataset.nombre);
      ui.alertaAbierta = null;
      aviso(`El enlace quedó [[${el.dataset.nombre}]]: ya no es ambiguo.`);
      render();
    },
    'alerta-crear': (el) => {
      const ruta = el.dataset.ruta;
      const def = M.campoDe(proyecto, M.categoriaDe(proyecto, ruta), el.dataset.clave);
      const carpeta = carpetaPara(def);
      if (!carpeta) {
        aviso('No hay una carpeta para esa ficha.');
        return;
      }
      M.crearFicha(proyecto, `${carpeta}/${el.dataset.nombre}.md`);
      aviso(`Ficha creada en ${carpeta.replace(/^Worldbuilding\//, '')}/${el.dataset.nombre}.md: el enlace ya no está roto.`);
      render();
    },
    'alerta-convertir': (el) => {
      const ruta = el.dataset.ruta;
      const nombre = el.dataset.nombre;
      if (!rutaDe(nombre)) {
        const def = M.campoDe(proyecto, M.categoriaDe(proyecto, ruta), el.dataset.clave);
        const carpeta = carpetaPara(def);
        if (!carpeta) {
          aviso('No hay una carpeta para esa ficha.');
          return;
        }
        M.crearFicha(proyecto, `${carpeta}/${nombre}.md`);
        aviso(`Ficha creada en ${carpeta.replace(/^Worldbuilding\//, '')}/${nombre}.md y el texto pasó a enlace.`);
      }
      M.convertirEnEnlace(proyecto, ruta, el.dataset.clave, Number(el.dataset.i), nombre);
      render();
    },
    'alerta-buscar': (el) => {
      irDesdeAlerta(el.dataset.ruta);
      ui.pop = { tipo: 'buscar', pane: 0, clave: el.dataset.clave, query: '' };
      render();
    },
    'alerta-corregir': (el) => {
      irDesdeAlerta(el.dataset.ruta);
      ui.pop = { tipo: 'chip', pane: 0, clave: el.dataset.clave, i: Number(el.dataset.i), origen: null, origenClave: null };
      render();
    },
    editar: (el) => {
      const pane = ui.panes[paneDe(el)];
      pane.editando = !pane.editando;
      if (!ui.altId && !ui.panes.some((p) => p.editando)) ui.alternativa = false;
      ui.pop = null;
      render();
    },
    dividir: () => {
      const p = ui.panes[ui.foco];
      const otro = nuevoPane(p.ruta);
      irALugar(otro, lugarDe(p));
      otro.saltos = p.saltos;
      ui.panes.push(otro);
      ui.foco = ui.panes.length - 1;
      render();
    },
    'cerrar-pane': (el) => {
      ui.panes.splice(paneDe(el), 1);
      ui.foco = 0;
      ui.pop = null;
      render();
    },
    carpeta: (el) => {
      const r = el.dataset.ruta;
      if (ui.abiertas.has(r)) ui.abiertas.delete(r);
      else ui.abiertas.add(r);
      render();
    },
    'plegar-todo': () => {
      ui.abiertas = new Set(['Worldbuilding']);
      render();
    },
    plegar: (el) => {
      const id = el.dataset.id;
      if (ui.plegados.has(id)) ui.plegados.delete(id);
      else ui.plegados.add(id);
      render();
    },
    expandir: (el) => {
      const k = el.dataset.claveUi;
      if (ui.expandidas.has(k)) ui.expandidas.delete(k);
      else ui.expandidas.add(k);
      render();
    },
    'pop-chip': (el) => {
      const nuevo = {
        tipo: 'chip',
        pane: Number(el.dataset.pane),
        clave: el.dataset.clave,
        i: el.dataset.i === '' ? null : Number(el.dataset.i),
        origen: el.dataset.origen || null,
        origenClave: el.dataset.origenClave || null,
      };
      const igual = ui.pop && ui.pop.tipo === 'chip' && JSON.stringify(ui.pop) === JSON.stringify(nuevo);
      ui.pop = igual ? null : nuevo;
      render();
    },
    'pop-buscar': (el) => {
      const nuevo = { tipo: 'buscar', pane: Number(el.dataset.pane), clave: el.dataset.clave, query: '', alla: el.dataset.alla === '1' };
      const igual = ui.pop && ui.pop.tipo === 'buscar' && ui.pop.pane === nuevo.pane && ui.pop.clave === nuevo.clave;
      ui.pop = igual ? null : nuevo;
      render();
    },
    'pop-estado': (el) => {
      const n = paneDe(el);
      const igual = ui.pop && ui.pop.tipo === 'estado' && ui.pop.pane === n && ui.pop.ancla === el.dataset.ancla;
      ui.pop = igual ? null : { tipo: 'estado', pane: n, ancla: el.dataset.ancla };
      render();
    },
    solo: (el) => {
      ui.pop.solo = ui.pop.solo === el.dataset.cat ? null : el.dataset.cat;
      render();
    },
    quitar: (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      M.quitarEntrada(proyecto, pane.ruta, el.dataset.clave, Number(el.dataset.i));
      ui.pop = null;
      render();
    },
    'quitar-alla': (el) => {
      M.quitarEntrada(proyecto, el.dataset.ruta, el.dataset.clave, Number(el.dataset.i));
      aviso(`Quitado en ${M.nombreDe(el.dataset.ruta)} (alternativa 9.2).`);
      render();
    },
    'quitar-texto': (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      const cab = proyecto.fichas[pane.ruta].cab;
      const lista = Array.isArray(cab[el.dataset.clave]) ? cab[el.dataset.clave] : [cab[el.dataset.clave]];
      lista.splice(Number(el.dataset.i), 1);
      cab[el.dataset.clave] = lista;
      render();
    },
    'quitar-campo': (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      M.quitarCampo(proyecto, pane.ruta, el.dataset.clave);
      aviso('Campo quitado: sus vínculos desaparecen también de la otra cara (2.9).');
      render();
    },
    elegir: (el) => {
      if (el.dataset.allaRuta) {
        M.agregarEntrada(proyecto, el.dataset.allaRuta, el.dataset.allaClave, M.nombreDe(ui.panes[Number(el.dataset.pane)].ruta));
        aviso(`Escrito en ${M.nombreDe(el.dataset.allaRuta)} (alternativa 9.2).`);
      } else {
        const pane = ui.panes[Number(el.dataset.pane)];
        M.agregarEntrada(proyecto, pane.ruta, el.dataset.clave, el.dataset.nombre);
      }
      ui.pop = null;
      render();
    },
    'escribir-aqui': (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      M.agregarEntrada(proyecto, pane.ruta, el.dataset.clave, el.dataset.nombre);
      ui.pop = null;
      render();
    },
    'poner-estado': (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      M.ponerSistema(proyecto, pane.ruta, 'status', el.dataset.valor);
      render();
    },
    'ambito-universo': (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      M.ponerSistema(proyecto, pane.ruta, 'stories', []);
      render();
    },
    'ambito-historia': (el) => {
      const pane = ui.panes[Number(el.dataset.pane)];
      const actual = proyecto.fichas[pane.ruta].cab.stories;
      const lista = Array.isArray(actual) ? [...actual] : [];
      const h = el.dataset.valor;
      const nueva = lista.includes(h) ? lista.filter((x) => x !== h) : [...lista, h].sort();
      M.ponerSistema(proyecto, pane.ruta, 'stories', nueva);
      render();
    },
    tema: () => {
      ui.tema = ui.tema === 'dark' ? 'light' : 'dark';
      guardarTema();
      render();
    },
    fases: () => {
      ui.fases = !ui.fases;
      render();
    },
    alternativa: () => {
      ponerAlternativa(!ui.alternativa);
      render();
    },
    cambios: () => {
      ui.cambios = !ui.cambios;
      render();
    },
    archivo: () => {
      ui.archivo = !ui.archivo;
      render();
    },
    'vista-timeline': () => {
      // Fuera de las pantallas de la timeline, el botón lleva a la primera.
      if (!ui.sinSumas) {
        location.hash = 'tl-metro';
        return;
      }
      ui.vista = 'timeline';
      ui.pop = null;
      render();
    },
    reiniciar: () => {
      ui.base = null;
      ui.sinSumas = null;
      ui.alternativa = false;
      proyecto = M.crearProyecto();
      aviso('El ejemplo volvió a como estaba.');
      mostrar(location.hash.slice(1) || 'indice');
    },
    'ir-indice': () => {
      if (location.hash === '#indice') mostrar('indice');
      else location.hash = 'indice';
    },
    aviso: (el) => aviso(el.dataset.texto),
  };

  // Mover una caja del Diagrama (3.7): se recuerda por carpeta (local/ui.json). Un clic sin mover abre su vista previa.
  let arrastre = null;
  let cuadro = null;
  let clicIgnoradoHasta = 0;
  document.addEventListener('pointerdown', (ev) => {
    const g = ev.target.closest('.dnode');
    if (!g || ev.button !== 0) return;
    const m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(g.getAttribute('transform'));
    arrastre = { key: g.dataset.dragKey, ruta: g.dataset.dragRuta, n: Number(g.dataset.paneN), x0: ev.clientX, y0: ev.clientY, px: Number(m[1]), py: Number(m[2]), movida: false };
    ev.preventDefault();
  });
  document.addEventListener('pointermove', (ev) => {
    if (!arrastre) return;
    const dx = ev.clientX - arrastre.x0;
    const dy = ev.clientY - arrastre.y0;
    if (!arrastre.movida && Math.hypot(dx, dy) < 4) return;
    arrastre.movida = true;
    ui.pop = null;
    ui.diagPos[arrastre.key] = { ...(ui.diagPos[arrastre.key] || {}), [arrastre.ruta]: { x: Math.max(0, Math.round(arrastre.px + dx)), y: Math.max(0, Math.round(arrastre.py + dy)) } };
    if (!cuadro) {
      cuadro = requestAnimationFrame(() => {
        cuadro = null;
        render();
      });
    }
  });
  document.addEventListener('pointerup', () => {
    if (!arrastre) return;
    const a = arrastre;
    arrastre = null;
    clicIgnoradoHasta = performance.now() + 300;
    if (!a.movida) ui.pop = { tipo: 'previa', key: a.key, ruta: a.ruta, pane: a.n };
    render();
  });

  document.addEventListener('click', (ev) => {
    // El clic que sigue a soltar una caja (ya atendido en pointerup) no cierra la vista previa recién abierta.
    if (performance.now() < clicIgnoradoHasta && ev.target.closest('.diagram-wrap')) return;
    const el = ev.target.closest('[data-act]');
    if (!el) {
      if (ui.pop && !ev.target.closest('[data-pop]')) {
        ui.pop = null;
        render();
      }
      return;
    }
    if (el.disabled) return;
    // Las de la timeline («tl-…») las trae timeline.js.
    const accion = acciones[el.dataset.act] || (el.dataset.act.startsWith('tl-') ? TLV().acciones[el.dataset.act] : null);
    if (accion) {
      ev.preventDefault();
      accion(el);
    }
  });

  // Un dato del vínculo (3.3), un valor de campo o la fuente: se escriben al confirmar (change).
  document.addEventListener('change', (ev) => {
    const el = ev.target;
    // 4c.20: Herramientas (vista de la carpeta, explorador) y el panel Alertas.
    if (el.dataset.ui) {
      const que = el.dataset.ui;
      if (que.startsWith('tl-')) {
        TLV().cambio(el);
        return;
      }
      if (que === 'ocultar-descartadas') ui.ocultarDescartadas = el.checked;
      else if (que === 'intencionales') ui.mostrarIntencionales = el.checked;
      // 4c.21
      else if (que === 'pend-archivo') {
        ui.pendArchivo = el.value;
        if (el.value) ui.pendUltimo = el.value;
      } else if (que === 'pend-ficha') ui.pendFicha = el.value;
      else if (que === 'convertir-carpeta' && ui.pop) ui.pop.carpeta = el.value;
      else if (que === 'mapa') {
        ui.mapa = el.value;
        ui.mapaAtras = [];
      } else if (que === 'mapa-historia') {
        ui.mapaHistoria = el.value;
        const m = M.mapaDeHistoria(proyecto, idx, el.value);
        if (m) {
          ui.mapa = m;
          ui.mapaAtras = [];
          aviso(`Historia ${el.value}: su mapa es ${m} (el de su mundo, 7.6).`);
        }
      }
      else if (que === 'subcarpetas') vistaDe(el.dataset.carpeta).subcarpetas = el.checked;
      else vistaDe(el.dataset.carpeta)[que] = el.value;
      render();
      return;
    }
    // Los formularios de «+ Vínculo» y «Crear nuevo campo»: las listas y casillas aquí; el texto, al teclear (input).
    if (el.dataset.form && ui.pop && (el.type === 'checkbox' || el.tagName === 'SELECT')) {
      ui.pop[el.dataset.form] = el.type === 'checkbox' ? el.checked : el.value;
      render();
      return;
    }
    if (el.dataset.form) return;
    if (el.dataset.dato) {
      const pane = ui.panes[Number(el.dataset.pane)];
      let valor = el.value.trim();
      if ((el.dataset.dato === 'from' || el.dataset.dato === 'to') && el.tagName === 'INPUT' && valor && !/^\d+\.\d+\.-?\d+$/.test(valor)) {
        aviso('Una fecha se escribe día.mes.año (la app la elegiría con la ventana «Insertar fecha»).');
        return;
      }
      M.ponerDato(proyecto, pane.ruta, el.dataset.clave, Number(el.dataset.i), el.dataset.dato, valor);
      render();
      return;
    }
    if (el.dataset.cambio === 'valor') {
      const pane = ui.panes[Number(el.dataset.pane)];
      proyecto.fichas[pane.ruta].cab[el.dataset.clave] = el.value;
      render();
      return;
    }
    if (el.dataset.cambio === 'fuente') {
      const pane = ui.panes[Number(el.dataset.pane)];
      M.ponerSistema(proyecto, pane.ruta, 'source', el.value.trim());
      render();
    }
  });

  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.dataset.input === 'buscar' && ui.pop) {
      ui.pop.query = el.value;
      render();
    }
    if (el.dataset.input === 'pagina-nombre' && ui.pop) {
      ui.pop.nombre = el.value;
      render();
    }
    if (el.dataset.form && ui.pop && el.type !== 'checkbox' && el.tagName !== 'SELECT') {
      ui.pop[el.dataset.form] = el.value;
      render();
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && ui.pop) {
      ui.pop = null;
      render();
      return;
    }
    const el = ev.target;
    if (ev.key === 'Enter' && el.dataset && el.dataset.enter === 'agregar-texto' && el.value.trim()) {
      const pane = ui.panes[Number(el.dataset.pane)];
      const cab = proyecto.fichas[pane.ruta].cab;
      const actual = cab[el.dataset.clave];
      cab[el.dataset.clave] = [...(Array.isArray(actual) ? actual : actual ? [actual] : []), el.value.trim()];
      render();
    }
    if (ev.key === 'Enter' && el.dataset && el.dataset.enter === 'crear-pagina') {
      crearPagina();
      return;
    }
    if (ev.key === 'Enter' && el.dataset && el.dataset.input === 'buscar') {
      const primero = document.querySelector('[data-pop] [data-act="elegir"]:not([disabled])');
      if (primero) primero.click();
    }
  });

  // Clic derecho en una nota del explorador: «Convertir en ficha…» (7.1).
  document.addEventListener('contextmenu', (ev) => {
    const fila = ev.target.closest('[data-nota]');
    if (!fila) return;
    ev.preventDefault();
    const ruta = fila.dataset.nota;
    const n = ui.vista === 'fichas' ? ui.foco : 0;
    ui.vista = 'fichas';
    if (ui.panes.length === 0) ui.panes = [nuevoTexto(ruta)];
    else moverA(ui.panes[n], `texto:${ruta}`);
    ui.foco = Math.min(n, ui.panes.length - 1);
    ui.pop = { tipo: 'convertir', pane: ui.foco, carpeta: 'Worldbuilding/Ubicaciones/Edificios' };
    render();
  });

  window.addEventListener('hashchange', () => mostrar(location.hash.slice(1)));
  mostrar(location.hash.slice(1) || 'indice');
})();
