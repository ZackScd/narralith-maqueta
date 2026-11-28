// Decisiones de diseño por campo de relación o ubicación (vínculo). Clave: id del campo; `campo@familia` pisa para esa
// categoría de origen. inv = cómo se ve en la ficha apuntada (inversa calculada). pair = la otra cara escrita (⇄).
// sym = simétrica (la misma fila en las dos fichas). tree = campo padre (jerarquía). to = destino por tipo.
// data = datos del vínculo. many = cambia a varios valores. note = cambio propuesto.

export interface Rel {
  inv?: string;
  pair?: string;
  sym?: boolean;
  tree?: boolean;
  to?: string;
  data?: string;
  many?: boolean;
  note?: string;
}

export const REL: Record<string, Rel> = {
  // ── Personajes ────────────────────────────────────────────────────────────────────────────────────────────────────
  'lives-in': {
    inv: 'Residentes',
    data: 'desde · hasta',
    note: 'Uno a la vez; con desde/hasta guarda el historial de dónde vivió (fase 5).',
  },
  species: { inv: 'Individuos', to: 'Especie y sus tipos (no Clasificación ni Enfermedad)' },
  'species@society': { inv: '⇄ Culturas (de la especie)', pair: 'cultures' },
  'species@living-beings': {
    inv: 'Subespecies y variantes',
    tree: true,
    to: 'Especie y sus tipos (no Clasificación ni Enfermedad)',
  },
  lineage: {
    pair: 'members',
    to: 'Familia, Linaje, Dinastía, Clan',
    many: true,
    data: 'papel · desde · hasta',
    note: 'Se llama «Familia» en pantalla (antes «Linaje»). Admite varios (la de nacimiento y la de matrimonio). Es la otra cara de «Miembros» de esos grupos.',
  },
  origin: { inv: 'Originarios' },
  'origin@objects': { inv: 'Objetos originarios' },
  affiliations: {
    pair: 'members',
    to: 'Facciones y Grupos de personajes que no son de linaje (Pareja, Equipo, Tripulación, Banda)',
    data: 'papel · desde · hasta',
    note: 'Es la otra cara de «Miembros» de grupos y facciones: lo escrito en cualquiera de los dos lados se ve en los dos.',
  },
  relatives: {
    sym: true,
    data: 'parentesco (con su inverso)',
    note: 'Se llama «Parientes» en pantalla (antes «Familia», que choca con el tipo Familia). Cada vínculo lleva su parentesco: padre ↔ hijo/a, hermano/a ↔ hermano/a…',
  },
  partner: { sym: true, data: 'desde · hasta', note: 'Uno a la vez; con desde/hasta guarda el historial de parejas.' },
  allies: { sym: true, data: 'desde · hasta' },
  rivals: { sym: true, data: 'desde · hasta' },
  languages: { inv: 'Hablantes (personajes)', to: 'Idioma, Dialecto, Jerga, Lenguaje no verbal' },
  'languages@locations': { pair: 'spoken-in', to: 'Idioma, Dialecto, Jerga' },
  'languages@living-beings': { pair: 'speakers', to: 'Idioma, Dialecto, Jerga' },
  'languages@languages': {
    pair: 'language-family (en una Familia lingüística) · writing (en un Sistema de escritura)',
    to: 'Idioma, Dialecto, Jerga',
    note: 'Mismo campo, dos relaciones según el tipo: en una Familia lingüística es «contiene»; en un Sistema de escritura, «escribe».',
  },
  powers: { inv: 'Lo poseen', to: 'Sistemas de poder (cualquier tipo: técnica, hechizo, don…)' },

  // ── Ubicaciones ───────────────────────────────────────────────────────────────────────────────────────────────────
  within: {
    inv: 'Contiene',
    tree: true,
    note: 'La cabecera de la ficha muestra la cadena (Ciudad1 › Región1 › País1). Ya arma la vista «Por contención».',
  },
  biome: { inv: 'Lugares con este bioma', to: 'Bioma, Ecosistema' },
  'biome@living-beings': {
    inv: 'Especies del bioma',
    to: 'Bioma, Ecosistema',
    note: 'Repite «Hábitat» (que ya acepta biomas): sale del bloque Ecología; lo escrito se sigue leyendo.',
  },
  flora: { pair: 'habitat', to: 'Planta, Hongo y sus tipos' },
  fauna: { pair: 'habitat', to: 'Animal, Criatura extraordinaria, Especie inteligente y sus tipos' },
  resources: {
    pair: 'found-at (naturaleza) · produced-in (economía)',
    to: 'Naturaleza (Mineral, Material…) y Economía (Recurso, Mercancía)',
  },
  'resources@economy': { inv: 'Recurso de (sistemas económicos)' },
  'resources@nature': { inv: 'Abunda en (biomas)' },
  founder: { inv: 'Fundó' },
  'key-events': { pair: 'where', to: 'Sucesos' },
  'key-events@history': { pair: 'era', to: 'Sucesos' },
  'key-events@objects': { inv: 'Objetos clave', to: 'Sucesos' },
  moons: { pair: 'within (del satélite)', to: 'Satélite' },
  guardians: { inv: 'Custodia' },
  treasures: { inv: 'Escondido en', to: 'Objetos' },
  legends: { inv: 'Leyenda de', to: 'Mito, Leyenda, Folclore y sus tipos' },
  government: {
    inv: 'Gobierna',
    to: 'Gobierno y sus tipos, Casa noble',
    data: 'desde · hasta',
    note: 'Uno a la vez; con desde/hasta guarda los gobiernos que tuvo.',
  },
  'government@politics': { inv: 'Encabeza (sistema político)', to: 'Gobierno y sus tipos, Casa noble' },
  'government@factions': { inv: 'Encabeza (sistema político)', to: 'Gobierno y sus tipos, Casa noble' },
  owner: {
    pair: 'heirlooms (si el dueño es un grupo o una facción)',
    inv: 'Posesiones',
    data: 'desde · hasta',
    note: 'Uno a la vez; con desde/hasta se arma solo el historial de dueños (la tabla «Dueños anteriores» queda para dueños sin ficha).',
  },
  material: { inv: 'Se usa en', to: 'Material, Mineral y sus tipos' },
  inhabitants: {
    pair: 'region (culturas)',
    inv: 'Habita en (especies)',
    note: 'Con una cultura, es la otra cara de su «Región»; con una especie, se ve como «Habita en».',
  },
  religions: { inv: 'Se practica en', note: 'En un Templo o un Lugar sagrado es la otra cara de «Lugares sagrados» de la religión.' },
  'religions@factions': { pair: 'institutions', to: 'Religión y sus corrientes' },
  'religions@society': { pair: 'followers', to: 'Religión y sus corrientes' },
  'religions@religion': {
    pair: 'rites (en una práctica) · sacred-texts (en un texto sagrado)',
    inv: 'Corrientes y creencias',
    to: 'Religión y sus corrientes',
  },
  'local-factions': { inv: 'Presente en' },
  'notable-people': { inv: 'Personaje notable de' },
  connects: { inv: 'Pasos y caminos', note: 'Un camino, puente, frontera o ruta une lugares: el lugar ve todo lo que lo conecta.' },
  'connects@economy': { inv: 'Rutas comerciales que pasan' },
  'controlled-by': { inv: 'Controla', data: 'desde · hasta' },
  capital: {
    inv: 'Capital de',
    to: 'Ciudad, Pueblo, Aldea, Puerto, Fortaleza, Colonia, Campamento',
    data: 'desde · hasta',
    note: 'Coherencia (fase 4): la capital debería estar «Dentro de» la ficha; si no, alerta suave.',
  },
  ruler: { inv: 'Gobierna (gobernante de)', data: 'desde · hasta', note: 'Uno a la vez; con desde/hasta guarda la lista de gobernantes.' },
  currency: { inv: 'Se usa en', to: 'Moneda' },
  borders: { sym: true },
  territory: { inv: 'Territorio de' },
  'territory@factions': { inv: 'Dominado por', data: 'desde · hasta' },
  'territory@politics': { inv: 'Sistema político' },
  'territory@economy': { inv: 'Sistema económico' },
  'territory@technology': { inv: 'Redes y tecnologías' },
  laws: { inv: 'Rige en', to: 'Ley, Código legal, Constitución, Derecho' },
  'laws@politics': { inv: 'Forma parte de · rige en', to: 'Ley, Código legal, Constitución, Derecho' },
  offices: { inv: 'Cargo de', to: 'Cargo, Título' },
  staff: { inv: 'Trabaja en', data: 'papel · desde · hasta' },
  occupants: { inv: 'Ocupa', data: 'desde · hasta' },

  // ── Eventos ───────────────────────────────────────────────────────────────────────────────────────────────────────
  where: {
    pair: 'key-events',
    note: 'Un evento del manuscrito no lo escribe: su «Dónde» se calcula del texto (§6.2) y va al recorrido del lugar, no a «Hechos importantes».',
  },
  'where@religion': { inv: 'Ritos aquí' },
  'where@politics': { inv: 'Tratados firmados aquí' },
  participants: {
    inv: 'Participa en',
    data: 'papel',
    note: 'En la ficha de un personaje, «Participa en» suma los presentes de los eventos del manuscrito (calculados, §6.2).',
  },
  'participants@history': { inv: 'Aparece en relatos', data: 'papel' },
  'part-of': { inv: 'Incluye', tree: true, to: 'Sucesos', note: 'Arma la vista «Por pertenencia» de Eventos (Guerra › Campaña › Batalla).' },
  'related-events': { sym: true, to: 'Sucesos' },
  'related-events@history': { pair: 'accounts', to: 'Sucesos' },
  'related-events@politics': { pair: 'resulting-treaty', to: 'Sucesos' },
  witnesses: { inv: 'Testigo de' },
  accounts: { pair: 'related-events (del relato)', to: 'Historia y lore (relatos), Documento' },
  era: { pair: 'key-events (de la Era)', to: 'Era, Edad, Época' },
  'era@history': { inv: 'Relatos de la era', to: 'Era, Edad, Época' },
  sides: {
    pair: 'campaigns (facciones)',
    inv: 'Bando en',
    data: 'bando',
    note: 'Hoy no dice quién contra quién: cada vínculo lleva su bando (un texto: «Norte», «Sur»).',
  },
  victor: { inv: 'Venció en', note: 'Coherencia (fase 4): el vencedor debería estar entre los bandos.' },
  commanders: { inv: 'Comandó', data: 'bando' },
  'resulting-treaty': { pair: 'related-events (del tratado)', to: 'Tratado, Acuerdo' },
  departure: { inv: 'Viajes que salen de aquí' },
  destination: { inv: 'Viajes que llegan aquí' },
  stops: { inv: 'Escala de' },
  transport: { inv: 'Usado en viajes', to: 'Vehículo y sus tipos' },
  'affected-area': { inv: 'Catástrofes que lo afectaron' },
  'attributed-to': { inv: 'Se le atribuye' },

  // ── Facciones ─────────────────────────────────────────────────────────────────────────────────────────────────────
  leader: { inv: 'Lidera', data: 'desde · hasta', note: 'Uno a la vez; con desde/hasta guarda la lista de líderes.' },
  seat: { inv: 'Sede de' },
  'parent-org': {
    inv: 'Ramas y divisiones',
    tree: true,
    note: 'Arma una vista «Por organización» en Facciones (Ejército › División › Unidad), como «Por contención».',
  },
  'member-factions': { inv: 'Miembro de (alianzas)', data: 'desde · hasta' },
  'allied-factions': { sym: true, data: 'desde · hasta' },
  'enemy-factions': { sym: true, data: 'desde · hasta' },
  serves: { inv: 'Le sirven', data: 'desde · hasta' },
  equipment: { inv: 'Equipa a' },
  campaigns: { pair: 'sides', to: 'Conflicto y sus tipos' },
  heirlooms: { pair: 'owner', to: 'Objetos' },
  products: { inv: 'Lo ofrecen' },
  'goods-carried': { inv: 'Lo transportan' },
  'trade-routes': { inv: 'La usan', to: 'Ruta comercial' },
  'trade-partners': { sym: true },

  // ── Grupos de personajes ──────────────────────────────────────────────────────────────────────────────────────────
  members: {
    pair: 'lineage (grupos de linaje) · affiliations (los demás grupos y las facciones)',
    data: 'papel · desde · hasta',
    note: 'Es la tabla intermedia de la pertenencia. En una Familia, Linaje, Dinastía o Clan la ficha suma el árbol genealógico (fase 5).',
  },
  home: { inv: 'Hogar de' },
  'home@objects': { inv: 'Base de (vehículos)' },

  // ── Seres vivos ───────────────────────────────────────────────────────────────────────────────────────────────────
  habitat: {
    pair: 'flora · fauna (según el tipo de la especie)',
    note: 'Una planta o un hongo cae en «Flora» del lugar; lo demás, en «Fauna».',
  },
  classification: { inv: 'Incluye (especies)', tree: true, to: 'Clasificación' },
  predators: { pair: 'prey', to: 'Seres vivos' },
  prey: { pair: 'predators', to: 'Seres vivos' },
  cultures: { inv: 'Forma parte de la cultura', to: 'Cultura y Subcultura', note: 'En la ficha de una cultura sale agrupado por tipo (Costumbres, Platos, Subculturas…).' },
  'cultures@living-beings': { pair: 'species (de la cultura)', to: 'Cultura y Subcultura' },
  'cultures@history': { inv: 'Folclore', to: 'Cultura y Subcultura' },
  'cultures@languages': { inv: 'Convención de nombres', to: 'Cultura y Subcultura' },
  homeworld: { inv: 'Mundo de origen de' },
  agent: { inv: 'Enfermedades que causa', to: 'Agente y sus tipos' },
  affected: { inv: 'Le afecta' },
  treatments: { pair: 'treats', to: 'Medicina y sus tipos, Objetos (medicamento)' },
  outbreaks: { inv: 'Brote de', to: 'Epidemia, Catástrofe' },

  // ── Sociedad y cultura ────────────────────────────────────────────────────────────────────────────────────────────
  region: { pair: 'inhabitants', many: true, note: 'Admite varias (una cultura se extiende por varias regiones).' },
  language: { inv: 'Glosarios y términos', to: 'Idioma, Dialecto, Jerga' },
  'language@society': { pair: 'speakers', to: 'Idioma, Dialecto, Jerga' },
  'language@objects': { inv: 'Documentos en este idioma', to: 'Idioma, Dialecto, Jerga' },
  ingredients: { inv: 'Ingrediente de', to: 'Ingrediente, Seres vivos, Naturaleza, Alimento' },
  'derived-from': { inv: 'Da origen a' },
  'who-uses': { inv: 'Usa' },
  'who-uses@society': { inv: 'Vestimenta' },
  'who-uses@technology': { inv: 'Tecnologías que usa' },
  author: { inv: 'Obras', data: 'papel' },
  'taught-by': { inv: 'Enseña' },
  'places-of-learning': { inv: 'Se enseña aquí' },

  // ── Religión y creencias ──────────────────────────────────────────────────────────────────────────────────────────
  deities: { inv: 'Venerada por', to: 'Deidad, Semidiós, Espíritu, Demonio, Figura sagrada' },
  'sacred-places': { inv: 'Lugar sagrado de', note: 'Con «Religiones» de un Templo o un Lugar sagrado es la misma relación vista desde el lugar.' },
  'origin-myth': { inv: 'Mito de origen de', to: 'Mito y sus tipos' },
  'sacred-texts': { pair: 'religions (del texto sagrado)', to: 'Texto sagrado, Libro, Documento' },
  followers: {
    pair: 'religions (culturas y personajes)',
    inv: 'Cree en',
    note: 'Suma Personajes a sus destinos: un personaje dice su fe con «Religiones» (bloque Identidad).',
  },
  institutions: { pair: 'religions (de la organización)', to: 'Organización religiosa y sus tipos' },
  rites: { pair: 'religions (de la práctica)', to: 'Práctica y sus tipos' },
  pantheon: { inv: 'Deidades del panteón', tree: true, to: 'Panteón' },
  'divine-relations': { sym: true, data: 'parentesco (con su inverso)', note: 'Usa la misma lista de parentescos que «Parientes».' },

  // ── Historia y lore ───────────────────────────────────────────────────────────────────────────────────────────────
  place: { inv: 'Relatos que pasan aquí' },
  'told-by': { inv: 'Relatos que cuenta' },
  'preceded-by': { pair: 'followed-by', to: 'Era, Edad, Época', note: 'Con las dos caras, las eras forman una línea que la vista de Historia puede dibujar.' },
  'followed-by': { pair: 'preceded-by', to: 'Era, Edad, Época' },
  'tech-level': { pair: 'typical-tech', to: 'Nivel tecnológico' },
  'tech-level@history': { inv: 'Eras con este nivel', to: 'Nivel tecnológico' },
  prophet: { inv: 'Profecías que hizo' },
  concerns: { inv: 'Profecías sobre esta ficha' },
  'fulfilled-by': { inv: 'Cumple la profecía', to: 'Sucesos' },
  'kept-in': { inv: 'Se conserva aquí' },
  copies: { pair: 'contains-work', to: 'Documento y sus tipos' },

  // ── Política y leyes ──────────────────────────────────────────────────────────────────────────────────────────────
  holder: { inv: 'Cargos', data: 'desde · hasta', note: 'Uno a la vez; con desde/hasta guarda la lista de titulares.' },
  'answers-to': { inv: 'Le responden' },
  'enacted-by': { inv: 'Leyes que dictó' },
  'judged-by': { inv: 'Juzga' },
  signatories: { inv: 'Tratados firmados', data: 'papel' },

  // ── Economía ──────────────────────────────────────────────────────────────────────────────────────────────────────
  taxes: { inv: 'Se cobra en', to: 'Impuesto, Tributo' },
  issuer: { inv: 'Emite' },
  'what-it-is': { inv: 'Se comercia como' },
  'produced-in': { pair: 'resources (del lugar)' },
  'produced-in@technology': { inv: 'Se produce aquí' },
  tools: { inv: 'Lo usan (oficios)', to: 'Herramienta y objetos cotidianos' },
  guilds: { inv: 'Agrupa oficios', to: 'Gremio' },
  'levied-by': { inv: 'Cobra' },

  // ── Idiomas y escritura ───────────────────────────────────────────────────────────────────────────────────────────
  speakers: { pair: 'language (culturas) · languages (especies)' },
  writing: { pair: 'languages (del sistema de escritura)', to: 'Sistema de escritura' },
  'language-family': { pair: 'languages (de la familia lingüística)', tree: true, to: 'Familia lingüística' },
  'parent-language': { inv: 'Dialectos y jergas', tree: true, to: 'Idioma, Dialecto, Jerga' },
  'spoken-in': { pair: 'languages (del lugar)' },
  influences: { inv: 'Influyó en' },

  // ── Sistemas de poder ─────────────────────────────────────────────────────────────────────────────────────────────
  practitioners: { inv: 'Practica' },
  schools: { pair: 'power-system (de la escuela)', to: 'Escuela, Disciplina, Tradición' },
  techniques: {
    pair: 'school (de la técnica) · power-system (de la técnica)',
    to: 'Técnica, Hechizo, Ritual, Transformación',
  },
  affinities: { pair: 'power-system (de la afinidad)', to: 'Afinidad, Elemento' },
  'power-system': {
    pair: 'schools · techniques · affinities (según el tipo)',
    inv: 'Rangos',
    tree: true,
    to: 'Sistema de poder',
    note: 'Un Rango no tiene cara escrita en el sistema (allí «Rangos» es una tabla): se ve calculado.',
  },
  school: { pair: 'techniques (de la escuela)', tree: true, to: 'Escuela, Disciplina, Tradición' },
  'required-rank': { inv: 'Requerido por', to: 'Rango, Nivel' },
  opposes: { sym: true },
  combines: { sym: true },
  'inherited-by': { inv: 'Dones' },

  // ── Tecnología ────────────────────────────────────────────────────────────────────────────────────────────────────
  inventor: { inv: 'Inventó' },
  replaces: { inv: 'Reemplazada por' },
  'typical-tech': { pair: 'tech-level', to: 'Tecnología y sus tipos' },
  'energy-used': { inv: 'La usan', to: 'Energía, Fuente de energía, Red de energía' },
  'key-points': { inv: 'Punto clave de' },
  treats: { pair: 'treatments', to: 'Enfermedad y sus tipos, Seres vivos' },

  // ── Naturaleza ────────────────────────────────────────────────────────────────────────────────────────────────────
  'found-at': { pair: 'resources (del lugar)' },

  // ── Objetos y artefactos ──────────────────────────────────────────────────────────────────────────────────────────
  maker: { inv: 'Creó' },
  'location-now': { inv: 'Objetos aquí', data: 'desde · hasta', note: 'Uno a la vez; con desde/hasta guarda por dónde pasó el objeto. Un cuarto ve «Objetos aquí».' },
  wielder: { inv: 'Porta', data: 'desde · hasta' },
  crew: { inv: 'Tripula', data: 'papel · desde · hasta' },
  armament: { inv: 'Armamento de', to: 'Arma y sus tipos' },
  'based-on-tech': { inv: 'Dispositivos basados en esto' },
  addressee: { inv: 'Le escribieron' },
  'contains-work': { pair: 'copies' },
};

