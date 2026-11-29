// Maqueta del códice (tareas 4c.18 a 4c.21, docs/BRIEF-CODICE.md): el pedazo del catálogo que usa la maqueta y el
// proyecto de ejemplo. Desechable: fuera de la app y de las reglas de lint. Los nombres son genéricos y los mismos en
// las cuatro partes de la maqueta (docs/etapas/etapa-4c.md › «Códice»).
//
// Las fichas se guardan como su cabecera (el YAML, como objeto en el mismo orden) y su cuerpo. Todo lo demás (la otra
// cara, las cadenas, los conteos, las alertas) lo calcula modelo.js, como lo haría el índice.

(function () {
  'use strict';

  const L = (nombre) => `[[${nombre}]]`;

  // Tipos de grupo de linaje: el destino de *Familia* y lo que decide a qué fila llega *Miembros* (BRIEF-CODICE 2.4, regla 4).
  const LINAJE = ['family', 'lineage', 'dynasty', 'clan'];

  // ── Catálogo ─────────────────────────────────────────────────────────────────────────────────────────────────────

  const categorias = {
    characters: { nombre: 'Personajes', icono: 'user' },
    locations: { nombre: 'Ubicaciones', icono: 'map-pin' },
    events: { nombre: 'Eventos', icono: 'calendar-clock' },
    factions: { nombre: 'Facciones', icono: 'flag' },
    'character-groups': { nombre: 'Grupos de personajes', icono: 'users' },
    'living-beings': { nombre: 'Seres vivos', icono: 'paw-print' },
    society: { nombre: 'Sociedad y cultura', icono: 'drama' },
    religion: { nombre: 'Religión y creencias', icono: 'church' },
    history: { nombre: 'Historia y lore', icono: 'scroll-text' },
    politics: { nombre: 'Política y leyes', icono: 'scale' },
    economy: { nombre: 'Economía', icono: 'coins' },
    languages: { nombre: 'Idiomas y escritura', icono: 'languages' },
    powers: { nombre: 'Sistemas de poder', icono: 'wand-sparkles' },
    nature: { nombre: 'Naturaleza', icono: 'mountain' },
    objects: { nombre: 'Objetos y artefactos', icono: 'package' },
  };

  // id: [nombre, categoría, tipo padre]. Solo los tipos que usa el ejemplo (el árbol completo está en el anexo D).
  const tipos = {
    character: ['Personaje', 'characters', null],
    protagonist: ['Protagonista', 'characters', 'character'],
    secondary: ['Secundario', 'characters', 'character'],

    'character-group': ['Grupo de personajes', 'character-groups', null],
    family: ['Familia', 'character-groups', 'character-group'],
    lineage: ['Linaje', 'character-groups', 'character-group'],
    dynasty: ['Dinastía', 'character-groups', 'character-group'],
    clan: ['Clan', 'character-groups', 'character-group'],
    band: ['Banda', 'character-groups', 'character-group'],

    faction: ['Facción', 'factions', null],
    army: ['Ejército', 'factions', 'faction'],
    division: ['División', 'factions', 'army'],
    unit: ['Unidad', 'factions', 'division'],
    guild: ['Gremio', 'factions', 'faction'],

    location: ['Ubicación', 'locations', null],
    planet: ['Planeta', 'locations', 'location'],
    country: ['País', 'locations', 'planet'],
    region: ['Región', 'locations', 'country'],
    city: ['Ciudad', 'locations', 'region'],
    village: ['Aldea', 'locations', 'region'],
    building: ['Edificio', 'locations', 'city'],
    dwelling: ['Vivienda', 'locations', 'building'],

    event: ['Suceso', 'events', null],
    conflict: ['Conflicto', 'events', 'event'],
    war: ['Guerra', 'events', 'conflict'],
    campaign: ['Campaña', 'events', 'war'],
    battle: ['Batalla', 'events', 'campaign'],

    object: ['Objeto', 'objects', null],
    weapon: ['Arma', 'objects', 'object'],
    blade: ['Arma blanca', 'objects', 'weapon'],
    letter: ['Carta', 'objects', 'object'],

    tale: ['Relato', 'history', null],
    chronicle: ['Crónica', 'history', 'tale'],
    era: ['Era', 'history', 'tale'],

    'political-system': ['Sistema político', 'politics', null],
    title: ['Título', 'politics', 'political-system'],

    culture: ['Cultura', 'society', null],
    religion: ['Religión', 'religion', null],
    language: ['Idioma', 'languages', null],
    'economic-system': ['Sistema económico', 'economy', null],
    trade: ['Oficio', 'economy', 'economic-system'],
    species: ['Especie', 'living-beings', null],
    animal: ['Animal', 'living-beings', 'species'],
    plant: ['Planta', 'living-beings', 'species'],

    'natural-element': ['Elemento natural', 'nature', null],
    biome: ['Bioma', 'nature', 'natural-element'],

    // Sistemas de poder: el tipo base y las piezas para sistemas de causas (BRIEF-CODICE 6.J, 🆕). Los ids de las piezas
    // los propone la maqueta.
    'power-system': ['Sistema de poder', 'powers', null],
    'power-source': ['Fuente de poder', 'powers', 'power-system'],
    'power-vessel': ['Recipiente', 'powers', 'power-system'],
    'power-process': ['Proceso', 'powers', 'power-system'],
    'power-phase': ['Fase', 'powers', 'power-system'],
  };

  // Tipos nuevos (parte 6): la marca que muestra el interruptor «Cambios».
  const tiposNuevos = {
    'power-source': 'J',
    'power-vessel': 'J',
    'power-process': 'J',
    'power-phase': 'J',
  };

  // Campos por clave; `categoría:clave` cuando la misma clave significa otra cosa en otra categoría (BRIEF-CODICE 2.4,
  // regla 8). Tipos de valor: textos (varios textos), opcion, fecha, texto, largo, relacion (ubicacion = relación con
  // destino Ubicaciones).
  //
  // `destinoTipos` es exacto; `conSubtipos` acepta también sus tipos hijos (el anexo D dice «y sus tipos»).
  // Una relación dice cómo se ve desde la ficha apuntada (`cara`, 2.4):
  //   { inversa: 'Residentes' }         ← cara calculada, en «De otras fichas»
  //   { pareja: 'members' }             ⇄ la fila de ese campo en la otra ficha
  //   { simetrica: true }               ↔ la misma fila en la otra ficha
  // o una lista de casos con `si` (tipos de la ficha de origen o categorías de la apuntada), el primero que calce.
  // `nuevo` marca lo que agrega la parte 6 (A, B, C: 🆕 o 🔁) y `fase` la fase de la parte 8 en que llegaría.
  const campos = {
    status: { nombre: 'Estado', tipo: 'sistema' },
    source: { nombre: 'Fuente', tipo: 'sistema' },
    stories: { nombre: 'Ámbito', tipo: 'sistema' },
    // 2.11: una relación para toda ficha; la base la ve en «Variantes». No arma la cadena de la cabecera (no es «estar
    // dentro de»): la cabecera dice «variante de».
    'variant-of': { nombre: 'Variante de', tipo: 'relacion', unoALaVez: true, variante: true, cara: { inversa: 'Variantes' }, nuevo: 'K', fase: 3 },
    id: { nombre: 'Id', tipo: 'sistema' },

    aliases: { nombre: 'Alias', tipo: 'textos' },
    summary: { nombre: 'Resumen', tipo: 'largo' },
    function: { nombre: 'Función', tipo: 'texto' },

    'characters:role': {
      nombre: 'Rol',
      tipo: 'opcion',
      opciones: {
        protagonist: 'Protagonista',
        antagonist: 'Antagonista',
        secondary: 'Secundario',
        incidental: 'Incidental',
        narrator: 'Narrador',
        historical: 'Histórico',
        mentioned: 'Mencionado',
      },
    },
    'characters:birth': { nombre: 'Nacimiento', tipo: 'fecha' },
    'characters:death': { nombre: 'Muerte', tipo: 'fecha', nuevo: 'A.1', fase: 5 },
    'characters:lives-in': {
      nombre: 'Vive en',
      tipo: 'relacion',
      ubicacion: true,
      destino: ['locations'],
      unoALaVez: true,
      datos: ['from', 'to'],
      cara: { inversa: 'Residentes' },
    },
    'characters:lineage': {
      nombre: 'Familia',
      antes: 'Linaje',
      tipo: 'relacion',
      destino: ['character-groups'],
      destinoTipos: LINAJE,
      varios: true,
      datos: ['role', 'from', 'to'],
      cara: { pareja: 'members' },
      nuevo: 'B.6',
    },
    'characters:affiliations': {
      nombre: 'Afiliaciones',
      tipo: 'relacion',
      destino: ['factions', 'character-groups'],
      varios: true,
      datos: ['role', 'from', 'to'],
      cara: { pareja: 'members' },
    },
    'characters:relatives': {
      nombre: 'Parientes',
      antes: 'Familia',
      tipo: 'relacion',
      destino: ['characters'],
      varios: true,
      datos: ['kin'],
      cara: { simetrica: true },
      nuevo: 'B.7',
    },
    'characters:partner': {
      nombre: 'Pareja',
      tipo: 'relacion',
      destino: ['characters'],
      unoALaVez: true,
      datos: ['from', 'to'],
      cara: { simetrica: true },
    },
    'characters:allies': {
      nombre: 'Aliados',
      tipo: 'relacion',
      destino: ['characters'],
      varios: true,
      datos: ['from', 'to'],
      cara: { simetrica: true },
    },
    'characters:rivals': {
      nombre: 'Rivales',
      tipo: 'relacion',
      destino: ['characters'],
      varios: true,
      datos: ['from', 'to'],
      cara: { simetrica: true },
    },
    'characters:religions': {
      nombre: 'Religiones',
      tipo: 'relacion',
      destino: ['religion'],
      varios: true,
      cara: { pareja: 'followers' },
      nuevo: 'A.2',
      fase: 5,
    },
    'characters:cultures': {
      nombre: 'Culturas',
      tipo: 'relacion',
      destino: ['society'],
      destinoTipos: ['culture'],
      varios: true,
      cara: { inversa: 'Personajes' },
      nuevo: 'A.3',
      fase: 5,
    },
    'characters:occupation': {
      nombre: 'Ocupación',
      tipo: 'relacion',
      destino: ['economy'],
      destinoTipos: ['trade'],
      varios: true,
      datos: ['from', 'to'],
      cara: { inversa: 'Quiénes lo ejercen' },
      nuevo: 'B.5',
      fase: 5,
    },

    'character-groups:members': {
      nombre: 'Miembros',
      tipo: 'relacion',
      destino: ['characters'],
      varios: true,
      datos: ['role', 'from', 'to'],
      cara: [{ si: { origenTipos: LINAJE }, pareja: 'lineage' }, { pareja: 'affiliations' }],
    },
    'character-groups:leader': {
      nombre: 'Líder',
      tipo: 'relacion',
      destino: ['characters'],
      unoALaVez: true,
      datos: ['from', 'to'],
      cara: { inversa: 'Lidera' },
    },
    'character-groups:founder': {
      nombre: 'Fundador',
      tipo: 'relacion',
      destino: ['characters'],
      cara: { inversa: 'Fundó' },
    },
    'character-groups:heirlooms': {
      nombre: 'Reliquias',
      tipo: 'relacion',
      destino: ['objects'],
      varios: true,
      cara: { pareja: 'owner' },
    },

    'factions:leader': {
      nombre: 'Líder',
      tipo: 'relacion',
      destino: ['characters'],
      unoALaVez: true,
      datos: ['from', 'to'],
      cara: { inversa: 'Lidera' },
    },
    'factions:members': {
      nombre: 'Miembros',
      tipo: 'relacion',
      destino: ['characters'],
      varios: true,
      datos: ['rank', 'from', 'to'],
      cara: { pareja: 'affiliations' },
      nuevo: 'A.4',
      fase: 5,
    },
    'factions:parent-org': {
      nombre: 'Pertenece a',
      tipo: 'relacion',
      destino: ['factions'],
      jerarquia: true,
      cara: { inversa: 'Ramas' },
    },

    'locations:within': {
      nombre: 'Dentro de',
      tipo: 'relacion',
      ubicacion: true,
      destino: ['locations'],
      varios: true,
      jerarquia: true,
      cara: { inversa: 'Contiene' },
    },
    'locations:capital': {
      nombre: 'Capital',
      tipo: 'relacion',
      ubicacion: true,
      destino: ['locations'],
      destinoTipos: ['city', 'village'],
      unoALaVez: true,
      datos: ['from', 'to'],
      cara: { inversa: 'Capital de' },
      nuevo: 'G',
      fase: 4,
    },
    'locations:owner': {
      nombre: 'Dueño',
      tipo: 'relacion',
      destino: ['characters', 'character-groups', 'factions'],
      unoALaVez: true,
      datos: ['from', 'to'],
      cara: [{ si: { destinoCategorias: ['character-groups', 'factions'] }, pareja: 'heirlooms' }, { inversa: 'Posesiones' }],
    },

    'events:participants': {
      nombre: 'Participantes',
      tipo: 'relacion',
      destino: ['characters', 'character-groups', 'factions'],
      varios: true,
      datos: ['role'],
      cara: { inversa: 'Participa en' },
    },
    'events:part-of': {
      nombre: 'Parte de',
      tipo: 'relacion',
      destino: ['events'],
      jerarquia: true,
      cara: { inversa: 'Incluye' },
    },

    'objects:owner': {
      nombre: 'Dueño',
      tipo: 'relacion',
      destino: ['characters', 'character-groups', 'factions'],
      unoALaVez: true,
      datos: ['from', 'to'],
      cara: [{ si: { destinoCategorias: ['character-groups', 'factions'] }, pareja: 'heirlooms' }, { inversa: 'Posesiones' }],
    },
    'objects:author': {
      nombre: 'Autor',
      tipo: 'relacion',
      destino: ['characters', 'character-groups', 'factions'],
      varios: true,
      datos: ['role'],
      cara: { inversa: 'Obras' },
    },
    'objects:addressee': {
      nombre: 'Destinatario',
      tipo: 'relacion',
      destino: ['characters', 'character-groups', 'factions'],
      varios: true,
      cara: { inversa: 'Le escribieron' },
    },

    'history:author': {
      nombre: 'Autor',
      tipo: 'relacion',
      destino: ['characters', 'character-groups', 'factions'],
      varios: true,
      datos: ['role'],
      cara: { inversa: 'Obras' },
    },
    'history:veracity': {
      nombre: 'Veracidad',
      tipo: 'opcion',
      opciones: { true: 'Verdadero', false: 'Falso', partial: 'En parte', unknown: 'Desconocido' },
    },

    'politics:holder': {
      nombre: 'Titular',
      tipo: 'relacion',
      destino: ['characters'],
      unoALaVez: true,
      datos: ['from', 'to'],
      cara: { inversa: 'Cargos' },
    },

    'society:region': {
      nombre: 'Región',
      tipo: 'relacion',
      ubicacion: true,
      destino: ['locations'],
      varios: true,
      cara: { pareja: 'inhabitants' },
      nuevo: 'B.8',
      fase: 5,
    },
    'religion:followers': {
      nombre: 'Fieles',
      tipo: 'relacion',
      destino: ['characters', 'society'],
      varios: true,
      cara: [{ si: { destinoCategorias: ['characters', 'society'] }, pareja: 'religions' }, { inversa: 'Cree en' }],
      nuevo: 'D',
    },

    // ── Parte 6 (4c.19): un ejemplo de cada cambio ──
    // 2.4 regla 8: la misma clave significa otra cosa según la categoría.
    'characters:languages': {
      nombre: 'Idiomas',
      tipo: 'relacion',
      destino: ['languages'],
      destinoTipos: ['language'],
      varios: true,
      cara: { inversa: 'Hablantes (personajes)' },
      cambio: 'de un personaje: «habla» · 2.4 regla 8',
    },
    'locations:languages': {
      nombre: 'Idiomas',
      tipo: 'relacion',
      destino: ['languages'],
      destinoTipos: ['language'],
      varios: true,
      cara: { pareja: 'spoken-in' },
      nuevo: 'D',
      cambio: 'de un lugar: «se habla aquí» ⇄ · 6.D y 2.4 regla 8',
    },
    'society:language': {
      nombre: 'Idioma',
      tipo: 'relacion',
      destino: ['languages'],
      destinoTipos: ['language'],
      unoALaVez: true,
      cara: { pareja: 'speakers' },
      nuevo: 'D',
    },
    'languages:speakers': {
      nombre: 'Hablantes',
      tipo: 'relacion',
      destino: ['society', 'living-beings'],
      varios: true,
      cara: [{ si: { destinoCategorias: ['society'] }, pareja: 'language' }, { pareja: 'languages' }],
      nuevo: 'D',
    },
    'languages:spoken-in': {
      nombre: 'Dónde se habla',
      tipo: 'relacion',
      ubicacion: true,
      destino: ['locations'],
      varios: true,
      cara: { pareja: 'languages' },
      nuevo: 'D',
    },
    // B.9: el bando de cada vínculo.
    'events:sides': {
      nombre: 'Bandos',
      tipo: 'relacion',
      destino: ['factions', 'characters', 'character-groups'],
      varios: true,
      datos: ['side'],
      cara: [{ si: { destinoCategorias: ['factions'] }, pareja: 'campaigns' }, { inversa: 'Bando en' }],
      nuevo: 'B.9',
    },
    'events:commanders': {
      nombre: 'Comandantes',
      tipo: 'relacion',
      destino: ['characters'],
      varios: true,
      datos: ['side'],
      cara: { inversa: 'Comandó' },
      nuevo: 'B.9',
    },
    'factions:campaigns': {
      nombre: 'Campañas',
      tipo: 'relacion',
      destino: ['events'],
      destinoTipos: ['conflict'],
      varios: true,
      cara: { pareja: 'sides' },
      nuevo: 'D',
    },
    // D: parejas, también repartidas por tipo (2.4 regla 4).
    'living-beings:habitat': {
      nombre: 'Hábitat',
      tipo: 'relacion',
      ubicacion: true,
      destino: ['locations', 'nature'],
      varios: true,
      cara: [{ si: { origenTipos: ['plant'] }, pareja: 'flora' }, { pareja: 'fauna' }],
      nuevo: 'D',
    },
    'locations:flora': {
      nombre: 'Flora',
      tipo: 'relacion',
      destino: ['living-beings'],
      destinoTipos: ['plant'],
      conSubtipos: true,
      varios: true,
      cara: { pareja: 'habitat' },
      nuevo: 'D',
    },
    'locations:fauna': {
      nombre: 'Fauna',
      tipo: 'relacion',
      destino: ['living-beings'],
      destinoTipos: ['animal'],
      conSubtipos: true,
      varios: true,
      cara: { pareja: 'habitat' },
      nuevo: 'D',
    },
    'locations:inhabitants': {
      nombre: 'Habitantes',
      tipo: 'relacion',
      destino: ['society', 'living-beings'],
      varios: true,
      cara: [{ si: { destinoCategorias: ['society'] }, pareja: 'region' }, { inversa: 'Habita en' }],
      nuevo: 'D',
    },
    'society:religions': {
      nombre: 'Religiones',
      tipo: 'relacion',
      destino: ['religion'],
      varios: true,
      cara: { pareja: 'followers' },
      nuevo: 'D',
    },
    'history:preceded-by': {
      nombre: 'Era anterior',
      tipo: 'relacion',
      destino: ['history'],
      destinoTipos: ['era'],
      unoALaVez: true,
      cara: { pareja: 'followed-by' },
      nuevo: 'D',
    },
    'history:followed-by': {
      nombre: 'Era siguiente',
      tipo: 'relacion',
      destino: ['history'],
      destinoTipos: ['era'],
      unoALaVez: true,
      cara: { pareja: 'preceded-by' },
      nuevo: 'D',
    },
    // E: simétrica entre lugares.
    'locations:borders': {
      nombre: 'Limita con',
      tipo: 'relacion',
      ubicacion: true,
      destino: ['locations'],
      varios: true,
      cara: { simetrica: true },
      nuevo: 'E',
    },
    // E: simétrica entre piezas de un sistema (anexo D, Sistemas de poder).
    'powers:opposes': {
      nombre: 'Se opone a',
      tipo: 'relacion',
      destino: ['powers'],
      varios: true,
      cara: { simetrica: true },
      nuevo: 'E',
    },
    // 2.9: el vencedor debería estar entre los bandos (coherencia, fase 4).
    'events:victor': {
      nombre: 'Vencedor',
      tipo: 'relacion',
      destino: ['factions', 'characters', 'character-groups'],
      varios: true,
      cara: { inversa: 'Venció en' },
    },
    // C.10: sale de las sugerencias; lo escrito se sigue leyendo.
    'living-beings:biome': {
      nombre: 'Bioma',
      tipo: 'relacion',
      destino: ['nature'],
      destinoTipos: ['biome'],
      unoALaVez: true,
      cara: { inversa: 'Especies del bioma' },
      nuevo: 'C.10',
      sale: true,
    },

    // I: bloque «Causas y efectos», para toda ficha (sin categoría). Todos admiten varios y nota por vínculo (2.13).
    'leads-to': { nombre: 'Provoca', tipo: 'relacion', varios: true, cara: { pareja: 'caused-by' }, nuevo: 'I', fase: 2 },
    'caused-by': { nombre: 'Causado por', tipo: 'relacion', varios: true, cara: { pareja: 'leads-to' }, nuevo: 'I', fase: 2 },
    becomes: { nombre: 'Se convierte en', tipo: 'relacion', varios: true, cara: { pareja: 'comes-from' }, nuevo: 'I', fase: 2 },
    'comes-from': { nombre: 'Viene de', tipo: 'relacion', varios: true, cara: { pareja: 'becomes' }, nuevo: 'I', fase: 2 },
    produces: { nombre: 'Produce', tipo: 'relacion', varios: true, cara: { inversa: 'Lo produce' }, nuevo: 'I', fase: 2 },
    consumes: { nombre: 'Consume', tipo: 'relacion', varios: true, cara: { inversa: 'Lo consumen' }, nuevo: 'I', fase: 2 },
    requires: { nombre: 'Requiere', tipo: 'relacion', varios: true, cara: { inversa: 'Lo requieren' }, nuevo: 'I', fase: 2 },
    affects: { nombre: 'Afecta a', tipo: 'relacion', varios: true, cara: { inversa: 'Lo afectan' }, nuevo: 'I', fase: 2 },
  };

  // Los bloques que ofrece «+ Campo» (los de la categoría de la ficha y los de toda ficha). Solo los de las categorías
  // que la maqueta abre con «+ Campo»; los nombres salen del anexo D («Campos por bloque»). `sale` = ya no se sugiere.
  const bloques = {
    'living-beings': [
      { nombre: 'Ecología', campos: ['habitat', 'Comportamiento', 'Vida en grupo', 'Depredadores', 'Presas', 'Rareza', 'Peligrosidad'], sale: ['biome'] },
      { nombre: 'Biología', campos: ['Aspecto general', 'Tamaño', 'Esperanza de vida', 'Dieta', 'Anatomía', 'Sentidos', 'Reproducción'] },
    ],
    events: [
      { nombre: 'Hechos', campos: ['Cuándo', 'Dónde', 'participants', 'summary', 'Causas', 'Desenlace', 'Consecuencias'] },
      { nombre: 'Contexto', campos: ['part-of', 'Sucesos relacionados', 'Testigos', 'Relatos', 'Era'] },
    ],
    characters: [
      { nombre: 'Identidad', campos: ['Nombre completo', 'role', 'Género', 'Edad', 'birth', 'death', 'Especie', 'lineage', 'Origen', 'affiliations', 'religions', 'cultures'] },
      { nombre: 'Situación actual', campos: ['lives-in', 'occupation', 'Pertenencias'] },
    ],
    powers: [{ nombre: 'Reglas del poder', campos: ['Fuente', 'Quién puede usarlo', 'Costo / límite', 'Cómo funciona'] }],
  };
  // Lo que «+ Campo» ofrece para toda ficha (6.I y 6.K, junto a Alias e Imagen).
  const bloquesDeToda = [
    { nombre: 'Causas y efectos', nuevo: 'I', campos: ['leads-to', 'caused-by', 'becomes', 'comes-from', 'produces', 'consumes', 'requires', 'affects'] },
    { nombre: 'Para toda ficha', campos: ['aliases', 'Imagen', 'status', 'source', 'stories', 'variant-of'], nuevos: ['status', 'source', 'stories', 'variant-of'] },
  ];

  // Datos de un vínculo (2.5): nombre en pantalla y orden en el ⋯ del chip.
  const datosVinculo = {
    role: 'Papel',
    side: 'Bando',
    rank: 'Rango',
    kin: 'Parentesco',
    from: 'Desde',
    to: 'Hasta',
    note: 'Nota',
  };

  // Parentescos (2.5.1): id → [cómo se escribe, clase, clase inversa]. La otra ficha ve la forma neutra de la clase
  // inversa, salvo que también lo haya escrito.
  const parentescos = {
    father: ['Padre', 'progenitor', 'hijo'],
    mother: ['Madre', 'progenitor', 'hijo'],
    parent: ['Progenitor', 'progenitor', 'hijo'],
    son: ['Hijo', 'hijo', 'progenitor'],
    daughter: ['Hija', 'hijo', 'progenitor'],
    brother: ['Hermano', 'hermano', 'hermano'],
    sister: ['Hermana', 'hermano', 'hermano'],
    'half-brother': ['Medio hermano', 'medio-hermano', 'medio-hermano'],
    'half-sister': ['Media hermana', 'medio-hermano', 'medio-hermano'],
    grandfather: ['Abuelo', 'abuelo', 'nieto'],
    grandmother: ['Abuela', 'abuelo', 'nieto'],
    grandson: ['Nieto', 'nieto', 'abuelo'],
    granddaughter: ['Nieta', 'nieto', 'abuelo'],
    uncle: ['Tío', 'tio', 'sobrino'],
    aunt: ['Tía', 'tio', 'sobrino'],
    nephew: ['Sobrino', 'sobrino', 'tio'],
    niece: ['Sobrina', 'sobrino', 'tio'],
    cousin: ['Primo', 'primo', 'primo'],
    'female-cousin': ['Prima', 'primo', 'primo'],
    'father-in-law': ['Suegro', 'suegro', 'yerno'],
    'mother-in-law': ['Suegra', 'suegro', 'yerno'],
    'son-in-law': ['Yerno', 'yerno', 'suegro'],
    'daughter-in-law': ['Nuera', 'yerno', 'suegro'],
    'brother-in-law': ['Cuñado', 'cunado', 'cunado'],
    'sister-in-law': ['Cuñada', 'cunado', 'cunado'],
    stepfather: ['Padrastro', 'padrastro', 'hijastro'],
    stepmother: ['Madrastra', 'padrastro', 'hijastro'],
    'adoptive-parent': ['Padre o madre adoptivo/a', 'adoptivo', 'hijo-adoptivo'],
    guardian: ['Tutor o tutora', 'tutor', 'pupilo'],
    ancestor: ['Antepasado', 'antepasado', 'descendiente'],
    other: ['Otro', 'otro', 'otro'],
  };
  // Forma neutra de cada clase (lo que ve la otra ficha).
  const clasesParentesco = {
    progenitor: 'padre o madre',
    hijo: 'hijo/a',
    hermano: 'hermano/a',
    'medio-hermano': 'medio hermano/a',
    abuelo: 'abuelo/a',
    nieto: 'nieto/a',
    tio: 'tío/a',
    sobrino: 'sobrino/a',
    primo: 'primo/a',
    suegro: 'suegro/a',
    yerno: 'yerno o nuera',
    cunado: 'cuñado/a',
    padrastro: 'padrastro o madrastra',
    hijastro: 'hijastro/a',
    adoptivo: 'padre o madre adoptivo/a',
    'hijo-adoptivo': 'hijo/a adoptivo/a',
    tutor: 'tutor/a',
    pupilo: 'pupilo/a',
    antepasado: 'antepasado',
    descendiente: 'descendiente',
    otro: 'otro',
  };

  // Estados de canon (2.10), en el orden del menú.
  const estados = {
    '': { nombre: 'Sin estado', ayuda: 'Lo normal: no se marca nada' },
    draft: { nombre: 'Borrador', ayuda: 'En construcción' },
    proposal: { nombre: 'Propuesta', ayuda: 'Una idea a considerar, todavía no aceptada' },
    unconfirmed: { nombre: 'Por confirmar', ayuda: 'Parece decidido; falta confirmarlo' },
    canon: { nombre: 'Canon', ayuda: 'Decidido y fijo' },
    discarded: { nombre: 'Descartada', ayuda: 'No va, pero se guarda: no se sugiere ni se exporta' },
  };

  // Campos propios del proyecto (.narralith/fields.json, 4.3). «Sabe» es un vínculo propio (2.13).
  const camposPropios = {
    Sabe: { kind: 'relation', multiple: true, inverse: 'Lo saben', data: ['from', 'to'] },
  };

  // ── Proyecto de ejemplo ──────────────────────────────────────────────────────────────────────────────────────────

  const historias = ['Obra1', 'Obra2'];

  // Carpetas de Worldbuilding con su `.folder.md` (categoría en la de primer nivel; tipo y ámbito donde haga falta).
  const carpetas = {
    'Worldbuilding/Personajes': { family: 'characters' },
    'Worldbuilding/Personajes/Protagonistas': { type: 'protagonist' },
    'Worldbuilding/Personajes/Secundarios': { type: 'secondary' },
    'Worldbuilding/Grupos de personajes': { family: 'character-groups' },
    'Worldbuilding/Grupos de personajes/Familias': { type: 'family' },
    'Worldbuilding/Grupos de personajes/Linajes': { type: 'lineage' },
    'Worldbuilding/Grupos de personajes/Bandas': { type: 'band' },
    'Worldbuilding/Grupos de personajes/Clanes': { type: 'clan' },
    'Worldbuilding/Facciones': { family: 'factions' },
    'Worldbuilding/Facciones/Ejércitos': { type: 'army' },
    'Worldbuilding/Facciones/Divisiones': { type: 'division' },
    'Worldbuilding/Facciones/Unidades': { type: 'unit' },
    'Worldbuilding/Facciones/Gremios': { type: 'guild' },
    'Worldbuilding/Ubicaciones': { family: 'locations' },
    'Worldbuilding/Ubicaciones/Mundos': { type: 'planet' },
    'Worldbuilding/Ubicaciones/Países': { type: 'country' },
    'Worldbuilding/Ubicaciones/Regiones': { type: 'region' },
    'Worldbuilding/Ubicaciones/Ciudades': { type: 'city' },
    'Worldbuilding/Ubicaciones/Aldeas': { type: 'village' },
    'Worldbuilding/Ubicaciones/Edificios': { type: 'dwelling' },
    'Worldbuilding/Eventos': { family: 'events' },
    'Worldbuilding/Eventos/Guerras': { type: 'war' },
    'Worldbuilding/Eventos/Campañas': { type: 'campaign' },
    'Worldbuilding/Eventos/Batallas': { type: 'battle' },
    'Worldbuilding/Objetos y artefactos': { family: 'objects' },
    'Worldbuilding/Objetos y artefactos/Armas': { type: 'blade' },
    'Worldbuilding/Objetos y artefactos/Cartas': { type: 'letter' },
    'Worldbuilding/Historia y lore': { family: 'history' },
    'Worldbuilding/Historia y lore/Crónicas': { type: 'chronicle' },
    'Worldbuilding/Historia y lore/Relatos': { type: 'tale' },
    'Worldbuilding/Política y leyes': { family: 'politics' },
    'Worldbuilding/Política y leyes/Títulos': { type: 'title' },
    'Worldbuilding/Sociedad y cultura': { family: 'society' },
    'Worldbuilding/Sociedad y cultura/Culturas': { type: 'culture' },
    'Worldbuilding/Religión y creencias': { family: 'religion', type: 'religion' },
    'Worldbuilding/Idiomas y escritura': { family: 'languages', type: 'language' },
    'Worldbuilding/Economía': { family: 'economy' },
    'Worldbuilding/Economía/Oficios': { type: 'trade' },
    'Worldbuilding/Seres vivos': { family: 'living-beings' },
    'Worldbuilding/Seres vivos/Animales': { type: 'animal' },
    'Worldbuilding/Seres vivos/Plantas': { type: 'plant' },
    'Worldbuilding/Historia y lore/Eras': { type: 'era' },
    'Worldbuilding/Naturaleza': { family: 'nature' },
    'Worldbuilding/Naturaleza/Biomas': { type: 'biome' },
    // El tipo sale de la carpeta (decidido por el usuario en la 4c.19): las piezas de un sistema van en subcarpetas.
    'Worldbuilding/Sistemas de poder': { family: 'powers' },
    'Worldbuilding/Sistemas de poder/Sistema1': {},
    'Worldbuilding/Sistemas de poder/Sistema1/Energías': { type: 'power-source' },
    'Worldbuilding/Sistemas de poder/Sistema1/Núcleos': { type: 'power-vessel' },
    'Worldbuilding/Sistemas de poder/Sistema1/Procesos': { type: 'power-process' },
    'Worldbuilding/Sistemas de poder/Sistema1/Fases': { type: 'power-phase' },
    // 2.11: una carpeta con ámbito; todo lo de adentro lo hereda (como `route` en el manuscrito).
    'Worldbuilding/Sistemas de poder/Sistema1/Energías/Obra2': { stories: ['Obra2'] },
    // Las páginas de Personaje1 (2.12): la carpeta con su nombre, al lado de la ficha, marcada con `pages: true`.
    'Worldbuilding/Personajes/Protagonistas/Personaje1': { pages: true },
  };

  const P = 'Worldbuilding/Personajes';
  const G = 'Worldbuilding/Grupos de personajes';
  const F = 'Worldbuilding/Facciones';
  const U = 'Worldbuilding/Ubicaciones';
  const E = 'Worldbuilding/Eventos';
  const O = 'Worldbuilding/Objetos y artefactos';
  const H = 'Worldbuilding/Historia y lore';

  const fichas = {
    // Personaje1: el corazón de la maqueta (BRIEF-CODICE 3.1). Su Familia1 está escrita en los dos lados; Personaje3 lo
    // nombra desde su ficha; Banda1 no es de linaje (fuera de destino); Personaje4 no existe (roto); Personaje6 está
    // descartada.
    [`${P}/Protagonistas/Personaje1.md`]: {
      cab: {
        status: 'draft',
        stories: ['Obra1'],
        aliases: ['P1'],
        role: 'protagonist',
        birth: '3.1.480',
        death: '9.9.541',
        'lives-in': [
          { card: L('Aldea1'), from: '3.1.480', to: '1.1.501' },
          { card: L('Ciudad1'), from: '1.1.501' },
        ],
        lineage: [L('Familia1'), L('Banda1')],
        affiliations: [{ card: L('Gremio1'), role: 'aprendiz', from: '1.1.500' }],
        relatives: [
          { card: L('Personaje2'), kin: 'daughter' },
          { card: L('Personaje7'), kin: 'father' },
        ],
        partner: L('Personaje5'),
        allies: [L('Personaje8'), L('Personaje4')],
        rivals: [L('Personaje6')],
        religions: [L('Religión1')],
        cultures: [L('Cultura1')],
      },
      cuerpo:
        // 4c.21: un comentario que es un pendiente (`%%? …%%`, 7.2 y 7.3) y una casilla que nombra otra ficha.
        'Primer personaje de ejemplo. Nació en [[Aldea1]] y vive en [[Ciudad1]] desde el 501, cuando entró al [[Gremio1]].\n\n%%? muere antes o después de la guerra%%\n- [ ] Revisar su fecha de muerte con [[Guerra1]]',
    },
    [`${P}/Protagonistas/Personaje2.md`]: {
      cab: {
        status: 'canon',
        source: 'El usuario',
        aliases: ['P2'],
        role: 'protagonist',
        birth: '5.3.505',
        'lives-in': L('Ciudad1'),
        lineage: [{ card: L('Familia1'), role: 'heredera' }],
        Sabe: [{ card: L('Secreto1'), from: L('Evento5') }],
      },
      cuerpo: 'Hija de [[Personaje1]]. En la ruta A descubre el [[Secreto1]].',
    },
    [`${P}/Protagonistas/Personaje3.md`]: {
      cab: {
        role: 'protagonist',
        birth: '2.8.508',
        'lives-in': L('Aldea1'),
        lineage: [L('Familia1')],
        relatives: [{ card: L('Personaje1'), kin: 'father' }],
        // 2.4 regla 8: «Idiomas» de un personaje es «habla» (← en el idioma); el de Región1 es otra relación (⇄).
        languages: [L('Idioma1')],
        // Un enlace a una página cuenta para su ficha (2.12): Personaje1 lo ve en «Lo saben», con el nombre de la página.
        Sabe: [L('Personaje1/Pasado')],
      },
      cuerpo: 'Hijo menor. Se crio en [[Aldea1]].',
    },
    [`${P}/Secundarios/Personaje5.md`]: {
      cab: {
        role: 'secondary',
        birth: '14.6.482',
        // B.5: Ocupación pasa de texto a relación con un oficio, con desde y hasta.
        occupation: [{ card: L('Oficio1'), from: '1.1.500' }],
        relatives: [
          { card: L('Personaje2'), kin: 'daughter' },
          { card: L('Personaje3'), kin: 'son' },
        ],
      },
      cuerpo: 'Pareja de [[Personaje1]].',
    },
    [`${P}/Secundarios/Personaje6.md`]: {
      cab: {
        status: 'discarded',
        source: 'Primer borrador',
        role: 'secondary',
      },
      cuerpo: 'Rival que se descartó: su papel lo cumple [[Personaje9]].',
    },
    // Personaje7 (4c.20, alertas): vive en Puerto1, que hay dos (ambiguo), y su afiliación termina antes de empezar.
    [`${P}/Secundarios/Personaje7.md`]: {
      cab: {
        role: 'secondary',
        birth: '1.1.450',
        death: '2.6.531',
        'lives-in': L('Puerto1'),
        affiliations: [{ card: L('Gremio1'), from: '1.1.520', to: '1.1.510' }],
      },
      cuerpo: 'Fundador de la familia.',
    },
    [`${P}/Secundarios/Personaje8.md`]: {
      cab: {
        role: 'secondary',
        birth: '9.9.490',
      },
      cuerpo: 'Pariente lejano: nadie sabe bien de qué rama viene.',
    },
    // Personaje9: escrita como hoy, antes del códice (BRIEF-CODICE 4.5). Un estado desconocido, `lineage` de un valor,
    // un pariente sin parentesco y otro con uno que no está en la lista, `occupation` en texto y una clave desconocida en
    // un vínculo: todo se lee, nada se pierde y nada se reescribe si no se toca.
    [`${P}/Secundarios/Personaje9.md`]: {
      cab: {
        status: 'wip',
        role: 'secondary',
        lineage: L('Linaje1'),
        relatives: [L('Personaje8'), { card: L('Personaje7'), kin: 'padrino' }],
        occupation: 'Herrera',
        allies: [L('Personaje1')],
        rivals: [{ card: L('Personaje1'), intensity: 'alta' }],
      },
      cuerpo: 'Cumple el papel de rival que tenía [[Personaje6]].',
    },
    // Personaje10 (4c.20, alertas): «Vive en» es de un valor y tiene dos sin fechas (más de uno). Es de Obra2.
    [`${P}/Secundarios/Personaje10.md`]: {
      cab: {
        status: 'proposal',
        source: 'Conversación con Claude, 2026-11-28',
        stories: ['Obra2'],
        role: 'secondary',
        'lives-in': [L('Ciudad1'), L('Aldea1')],
      },
      cuerpo: 'Viajera: nadie sabe si vive en la ciudad o en la aldea.',
    },

    [`${G}/Familias/Familia1.md`]: {
      cab: {
        aliases: ['La casa vieja'],
        members: [
          { card: L('Personaje1'), role: 'padre' },
          { card: L('Personaje5'), role: 'madre' },
          { card: L('Personaje2'), role: 'hija', from: '5.3.505' },
          L('Personaje8'),
        ],
        founder: L('Personaje7'),
        heirlooms: [],
        summary: 'Familia de ejemplo.',
      },
      cuerpo: '',
    },
    [`${G}/Familias/Familia2.md`]: {
      cab: {
        stories: ['Obra2'],
        members: [],
        summary: 'Familia que solo aparece en Obra2.',
      },
      cuerpo: '',
    },
    [`${G}/Linajes/Linaje1.md`]: {
      cab: {
        members: [L('Personaje7')],
        summary: 'El linaje antiguo del que viene Familia1.',
      },
      cuerpo: '',
    },
    [`${G}/Bandas/Banda1.md`]: {
      cab: {
        members: [L('Personaje9')],
        summary: 'Banda de ejemplo.',
      },
      cuerpo: '',
    },
    [`${G}/Clanes/Clan1.md`]: {
      cab: {
        status: 'discarded',
        source: 'Primer borrador',
        members: [],
      },
      cuerpo: 'Se descartó: lo reemplazó [[Familia1]].',
    },

    [`${F}/Ejércitos/Facción1.md`]: {
      cab: {
        leader: L('Personaje1'),
        members: [
          { card: L('Personaje1'), rank: 'general', from: '1.1.510' },
          { card: L('Personaje2'), rank: 'capitana' },
          { card: L('Personaje3'), rank: 'soldado', from: '1.1.512', to: '1.1.514' },
        ],
      },
      cuerpo: 'Ejército de ejemplo.',
    },
    [`${F}/Divisiones/División1.md`]: { cab: { 'parent-org': L('Facción1') }, cuerpo: '' },
    [`${F}/Unidades/Unidad1.md`]: { cab: { 'parent-org': L('División1') }, cuerpo: '' },
    // Un ciclo (2.6, 2.9): cada una dice que pertenece a la otra. El árbol corta por la primera en orden de nombre.
    [`${F}/Unidades/Unidad2.md`]: { cab: { 'parent-org': L('Unidad3') }, cuerpo: '' },
    [`${F}/Unidades/Unidad3.md`]: { cab: { 'parent-org': L('Unidad2') }, cuerpo: '' },
    [`${F}/Gremios/Gremio1.md`]: { cab: { summary: 'Gremio de ejemplo.' }, cuerpo: '' },

    [`${U}/Mundos/Mundo1.md`]: { cab: {}, cuerpo: 'El mundo de Obra1.' },
    // 4c.21 (7.6): el mundo de abajo, al que se cruza en Obra2 por el portal de Mapa1.
    [`${U}/Mundos/Mundo2.md`]: { cab: {}, cuerpo: 'El mundo de abajo, al que se cruza en Obra2.' },
    [`${U}/Países/País1.md`]: {
      cab: { within: [L('Mundo1')], capital: L('Ciudad1') },
      cuerpo: '',
    },
    [`${U}/Regiones/Región1.md`]: {
      cab: { within: [L('País1')], borders: [L('Región2')], languages: [L('Idioma1')] },
      cuerpo: '',
    },
    [`${U}/Regiones/Región2.md`]: { cab: { stories: ['Obra2'], within: [L('País1')] }, cuerpo: '' },
    [`${U}/Ciudades/Ciudad1.md`]: { cab: { within: [L('Región1')] }, cuerpo: 'Ciudad de ejemplo.' },
    [`${U}/Aldeas/Aldea1.md`]: { cab: { within: [L('Región1')] }, cuerpo: '' },
    // 4c.20, alertas: dos Puerto1 dentro del destino de «Vive en» (ambiguo) y un país cuya capital no está dentro de él.
    [`${U}/Ciudades/Puerto1.md`]: { cab: { within: [L('Región1')] }, cuerpo: 'El puerto grande.' },
    [`${U}/Aldeas/Puerto1.md`]: { cab: { within: [L('Región2')] }, cuerpo: 'Un muelle de pescadores.' },
    [`${U}/Países/País2.md`]: { cab: { within: [L('Mundo1')], capital: L('Ciudad1') }, cuerpo: 'Reclama la capital de su vecino.' },
    [`${U}/Edificios/Casa1.md`]: {
      cab: { within: [L('Ciudad1')], function: 'Vivienda', owner: L('Personaje1') },
      cuerpo: '',
    },

    [`${E}/Evento1.md`]: { cab: { id: 'ev-0001' }, cuerpo: 'Ficha del evento del capítulo 1.' },
    [`${E}/Evento2.md`]: {
      cab: { participants: [L('Personaje1'), L('Personaje3')] },
      cuerpo: 'Un suceso que no está en el manuscrito.',
    },
    [`${E}/Evento5.md`]: { cab: { id: 'ev-0005' }, cuerpo: 'Ficha del evento del capítulo 3A (solo en la ruta A).' },
    [`${E}/Guerras/Guerra1.md`]: { cab: { participants: [L('Facción1')] }, cuerpo: '' },
    [`${E}/Campañas/Campaña1.md`]: {
      cab: { 'part-of': L('Guerra1'), participants: [L('Personaje1')] },
      cuerpo: '',
    },
    [`${E}/Batallas/Batalla1.md`]: {
      cab: {
        'part-of': L('Campaña1'),
        participants: [{ card: L('Personaje1'), role: 'comandante' }],
        sides: [
          { card: L('Facción1'), side: 'Norte' },
          { card: L('Banda1'), side: 'Sur' },
        ],
        commanders: [
          { card: L('Personaje1'), side: 'Norte' },
          { card: L('Personaje9'), side: 'Sur' },
        ],
      },
      cuerpo: '',
    },
    // 4c.20: otra batalla de la campaña; su vencedor no es uno de los bandos (coherencia, 2.9).
    [`${E}/Batallas/Batalla2.md`]: {
      cab: {
        'part-of': L('Campaña1'),
        sides: [
          { card: L('Unidad1'), side: 'Norte' },
          { card: L('Banda1'), side: 'Sur' },
        ],
        victor: [L('Gremio1')],
      },
      cuerpo: '',
    },

    [`${O}/Armas/Espada1.md`]: { cab: { owner: L('Personaje1') }, cuerpo: '' },
    [`${O}/Anillo1.md`]: { cab: { owner: L('Familia1') }, cuerpo: 'Reliquia de la familia.' },
    [`${O}/Cartas/Carta1.md`]: {
      cab: { author: [L('Personaje1')], addressee: [L('Personaje2')] },
      cuerpo: '',
    },

    [`${H}/Crónicas/Crónica1.md`]: {
      cab: { author: [L('Personaje1')] },
      cuerpo: 'Cuenta lo que pasó antes de la llegada a la ciudad; la versión larga está en [[Personaje1/Pasado]].',
    },
    [`${H}/Relatos/Secreto1.md`]: { cab: { veracity: 'unknown' }, cuerpo: 'Lo que guarda la familia.' },
    // D: Era anterior ⇄ Era siguiente. Era1 y Era2 lo escriben en los dos lados; Era3 solo dice su anterior.
    [`${H}/Eras/Era1.md`]: { cab: { 'followed-by': L('Era2') }, cuerpo: '' },
    [`${H}/Eras/Era2.md`]: { cab: { 'preceded-by': L('Era1') }, cuerpo: '' },
    [`${H}/Eras/Era3.md`]: { cab: { 'preceded-by': L('Era2') }, cuerpo: '' },

    ['Worldbuilding/Política y leyes/Títulos/Título1.md']: {
      cab: { holder: [{ card: L('Personaje1'), from: '1.1.500', to: '1.1.520' }] },
      cuerpo: '',
    },
    ['Worldbuilding/Sociedad y cultura/Culturas/Cultura1.md']: {
      cab: { region: [L('Región1'), L('Región2')], language: L('Idioma1') },
      cuerpo: '',
    },
    ['Worldbuilding/Religión y creencias/Religión1.md']: { cab: { followers: [L('Cultura1')] }, cuerpo: '' },
    ['Worldbuilding/Idiomas y escritura/Idioma1.md']: { cab: {}, cuerpo: '' },
    ['Worldbuilding/Economía/Oficios/Oficio1.md']: { cab: {}, cuerpo: 'Herrería.' },
    // C.10 y D: Especie1 no tiene Bioma (ya no se sugiere); Planta1 es vieja y lo conserva. Las dos dicen su hábitat, y
    // Región1 las reparte por tipo: la planta en Flora, el animal en Fauna.
    ['Worldbuilding/Seres vivos/Animales/Especie1.md']: { cab: { habitat: [L('Región1')] }, cuerpo: '' },
    ['Worldbuilding/Seres vivos/Plantas/Planta1.md']: {
      cab: { habitat: [L('Región1')], biome: L('Bosque1') },
      cuerpo: '',
    },
    ['Worldbuilding/Naturaleza/Biomas/Bosque1.md']: { cab: {}, cuerpo: 'Bosque templado.' },

    // Sistema1 (2.13, 3.7, 6.I, 6.J): una cadena de causas armada con «Causas y efectos». Proceso2, Energía1 y Núcleo3
    // son de la 4c.19 («+ Vínculo»); la 4c.20 suma el resto para el Diagrama. Cada vínculo se escribe una vez, en la
    // ficha de la causa; Núcleo2 ve el suyo en «Viene de» ⇄ sin escribirlo.
    ['Worldbuilding/Sistemas de poder/Sistema1/Procesos/Proceso2.md']: {
      cab: { becomes: [{ card: L('Núcleo3'), note: 'al morir su dueño' }] },
      cuerpo: 'Lo que le pasa al núcleo cuando su dueño muere.',
    },
    ['Worldbuilding/Sistemas de poder/Sistema1/Energías/Energía1.md']: { cab: {}, cuerpo: 'La energía de la que sale todo.' },
    ['Worldbuilding/Sistemas de poder/Sistema1/Núcleos/Núcleo3.md']: { cab: {}, cuerpo: '' },
    ['Worldbuilding/Sistemas de poder/Sistema1/Energías/Fuente1.md']: {
      cab: { produces: [L('Núcleo1')] },
      cuerpo: 'El pozo del que brota el poder.',
    },
    ['Worldbuilding/Sistemas de poder/Sistema1/Núcleos/Núcleo1.md']: {
      cab: { produces: [L('Energía1')], becomes: [{ card: L('Núcleo2'), note: 'al madurar' }] },
      cuerpo: 'El núcleo con que nace un portador.',
    },
    ['Worldbuilding/Sistemas de poder/Sistema1/Núcleos/Núcleo2.md']: {
      cab: { status: 'canon', produces: [L('Energía2')] },
      cuerpo: 'El núcleo maduro: ya no produce la energía de antes.',
    },
    ['Worldbuilding/Sistemas de poder/Sistema1/Energías/Energía2.md']: {
      cab: { status: 'unconfirmed', 'leads-to': [L('Proceso1'), L('Proceso2')] },
      cuerpo: 'La energía del núcleo maduro; desata dos procesos que compiten.',
    },
    ['Worldbuilding/Sistemas de poder/Sistema1/Procesos/Proceso1.md']: {
      cab: {
        opposes: [L('Proceso2')],
        becomes: [{ card: L('Fase1'), note: 'si nadie lo detiene' }],
        affects: [{ card: L('Especie1'), note: '−' }],
      },
      cuerpo: 'Corroe lo que toca.',
    },
    ['Worldbuilding/Sistemas de poder/Sistema1/Fases/Fase1.md']: {
      cab: { status: 'proposal' },
      cuerpo: 'Adonde llega lo que el proceso transforma.',
    },
    // 2.11: la misma energía en Obra2. Su ámbito lo hereda de la carpeta `Energías/Obra2/`; la base la ve en «Variantes».
    ['Worldbuilding/Sistemas de poder/Sistema1/Energías/Obra2/Energía1 (Obra2).md']: {
      cab: { 'variant-of': L('Energía1') },
      cuerpo: 'En el mundo de Obra2 la energía se agota con el uso.',
    },
  };

  // Páginas de una ficha (2.12, 3.9): `.md` libres en la carpeta con su nombre. La etapa va en `from` y `to`.
  const paginas = {
    [`${P}/Protagonistas/Personaje1/Pasado.md`]: {
      cab: { to: L('Evento1') },
      cuerpo: 'La infancia en [[Aldea1]] y por qué se fue. Nadie en la ciudad conoce esta parte.\n%%TODO fecha exacta de la salida%%',
    },
    [`${P}/Protagonistas/Personaje1/Ahora.md`]: {
      cab: { from: L('Evento1') },
      cuerpo: 'Desde que llega a [[Ciudad1]] vive con la [[Carta1]] guardada.',
    },
    [`${P}/Protagonistas/Personaje1/Psicología.md`]: { cab: {}, cuerpo: 'Desconfiado; protege a los suyos.' },
    [`${P}/Protagonistas/Personaje1/Su ruta.md`]: { cab: {}, cuerpo: 'En la ruta A esconde el secreto; en la B lo confiesa.' },
  };

  // Alternativas de la parte 9 que cambian los datos (no solo la pantalla): la maqueta arma una copia del proyecto.
  const alternativas = {
    // 9.10: Ocupación sigue como texto y se agrega Oficio aparte, que es la relación.
    '9.10': {
      campos: {
        'characters:occupation': { nombre: 'Ocupación', tipo: 'texto' },
        'characters:trade': {
          nombre: 'Oficio',
          tipo: 'relacion',
          destino: ['economy'],
          destinoTipos: ['trade'],
          varios: true,
          datos: ['from', 'to'],
          cara: { inversa: 'Quiénes lo ejercen' },
          nuevo: 'B.5',
          cambio: 'nuevo, junto a Ocupación en texto · 9.10',
          fase: 5,
        },
      },
      fichas: {
        [`${P}/Secundarios/Personaje5.md`]: { occupation: 'Herrera', trade: [{ card: L('Oficio1'), from: '1.1.500' }] },
      },
    },
  };

  // Manuscrito: lo justo para «Participa en» (los presentes de cada evento, §6.2), las rutas de «desde Evento5» y las
  // menciones en texto de «Lo enlazan».
  const manuscrito = [
    {
      archivo: 'Manuscrito/Obra1/Capítulo 1.md',
      historia: 'Obra1',
      // 4c.21: un comentario de una línea, uno de varias (7.2) y una duda `(?)` (7.3).
      texto:
        '[[Personaje1]] llega a [[Ciudad1]] con la [[Carta1]] guardada. [[Personaje2]] lo espera en la puerta.\n\nLa puerta del norte, o la del sur (?), sigue cerrada desde la guerra. %%revisar si la carta va sellada%%\n\n%%\nNotas rápidas para no perder las ideas:\nque la ciudad huela a sal y a brea.\n%%\nEntran juntos y nadie los mira.',
      eventos: [{ id: 'ev-0001', nombre: 'Evento1', fecha: '4.2.515', presentes: ['Personaje1', 'Personaje2'], rutas: ['Principal', 'Ruta A', 'Ruta B'] }],
    },
    {
      archivo: 'Manuscrito/Obra1/Capítulo 3A.md',
      historia: 'Obra1',
      texto: 'En la ruta A, [[Personaje2]] encuentra lo que [[Personaje1]] escondió.',
      eventos: [{ id: 'ev-0005', nombre: 'Evento5', fecha: '10.2.516', presentes: ['Personaje1', 'Personaje2'], rutas: ['Ruta A'] }],
    },
    {
      archivo: 'Manuscrito/Obra1/Capítulo 3B.md',
      historia: 'Obra1',
      texto: 'En la ruta B, [[Personaje2]] nunca abre el cofre.',
      eventos: [],
    },
    // 4c.20: un archivo de Obra1 que enlaza una ficha que es solo de Obra2 (alerta «fuera de ámbito», 2.11).
    {
      archivo: 'Manuscrito/Obra1/Capítulo 4.md',
      historia: 'Obra1',
      texto: 'Nadie en la ciudad ha oído hablar de la [[Familia2]].',
      eventos: [],
    },
    // 4c.21: el primer capítulo de Obra2, que pasa en Mundo2 (7.6). Sin eventos: no cambia la timeline del ejemplo.
    {
      archivo: 'Manuscrito/Obra2/Capítulo 1.md',
      historia: 'Obra2',
      texto: '[[Personaje10]] cruza a [[Mundo2]] por la puerta de abajo.',
      eventos: [],
    },
  ];

  // 4c.21 · El `.folder.md` de cada historia del manuscrito (§7.5): `calendar` como hoy y `worlds`, sus mundos (7.6, 🔧).
  const historiasCarpeta = {
    'Manuscrito/Obra1': { story: true, worlds: [L('Mundo1')] },
    'Manuscrito/Obra2': { story: true, calendar: 'abajo', worlds: [L('Mundo2')] },
  };

  // 4c.21 · Los calendarios (`.narralith/calendar.json`, §5.1): solo lo que importa aquí, su código, nombre y
  // `linkedPath` (el mundo donde se usa).
  const calendarios = [
    { code: 'principal', name: 'Calendario1', linkedPath: 'Worldbuilding/Ubicaciones/Mundos/Mundo1.md' },
    { code: 'abajo', name: 'Calendario2', linkedPath: 'Worldbuilding/Ubicaciones/Mundos/Mundo2.md' },
  ];

  // 4c.21 · Notas del proyecto (7.1): toda .md fuera de Manuscrito, Worldbuilding e Imagenes. Cabecera libre (se
  // conserva tal cual) y cuerpo. Faro1 es una idea escrita primero como nota, para «Convertir en ficha…».
  const notas = {
    'Notas/Inicio.md': {
      cab: { creada: '10.1.2026', para: 'quien entra al proyecto' },
      cuerpo: [
        'La portada del proyecto: qué es, por dónde leer y sus reglas.',
        '',
        '## Por dónde empezar',
        '1. [[Visión]]: de qué va todo, en una página.',
        '2. [[Personaje1]] y su [[Familia1]].',
        '3. El mundo: [[Mundo1]] y, en Obra2, [[Mundo2]].',
        '',
        '## Reglas del proyecto',
        '- Lo decidido va en su ficha, con estado «canon».',
        '- Lo que no está decidido lleva su marca de duda y se junta en Pendientes.',
        '',
        '## Ideas sueltas',
        '- [[Faro1]]: un faro en la costa de [[Región1]] (?)',
        '- [ ] Decidir si [[Personaje3]] sabe lo del [[Secreto1]]',
        '- [x] Nombrar las dos primeras eras',
        '%%TODO pasar estas ideas a sus fichas%%',
      ].join('\n'),
    },
    'Notas/Visión.md': {
      cab: {},
      cuerpo: [
        'De qué va la saga, en una página. %%esta nota la leo antes de cada capítulo%%',
        '',
        '> [!canon] Personaje1 muere en el 541',
        '> Decidido: su muerte cierra Obra1.',
        '',
        '> [!propuesta] Obra2 pasa en [[Mundo2]]',
        '> Se cruza por la puerta de abajo (el portal de Mapa1).',
        '',
        '> [!descartado] Un tercer mundo',
        '> Demasiado para dos obras.',
        '',
        '> [!pendiente] ¿Quién hereda la [[Espada1]]?',
        '> [[Personaje2]] o [[Personaje3]]; decidirlo antes de Obra2.',
        '',
        '> [!aviso] No mover la fecha del tratado',
        '> Los capítulos 1 a 4 cuentan con ella.',
        '',
        '> [!nota]- De dónde salió la idea',
        '> Un sueño con una ciudad que huele a sal. Plegado: se abre con un clic.',
      ].join('\n'),
    },
    'Notas/Faro1.md': {
      cab: {},
      cuerpo: 'Un faro en la costa de [[Región1]]. Lo cuida alguien que sabe más de lo que dice.',
    },
  };

  // 4c.21 · Mapas (7.6, §8.7): `map.json` dice el mundo del mapa (`place`, 🔧) y `hotspots.json` sus zonas, que abren un
  // dibujo hijo (como hoy, §8.4) o, nuevo, otro mapa (portal). El dibujo es un boceto: sin pincel.
  const mapas = {
    Mapa1: {
      map: { name: 'Mapa1', place: L('Mundo1'), size: [2048, 1536], since: '1.1.480' },
      hotspots: [
        { id: 'ciudad1', name: 'Ciudad1 · dibujo hijo', shape: 'rect', rect: [880, 560, 260, 200], opens: { drawing: 'ciudad1' } },
        { id: 'puerta', name: 'La puerta de abajo', shape: 'circle', circle: [1560, 1120, 110], opens: { map: 'Mapa2' } },
      ],
      places: { Aldea1: [620, 820], Puerto1: [1240, 980] },
    },
    Mapa2: {
      map: { name: 'Mapa2', place: L('Mundo2'), size: [2048, 1536], since: '1.1.480' },
      hotspots: [{ id: 'puerta', name: 'La puerta de arriba', shape: 'circle', circle: [480, 400, 110], opens: { map: 'Mapa1' } }],
      places: {},
    },
  };

  // Árboles por campo padre (2.6, 3.5): el campo que arma el árbol de cada categoría y el nombre del botón. Historia y
  // lore no arma un árbol: sus eras van en una línea (Era anterior → Era siguiente).
  const jerarquias = {
    locations: { clave: 'within', nombre: 'Por contención' },
    factions: { clave: 'parent-org', nombre: 'Por organización' },
    events: { clave: 'part-of', nombre: 'Por pertenencia' },
    history: { linea: ['followed-by', 'preceded-by'], nombre: 'Línea de eras' },
  };

  // ── 4d.2 · Lo que suma la maqueta de la timeline (BRIEF-TIMELINE parte 5) ────────────────────────────────────────
  // Se aplica solo en las pantallas de la timeline (`TL.proyectoConSumas`, en timeline.js), como una alternativa con
  // datos: las pantallas del códice siguen viendo el ejemplo de antes, idénticas. Nada de lo de arriba cambia: aquí solo
  // hay archivos, fichas, carpetas y campos nuevos. Dos ajustes a la mesa, para no cambiar datos que ya existían: la
  // decisión nueva de Obra1 se llama Evento3 (Evento2 ya es una ficha) y en Obra3 actúa Personaje8 en vez de Personaje1,
  // que es solo de Obra1 (`stories`). Las fechas se escriben `día.mes.año`; con `@abajo`, en Calendario2 (§4.3).
  const R = 'Worldbuilding/Rutas';
  const imagen = (archivo) => `img/eventos/${archivo}.jpg`;
  const sumasTimeline = {
    historias: ['Obra3'],
    historiasCarpeta: { 'Manuscrito/Obra3': { story: true } },
    // `.folder.md` de las carpetas del manuscrito con `route` (§7.4): la ruta se hereda carpeta → archivo → evento.
    carpetasManuscrito: {
      'Manuscrito/Obra3/Rebelde': { route: 'Ruta Rebelde' },
      'Manuscrito/Obra3/Rebelde/Huida': { route: 'Huida' },
      'Manuscrito/Obra3/Rebelde/Asedio': { route: 'Asedio' },
      'Manuscrito/Obra3/Imperial': { route: 'Ruta Imperial' },
      'Manuscrito/Obra3/Neutral': { route: 'Ruta Neutral' },
    },
    // Campos que se suman a la cabecera de archivos del manuscrito que ya existen.
    archivos: {
      'Manuscrito/Obra1/Capítulo 3A.md': { route: 'Ruta A' },
      'Manuscrito/Obra1/Capítulo 3B.md': { route: 'Ruta B' },
    },
    // El orden manual del explorador del Manuscrito (§3): el orden de lectura. Lo que no está, al final por ruta.
    ordenDeLectura: [
      'Manuscrito/Obra1/Capítulo 1.md',
      'Manuscrito/Obra1/Capítulo 2.md',
      'Manuscrito/Obra1/Capítulo 3 Tormenta.md',
      'Manuscrito/Obra1/Capítulo 3A.md',
      'Manuscrito/Obra1/Capítulo 3B.md',
      'Manuscrito/Obra1/Capítulo 4.md',
      'Manuscrito/Obra1/Capítulo 5.md',
      'Manuscrito/Obra1/Capítulo 6.md',
      'Manuscrito/Obra2/Capítulo 1.md',
      'Manuscrito/Obra2/Capítulo 2.md',
      'Manuscrito/Obra3/Capítulo 1.md',
      'Manuscrito/Obra3/Capítulo 2.md',
      'Manuscrito/Obra3/Rebelde/Capítulo 3.md',
      'Manuscrito/Obra3/Rebelde/Capítulo 4.md',
      'Manuscrito/Obra3/Rebelde/Huida/Capítulo 5.md',
      'Manuscrito/Obra3/Rebelde/Huida/Capítulo 6.md',
      'Manuscrito/Obra3/Rebelde/Asedio/Capítulo 5.md',
      'Manuscrito/Obra3/Rebelde/Asedio/Capítulo 6.md',
      'Manuscrito/Obra3/Imperial/Capítulo 3.md',
      'Manuscrito/Obra3/Imperial/Capítulo 4.md',
      'Manuscrito/Obra3/Imperial/Capítulo 5 Lealtad.md',
      'Manuscrito/Obra3/Imperial/Capítulo 5 Engaño.md',
      'Manuscrito/Obra3/Imperial/Capítulo 6.md',
      'Manuscrito/Obra3/Imperial/Capítulo 7.md',
      'Manuscrito/Obra3/Neutral/Capítulo 3.md',
      'Manuscrito/Obra3/Neutral/Capítulo 4.md',
      'Manuscrito/Obra3/Interludio.md',
    ],
    // Archivos nuevos del manuscrito (van al final de `manuscrito`). Cada evento: su `id`, nombre, fecha (o `fechas`:
    // ancla y paradas), hora, lugar, presentes y, si los tiene, `route`, `branches`, `joins` o `global` (§7.4).
    // `sueltas`: las fechas escritas en la prosa, fuera de un evento (§7.6).
    manuscrito: [
      // ── Obra1: el clásico A y B, con la Tormenta y una ruta sin eventos (5.3) ──
      {
        archivo: 'Manuscrito/Obra1/Capítulo 2.md',
        historia: 'Obra1',
        texto: '[[Personaje2]] duda frente al cofre: abrirlo o dejarlo cerrado.',
        eventos: [{ id: 'ev-0003', nombre: 'Evento3', fecha: '1.2.516', presentes: ['Personaje2'], branches: ['Ruta A', 'Ruta B'] }],
      },
      {
        archivo: 'Manuscrito/Obra1/Capítulo 3 Tormenta.md',
        historia: 'Obra1',
        texto: 'La tormenta cae sobre [[Ciudad1]], abra o no el cofre.',
        eventos: [{ id: 'ev-0004', nombre: 'Tormenta', fecha: '8.2.516', lugar: 'Ciudad1', presentes: [], global: true }],
      },
      {
        archivo: 'Manuscrito/Obra1/Capítulo 5.md',
        historia: 'Obra1',
        texto: 'Sea cual sea su decisión, [[Personaje2]] vuelve a la plaza al amanecer.',
        eventos: [{ id: 'ev-0006', nombre: 'Evento6', fecha: '14.2.516', lugar: 'Ciudad1', presentes: ['Personaje2'], joins: ['Ruta A', 'Ruta B'] }],
      },
      {
        archivo: 'Manuscrito/Obra1/Capítulo 6.md',
        historia: 'Obra1',
        texto: 'La ciudad sigue como si nada.',
        eventos: [{ id: 'ev-0007', nombre: 'Evento7', fecha: '20.2.516', lugar: 'Ciudad1', presentes: ['Personaje2'] }],
      },
      // ── Obra2: dos fechas de Calendario2, que sigue a Calendario1 «uno tras otro» desde el 1.4.531 (5.3) ──
      {
        archivo: 'Manuscrito/Obra2/Capítulo 2.md',
        historia: 'Obra2',
        texto: 'El descenso dura semanas. Abajo, la puerta se cierra detrás de ellos.',
        eventos: [
          { id: 'ev-0201', nombre: 'El descenso', fecha: '3.1.1@abajo', presentes: [] },
          { id: 'ev-0202', nombre: 'La puerta de abajo', fecha: '20.2.1@abajo', presentes: [] },
        ],
      },
      // ── Obra3: la historia con ramas (5.2) ──
      {
        archivo: 'Manuscrito/Obra3/Capítulo 1.md',
        historia: 'Obra3',
        texto: 'La [[Carta1]] llega sellada a [[Ciudad1]]. [[Personaje8]] la abre delante de [[Personaje2]].\n\nEsa noche, el 3.3.530, nadie en la torre duerme.\n\nAl amanecer se reúne el consejo.',
        eventos: [
          { id: 'ev-0301', nombre: 'La carta sellada', fecha: '2.3.530', hora: '08:00', lugar: 'Ciudad1', presentes: ['Personaje8', 'Personaje2'] },
          { id: 'ev-0302', nombre: 'Consejo en la torre', fecha: '4.3.530', lugar: 'Ciudad1', presentes: ['Personaje8', 'Personaje2', 'Personaje3'] },
        ],
        sueltas: [{ fecha: '3.3.530', linea: 'Esa noche, el 3.3.530, nadie en la torre duerme.' }],
      },
      {
        archivo: 'Manuscrito/Obra3/Capítulo 2.md',
        historia: 'Obra3',
        texto: '[[Personaje2]] recuerda el naufragio de hace dieciocho años. [[Personaje3]] canta para no oír el río.\n\nEl puente está cortado: al norte, el bosque; al este, la corte; al sur, el puerto.',
        eventos: [
          { id: 'ev-0303', nombre: 'Recuerdo del naufragio', fecha: '1.6.512', lugar: 'Puerto1', presentes: ['Personaje2'] },
          { id: 'ev-0304', nombre: 'La canción', presentes: ['Personaje3'] },
          {
            id: 'ev-0305',
            nombre: 'El puente cortado',
            fecha: '6.3.530',
            hora: '18:00',
            lugar: 'Región1',
            presentes: ['Personaje8', 'Personaje2', 'Personaje3'],
            branches: ['Ruta Rebelde', 'Ruta Imperial', 'Ruta Neutral'],
          },
        ],
      },
      {
        archivo: 'Manuscrito/Obra3/Rebelde/Capítulo 3.md',
        historia: 'Obra3',
        texto: 'El campamento está en lo hondo del [[Bosque1]]. En el mercado, [[Personaje8]] reconoce a [[Personaje2]].',
        eventos: [
          { id: 'ev-0306', nombre: 'Campamento en el bosque', fecha: '8.3.530', lugar: 'Bosque1', presentes: ['Personaje8', 'Personaje3'] },
          { id: 'ev-0307', nombre: 'El mercado', fecha: '10.3.530', lugar: 'Ciudad2', presentes: ['Personaje8', 'Personaje2'], route: ['Ruta Rebelde', 'Ruta Imperial'] },
        ],
      },
      {
        archivo: 'Manuscrito/Obra3/Rebelde/Capítulo 4.md',
        historia: 'Obra3',
        texto: '[[Personaje9]] trae el plano de la muralla. Hay que elegir: huir por el río o atacar.',
        eventos: [
          { id: 'ev-0308', nombre: 'Plan de asalto', fecha: '11.3.530', lugar: 'Bosque1', presentes: ['Personaje8', 'Personaje3', 'Personaje9'], branches: ['Huida', 'Asedio'] },
        ],
      },
      {
        archivo: 'Manuscrito/Obra3/Rebelde/Huida/Capítulo 5.md',
        historia: 'Obra3',
        texto: 'Tres días río abajo, de noche.',
        eventos: [{ id: 'ev-0309', nombre: 'Fuga por el río', fechas: ['13.3.530', '16.3.530'], lugar: 'Región1', presentes: ['Personaje8'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Rebelde/Huida/Capítulo 6.md',
        historia: 'Obra3',
        texto: 'En el puerto nadie hace preguntas.',
        eventos: [{ id: 'ev-0310', nombre: 'Refugio en Puerto1', fecha: '18.3.530', lugar: 'Puerto1', presentes: ['Personaje8', 'Personaje2'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Rebelde/Asedio/Capítulo 5.md',
        historia: 'Obra3',
        texto: 'El asalto empieza antes del alba.',
        eventos: [{ id: 'ev-0311', nombre: 'Asalto a la muralla', fecha: '14.3.530', hora: '05:00', lugar: 'Ciudad1', presentes: ['Personaje3', 'Personaje9'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Rebelde/Asedio/Capítulo 6.md',
        historia: 'Obra3',
        texto: 'La fortaleza cae; [[Personaje9]] no vuelve.',
        eventos: [{ id: 'ev-0312', nombre: 'Caída de la fortaleza', fecha: '20.3.530', lugar: 'Ciudad1', presentes: ['Personaje3'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Imperial/Capítulo 3.md',
        historia: 'Obra3',
        texto: 'La reina recibe a [[Personaje2]] y a [[Personaje3]] en la sala grande.',
        eventos: [{ id: 'ev-0313', nombre: 'Audiencia con la reina', fecha: '9.3.530', lugar: 'Ciudad1', presentes: ['Personaje2', 'Personaje3'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Imperial/Capítulo 4.md',
        historia: 'Obra3',
        texto: 'Jurar de verdad o fingir: [[Personaje2]] tiene una noche para decidir.',
        eventos: [{ id: 'ev-0314', nombre: 'El juramento', fecha: '12.3.530', lugar: 'Ciudad1', presentes: ['Personaje2'], branches: ['Lealtad', 'Engaño'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Imperial/Capítulo 5 Lealtad.md',
        historia: 'Obra3',
        route: 'Lealtad',
        texto: 'Hace guardia en la puerta del palacio.',
        eventos: [{ id: 'ev-0315', nombre: 'Guardia de honor', fecha: '14.3.530', lugar: 'Ciudad1', presentes: ['Personaje2'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Imperial/Capítulo 5 Engaño.md',
        historia: 'Obra3',
        route: 'Engaño',
        texto: '[[Personaje9]] le pasa una carta falsa para la reina.',
        eventos: [{ id: 'ev-0316', nombre: 'La carta falsa', fecha: '14.3.530', lugar: 'Ciudad1', presentes: ['Personaje2', 'Personaje9'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Imperial/Capítulo 6.md',
        historia: 'Obra3',
        texto: 'Haya jurado o fingido, [[Personaje2]] está en la coronación.',
        eventos: [{ id: 'ev-0317', nombre: 'Coronación', fecha: '19.3.530', lugar: 'Ciudad1', presentes: ['Personaje2', 'Personaje3'], joins: ['Lealtad', 'Engaño'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Imperial/Capítulo 7.md',
        historia: 'Obra3',
        texto: 'Empieza el reinado nuevo.',
        eventos: [{ id: 'ev-0318', nombre: 'El nuevo reino', fecha: '22.3.530', lugar: 'Ciudad1', presentes: ['Personaje2'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Neutral/Capítulo 3.md',
        historia: 'Obra3',
        texto: 'El barco del norte zarpa con [[Personaje2]] a bordo.\n\nEl 12.3.530 ya no se ve la costa.',
        eventos: [{ id: 'ev-0319', nombre: 'El barco del norte', fecha: '9.3.530', lugar: 'Puerto1', presentes: ['Personaje2'] }],
        sueltas: [{ fecha: '12.3.530', linea: 'El 12.3.530 ya no se ve la costa.' }],
      },
      {
        archivo: 'Manuscrito/Obra3/Neutral/Capítulo 4.md',
        historia: 'Obra3',
        texto: 'Solo agua, hasta donde alcanza la vista.',
        eventos: [{ id: 'ev-0320', nombre: 'Mar abierto', fecha: '16.3.530', presentes: ['Personaje2'] }],
      },
      {
        archivo: 'Manuscrito/Obra3/Interludio.md',
        historia: 'Obra3',
        texto: 'A media tarde el sol se apaga. Pase lo que pase, en todas partes lo ven.',
        eventos: [{ id: 'ev-0321', nombre: 'Eclipse', fecha: '15.3.530', hora: '14:00', global: true, presentes: [] }],
      },
    ],
    carpetas: {
      'Worldbuilding/Eventos/Obra1': {},
      'Worldbuilding/Eventos/Obra2': {},
      'Worldbuilding/Eventos/Obra3': {},
      [R]: { family: 'routes' },
      [`${R}/Obra1`]: {},
      [`${R}/Obra3`]: {},
    },
    // Fichas nuevas: la de cada evento nuevo del manuscrito (§6.2, por su `id`), las de las rutas (§7.5; color de fábrica
    // salvo que se elija otro) y las del contexto (5.4).
    fichas: {
      [`${E}/Obra1/Evento3.md`]: { cab: { id: 'ev-0003' }, cuerpo: '' },
      [`${E}/Obra1/Tormenta.md`]: { cab: { id: 'ev-0004' }, cuerpo: '' },
      [`${E}/Obra1/Evento6.md`]: { cab: { id: 'ev-0006' }, cuerpo: '' },
      [`${E}/Obra1/Evento7.md`]: { cab: { id: 'ev-0007' }, cuerpo: '' },
      [`${E}/Obra2/El descenso.md`]: { cab: { id: 'ev-0201' }, cuerpo: '' },
      [`${E}/Obra2/La puerta de abajo.md`]: { cab: { id: 'ev-0202' }, cuerpo: '' },
      [`${E}/Obra3/La carta sellada.md`]: { cab: { id: 'ev-0301', image: imagen('carta-sellada') }, cuerpo: '' },
      [`${E}/Obra3/Consejo en la torre.md`]: { cab: { id: 'ev-0302' }, cuerpo: '' },
      [`${E}/Obra3/Recuerdo del naufragio.md`]: { cab: { id: 'ev-0303' }, cuerpo: '' },
      [`${E}/Obra3/La canción.md`]: { cab: { id: 'ev-0304' }, cuerpo: '' },
      [`${E}/Obra3/El puente cortado.md`]: { cab: { id: 'ev-0305', image: imagen('puente-cortado') }, cuerpo: '' },
      [`${E}/Obra3/Campamento en el bosque.md`]: { cab: { id: 'ev-0306', image: imagen('campamento-bosque') }, cuerpo: '' },
      [`${E}/Obra3/El mercado.md`]: { cab: { id: 'ev-0307' }, cuerpo: '' },
      [`${E}/Obra3/Plan de asalto.md`]: { cab: { id: 'ev-0308' }, cuerpo: '' },
      [`${E}/Obra3/Fuga por el río.md`]: { cab: { id: 'ev-0309' }, cuerpo: '' },
      [`${E}/Obra3/Refugio en Puerto1.md`]: { cab: { id: 'ev-0310', image: imagen('refugio-puerto') }, cuerpo: '' },
      [`${E}/Obra3/Asalto a la muralla.md`]: { cab: { id: 'ev-0311', 'part-of': L('Batalla1') }, cuerpo: '' },
      [`${E}/Obra3/Caída de la fortaleza.md`]: { cab: { id: 'ev-0312', image: imagen('caida-fortaleza') }, cuerpo: '' },
      [`${E}/Obra3/Audiencia con la reina.md`]: { cab: { id: 'ev-0313', image: imagen('audiencia-reina') }, cuerpo: '' },
      [`${E}/Obra3/El juramento.md`]: { cab: { id: 'ev-0314' }, cuerpo: '' },
      [`${E}/Obra3/Guardia de honor.md`]: { cab: { id: 'ev-0315' }, cuerpo: '' },
      [`${E}/Obra3/La carta falsa.md`]: { cab: { id: 'ev-0316' }, cuerpo: '' },
      [`${E}/Obra3/Coronación.md`]: { cab: { id: 'ev-0317' }, cuerpo: '' },
      [`${E}/Obra3/El nuevo reino.md`]: { cab: { id: 'ev-0318', image: imagen('nuevo-reino') }, cuerpo: '' },
      [`${E}/Obra3/El barco del norte.md`]: { cab: { id: 'ev-0319', image: imagen('barco-del-norte') }, cuerpo: '' },
      [`${E}/Obra3/Mar abierto.md`]: { cab: { id: 'ev-0320', status: 'draft', image: imagen('mar-abierto') }, cuerpo: '' },
      [`${E}/Obra3/Eclipse.md`]: { cab: { id: 'ev-0321', image: imagen('eclipse') }, cuerpo: '' },
      [`${R}/Obra1/Ruta A.md`]: { cab: { color: '' }, cuerpo: '' },
      [`${R}/Obra1/Ruta B.md`]: { cab: { color: '' }, cuerpo: '' },
      [`${R}/Obra3/Ruta Rebelde.md`]: { cab: { color: '' }, cuerpo: '' },
      [`${R}/Obra3/Ruta Imperial.md`]: { cab: { color: '' }, cuerpo: '' },
      [`${R}/Obra3/Ruta Neutral.md`]: { cab: { color: '', status: 'proposal' }, cuerpo: 'Un final que todavía es una idea.' },
      [`${R}/Obra3/Huida.md`]: { cab: { color: '' }, cuerpo: '' },
      [`${R}/Obra3/Asedio.md`]: { cab: { color: '' }, cuerpo: '' },
      [`${R}/Obra3/Lealtad.md`]: { cab: { color: '' }, cuerpo: '' },
      [`${R}/Obra3/Engaño.md`]: { cab: { color: '' }, cuerpo: '' },
      [`${U}/Ciudades/Ciudad2.md`]: { cab: { within: [L('Región1')] }, cuerpo: 'La ciudad del mercado.' },
      // 4d.3 (🔧): «por confirmar», para ver los cinco estados de canon en la pista (BRIEF-TIMELINE 3.6).
      [`${E}/Gran Helada.md`]: { cab: { when: ['1.12.529', '28.2.530'], status: 'unconfirmed' }, cuerpo: 'El invierno en que se heló el puerto.' },
      [`${E}/Duelo1.md`]: { cab: { when: '9.3.530', status: 'discarded' }, cuerpo: 'Un duelo que se sacó de la historia.' },
      [`${E}/Derrumbe de la puerta.md`]: { cab: { when: '2.2.1@abajo', stories: ['Obra2'] }, cuerpo: 'La puerta de abajo se derrumba.' },
    },
    // Campos que se suman a fichas que ya existen (ninguno estaba escrito).
    campos: {
      [`${H}/Eras/Era1.md`]: { date: ['1.1.400', '31.12.499'] },
      [`${H}/Eras/Era2.md`]: { date: '1.1.500' },
      [`${H}/Eras/Era3.md`]: { date: '1.1.530' },
      [`${E}/Guerras/Guerra1.md`]: { when: ['1.1.528', '30.6.531'] },
      [`${E}/Campañas/Campaña1.md`]: { when: ['1.2.530', '30.4.530'] },
      [`${E}/Batallas/Batalla1.md`]: { when: '14.3.530' },
      [`${E}/Batallas/Batalla2.md`]: { when: '20.3.530', status: 'proposal' },
      [`${P}/Secundarios/Personaje9.md`]: { birth: '12.12.470', death: '20.3.530' },
      [`${U}/Ciudades/Ciudad1.md`]: { founded: '1.1.312' },
    },
    // El nombre de los campos de fecha que la maqueta del códice no traía (anexo D), para la ficha.
    camposAlt: {
      'events:when': { nombre: 'Cuándo', tipo: 'fecha' },
      'history:date': { nombre: 'Fecha', tipo: 'fecha' },
      'locations:founded': { nombre: 'Fundación', tipo: 'fecha' },
      image: { nombre: 'Imagen', tipo: 'texto' },
      'routes:color': { nombre: 'Color', tipo: 'texto' },
    },
    // `.narralith/calendar.json` (§5.1): lo que la timeline necesita de cada calendario. La maqueta no los edita.
    calendarios: {
      principal: {
        meses: [
          ['Enero', 'ene', 31],
          ['Febrero', 'feb', 28],
          ['Marzo', 'mar', 31],
          ['Abril', 'abr', 30],
          ['Mayo', 'may', 31],
          ['Junio', 'jun', 30],
          ['Julio', 'jul', 31],
          ['Agosto', 'ago', 31],
          ['Septiembre', 'sep', 30],
          ['Octubre', 'oct', 31],
          ['Noviembre', 'nov', 30],
          ['Diciembre', 'dic', 31],
        ],
        // El día 1.1.1 es lunes.
        semana: [
          ['Lunes', 'L'],
          ['Martes', 'M'],
          ['Miércoles', 'X'],
          ['Jueves', 'J'],
          ['Viernes', 'V'],
          ['Sábado', 'S'],
          ['Domingo', 'D'],
        ],
        horas: 24,
        eras: [{ nombre: 'Era de la Corona', desde: 500 }],
        estaciones: [
          { nombre: 'Invierno', desde: '21.12', color: '#7aa2d6' },
          { nombre: 'Primavera', desde: '21.3', color: '#86b97a' },
          { nombre: 'Verano', desde: '21.6', color: '#d9b24c' },
          { nombre: 'Otoño', desde: '21.9', color: '#cf8550' },
        ],
        anuales: [
          { nombre: 'Año Nuevo', fecha: '1.1', clase: 'festival' },
          { nombre: 'Fiesta de la cosecha', fecha: '1.10', clase: 'festival' },
          { nombre: 'Noche de las estrellas', fecha: '12.8', clase: 'stellar' },
        ],
      },
      abajo: {
        meses: ['Ceniza', 'Brasa', 'Humo', 'Hollín', 'Escarcha', 'Niebla', 'Raíz', 'Musgo', 'Ámbar', 'Óxido'].map((m) => [m, null, 36]),
        semana: null,
        horas: 0,
        eras: [],
        estaciones: [],
        anuales: [],
        // Vínculo «uno tras otro» (§5.1): el 1.1.1 de Calendario2 es el 1.4.531 de Calendario1.
        vinculo: { con: 'principal', tipo: 'uno-tras-otro', desde: '1.4.531' },
      },
    },
  };

  window.CODICE = {
    sumasTimeline,
    LINAJE,
    categorias,
    tipos,
    tiposNuevos,
    campos,
    bloques,
    bloquesDeToda,
    datosVinculo,
    parentescos,
    clasesParentesco,
    estados,
    camposPropios,
    historias,
    carpetas,
    fichas,
    paginas,
    alternativas,
    manuscrito,
    jerarquias,
    historiasCarpeta,
    calendarios,
    notas,
    mapas,
  };
})();