/** Campos nuevos o que cambian de tipo (filas extra en «Vínculos que salen», marcadas 🆕). */
export interface NewRel {
  field: string;
  label: string;
  where: string;
  to: string;
  card: string;
  inv: string;
  data?: string;
  note: string;
}

export const NEW_RELS: Record<string, NewRel[]> = {
  characters: [
    {
      field: 'religions',
      label: 'Religiones',
      where: 'Identidad',
      to: 'Religión y sus corrientes',
      card: 'N:M',
      inv: '⇄ «Fieles»',
      note: '🆕 Hoy un personaje no puede decir su fe. Reutiliza el campo `religions`.',
    },
    {
      field: 'cultures',
      label: 'Culturas',
      where: 'Identidad',
      to: 'Cultura y Subcultura',
      card: 'N:M',
      inv: 'Personajes de la cultura',
      note: '🆕 Hoy un personaje tiene especie pero no cultura. Reutiliza el campo `cultures`.',
    },
    {
      field: 'occupation',
      label: 'Ocupación',
      where: 'Situación actual',
      to: 'Oficio, Profesión',
      card: 'N:M',
      inv: 'Quiénes lo ejercen',
      data: 'desde · hasta',
      note: '🔁 Pasa de texto a relación. Un texto que ya estaba se ve marcado «no es un enlace» con «Convertir en enlace» o «Crear la ficha» (como hoy los nombres sueltos); no se pierde.',
    },
  ],
  factions: [
    {
      field: 'members',
      label: 'Miembros',
      where: 'Organización',
      to: 'Personajes',
      card: 'N:M',
      inv: '⇄ «Afiliaciones»',
      data: 'rango · desde · hasta',
      note: '🆕 Una facción no tenía a sus miembros (solo «Número de miembros»). Reutiliza el campo `members` de los grupos.',
    },
  ],
};

/** Campos de valor nuevos (no son vínculos). */
export const NEW_VALUES: Record<string, string[]> = {
  powers: [
    '🆕 **Tipos propuestos** (6.J): Fuente de poder · Recipiente · Proceso · Fase, hermanos bajo Sistema de poder; nacen con Sistema de poder y sugieren «Causas y efectos» y «Reglas del poder».',
  ],
  characters: [
    '🆕 **Muerte** `death` (fecha), en Identidad, tras Nacimiento. Hoy la muerte es el final del rango de Nacimiento (§6.7); un campo aparte se lee mejor, es una columna de la planilla y es lo que pide la alerta «aparece después de morir» (§6.6, ⏳).',
  ],
};

/** Etiquetas que cambian en pantalla (la clave del archivo no cambia). */
export const RELABEL: Record<string, string> = {
  relatives: 'Parientes',
  lineage: 'Familia',
};

/** Qué guarda cada categoría (de la tabla «¿Dónde va cada cosa?» del brief §6.7). */
export const WHAT: Record<string, string> = {
  characters: 'Quién: un individuo con nombre (también un dragón con nombre).',
  locations: 'Un lugar concreto donde se puede estar.',
  events: 'Algo que pasó en un momento. Las fichas del manuscrito las crea la app (§6.2); los sucesos sueltos se crean a mano.',
  factions: 'Gente organizada, con estructura y fines.',
  'character-groups': 'Un grupo de personas sin organización formal: una familia, una pareja, una tripulación.',
  'living-beings': 'Qué clase de ser es (biología): especies, animales, plantas, enfermedades.',
  society: 'Cómo vive la gente: culturas, costumbres, platos, fiestas.',
  religion: 'En qué se cree: religiones, deidades, ritos.',
  history: 'Lo que se cuenta del pasado: eras, mitos, profecías, crónicas.',
  politics: 'Cómo se gobierna y qué se permite: sistemas, cargos, leyes, tratados.',
  economy: 'Dinero, comercio y trabajo: monedas, recursos, oficios, impuestos.',
  languages: 'Cómo se habla y se escribe: idiomas, alfabetos, glosarios.',
  powers: 'Poderes que dependen de quien los usa: la magia y sus escuelas.',
  technology: 'Saber hacer y sistemas que cualquiera puede usar.',
  nature: 'Medio físico no vivo, como clase: biomas, minerales, fenómenos.',
  objects: 'Una cosa concreta que se puede tener.',
  routes: 'Las rutas de la historia (§7.4). Categoría de sistema: la crea la app.',
};
