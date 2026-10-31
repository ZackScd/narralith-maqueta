// Maqueta desechable (brief §12 P(c)): Worldbuilding, VISTA NUEVA. Propuesta en worldbuilding-nodos.md y
// worldbuilding-catalogo.md: familias → subcategorías → fichas, catálogo navegable para añadir, campos que se
// agregan y se quitan, quitar categoría y vista por contención. Todo vive en memoria: recargar vuelve al ejemplo.
// No es código de la app. Usa de maqueta.js: $, $$, body, abrir, cerrarTodo, ponerPanel, actualizarPlegar.
(() => {
  // ───────── Catálogo (el mismo de worldbuilding-catalogo.md) ─────────
  // Árbol: dos espacios por nivel. «A · B» son hermanos y comparten lo de abajo. (x, y) = sinónimos para buscar.
  // «← texto» = nota. «*» = de sistema: lo crea la app sola y no se elige.
  const CATALOGO = [
    { id: 'personajes', nombre: 'Personajes', base: 'Personaje', nace: ['Rol', 'Nacimiento', 'Vive en'],
      regla: 'Quién: un individuo con nombre, o un grupo de personas sin organización formal.', arbol: `
Personaje
  Protagonista · Antagonista · Secundario · Incidental · Narrador · Histórico · Mencionado
Grupo de personajes ← gente unida sin organización formal; si la tiene, es una Facción
  Familia · Linaje · Dinastía · Clan · Pareja · Equipo · Tripulación · Banda` },
    { id: 'ubicaciones', nombre: 'Ubicaciones', base: 'Ubicación', nace: ['Dentro de', 'Clima'],
      regla: 'Un lugar concreto donde se puede estar. Sirve para las marcas de lugar y los pins del mapa.', arbol: `
Universo
  Plano de existencia (Dimensión)
  Constelación
  Galaxia
    Nebulosa
    Sistema estelar (Sistema solar)
      Estrella · Cinturón de asteroides · Estación espacial
      Planeta (Mundo)
        Satélite (Luna)
        Océano
          Mar
            Golfo · Bahía · Estrecho · Arrecife
        Continente
          Isla · Archipiélago
          Cordillera
            Montaña · Volcán · Paso de montaña
          Bosque · Selva · Desierto · Llanura · Valle · Pantano · Tundra · Glaciar
          Río · Lago · Cascada
          Cueva (Caverna)
          Ruinas · Mazmorra · Lugar sagrado · Lugar prohibido
          País (Nación, Estado) · Reino · Imperio
            Región · Provincia · Ducado · Condado
              Camino · Puente · Frontera
              Ciudad · Pueblo · Aldea · Puerto · Fortaleza · Colonia · Campamento
                Distrito · Barrio
                  Calle · Plaza · Mercado · Parque
                  Edificio
                    Vivienda · Palacio · Castillo · Templo · Taberna · Posada · Tienda · Taller · Escuela · Biblioteca · Hospital · Cuartel · Prisión · Faro · Torre
                      Planta (Piso)
                        Habitación · Sala · Pasillo · Sótano · Ático` },
    { id: 'eventos', nombre: 'Eventos', base: 'Suceso', nace: ['Cuándo', 'Dónde', 'Participantes'],
      regla: 'Algo que pasó en un momento. Los del manuscrito se crean solos; los de fuera del texto, a mano.', arbol: `
*Evento del manuscrito ← lo crea la app desde el texto (§6.2)
Suceso ← fuera del texto; con fecha, aparece en la timeline
  Suceso histórico
    Fundación · Descubrimiento · Migración · Coronación · Revolución · Caída · Firma de un tratado
  Conflicto
    Guerra
      Campaña
        Batalla · Asedio · Escaramuza · Emboscada
    Rebelión · Revuelta · Golpe de Estado · Duelo
  Suceso personal
    Nacimiento · Boda · Muerte · Desaparición · Viaje
  Catástrofe
    Terremoto · Erupción · Inundación · Sequía · Tormenta · Epidemia · Hambruna
  Suceso extraordinario
    Aparición · Milagro · Anomalía` },
    { id: 'facciones', nombre: 'Facciones', base: 'Facción', nace: ['Resumen', 'Líder', 'Sede'],
      regla: 'Gente organizada, con estructura y fines.', arbol: `
Alianza · Coalición ← agrupa otras facciones
Gobierno
  Consejo · Ministerio · Parlamento · Corte · Tribunal
Partido · Movimiento político
Casa noble
  Rama de la casa
Fuerza armada
  Ejército · Armada · Guardia · Milicia · Orden de caballería · Mercenarios
    División · Regimiento
      Unidad · Escuadrón
  Servicio de inteligencia
Organización económica
  Gremio · Compañía · Banco · Sindicato
    Sede local · Sucursal
Organización religiosa
  Iglesia · Orden religiosa · Culto · Secta
    Comunidad
Organización clandestina
  Sociedad secreta · Red criminal · Banda · Grupo insurgente
    Célula
Organización civil
  Academia · Universidad · Hermandad · Asociación · Fundación` },
    { id: 'seres', nombre: 'Seres vivos', base: 'Especie', nace: ['Hábitat', 'Dieta', 'Tamaño', 'Esperanza de vida'],
      regla: 'Qué clase de ser es (biología), no quién es.', arbol: `
Especie inteligente ← humanos, elfos, androides: los que tienen cultura
  Subespecie · Variante
Animal
  Mamífero · Ave · Reptil · Anfibio · Pez · Insecto · Arácnido · Molusco
Planta
  Árbol · Arbusto · Hierba · Flor · Alga · Cultivo
Hongo
Criatura extraordinaria
  Monstruo · Criatura mágica · No muerto · Espíritu · Elemental · Constructo
Clasificación ← para agrupar especies: familia biológica, orden…
Enfermedad
  Agente
    Virus · Bacteria · Parásito · Agente sobrenatural` },
    { id: 'sociedad', nombre: 'Sociedad y cultura', base: 'Cultura', nace: ['Región', 'Especie', 'Idioma'],
      regla: 'Cómo vive la gente.', arbol: `
Cultura ← un pueblo y su modo de vida
  Subcultura
Estructura social
  Clase social · Casta · Estamento
Costumbre
  Saludo · Norma · Tabú · Etiqueta
Tradición
  Festividad · Ceremonia · Rito de paso · Rito funerario
Gastronomía
  Plato · Bebida · Ingrediente
Vestimenta
  Traje tradicional · Moda · Uniforme
Arte y entretenimiento
  Corriente artística · Obra · Juego · Deporte
Educación
  Sistema educativo · Disciplina académica
Vida cotidiana
  Rutina · Vivienda típica · Ocio` },
    { id: 'religion', nombre: 'Religión y creencias', base: 'Religión', nace: ['Deidades', 'Lugares sagrados', 'Mito de origen'],
      regla: 'En qué se cree. Quiénes se organizan (iglesias, órdenes) están en Facciones.', arbol: `
Religión
  Corriente · Herejía
Panteón
  Deidad (Dios, Diosa) · Semidiós · Espíritu · Demonio · Figura sagrada
Creencia ← sobre la muerte, el alma, el destino, el origen
Doctrina
  Mandamiento · Dogma
Práctica
  Rito · Oración · Ofrenda · Sacrificio · Peregrinación
Texto sagrado` },
    { id: 'historia', nombre: 'Historia y lore', base: 'Relato', nace: ['Era', 'Fecha', 'Lugar', 'Veracidad'],
      regla: 'Lo que se cuenta del pasado.', arbol: `
Era
  Edad · Época
Mito
  Mito de creación (Cosmogonía) · Mito de destrucción · Mito de héroes · Mito de origen
Leyenda
Profecía
Crónica · Testimonio · Registro histórico ← lo que se cuenta; el libro físico es un Objeto
Folclore
  Cuento · Superstición · Refrán · Canción popular` },
    { id: 'politica', nombre: 'Política y leyes', base: 'Sistema político', nace: ['Forma', 'Territorio', 'Gobierno'],
      regla: 'Cómo se gobierna y qué se permite (sistemas, no grupos).', arbol: `
Sistema político ← monarquía, república… son opciones de su campo Forma
Cargo · Título ← el cargo, no la persona
Código legal · Constitución
  Ley
Derecho
Delito
  Castigo
Tratado · Acuerdo
Procedimiento judicial` },
    { id: 'economia', nombre: 'Economía', base: 'Sistema económico', nace: ['Moneda', 'Territorio'],
      regla: 'Dinero, comercio y trabajo.', arbol: `
Sistema económico
Moneda
  Denominación
Recurso · Mercancía ← lo que se produce, se compra o se vende
Oficio · Profesión
Ruta comercial
Impuesto · Tributo` },
    { id: 'idiomas', nombre: 'Idiomas y escritura', base: 'Idioma', nace: ['Hablantes', 'Escritura'],
      regla: 'Cómo habla y escribe la gente.', arbol: `
Familia lingüística
  Idioma
    Dialecto · Jerga
Sistema de escritura ← alfabeto, silabario, ideogramas: opciones de un campo
Glosario
  Término
Convención de nombres ← nombres propios, apellidos, topónimos, gentilicios
Lenguaje no verbal
  Lenguaje de señas · Código · Señal` },
    { id: 'poder', nombre: 'Sistemas de poder', base: 'Sistema de poder', nace: ['Fuente', 'Quién puede usarlo', 'Costo / límite'],
      regla: 'Poderes que dependen de quien los usa.', arbol: `
Sistema de poder ← la fuente: una magia, una energía
  Escuela · Disciplina · Tradición
    Técnica · Hechizo (Conjuro) · Ritual · Transformación
  Rango · Nivel
  Afinidad · Elemento
Don ← habilidad innata de un linaje o una especie` },
    { id: 'tecnologia', nombre: 'Tecnología', base: 'Tecnología', nace: ['Nivel tecnológico', 'Quién la usa', 'Desde'],
      regla: 'Saber hacer y sistemas que cualquiera puede usar. El aparato concreto es un Objeto.', arbol: `
Nivel tecnológico
Invento · Técnica de fabricación
Energía
  Fuente de energía · Red de energía
Infraestructura
  Red de transporte · Red de comunicación · Agua y saneamiento
Medicina
  Tratamiento · Procedimiento
Tecnología militar
  Sistema de defensa · Sistema de vigilancia` },
    { id: 'naturaleza', nombre: 'Naturaleza', base: 'Elemento natural', nace: ['Dónde se encuentra', 'Rareza'],
      regla: 'Medio físico no vivo, como clase (un bosque con nombre es una Ubicación).', arbol: `
Bioma
  Ecosistema
Clima
  Fenómeno meteorológico ← monzón, niebla perpetua (una tormenta concreta es un Suceso)
Mineral
  Roca · Metal · Gema · Cristal
Material ← derivados: aleaciones, tintes, fibras
Fenómeno natural
  Marea · Aurora · Anomalía
Fenómeno astronómico
  Eclipse · Cometa · Lluvia de estrellas · Alineación` },
    { id: 'objetos', nombre: 'Objetos y artefactos', base: 'Objeto', nace: ['Dueño', 'Origen', 'Material'],
      regla: 'Una cosa concreta que se puede tener.', arbol: `
Objeto cotidiano
  Herramienta · Utensilio · Mueble · Instrumento musical · Juguete
Vestimenta y adornos
  Prenda · Joya · Accesorio
Arma
  Arma blanca · Arma a distancia · Arma de fuego · Arma de asedio · Arma especial
Armadura y protección
  Armadura · Escudo · Casco
Vehículo
  Terrestre · Acuático · Aéreo · Espacial
Dispositivo
Consumible
  Alimento · Bebida · Medicamento · Poción · Veneno · Sustancia · Combustible
Artefacto
  Reliquia · Objeto mágico · Objeto maldito · Catalizador
Documento
  Carta · Libro · Mapa · Plano · Registro
Obra de arte ← el cuadro concreto; la obra como cultura está en Sociedad` },
    { id: 'rutas', nombre: 'Rutas', base: 'Ruta', nace: ['Descripción'], sistema: true,
      regla: 'Las líneas alternativas de la historia. La categoría aparece sola con la primera decisión.', arbol: `
*Ruta ← la crea la app al escribir la primera decisión (§7.4)` },
  ];

  // ───────── Campos ─────────
  const TIPO_CAMPO = { texto: 'texto corto', largo: 'texto largo', fecha: 'fecha', ubicacion: 'ubicación', relacion: 'relación', lista: 'lista de opciones', kv: 'clave–valor', tabla: 'tabla', imagen: 'imagen' };
  const lista = (s) => s.split(', ').map((x) => [x.slice(0, x.lastIndexOf(':')), x.slice(x.lastIndexOf(':') + 1)]);
  // Campos de los tipos base de todas las familias.
  const CAMPOS_BASE = 'Rol:lista, Nacimiento:fecha, Vive en:ubicacion, Dentro de:ubicacion, Clima:largo, Cuándo:fecha, Dónde:ubicacion, Participantes:relacion, Resumen:largo, Líder:relacion, Sede:ubicacion, Hábitat:ubicacion, Dieta:texto, Tamaño:texto, Esperanza de vida:texto, Región:ubicacion, Especie:relacion, Idioma:relacion, Deidades:relacion, Lugares sagrados:ubicacion, Mito de origen:relacion, Era:relacion, Fecha:fecha, Lugar:ubicacion, Veracidad:lista, Forma:lista, Territorio:ubicacion, Gobierno:relacion, Moneda:relacion, Hablantes:relacion, Escritura:relacion, Fuente:texto, Quién puede usarlo:largo, Costo / límite:largo, Nivel tecnológico:relacion, Quién la usa:relacion, Desde:fecha, Dónde se encuentra:ubicacion, Rareza:lista, Dueño:relacion, Origen:ubicacion, Material:relacion, Descripción:largo, Tipo:lista, Población:texto, Ocupantes:relacion, Propietario:relacion, Accesos:texto, Mobiliario:largo, Estadísticas:kv';
  // Bloques del menú «+ Campo». Las familias que no traen bloques usan «General»: los de su tipo base.
  const BLOQUES = {
    personajes: {
      Identidad: 'Nombre completo:texto, Rol:lista, Nacimiento:fecha, Especie:relacion, Linaje:relacion, Procedencia:ubicacion, Afiliaciones:relacion',
      Apariencia: 'Aspecto general:largo, Rostro:texto, Cabello:texto, Vestimenta:largo, Marcas y cicatrices:texto',
      Psicología: 'Temperamento:texto, Virtudes:largo, Defectos:largo, Miedos:largo, Deseos:largo, Valores:largo, Contradicciones:largo',
      Antecedentes: 'Infancia:largo, Familia:relacion, Formación:largo, Hechos que lo marcaron:largo',
      Capacidades: 'Habilidades:kv, Idiomas:relacion, Debilidades:largo',
      'Situación actual': 'Vive en:ubicacion, Ocupación:texto, Pertenencias:tabla',
      Arco: 'Motivación:largo, Objetivo:largo, Conflicto interno:largo, Estado inicial:largo, Estado final:largo',
      Voz: 'Forma de hablar:largo, Muletillas:texto, Gestos:texto',
    },
    ubicaciones: {
      General: 'Dentro de:ubicacion, Clima:largo, Fundación:fecha, Estado:lista',
      Población: 'Población:texto, Culturas:relacion, Idiomas:relacion',
      Gobierno: 'Gobierno:relacion, Leyes locales:relacion, Jurisdicción:texto',
      Economía: 'Actividades:largo, Comercio:relacion, Recursos:relacion',
      Interior: 'Accesos:texto, Mobiliario:largo, Ocupantes:relacion, Propietario:relacion',
    },
    eventos: { General: 'Cuándo:fecha, Dónde:ubicacion, Participantes:relacion, Causas:largo, Consecuencias:largo, Fuentes:relacion' },
    seres: {
      General: 'Hábitat:ubicacion, Dieta:texto, Tamaño:texto, Esperanza de vida:texto',
      Biología: 'Anatomía:largo, Reproducción:largo, Adaptaciones:largo',
      Comportamiento: 'Inteligencia:texto, Organización social:largo, Comunicación:largo',
    },
    objetos: { General: 'Dueño:relacion, Origen:ubicacion, Material:relacion, Descripción:largo', Uso: 'Estadísticas:kv, Historial de dueños:tabla, Poderes:relacion' },
  };
  const CAMPO = Object.fromEntries([CAMPOS_BASE, ...Object.values(BLOQUES).flatMap(Object.values)].flatMap(lista));
  const CAMPO_PROPIO = {};
  const tipoDe = (c) => (typeof c === 'string' ? CAMPO[c] || CAMPO_PROPIO[c] || 'texto' : c.propio || CAMPO[c.n] || CAMPO_PROPIO[c.n] || 'texto');
  // Algunos tipos nacen con campos propios del tipo (el resto, con los de su carpeta madre o su familia).
  const NACE_TIPO = {};
  [['Ciudad · Pueblo · Aldea · Puerto · Fortaleza · Colonia · Campamento', 'Dentro de, Clima, Población, Gobierno'],
    ['País · Reino · Imperio', 'Dentro de, Gobierno, Población'],
    ['Edificio · Vivienda · Palacio · Castillo · Templo · Taberna · Posada · Tienda · Taller · Escuela · Biblioteca · Hospital · Cuartel · Prisión · Faro · Torre', 'Dentro de, Propietario, Ocupantes'],
    ['Habitación · Sala · Pasillo · Sótano · Ático', 'Dentro de, Accesos, Mobiliario, Ocupantes'],
    ['Arma · Arma blanca · Arma a distancia · Arma de fuego · Arma de asedio · Arma especial', 'Dueño, Origen, Material, Estadísticas'],
  ].forEach(([ts, cs]) => ts.split(' · ').forEach((t) => (NACE_TIPO[t] = cs.split(', '))));
  const INVERSA = { 'Dentro de': 'Contiene', 'Vive en': 'Habitantes', Hábitat: 'Especies que viven aquí', Dueño: 'Pertenencias', Origen: 'Objetos de aquí', Ocupantes: 'Ocupa', Especie: 'Miembros de la especie', Dónde: 'Sucesos aquí' };

  // ───────── Árbol del catálogo ─────────
  const sinTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const slug = (t) => sinTildes(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const es = (a, b) => a.localeCompare(b, 'es');
  function parsear(txt, fam) {
    const raiz = { hijos: [] };
    const pila = [{ nivel: -1, g: raiz }];
    txt.split('\n').filter((l) => l.trim()).forEach((l, i) => {
      const nivel = l.match(/^ */)[0].length / 2;
      const [texto, nota] = l.trim().split(' ← ');
      const tipos = texto.replace(/^\*/, '').split(' · ').map((t) => {
        const m = t.match(/^(.*?)(?: \((.*)\))?$/);
        return { nombre: m[1], sin: m[2] ? m[2].split(', ') : [] };
      });
      while (pila.at(-1).nivel >= nivel) pila.pop();
      const padre = pila.at(-1).g;
      const g = { k: fam + ':' + i, fam, tipos, nota, sistema: texto.startsWith('*'), hijos: [], padre: padre === raiz ? null : padre };
      padre.hijos.push(g);
      pila.push({ nivel, g });
    });
    return raiz.hijos;
  }
  const FAM = {};
  const TIPOS = {};
  CATALOGO.forEach((f, i) => {
    f.sw = (i % 5) + 1;
    f.grupos = parsear(f.arbol, f.id);
    FAM[f.id] = f;
    const recorrer = (gs) => gs.forEach((g) => {
      g.tipos.forEach((t) => (TIPOS[f.id + ':' + t.nombre] = { ...t, fam: f.id, grupo: g }));
      recorrer(g.hijos);
    });
    recorrer(f.grupos);
  });
  const ruta = (g) => { const r = []; for (let p = g.padre; p; p = p.padre) r.unshift(p.tipos[0].nombre); return r; };
  const debajo = (g) => g.hijos.flatMap((h) => [h, ...debajo(h)]);
  const bloquesDe = (famId) => (BLOQUES[famId]
    ? Object.fromEntries(Object.entries(BLOQUES[famId]).map(([b, s]) => [b, lista(s)]))
    : { General: [...FAM[famId].nace, 'Descripción'].map((c) => [c, tipoDe(c)]) });

  // ───────── Proyecto de ejemplo: plantilla básica + dos familias agregadas desde el catálogo ─────────
  // Nodo: { nombre, fam, tipo (null en la raíz de la familia), desc, hijos, fichas, mas, menos }. Los campos con que
  // nacen sus fichas se heredan de la madre (la raíz, del catálogo); «mas» y «menos» son lo que agrega o quita aquí.
  // El ejemplo se escribe con la lista final de cada carpeta («campos») y al cargar se pasa a mas / menos.
  const N = (nombre, fam, tipo, desc, hijos = [], fichas = [], campos = null) => ({ nombre, fam, tipo, desc, hijos, fichas, mas: [], menos: [], campos });
  const F = (nombre, campos, extra = {}) => ({ nombre, alias: [], campos: campos.map(([n, v, propio]) => ({ n, v, propio })), ...extra });
  const PROYECTO = [
    N('Personajes', 'personajes', null, 'Quienes viven la historia.', [
      N('Protagonistas', 'personajes', 'Protagonista', '', [], [
        F('Personaje1', [['Rol', 'protagonista'], ['Nacimiento', '489-02-03'], ['Vive en', '[[Ciudad1]]'], ['Especie', '[[Especie1]]'], ['Campo1', 'un dato que solo esta ficha necesita', 'texto']], { alias: ['Alias1', 'Alias2'], img: 'personaje1.png' }),
        F('Personaje2', [['Rol', 'protagonista'], ['Nacimiento', '491-06-10'], ['Vive en', '[[Ciudad1]]']]),
      ]),
      N('Antagonistas', 'personajes', 'Antagonista', '', [], [F('Personaje3', [['Rol', 'antagonista'], ['Nacimiento', '480-11-02'], ['Vive en', '[[Región2]]']])]),
      N('Secundarios', 'personajes', 'Secundario', '', [], [F('Personaje4', [['Rol', 'secundario'], ['Nacimiento', '490-02-31'], ['Vive en', '[[Región2]]']])]),
      N('Incidentales', 'personajes', 'Incidental', '', [], [F('Personaje12', [['Rol', 'incidental'], ['Vive en', '[[Ciudad1]]']])], ['Rol', 'Vive en']),
    ], [F('Personaje6', [['Rol', ''], ['Nacimiento', ''], ['Vive en', '']])]),
    N('Ubicaciones', 'ubicaciones', null, 'Los lugares de la historia.', [
      N('Regiones', 'ubicaciones', 'Región', '', [], [
        F('Región1', [['Dentro de', ''], ['Clima', 'cómo es el clima']]),
        F('Región2', [['Dentro de', ''], ['Clima', 'cómo es el clima']]),
      ]),
      N('Ciudades', 'ubicaciones', 'Ciudad', 'Sin País ni Continente: no hacen falta.', [
        N('Edificios', 'ubicaciones', 'Edificio', '', [], [F('Lugar1', [['Dentro de', '[[Ciudad1]]'], ['Propietario', ''], ['Ocupantes', '[[Personaje12]]']])], [...NACE_TIPO.Edificio]),
      ], [
        F('Ciudad1', [['Dentro de', '[[Región1]]'], ['Clima', 'cómo es el clima'], ['Población', 'cuántos viven aquí'], ['Gobierno', '']], { img: 'ciudad1.png' }),
        F('Ciudad2', [['Dentro de', '[[Región2]]'], ['Clima', 'cómo es el clima'], ['Población', ''], ['Gobierno', '']]),
      ], [...NACE_TIPO.Ciudad]),
    ]),
    N('Eventos', 'eventos', null, 'Lo que pasa. Los eventos del manuscrito se crean solos; los sucesos de fuera del texto, a mano.', [
      N('Sucesos históricos', 'eventos', 'Suceso histórico', '', [], [F('Suceso1', [['Cuándo', '120-01-03'], ['Dónde', '[[Ciudad1]]'], ['Participantes', '']])]),
    ], [
      F('Evento6', [['Tipo', 'Tipo1'], ['Descripción', 'qué pasa en este evento, en pocas palabras']], { manuscrito: { cuando: '512-03-10 → 512-03-12', donde: '[[Ciudad1]] → [[Región2]]', presentes: '[[Personaje1]] [[Personaje2]]', cap: 'Capítulo 3' } }),
      F('Evento7', [['Tipo', 'Tipo2'], ['Descripción', 'qué pasa en este evento, en pocas palabras']], { manuscrito: { cuando: '512-03-12 · 9:00', donde: '[[Región2]]', presentes: '[[Personaje1]] [[Personaje12]]', cap: 'Capítulo 4' } }),
      F('Evento16', [['Tipo', 'Tipo2'], ['Descripción', 'lo que se escribió cuando el evento estaba en el texto']], { manuscrito: { huerfano: true } }),
    ]),
    N('Seres vivos', 'seres', null, 'Agregada desde el catálogo.', [
      N('Especies inteligentes', 'seres', 'Especie inteligente', '', [], [
        F('Especie1', [['Hábitat', '[[Región1]]'], ['Dieta', ''], ['Tamaño', ''], ['Esperanza de vida', 'cuántos años vive']]),
        F('Especie2', [['Hábitat', '[[Región2]]'], ['Dieta', ''], ['Tamaño', ''], ['Esperanza de vida', '']]),
      ]),
    ]),
    N('Objetos y artefactos', 'objetos', null, 'Agregada desde el catálogo.', [
      N('Armas', 'objetos', 'Arma', '', [], [F('Arma1', [['Dueño', '[[Personaje1]]'], ['Origen', '[[Ciudad2]]'], ['Material', ''], ['Estadísticas', 'Clave1: valor1 · Clave2: valor2']])], [...NACE_TIPO.Arma]),
      N('Artefactos', 'objetos', 'Artefacto', '', [], [F('Artefacto1', [['Dueño', '[[Personaje1]]'], ['Origen', '[[Ciudad2]]'], ['Material', '']])]),
    ]),
    N('Rutas', 'rutas', null, 'Apareció sola con la primera decisión del manuscrito.', [], [
      F('Ruta1', [['Descripción', 'qué cambia en esta ruta respecto de la principal']], { ruta: { nace: 'Evento6 · 512-03-10 · Capítulo 3', une: 'Evento14 · 512-04-20 · vuelve a Principal' } }),
    ]),
  ];

  let NODO = {};
  let FICHA = {};
  let POR_NOMBRE = {};
  function indexar() {
    NODO = {};
    FICHA = {};
    POR_NOMBRE = {};
    const rec = (n, padre) => {
      n.padre = padre;
      n.id = (padre ? padre.id + '.' : '') + slug(n.nombre);
      NODO[n.id] = n;
      n.fichas.forEach((f) => {
        f.nodo = n;
        f.id = n.id + '.' + slug(f.nombre);
        FICHA[f.id] = f;
        POR_NOMBRE[f.nombre] = f;
      });
      n.hijos.forEach((h) => rec(h, n));
    };
    PROYECTO.forEach((n) => rec(n, null));
  }
  const famDe = (n) => FAM[n.fam];
  const raizDe = (n) => (n.padre ? raizDe(n.padre) : n);
  const subarbol = (n) => [n, ...n.hijos.flatMap(subarbol)];
  const todasFichas = (n) => subarbol(n).flatMap((x) => x.fichas);
  const heredados = (n) => (n.padre ? naceDe(n.padre) : famDe(n).nace);
  const naceDe = (n) => { const h = heredados(n); return [...h.filter((c) => !n.menos.includes(c)), ...n.mas.filter((c) => !h.includes(c))]; };
  function ponerCampos(n, lista) {
    const h = heredados(n);
    n.menos = h.filter((c) => !lista.includes(c));
    n.mas = lista.filter((c) => !h.includes(c));
  }
  function aDiferencias(n) {
    if (n.campos) ponerCampos(n, n.campos);
    delete n.campos;
    n.hijos.forEach(aDiferencias);
  }
  function sumarCampos(n, cs) {
    cs.forEach((c) => {
      n.menos = n.menos.filter((x) => x !== c);
      if (!naceDe(n).includes(c)) n.mas.push(c);
    });
  }
  function quitarCampo(n, c) {
    if (n.mas.includes(c)) n.mas = n.mas.filter((x) => x !== c);
    if (heredados(n).includes(c) && !n.menos.includes(c)) n.menos.push(c);
  }
  // De dónde viene un campo: agregado en esta carpeta, heredado de una madre o, en la raíz, del catálogo.
  function origen(n, c) {
    for (let p = n; p; p = p.padre) {
      if (p.mas.includes(c) && !heredados(p).includes(c)) return p === n ? 'agregado aquí' : `heredado de «${p.nombre}»`;
    }
    const r = raizDe(n);
    return r === n ? 'del catálogo' : `heredado de «${r.nombre}»`;
  }
  const tipoFicha = (f) => (f.manuscrito ? 'Evento del manuscrito' : f.nodo.tipo || famDe(f.nodo).base);
  const link = (id) => '#wb2' + (id ? '/' + id : '');
  const rutaNodo = (n) => (n.padre ? rutaNodo(n.padre) + ' / ' : '') + n.nombre;
  const plurales = (n, s, p = s + 's') => `${n} ${n === 1 ? s : p}`;
  const orden = (n) => { const i = CATALOGO.findIndex((f) => f.id === n.fam); return i < 0 ? 99 : i; };

  // ───────── Valores y enlaces ─────────
  const enlazar = (v) => String(v).replace(/\[\[([^\]]+)\]\]/g, (_, n) => (POR_NOMBRE[n]
    ? `<a class="chip" href="${link(POR_NOMBRE[n].id)}">${n}</a>`
    : `<span class="chip roto" data-nota="Enlace roto: la ficha «${n}» no existe. Se arregla solo si vuelve">${n}</span>`));
  function valor(c) {
    if (!c.v) return '<span class="campo-vacio" data-nota="Campo vacío: clic para escribir. Si no lo necesitas, quítalo con ×">vacío — clic para escribir</span>';
    const t = tipoDe(c);
    return t === 'fecha' || t === 'lista' ? `<span class="chip">${c.v}</span>` : enlazar(c.v);
  }
  function inversas(f) {
    const r = [];
    Object.values(FICHA).forEach((o) => o.campos.forEach((c) => {
      if (String(c.v).includes(`[[${f.nombre}]]`)) r.push([INVERSA[c.n] || `Enlazada desde «${c.n}»`, o]);
    }));
    return r;
  }
  const agrupar = (inv) => [...new Set(inv.map(([k]) => k))].map((k) => [k, inv.filter(([x]) => x === k).map(([, o]) => `<a class="chip" href="${link(o.id)}">${o.nombre}</a>`).join(' ')]);
  const bloqueCalc = (t, filas) => `<div class="grupo"><h3>${t}</h3><div class="calc"><dl class="campos">${filas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div></div>`;

  // ───────── Ventanas ─────────
  const pantalla = $('#s-wb2');
  let pestana = 'fichas';
  let pestanaDe = null;
  let vista = 'carpetas';
  let aviso = '';
  let confirmar = null;
  let verFuente = false;
  let ultimo = null;

  function barra(id, migas) {
    return `<div class="w2-barra">
      <button data-w2="atras" title="Atrás (Alt+←)" data-nota="Atrás: sin pestañas, Worldbuilding navega como un explorador (Alt+←)">←</button><button data-w2="adelante" title="Adelante (Alt+→)">→</button>
      <span class="w2-migas">${migas}</span><span class="sep"></span>
      <button data-dividir="wb2${id ? '/' + id : ''}" title="Abrir a un lado" data-nota="Vista dividida: esta misma ventana en un grupo a la derecha, para comparar dos fichas">◫</button>
      <button class="solo-pane" data-cerrar-pane title="Cerrar este grupo">×</button>
    </div>`;
  }
  function migas(n, final) {
    const partes = [];
    for (let p = n; p; p = p.padre) partes.unshift(`<a href="${link(p.id)}">${p.nombre}</a>`);
    return ['<a href="#wb2">Worldbuilding</a>', ...partes, `<b>${final}</b>`].join(' / ');
  }
  const tarjetaNodo = (n) => {
    const f = famDe(n);
    const nf = todasFichas(n).length;
    return `<a class="tarjeta" href="${link(n.id)}"><div class="franja sw${f.sw}"></div><div class="img"><span>imagen</span></div><div class="cuerpo"><h4>${n.nombre}</h4><div class="meta">${plurales(nf, 'ficha')}${n.hijos.length ? ' · ' + plurales(n.hijos.length, 'subcategoría') : ''}</div>${n.desc || f.regla}</div></a>`;
  };
  const tarjetaSub = (s) => `<a class="tarjeta" href="${link(s.id)}"><div class="cuerpo"><h4>▢ ${s.nombre}</h4><div class="meta">tipo ${s.tipo} · ${plurales(todasFichas(s).length, 'ficha')}${s.hijos.length ? ' · con subcategorías' : ''}</div></div></a>`;
  const tarjetaFicha = (f) => `<a class="tarjeta" href="${link(f.id)}">${f.img ? `<div class="img"><span>${f.img}</span></div>` : ''}<div class="cuerpo"><h4>${f.nombre}${f.manuscrito?.huerfano ? ' ⚠' : ''}</h4><div class="meta">${tipoFicha(f)}</div>${f.campos.filter((c) => c.v).slice(0, 3).map((c) => `${c.n}: ${String(c.v).replace(/\[\[|\]\]/g, '')}`).join('<br>')}</div></a>`;

  function verRaiz() {
    const total = PROYECTO.reduce((s, n) => s + todasFichas(n).length, 0);
    const libres = CATALOGO.filter((f) => !f.sistema && !PROYECTO.some((n) => n.fam === f.id));
    return barra('', '<b>Worldbuilding</b>') + `
      <h1>Worldbuilding</h1>
      <p class="gris">${plurales(total, 'ficha')} en ${plurales(PROYECTO.length, 'categoría')}. Cada categoría es una familia del catálogo; adentro van sus subcategorías y fichas, sin jerarquía obligatoria.</p>
      <h2>Categorías</h2>
      <div class="grid">${PROYECTO.map(tarjetaNodo).join('')}<div class="tarjeta w2-mas" data-w2="anadir" data-nota="Añadir: una categoría, o lo que quieras dentro de una. Elige una familia del catálogo">＋ Añadir</div></div>
      <h2>En el catálogo, sin usar en este proyecto</h2>
      <div class="fila">${libres.map((f) => `<button data-w2="anadir" data-fam="${f.id}" title="${f.regla}">${f.nombre}</button>`).join('')}</div>
      <p class="chico gris">Se agregan cuando hagan falta. Las que no se usan no aparecen en el árbol: por ejemplo, Naturaleza.</p>`;
  }

  function verCategoria(n) {
    if (pestanaDe !== n.id) {
      pestana = 'fichas';
      pestanaDe = n.id;
      aviso = '';
    }
    const f = famDe(n);
    const protegida = !n.padre && (n.fam === 'eventos' || n.fam === 'rutas');
    const porQue = protegida ? `No se puede quitar mientras el manuscrito tenga ${n.fam === 'eventos' ? 'eventos' : 'decisiones'}: sus fichas se crean solas desde el texto` : 'Quitar: si tiene fichas, avisa cuántas y cuántos enlaces se rompen, y deja moverlas';
    const cab = `<div class="w2-cab">
      <div class="img" data-nota="Imagen de la categoría (en su .folder.md)"><span>imagen</span></div>
      <div class="info">
        <div class="fila"><h1>${n.nombre}</h1><span class="gris">${plurales(todasFichas(n).length, 'ficha')} · ${n.tipo ? 'tipo ' + n.tipo : 'familia ' + f.nombre}</span><span class="sep"></span>
          <button data-w2="quitar"${protegida ? ' disabled' : ''} title="${porQue}" data-nota="${porQue}">Quitar…</button></div>
        <div>${n.desc || ''}</div>
        <div class="chico gris" style="margin-top:4px"><i class="sw sw${f.sw}"></i>${f.nombre}: ${f.regla}</div>
      </div></div>`;
    const tabs = `<div class="w2-tabs">${[['fichas', 'Fichas'], ['campos', 'Campos de las fichas nuevas'], ['ajustes', 'Ajustes']].map(([k, t]) => `<button class="${pestana === k ? 'activo' : ''}" data-w2="pestana" data-p="${k}">${t}</button>`).join('')}</div>`;
    const cuerpo = pestana === 'fichas' ? pestanaFichas(n) : pestana === 'campos' ? pestanaCampos(n) : pestanaAjustes(n, protegida, porQue);
    return barra(n.id, migas(n.padre, n.nombre)) + cab + tabs + cuerpo;
  }

  function pestanaFichas(n) {
    const enUbic = n.fam === 'ubicaciones';
    const botones = `<div class="fila">
      <button data-w2="ficha" data-nota="Nueva ficha aquí: nace con los campos de la pestaña «Campos de las fichas nuevas»">+ Ficha</button>
      <button data-w2="anadir" data-nota="Abre «Añadir» (la misma ventana de siempre) con esta carpeta elegida: lo que añadas va aquí">+ Añadir</button>
      <span class="sep"></span>
      ${enUbic ? `<button class="${vista === 'carpetas' ? 'activo' : ''}" data-w2="vista" data-v="carpetas" data-nota="Cómo lo guardaste: las carpetas">Por carpetas</button><button class="${vista === 'contencion' ? 'activo' : ''}" data-w2="vista" data-v="contencion" data-nota="Calculado de los campos «Dentro de»: qué lugar está dentro de cuál. No se guarda ni mueve archivos">Por contención</button>` : ''}
    </div>`;
    if (enUbic && vista === 'contencion') return botones + contencion(n);
    const subs = n.hijos.length ? `<h2>Subcategorías</h2><div class="grid chica">${n.hijos.map(tarjetaSub).join('')}<div class="tarjeta w2-mas" data-w2="anadir">＋ Añadir</div></div>` : '';
    let fichas;
    if (!n.padre && n.fam === 'eventos') {
      const ms = n.fichas.filter((f) => f.manuscrito);
      const tipoEv = (f) => f.campos.find((c) => c.n === 'Tipo')?.v || 'sin tipo';
      fichas = '<h2>Del manuscrito <span class="gris chico">se crean solas · agrupadas por su campo Tipo, no por carpetas</span></h2>'
        + [...new Set(ms.map(tipoEv))].map((t) => `<h3 class="carp-h">${t}</h3><div class="grid">${ms.filter((f) => tipoEv(f) === t).map(tarjetaFicha).join('')}</div>`).join('');
    } else {
      const raiz = n.padre ? '' : ` <span class="gris chico">en la raíz: ${famDe(n).base} a secas, sin especificar más</span>`;
      fichas = `<h2>Fichas${raiz}</h2><div class="grid">${n.fichas.slice().sort((a, b) => es(a.nombre, b.nombre)).map(tarjetaFicha).join('')}<div class="tarjeta w2-mas" data-w2="ficha">＋ Ficha</div></div>`;
    }
    return botones + subs + fichas;
  }

  function contencion(n) {
    const fs = todasFichas(raizDe(n));
    const dentro = (f) => {
      const m = String(f.campos.find((c) => c.n === 'Dentro de')?.v || '').match(/\[\[([^\]]+)\]\]/);
      return m && fs.find((x) => x.nombre === m[1]);
    };
    const rama = (f) => {
      const hs = fs.filter((x) => dentro(x) === f);
      return `<li><a href="${link(f.id)}">${f.nombre}</a> <span class="gris chico">${tipoFicha(f)}</span>${hs.length ? `<ul>${hs.map(rama).join('')}</ul>` : ''}</li>`;
    };
    return `<div class="w2-aviso">Calculado de los campos «Dentro de»: no mueve archivos ni se guarda. Las que no tienen «Dentro de» quedan arriba, sueltas; para ubicarlas basta con llenar ese campo.</div>
      <ul class="w2-cont">${fs.filter((f) => !dentro(f)).map(rama).join('')}</ul>`;
  }

  function pestanaCampos(n) {
    const hereda = n.padre ? `Se heredan de «${n.padre.nombre}»: lo que cambies allá llega aquí, salvo lo que quites aquí.` : 'Las subcategorías los heredan: lo que cambies aquí les llega, salvo lo que quite cada una.';
    return `<p style="max-width:860px">Una ficha nueva creada aquí <b>nace</b> con estos campos. ${hereda} Después, cada ficha agrega o quita los suyos con «+ Campo» y ×.</p>
      ${aviso}${listaCampos(n)}`;
  }

  // Campos con que nacen las fichas de una carpeta (en su ventana y en «Añadir…»): cada uno dice de dónde viene;
  // × lo quita aquí y ↺ vuelve a heredarlo.
  function listaCampos(n, en = '') {
    const quitados = n.menos.filter((c) => heredados(n).includes(c));
    const filas = naceDe(n).map((c) => `<div class="w2-campo"><span class="w2-k">⠿ ${c} <i>${TIPO_CAMPO[tipoDe(c)]}</i>${CAMPO[c] ? '' : '<b class="w2-propio">propio</b>'}</span><span class="gris chico">${origen(n, c)}</span><button class="w2-x" data-w2="nace-quitar" data-c="${c}"${en} title="Quitar de las fichas nuevas de aquí">×</button></div>`).join('');
    return `<div class="w2-campos">${filas || '<p class="gris">Ninguno: las fichas nuevas nacen vacías.</p>'}</div>
      ${quitados.length ? `<div class="chico w2-quitados">Quitados aquí: ${quitados.map((c) => `<s>${c}</s> <a data-w2="nace-volver" data-c="${c}"${en} title="Volver a heredarlo">↺</a>`).join(' · ')}</div>` : ''}
      <button data-w2="campo" data-para="nace"${en} style="margin-top:8px" data-nota="Agregar un campo con que nacen las fichas de aquí (y de sus subcategorías)">+ Campo</button>`;
  }

  function pestanaAjustes(n, protegida, porQue) {
    const f = famDe(n);
    return `<div class="form" style="max-width:640px">
      <span>Nombre</span><input value="${n.nombre}" autocomplete="off" data-nota="El nombre de la carpeta. Cambiarlo no cambia el tipo">
      <span>${n.padre ? 'Tipo' : 'Familia'}</span><span>${n.tipo || f.nombre} <span class="gris chico">${n.padre ? '(fijo: para otro tipo, se crea otra subcategoría)' : '(una categoría es una familia del catálogo)'}</span></span>
      ${n.padre ? '' : `<span>Color</span><span class="fila"><i class="sw sw1"></i><i class="sw sw2"></i><i class="sw sw3"></i><i class="sw sw4"></i><i class="sw sw5"></i><span class="gris chico">las subcategorías usan el de su familia</span></span>`}
      <span>Imagen</span><span><button data-abre="pop-imagenes">Elegir…</button></span>
      <span>Descripción</span><textarea rows="3" autocomplete="off">${n.desc || ''}</textarea>
    </div>
    <div class="fila" style="margin-top:10px"><button data-w2="quitar"${protegida ? ' disabled' : ''}>Quitar ${n.padre ? 'subcategoría' : 'categoría'}…</button>${protegida ? `<span class="chico gris">${porQue}.</span>` : ''}</div>
    <p class="chico gris">Se guarda en el .folder.md de la carpeta: descripción, imagen, tipo y los campos que agrega o quita respecto de su madre.</p>`;
  }

  const yaml = (f) => `---\n${f.alias.length ? `aliases: [${f.alias.join(', ')}]\n` : ''}${f.campos.map((c) => `${c.n}:${c.v ? ' ' + (/[[:]/.test(c.v) ? `"${c.v}"` : c.v) : ''}`).join('\n')}\n---\nCuerpo libre de la ficha: todo lo que no cabe en los campos.`;

  function verFicha(f) {
    const n = f.nodo;
    const meta = f.manuscrito ? 'Evento del manuscrito · su ficha se creó sola desde el texto'
      : f.ruta ? 'Ruta · se creó sola al escribir la decisión en el manuscrito'
        : n.tipo ? `${n.tipo} · en ${n.nombre}/` : `${famDe(n).base} · en la raíz de ${n.nombre}: sin especificar tipo`;
    const cab = `<div class="w2-cab">${f.img ? `<div class="img" style="height:130px"><span>${f.img}</span></div>` : ''}<div class="info">
      <div class="fila"><h1>${f.nombre}</h1><span class="sep"></span><button data-nota="Renombrar: actualiza todos los enlaces">Renombrar</button><button class="${verFuente ? 'activo' : ''}" data-w2="fuente" data-nota="Ver el archivo: la cabecera tiene exactamente los campos que ves">Fuente</button><button data-dividir="wb2/${f.id}" data-nota="Abrir esta ficha en un grupo a la derecha">◫ A un lado</button></div>
      <div class="fila" style="margin-top:6px">Alias: ${f.alias.map((a) => `<span class="chip">${a}</span>`).join('')}<span class="chip" data-nota="Agregar alias: sirven para buscar, enlazar y sugerir vínculos">+ alias</span></div>
      <div class="chico gris" style="margin-top:6px">${meta}</div></div></div>`;
    const fuente = verFuente ? `<pre class="fuente" style="display:block; max-width:860px">${yaml(f)}</pre><p class="chico gris">En la app, las claves de fábrica van en inglés (role, home_location…); aquí se ven con su nombre. Un campo vacío es una clave vacía; quitar un campo borra su clave.</p>` : '';
    let calc = '';
    if (f.manuscrito?.huerfano) calc = '<div class="aviso"><b>⚠ Evento huérfano.</b> Ya no está en el manuscrito. Lo escrito en la ficha se conserva. <button>Volver a vincular…</button> <button>Borrar la ficha</button> <button>Dejarla</button></div>';
    else if (f.manuscrito) calc = bloqueCalc('Calculado desde el manuscrito · siempre al día · no se guarda en la ficha', [['Cuándo', f.manuscrito.cuando], ['Dónde', enlazar(f.manuscrito.donde)], ['Presentes', enlazar(f.manuscrito.presentes)], ['Aparece', `${f.manuscrito.cap} <a href="#manuscrito">ir al texto</a>`]]);
    else if (f.ruta) calc = bloqueCalc('Calculado desde el manuscrito', [['Nace de', f.ruta.nace], ['Se une en', f.ruta.une]]);
    const filas = f.campos.map((c, i) => (confirmar === i
      ? `<div class="w2-campo"><div class="w2-confirma">¿Quitar «${c.n}» de esta ficha? Tiene contenido y se borra del archivo. <button data-w2="campo-si" data-i="${i}">Quitar</button> <button data-w2="campo-no">Cancelar</button></div></div>`
      : `<div class="w2-campo"><span class="w2-k">${c.n} <i>${TIPO_CAMPO[tipoDe(c)]}</i>${c.propio ? '<b class="w2-propio" data-nota="Campo propio: lo agregaste tú, no viene del catálogo">propio</b>' : ''}</span><span class="w2-v">${valor(c)}</span><button class="w2-x" data-w2="campo-quitar" data-i="${i}" title="Quitar este campo de la ficha">×</button></div>`)).join('');
    const inv = inversas(f);
    return barra(f.id, migas(n, f.nombre)) + cab + fuente + calc
      + `<div class="w2-campos" data-nota="La ficha muestra solo los campos que tiene: los mismos que hay en la cabecera de su archivo">${filas || '<p class="gris">Sin campos. Agrega los que necesites.</p>'}</div>
      <button data-w2="campo" data-para="ficha" style="margin-top:8px" data-nota="Agregar un campo: sugeridos del catálogo por bloques, un bloque entero o un campo propio">+ Campo</button>
      ${inv.length ? bloqueCalc('Calculado · lo que enlaza a esta ficha', agrupar(inv)) : ''}
      <div class="grupo" style="max-width:860px"><h3>Notas <span class="gris">cuerpo libre</span></h3><div class="prosa" style="font-size:14px"><p>Cuerpo libre de la ficha: todo lo que no cabe en los campos.</p></div></div>`;
  }

  // ───────── Panel derecho ─────────
  const panelCat = document.createElement('div');
  panelCat.className = 'panel-var';
  panelCat.dataset.panel = 'wb2-cat';
  panelCat.dataset.titulo = 'Herramientas';
  panelCat.innerHTML = `<h3>Filtrar</h3><input placeholder="Filtrar en esta categoría…" autocomplete="off" style="width:100%">
    <label class="chico"><input type="checkbox" checked> Incluir las subcategorías</label>
    <h3>Orden</h3><select><option>Manual</option><option>Nombre</option><option>Última modificación</option></select>
    <h3>Agrupar</h3><select><option>Por subcategoría</option><option>Sin agrupar</option><option>Por un campo…</option></select>
    <h3>Ver</h3><div class="fila"><button class="activo">Tarjetas</button><button>Lista</button></div>
    <p class="chico gris">Sin pestañas: el árbol de la izquierda, ← → y las migas llevan de una ventana a otra.</p>`;
  const panelFicha = document.createElement('div');
  panelFicha.className = 'panel-var';
  panelFicha.dataset.panel = 'wb2-ficha';
  panelFicha.dataset.titulo = 'Información';
  panelCat.hidden = panelFicha.hidden = true; // los muestra ponerPanel al entrar a Worldbuilding
  $('aside.panel').append(panelCat, panelFicha);
  function pintarPanelFicha(f) {
    const inv = inversas(f);
    panelFicha.innerHTML = `<h3>Lo enlazan (${inv.length})</h3>${inv.length ? `<ul class="lista-ref">${inv.map(([k, o]) => `<li><a href="${link(o.id)}">${o.nombre}</a><span class="frag">${k}</span></li>`).join('')}</ul>` : '<div class="chico gris">ninguna ficha todavía</div>'}
      <h3>Campos</h3><div class="chico">${plurales(f.campos.length, 'campo')} · ${plurales(f.campos.filter((c) => c.propio).length, 'propio')}</div>
      <p class="chico gris">Los backlinks del manuscrito y las menciones sin enlace funcionan como en la vista anterior.</p>`;
  }

  // ───────── Explorador ─────────
  const raizArbol = $('#raiz-wb2');
  const abiertos = new Set(['', 'personajes', 'personajes.protagonistas', 'ubicaciones', 'ubicaciones.ciudades']);
  function pintarArbol(abrirHasta) {
    // Conserva lo que se abrió o cerró a mano (también «plegar todo»).
    $$('li[data-id]', raizArbol).forEach((li) => (li.classList.contains('plegada') ? abiertos.delete(li.dataset.id) : abiertos.add(li.dataset.id)));
    if (raizArbol.dataset.pintado) (raizArbol.classList.contains('plegada') ? abiertos.delete('') : abiertos.add(''));
    if (abrirHasta) {
      abiertos.add('');
      abrirHasta.split('.').forEach((_, i, ps) => abiertos.add(ps.slice(0, i + 1).join('.')));
    }
    const h = location.hash;
    const act = (id) => (h === link(id) ? ' activo' : '');
    const rama = (n) => `<li data-id="${n.id}"${abiertos.has(n.id) ? '' : ' class="plegada"'}><a class="c${act(n.id)}" href="${link(n.id)}"><b class="tg"></b>${n.padre ? '' : `<i class="sw sw${famDe(n).sw}"></i>`}${n.nombre}</a><ul>${n.hijos.map(rama).join('')}${n.fichas.slice().sort((a, b) => es(a.nombre, b.nombre)).map((f) => `<li><a class="f${f.manuscrito?.huerfano ? ' alerta-ico' : ''}${act(f.id)}" href="${link(f.id)}">${f.nombre}</a></li>`).join('')}</ul></li>`;
    raizArbol.innerHTML = `<a class="c${act('')}" href="#wb2"><b class="tg"></b>Worldbuilding</a><ul>${PROYECTO.map(rama).join('')}</ul>`;
    raizArbol.classList.toggle('plegada', !abiertos.has(''));
    raizArbol.dataset.pintado = 1;
    actualizarPlegar();
  }

  // ───────── Mostrar ─────────
  const actual = () => { const h = location.hash.slice(1); return h === 'wb2' ? '' : h.startsWith('wb2/') ? h.slice(4) : null; };
  const nodoActual = () => { const id = actual(); return FICHA[id] ? FICHA[id].nodo : NODO[id] || null; };
  const ir = (id) => { const h = link(id); if (location.hash === h) pintar(); else location.hash = h; };
  function pintar() {
    const id = actual();
    body.classList.toggle('en-wb2', id !== null);
    if (id === null) return;
    if (id !== ultimo) {
      confirmar = null;
      verFuente = false;
      ultimo = id;
    }
    const f = FICHA[id];
    const n = NODO[id];
    pantalla.innerHTML = f ? verFicha(f) : n ? verCategoria(n) : verRaiz();
    ponerPanel(f ? 'wb2-ficha' : n ? 'wb2-cat' : 'ninguno');
    if (f) pintarPanelFicha(f);
    pintarArbol(f || n ? id : '');
  }

  // ───────── Nueva ficha ─────────
  function nuevaFicha(n) {
    const base = n.fam === 'personajes' ? 'Personaje' : (n.tipo || famDe(n).base).split(' ')[0];
    const usados = Object.values(FICHA).map((f) => f.nombre.match(new RegExp('^' + base + '(\\d+)$'))).filter(Boolean).map((m) => +m[1]);
    const nombre = base + (Math.max(0, ...usados) + 1);
    const rol = n.fam === 'personajes' && n.tipo && n.tipo !== 'Personaje' ? n.tipo.toLowerCase() : '';
    const f = F(nombre, naceDe(n).map((c) => [c, c === 'Rol' ? rol : '', CAMPO[c] ? undefined : tipoDe(c)]));
    n.fichas.push(f);
    indexar();
    ir(f.id);
  }

  // ───────── «+ Campo» ─────────
  const pop = document.createElement('div');
  pop.id = 'w2-pop-campo';
  pop.className = 'pop w2-pop-campo';
  pop.hidden = true;
  document.body.append(pop);
  let P = null;
  const famDeP = () => (P.para === 'ficha' ? P.obj.nodo.fam : P.obj.fam);
  const tieneP = () => new Set(P.para === 'ficha' ? P.obj.campos.map((c) => c.n) : naceDe(P.obj));
  function abrirCampo(btn) {
    const id = actual();
    const dlgAbierta = !!btn.dataset.en;
    P = { para: btn.dataset.para, dlg: dlgAbierta, obj: dlgAbierta ? nodoSel() : btn.dataset.para === 'ficha' ? FICHA[id] : NODO[id] };
    const tiene = tieneP();
    pop.innerHTML = `<h4 style="margin:0 0 4px">Agregar campo</h4>
      <input class="w2-pop-q" placeholder="Buscar un campo…" autocomplete="off" style="width:100%">
      ${Object.entries(bloquesDe(famDeP())).map(([b, cs]) => {
        const libres = cs.filter(([c]) => !tiene.has(c));
        return libres.length ? `<div class="grupo-t">${b}${libres.length > 1 ? `<a class="w2-bloque" data-w2="bloque" data-b="${b}">+ todo el bloque</a>` : ''}</div>${libres.map(([c, t]) => `<a class="item w2-ci" data-w2="campo-add" data-c="${c}">${c} <span class="gris">${TIPO_CAMPO[t]}</span></a>`).join('')}` : '';
      }).join('')}
      <hr><div class="grupo-t">Campo propio</div>
      <div class="fila"><input class="w2-propio-n" placeholder="Nombre" autocomplete="off" style="width:120px"><select class="w2-propio-t">${Object.entries(TIPO_CAMPO).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button data-w2="campo-propio">Agregar</button></div>`;
    abrir('w2-pop-campo', btn);
  }
  function agregarCampos(nombres, tipoPropio) {
    if (!nombres.length) return;
    if (P.para === 'ficha') nombres.forEach((c) => P.obj.campos.push({ n: c, v: '', propio: tipoPropio }));
    else sumarCampos(P.obj, nombres);
    pop.hidden = true;
    if (P.dlg) {
      det();
      pieDlg();
      return;
    }
    if (P.para === 'nace') avisoNace(P.obj, nombres, 'mas');
    cerrarTodo();
    pintar();
  }
  function avisoNace(n, cs, op) {
    const nf = todasFichas(n).length;
    aviso = nf ? `<div class="w2-aviso">${op === 'mas' ? 'Agregaste' : 'Quitaste'} «${cs.join('», «')}» en las fichas nuevas. ¿Y las ${plurales(nf, 'ficha')} que ya existen? <button data-w2="aviso-ok">Solo las nuevas</button> <button data-w2="aviso-todas" data-c="${cs.join('|')}" data-op="${op}">${op === 'mas' ? 'Agregarlo también a las existentes (vacío)' : 'Quitarlo también de las existentes'}</button></div>` : '';
  }
  pop.addEventListener('input', (e) => {
    if (!e.target.matches('.w2-pop-q')) return;
    const q = sinTildes(e.target.value);
    $$('.w2-ci', pop).forEach((a) => (a.hidden = !sinTildes(a.textContent).includes(q)));
  });

  // ───────── Ventana «Añadir» ─────────
  // Siempre la misma, se abra desde donde se abra, y sin límites: el mismo tipo se añade las veces que quieras, en la
  // carpeta que quieras de su categoría, sin seguir el orden del catálogo. Solo la categoría (Personajes…) es una.
  // Izquierda: todas las categorías; en la elegida, un clic en un tipo lo elige (uno o varios) y abajo «Añadir» los pone
  // donde está el ◀; «Añadir jerarquía», también con los tipos de arriba en el catálogo que falten.
  // Al medio: todo el proyecto, con lo nuevo resaltado; un clic en una carpeta lleva el ◀ ahí (y abre su categoría).
  // Derecha: lo elegido en cualquiera de las dos columnas. Nada cambia hasta «Aceptar».
  const dlg = document.createElement('div');
  dlg.id = 'w2-anadir';
  dlg.className = 'overlay';
  dlg.hidden = true;
  document.body.append(dlg);
  const PROPIA = 'propia-borrador';
  const PERSONALIZADA = '✎';
  const EN = ' data-en="dlg"';
  let A = null;
  const todos = (b) => [b, ...b.hijos.flatMap(todos)];
  const tipoCat = (b) => (b.tipo ? TIPOS[b.fam + ':' + b.tipo] : null);
  const enProyecto = (famId) => PROYECTO.find((n) => n.fam === famId);
  const bd = () => A.bds[A.fam];
  const rutaB = (x) => { const r = []; for (let p = x; p; p = p.padre) r.unshift(p.nombre); return r.join(' / '); };
  const soltar = (x) => { if (x.padre) x.padre.hijos = x.padre.hijos.filter((y) => y !== x); x.padre = null; };
  const colgar = (x, p) => { p.hijos.push(x); x.padre = p; };
  const buscarK = (k, b = bd()) => todos(b.raiz).find((x) => x.k === k) || null;
  const nodoSel = () => buscarK(bd().sel) || bd().raiz;
  const destino = () => buscarK(bd().dest) || bd().raiz;
  const libre = (madre, nombre, x) => { let n = nombre; let i = 1; while (madre.hijos.some((h) => h !== x && h.nombre === n)) n = nombre + ' ' + ++i; return n; };
  // Lo elegido se añade en el orden del catálogo (el de la columna izquierda); Personalizada, al final.
  const ORDEN_TIPO = Object.keys(TIPOS);
  const posTipo = (t) => { const i = ORDEN_TIPO.indexOf(A.fam + ':' + t); return i < 0 ? 1e9 : i; };
  const enOrden = (ts) => ts.slice().sort((a, b) => posTipo(a) - posTipo(b));

  // Borrador: copia de las carpetas de la categoría (con sus campos), donde se cuelga lo que se va añadiendo.
  function borrador(famId) {
    const copiar = (n, padre) => {
      const b = { k: n.padre ? 'n:' + n.id : 'raiz', ref: n, nombre: n.nombre, fam: n.fam, tipo: n.tipo, mas: [...n.mas], menos: [...n.menos], padre, hijos: [], fichas: [] };
      b.hijos = n.hijos.map((h) => copiar(h, b));
      return b;
    };
    const real = enProyecto(famId);
    const raiz = real ? copiar(real, null) : { k: 'raiz', ref: null, nombre: FAM[famId].nombre, fam: famId, tipo: null, mas: [], menos: [], padre: null, hijos: [], fichas: [] };
    // El catálogo se abre hasta los tipos que ya hay en la categoría.
    const abiertos = new Set(FAM[famId].grupos.map((g) => g.k));
    todos(raiz).forEach((b) => { for (let g = tipoCat(b)?.grupo; g; g = g.padre) abiertos.add(g.k); });
    return { raiz, abiertos, sel: 'raiz', dest: 'raiz', propias: 0 };
  }

  function abrirAnadir(ctx, famPre) {
    delete FAM[PROPIA];
    // elegidos: los tipos marcados a la izquierda (de la categoría abierta); foco: el que se ve a la derecha.
    A = { fam: null, q: '', bds: {}, n: 0, elegidos: [], foco: null, plegadas: new Set() };
    PROYECTO.forEach((n) => (A.bds[n.fam] = borrador(n.fam)));
    const famId = ctx ? ctx.fam : famPre;
    if (famId) {
      elegirFam(famId);
      if (ctx && ctx.padre) bd().sel = bd().dest = 'n:' + ctx.id;
    }
    dlg.innerHTML = `<div class="dialogo w2-dlg">
      <div class="fila"><h3 style="margin:0">Añadir</h3><span class="sep"></span><button data-cierra>×</button></div>
      <div class="chico gris">Sin límites: el mismo tipo las veces que quieras, en la carpeta que quieras de su categoría, y grupos dentro de grupos. Lo único que hay una sola vez es la categoría (Personajes, Ubicaciones…).</div>
      <input class="w2-buscar" placeholder="Buscar… (también por sinónimos: «mundo» encuentra Planeta)" autocomplete="off">
      <div class="w2-dlg-cuerpo"><div class="w2-izq"></div><div class="w2-cat"></div><div class="w2-arbol"></div><div class="w2-det"></div></div>
      <div class="w2-dlg-pie"></div></div>`;
    pintarDlg();
    cerrarTodo();
    dlg.hidden = false;
    $('.w2-izq .w2-res.sel', dlg)?.scrollIntoView({ block: 'nearest' });
    verEnArbol('.w2-aqui');
    $('.w2-buscar', dlg).focus();
  }
  // Abrir otra categoría suelta lo elegido en la anterior: todo se añade dentro de su propia categoría.
  function elegirFam(famId) {
    if (famId === PROPIA && !FAM[PROPIA]) FAM[PROPIA] = { id: PROPIA, nombre: 'Familia1', base: 'Ficha', regla: 'Una categoría que el catálogo no trae. Sus subcategorías son de tipos propios.', nace: [], grupos: [], sw: 5 };
    if (A.fam !== famId) {
      A.elegidos = [];
      A.foco = null;
    }
    A.fam = famId;
    A.bds[famId] = A.bds[famId] || borrador(famId);
  }
  function elegirTipo(famId, t) {
    elegirFam(famId);
    const i = A.elegidos.indexOf(t);
    if (i < 0) {
      A.elegidos.push(t);
      A.foco = t;
    } else {
      A.elegidos.splice(i, 1);
      if (A.foco === t) A.foco = A.elegidos.at(-1) || null;
    }
  }
  function elegirNodo(famId, k) {
    const otra = A.fam !== famId;
    elegirFam(famId);
    bd().sel = bd().dest = k;
    A.foco = null;
    pintarDlg();
    if (otra) $('.w2-izq .w2-res.sel', dlg)?.scrollIntoView({ block: 'nearest' });
  }
  // Lleva a la vista, en el árbol del medio, el ◀ o lo recién añadido (la cabecera queda fija arriba).
  function verEnArbol(sel) {
    const el = $('.w2-arbol', dlg);
    const x = $(sel, el);
    if (!x) return;
    const a = el.getBoundingClientRect();
    const b = x.getBoundingClientRect();
    if (b.top < a.top + 40 || b.bottom > a.bottom) el.scrollTop += b.top - a.top - a.height / 3;
  }
  function pintarDlg() {
    izq();
    cat();
    arbolDlg();
    det();
    pieDlg();
  }

  // Izquierda: todas las categorías (las que ya están también) y, en la elegida, sus tipos para elegir.
  function filaFam(f, titulo = f.nombre, regla = f.regla) {
    const n = enProyecto(f.id);
    const estado = n ? ` <span class="chico">· ✓ en el proyecto, ${plurales(todasFichas(n).length, 'ficha')}</span>` : '';
    const elegida = A.fam === f.id;
    return `<div class="w2-res${elegida ? ' sel' : ''}" data-w2="fam" data-f="${f.id}"><b>${f.id === PROPIA ? '' : `<i class="sw sw${f.sw}"></i>`}${titulo}</b>${estado}<div class="w2-ruta">${regla}</div></div>${elegida ? tiposDe(f) : ''}`;
  }
  const marcas = (famId, t) => (famId === A.fam && A.elegidos.includes(t) ? ' sel' : '') + (famId === A.fam && A.foco === t ? ' w2-foco' : '');
  const botonTipo = (famId, t, texto, nota, extra = '') => `<button class="w2-t${marcas(famId, t)}" data-w2="dlg-elegir" data-f="${famId}" data-t="${t}" data-nota="${nota}">${texto}${extra}</button>`;
  function tiposDe(f) {
    return `<div class="w2-tipos"><div class="chico">Clic en un tipo para elegirlo (uno o varios). Abajo, «Añadir» los pone en <b>${rutaB(destino())}</b> <b class="w2-aqui">◀</b>.</div>
      ${f.grupos.map((g) => filaDlg(g, 0)).join('')}
      <div class="w2-fila w2-pie-arbol">${botonTipo(f.id, PERSONALIZADA, '✎ Personalizada', 'Una subcategoría de un tipo propio, que el catálogo no trae. Clic: la elige o la deja de elegir')}</div></div>`;
  }
  function filaDlg(g, nivel) {
    const b = bd();
    const abierto = b.abiertos.has(g.k);
    const exp = g.hijos.length ? `<span class="w2-exp" data-w2="abrir-g" data-g="${g.k}">${abierto ? '▾' : '▸'}</span>` : '<span class="w2-exp"></span>';
    const tipos = g.tipos.map((t) => {
      const cuantas = todos(b.raiz).filter((x) => x !== b.raiz && x.tipo === t.nombre).length;
      const nota = g.sistema ? ' Sus fichas las crea la app sola: aquí es una carpeta para ordenarlas.' : '';
      return botonTipo(g.fam, t.nombre, t.nombre, `Clic: lo elige o lo deja de elegir. «Añadir» crea una subcategoría ${t.nombre} donde está el ◀ (otra vez, otra más); «Añadir jerarquía», también las de arriba en el catálogo.${nota}`, cuantas ? `<sup class="w2-n" title="Ya hay ${cuantas} en esta categoría">${cuantas}</sup>` : '');
    }).join('<span class="w2-sep">·</span>');
    return `<div class="w2-fila" style="padding-left:${nivel * 14}px">${exp}${tipos}${g.nota ? `<span class="w2-ruta">&nbsp;← ${g.nota}</span>` : ''}</div>${abierto ? g.hijos.map((h) => filaDlg(h, nivel + 1)).join('') : ''}`;
  }
  function izq() {
    const el = $('.w2-izq', dlg);
    const y = el.scrollTop;
    if (A.q) el.innerHTML = resultados();
    else {
      const propias = PROYECTO.filter((n) => !CATALOGO.some((f) => f.id === n.fam)).map((n) => FAM[n.fam]);
      const nueva = FAM[PROPIA] || { id: PROPIA, grupos: [] };
      el.innerHTML = [...CATALOGO, ...propias].map((f) => filaFam(f)).join('') + filaFam(nueva, '✎ Familia propia', 'Una categoría que el catálogo no trae, con el nombre que quieras.');
    }
    el.scrollTop = y;
  }
  function resultados() {
    const q = sinTildes(A.q);
    const fams = CATALOGO.filter((f) => sinTildes(f.nombre + ' ' + f.regla).includes(q));
    const tipos = Object.values(TIPOS).filter((t) => [t.nombre, ...t.sin].some((x) => sinTildes(x).includes(q))).slice(0, 40);
    if (!fams.length && !tipos.length) return '<p class="gris">Nada con ese nombre. Puedes añadir una subcategoría personalizada dentro de cualquier categoría, o una familia propia.</p>';
    return (fams.length ? `<div class="grupo-t">Categorías</div>${fams.map((f) => `<div class="w2-res${A.fam === f.id ? ' sel' : ''}" data-w2="fam" data-f="${f.id}"><b><i class="sw sw${f.sw}"></i>${f.nombre}</b><div class="w2-ruta">${f.regla}</div></div>`).join('')}` : '')
      + (tipos.length ? `<div class="grupo-t">Tipos · clic: se elige; se añade en su categoría, donde está el ◀</div>${tipos.map((t) => {
        const sin = t.sin.find((x) => sinTildes(x).includes(q));
        return `<div class="w2-res${marcas(t.fam, t.nombre)}" data-w2="dlg-elegir" data-f="${t.fam}" data-t="${t.nombre}"><b>${t.nombre}</b>${sin ? ` <span>(${sin})</span>` : ''}<div class="w2-ruta">${[FAM[t.fam].nombre, ...ruta(t.grupo), t.nombre].join(' › ')}</div></div>`;
      }).join('')}` : '');
  }

  // Arriba de las otras dos columnas: la categoría abierta.
  function cat() {
    const el = $('.w2-cat', dlg);
    if (!A.fam) {
      el.innerHTML = '<p class="gris">Elige una categoría a la izquierda, o busca arriba. Las que ya están en el proyecto también se abren, para añadirles lo que quieras.</p>';
      return;
    }
    const f = FAM[A.fam];
    const n = enProyecto(A.fam);
    const estado = n ? `ya está en el proyecto · ${plurales(todasFichas(n).length, 'ficha')} · ${plurales(subarbol(n).length - 1, 'subcategoría')}` : 'nueva: se crea al aceptar';
    el.innerHTML = `<div class="fila"><h3 style="margin:0"><i class="sw sw${f.sw}"></i>${bd().raiz.nombre}</h3><span class="chico gris">${estado}</span></div><div class="chico">${f.regla}</div>`;
  }

  // Al medio: todo el proyecto (y las categorías nuevas), con sus fichas y lo nuevo resaltado. Un clic en una carpeta
  // lleva el ◀ ahí y muestra su configuración a la derecha; si es de otra categoría, la abre a la izquierda.
  const categoriasDlg = () => Object.keys(A.bds).filter((id) => enProyecto(id) || seAplica(id)).sort((x, y) => orden({ fam: x }) - orden({ fam: y }));
  function arbolDlg() {
    const el = $('.w2-arbol', dlg);
    const y = el.scrollTop;
    const rama = (famId, x, nivel) => {
      const b = A.bds[famId];
      const raiz = x === b.raiz;
      const nueva = !x.ref;
      const actual = famId === A.fam;
      const clave = famId + '|' + x.k;
      const plegada = A.plegadas.has(clave);
      const fichas = x.ref ? x.ref.fichas.slice().sort((p, q) => es(p.nombre, q.nombre)) : [];
      const exp = x.hijos.length || fichas.length ? `<span class="w2-exp" data-w2="dlg-plegar" data-c="${clave}">${plegada ? '▸' : '▾'}</span>` : '<span class="w2-exp"></span>';
      const info = raiz ? 'la categoría' : tipoCat(x) ? x.tipo : `tipo propio «${x.tipo}»`;
      const cuenta = x.ref ? ' · ' + plurales(todasFichas(x.ref).length, 'ficha') : '';
      const sel = actual && b.sel === x.k && !A.foco;
      const fila = `<div class="w2-fila${nueva ? ' w2-es-nueva' : ''}" style="padding-left:${nivel * 14}px">${exp}<button class="w2-t${sel ? ' sel' : ''}${raiz ? ' w2-raiz' : ''}${nueva ? ' w2-nueva' : ''}" data-w2="dlg-nodo" data-f="${famId}" data-k="${x.k}">${raiz ? `<i class="sw sw${FAM[famId].sw}"></i>` : ''}${x.nombre}</button>${actual && x === destino() ? '<b class="w2-aqui" title="Lo que añadas a la izquierda va aquí">◀</b>' : ''}${nueva ? `<span class="w2-propio">nueva</span><button class="w2-x2" data-w2="dlg-descartar" data-f="${famId}" data-k="${x.k}" title="No añadirla (con lo que tenga adentro)">×</button>` : ''}<span class="w2-ruta">&nbsp;${info}${cuenta}</span></div>`;
      if (plegada) return fila;
      return fila + x.hijos.map((h) => rama(famId, h, nivel + 1)).join('')
        + fichas.map((f) => `<div class="w2-fila w2-ficha-dlg" style="padding-left:${(nivel + 1) * 14 + 17}px">${f.nombre}</div>`).join('');
    };
    el.innerHTML = `<div class="w2-arbol-t">El proyecto <span class="chico gris">◀ = dónde se añade; clic en otra carpeta para cambiarlo. Lo nuevo, resaltado.</span></div>${categoriasDlg().map((id) => rama(id, A.bds[id].raiz, 0)).join('')}`;
    el.scrollTop = y;
  }

  // Derecha: lo elegido. Un tipo de la izquierda se ve como quedaría donde está el ◀; una carpeta, entera y editable.
  function det() {
    const el = $('.w2-det', dlg);
    if (!A.fam) {
      el.innerHTML = '<p class="gris">Elige un tipo a la izquierda o una carpeta del proyecto para ver su configuración.</p>';
      return;
    }
    if (A.foco) {
      el.innerHTML = detTipo(A.foco);
      return;
    }
    const b = bd();
    const f = FAM[A.fam];
    const x = nodoSel();
    if (x === b.raiz) {
      el.innerHTML = `<h3 style="margin-top:0"><i class="sw sw${f.sw}"></i>${b.raiz.nombre} <span class="chico gris">la categoría${x.ref ? '' : ' · nueva'}</span></h3>
        <div class="form"><span>Nombre</span><input class="w2-in" data-campo="nombre" value="${b.raiz.nombre}" autocomplete="off">
          <span>Color</span><span class="fila"><i class="sw sw${f.sw}"></i><span class="gris chico">del preset del proyecto; se cambia en Ajustes</span></span>
          <span>Imagen</span><span><button data-abre="pop-imagenes">Elegir…</button> <span class="gris chico">opcional</span></span></div>
        <h4>Campos de las fichas nuevas</h4>
        <p class="chico gris">Con estos nacen las fichas de la categoría. Las subcategorías los heredan: lo que cambies aquí les llega, salvo lo que quite cada una.</p>
        ${listaCampos(b.raiz, EN)}`;
      return;
    }
    const t = tipoCat(x);
    const nueva = !x.ref;
    const opciones = todos(b.raiz).filter((o) => !todos(x).includes(o));
    el.innerHTML = `<h3 style="margin-top:0">${x.nombre} ${nueva ? '<span class="w2-propio">nueva</span>' : `<span class="chico gris">ya existe · ${plurales(todasFichas(x.ref).length, 'ficha')}</span>`}</h3>
      <div class="w2-ruta" style="margin:4px 0">${t ? `Tipo ${t.nombre} · en el catálogo: ${[f.nombre, ...ruta(t.grupo)].join(' › ')} › <b>${t.nombre}</b>` : `Tipo propio «${x.tipo}»`}</div>
      ${t?.grupo.nota ? `<p class="chico">${t.grupo.nota}</p>` : ''}
      <div class="form">
        ${!t && nueva ? `<span>Nombre del tipo</span><input class="w2-in" data-campo="tipo" value="${x.tipo}" autocomplete="off">` : ''}
        <span>Nombre de la carpeta</span><input class="w2-in" data-campo="nombre" value="${x.nombre}" autocomplete="off" data-nota="Se propone en plural; cambiarlo no cambia el tipo">
        <span>Dentro de</span>${nueva ? `<select class="w2-dentro" data-nota="Cualquier carpeta de ${f.nombre}, sin seguir el orden del catálogo">${opciones.map((o) => `<option value="${o.k}"${o === x.padre ? ' selected' : ''}>${rutaB(o)}</option>`).join('')}</select>` : `<span>${rutaB(x.padre)} <span class="chico gris">· para moverla, se arrastra en el árbol</span></span>`}
      </div>
      <h4>Campos de las fichas nuevas</h4>
      ${listaCampos(x, EN)}
      ${nueva ? `<p><button class="chico" data-w2="dlg-descartar" data-f="${A.fam}" data-k="${x.k}">No añadirla</button></p>` : ''}`;
  }
  // Un tipo elegido a la izquierda, como quedaría al añadirlo donde está el ◀. Se edita después, en su carpeta nueva.
  function detTipo(t) {
    const b = bd();
    const f = FAM[A.fam];
    const T = TIPOS[A.fam + ':' + t];
    const madre = destino();
    const x = { nombre: '', fam: A.fam, tipo: t, mas: [], menos: [], padre: madre, hijos: [] };
    x.mas = (NACE_TIPO[t] || []).filter((c) => !heredados(x).includes(c));
    const cuantas = todos(b.raiz).filter((y) => y !== b.raiz && y.tipo === t).length;
    const filas = naceDe(x).map((c) => `<div class="w2-campo"><span class="w2-k">⠿ ${c} <i>${TIPO_CAMPO[tipoDe(c)]}</i></span><span class="gris chico">${x.mas.includes(c) ? 'del tipo' : origen(x, c)}</span><span></span></div>`).join('');
    return `<h3 style="margin-top:0">${T ? T.nombre : 'Personalizada'} <span class="chico gris">${A.elegidos.includes(t) ? 'elegido' : 'sin elegir'}${cuantas ? ` · ya hay ${cuantas} en ${f.nombre}` : ''}</span></h3>
      <div class="w2-ruta" style="margin:4px 0">${T ? `Tipo ${T.nombre} · en el catálogo: ${[f.nombre, ...ruta(T.grupo)].join(' › ')} › <b>${T.nombre}</b>` : 'Tipo propio: una subcategoría que el catálogo no trae'}</div>
      ${T?.grupo.nota ? `<p class="chico">${T.grupo.nota}</p>` : ''}
      <div class="form">
        <span>Nombre de la carpeta</span><span>${T ? plural(t) : 'Tipo' + (b.propias + 1)} <span class="chico gris">· se propone</span></span>
        <span>Dentro de</span><span>${rutaB(madre)} <b class="w2-aqui">◀</b></span>
        ${T?.sin.length ? `<span>Sinónimos</span><span>${T.sin.join(', ')}</span>` : ''}
      </div>
      <h4>Campos de las fichas nuevas</h4>
      <div class="w2-campos">${filas || '<p class="gris">Ninguno: las fichas nuevas nacen vacías.</p>'}</div>
      <p class="chico gris">Así quedaría con «Añadir». El nombre y los campos se cambian después, eligiendo la carpeta nueva en el árbol.</p>`;
  }

  // «Añadir»: lo elegido, donde está el ◀; queda libre para elegirlo otra vez. «Añadir jerarquía»: además, los tipos de
  // arriba en el catálogo que falten entre el ◀ y cada uno, una sola vez cada uno (Protagonista y Antagonista →
  // Personajes / Protagonistas y Antagonistas). Si uno de arriba también está elegido, se usa ese (Reino › Región).
  function crearCarpeta(madre, tipo) {
    const b = bd();
    const t = tipo === PERSONALIZADA ? 'Tipo' + ++b.propias : tipo;
    const x = { k: 'x:' + ++A.n, ref: null, nombre: '', fam: A.fam, tipo: t, mas: [], menos: [], hijos: [], fichas: [], padre: null };
    colgar(x, madre);
    x.nombre = libre(madre, tipo === PERSONALIZADA ? t : plural(t), x);
    x.mas = (NACE_TIPO[t] || []).filter((c) => !heredados(x).includes(c));
    return x;
  }
  function arriba(t, madre) {
    const T = TIPOS[A.fam + ':' + t];
    if (!T) return [];
    let gs = [];
    for (let g = T.grupo.padre; g; g = g.padre) gs.unshift(g);
    // Lo que ya hay arriba del ◀ no se repite.
    for (let p = madre; p; p = p.padre) {
      const i = gs.indexOf(tipoCat(p)?.grupo);
      if (i >= 0) {
        gs = gs.slice(i + 1);
        break;
      }
    }
    return gs.map((g) => enOrden(A.elegidos).find((e) => g.tipos.some((y) => y.nombre === e)) || g.tipos[0].nombre);
  }
  function anadirElegidos(jerarquia) {
    const madre = destino();
    const hechas = new Map();
    const nuevas = [];
    const crear = (en, t) => { const x = crearCarpeta(en, t); nuevas.push(x); return x; };
    enOrden(A.elegidos).forEach((t) => {
      if (!jerarquia) {
        crear(madre, t);
        return;
      }
      if (hechas.has(t)) return;
      let en = madre;
      arriba(t, madre).forEach((a) => {
        if (!hechas.has(a)) hechas.set(a, crear(en, a));
        en = hechas.get(a);
      });
      hechas.set(t, crear(en, t));
    });
    A.elegidos = [];
    A.foco = null;
    if (nuevas.length) bd().sel = nuevas[0].k;
  }
  function descartar(famId, k) {
    const b = A.bds[famId];
    const x = buscarK(k, b);
    if (x === b.raiz) {
      delete A.bds[famId];
      if (famId === PROPIA) delete FAM[PROPIA];
      if (A.fam === famId) {
        A.fam = null;
        A.elegidos = [];
        A.foco = null;
      }
      return;
    }
    const madre = x.padre;
    const fuera = todos(x).map((y) => y.k);
    soltar(x);
    if (fuera.includes(b.sel)) b.sel = madre.k;
    if (fuera.includes(b.dest)) b.dest = madre.k;
  }

  // Al aceptar se aplica la categoría abierta (si es nueva, se crea) y cualquier otra que hayas tocado.
  function cambiosDe(famId) {
    const b = A.bds[famId];
    const subs = todos(b.raiz).filter((x) => x !== b.raiz && !x.ref);
    const campos = todos(b.raiz).filter((x) => (x.ref ? String(x.mas) !== String(x.ref.mas) || String(x.menos) !== String(x.ref.menos) : x === b.raiz && (x.mas.length || x.menos.length))).length;
    const nombres = todos(b.raiz).filter((x) => x.ref && x.nombre.trim() && x.nombre.trim() !== x.ref.nombre).length;
    return { nueva: !enProyecto(famId), subs, campos, nombres };
  }
  const seAplica = (id) => {
    const c = cambiosDe(id);
    return (id === A.fam && c.nueva) || c.subs.length || c.campos || c.nombres;
  };
  const aAplicar = () => Object.keys(A.bds).filter(seAplica);
  // Abajo: a la izquierda, añadir lo elegido; a la derecha, aceptar o cancelar todo.
  function pieDlg() {
    const nada = A.elegidos.length ? '' : ' disabled';
    $('.w2-dlg-pie', dlg).innerHTML = `<div class="w2-pie-izq"><button data-w2="dlg-anadir"${nada} data-nota="Añade lo elegido donde está el ◀ y lo deja libre para elegirlo otra vez">Añadir</button><button data-w2="dlg-jerarquia"${nada} data-nota="Añade lo elegido con los tipos de arriba en el catálogo que falten hasta el ◀: Protagonista y Antagonista crean Personajes y, dentro, Protagonistas y Antagonistas">Añadir jerarquía</button></div>
      <div class="w2-pie-der"><button data-cierra>Cancelar</button><button data-w2="aplicar"${aAplicar().length ? '' : ' disabled'} data-nota="Pasa al proyecto todo lo de la ventana. Las fichas que ya existen no cambian">Aceptar</button></div>`;
  }
  function aplicarDlg() {
    const ids = aAplicar();
    let destinoReal = null;
    ids.forEach((id) => {
      const b = A.bds[id];
      let famId = id;
      if (id === PROPIA) {
        famId = 'propia-' + slug(b.raiz.nombre.trim() || 'Familia1');
        while (FAM[famId]) famId += '-2';
        FAM[famId] = { ...FAM[PROPIA], id: famId, nombre: b.raiz.nombre.trim() || 'Familia1', regla: 'Familia propia de este proyecto.' };
      }
      const real = b.raiz.ref || N(b.raiz.nombre.trim() || FAM[famId].nombre, famId, null, '');
      if (!b.raiz.ref) {
        PROYECTO.push(real);
        PROYECTO.sort((x, y) => orden(x) - orden(y));
      }
      const deReal = new Map();
      todos(b.raiz).forEach((x) => {
        let r = x === b.raiz ? real : x.ref;
        if (!r) {
          const madre = deReal.get(x.padre);
          r = N(libre(madre, x.nombre.trim() || plural(x.tipo), null), famId, x.tipo.trim() || 'Tipo1', '');
          madre.hijos.push(r);
        } else if (x.nombre.trim()) r.nombre = x.nombre.trim();
        r.mas = [...x.mas];
        r.menos = [...x.menos];
        deReal.set(x, r);
      });
      if (id === A.fam) destinoReal = deReal.get(cambiosDe(id).subs[0]?.padre || b.raiz);
    });
    indexar();
    cerrarTodo();
    if (destinoReal) ir(destinoReal.id);
    else pintar();
  }
  dlg.addEventListener('input', (e) => {
    if (e.target.matches('.w2-buscar')) {
      A.q = e.target.value.trim();
      izq();
      return;
    }
    if (!e.target.matches('.w2-in')) return;
    nodoSel()[e.target.dataset.campo] = e.target.value;
    izq();
    cat();
    arbolDlg();
    pieDlg();
  });
  dlg.addEventListener('change', (e) => {
    if (!e.target.matches('.w2-dentro')) return;
    const x = nodoSel();
    soltar(x);
    colgar(x, buscarK(e.target.value));
    pintarDlg();
  });
  const NO_PLURAL = new Set(['de', 'del', 'la', 'el', 'y', 'o', 'a', 'en']);
  function pluralPalabra(p) {
    const ESP = { País: 'Países', Fe: 'Fes' };
    if (ESP[p]) return ESP[p];
    if (/[sx\d]$/.test(p)) return p;
    if (/z$/.test(p)) return p.slice(0, -1) + 'ces';
    for (const [a, b] of [['ón', 'ones'], ['án', 'anes'], ['én', 'enes'], ['ín', 'ines'], ['és', 'eses']]) if (p.endsWith(a)) return p.slice(0, -a.length) + b;
    return /[aeiouáéó]$/i.test(p) ? p + 's' : p + 'es';
  }
  function plural(t) {
    const ps = t.split(' ');
    const corte = ps.findIndex((p) => NO_PLURAL.has(p));
    return ps.map((p, i) => (corte < 0 || i < corte ? pluralPalabra(p) : p)).join(' ');
  }

  // ───────── Quitar categoría ─────────
  const qdlg = document.createElement('div');
  qdlg.id = 'w2-quitar';
  qdlg.className = 'overlay';
  qdlg.hidden = true;
  document.body.append(qdlg);
  function abrirQuitar(n) {
    const fs = todasFichas(n);
    const dentro = new Set(fs.map((f) => f.nombre));
    const rotos = Object.values(FICHA).filter((o) => !dentro.has(o.nombre))
      .reduce((s, o) => s + o.campos.filter((c) => [...String(c.v).matchAll(/\[\[([^\]]+)\]\]/g)].some((m) => dentro.has(m[1]))).length, 0);
    const fuera = new Set(subarbol(n));
    const destinos = Object.values(NODO).filter((x) => x.fam === n.fam && !fuera.has(x));
    const subs = fuera.size - 1;
    const que = `${plurales(fs.length, 'ficha')}${subs ? ' y ' + plurales(subs, 'subcategoría') : ''}`;
    qdlg.innerHTML = `<div class="dialogo">
      <h3 style="margin-top:0">Quitar «${n.nombre}»</h3>
      ${fs.length ? `<p>Tiene <b>${que}</b>. ${rotos ? `<b>${plurales(rotos, 'enlace')}</b> de otras fichas ${rotos === 1 ? 'quedaría roto' : 'quedarían rotos'}.` : 'Ninguna otra ficha la enlaza.'}</p>
        <label class="w2-op"><input type="radio" name="w2q" value="mover"${destinos.length ? ' checked' : ' disabled'}> Mover las fichas a: <select class="w2-destino"${destinos.length ? '' : ' disabled'}>${destinos.map((d) => `<option value="${d.id}">${rutaNodo(d)}</option>`).join('') || '<option>no hay otra carpeta de esta familia</option>'}</select><br><span class="chico gris">Conservan todos sus campos; solo cambian las sugerencias de «+ Campo».</span></label>
        <label class="w2-op"><input type="radio" name="w2q" value="papelera"${destinos.length ? '' : ' checked'}> Mandar todo a la papelera del sistema<br><span class="chico gris">Los enlaces quedan marcados como rotos, no se esconden, y se arreglan solos si la ficha vuelve.</span></label>`
        : '<p>Está vacía: va a la papelera del sistema.</p>'}
      <div class="fila"><span class="sep"></span><button data-cierra>Cancelar</button><button data-w2="quitar-si" data-id="${n.id}">Quitar</button></div></div>`;
    cerrarTodo();
    qdlg.hidden = false;
  }
  function quitar(id) {
    const n = NODO[id];
    if ($('input[name=w2q]:checked', qdlg)?.value === 'mover') NODO[$('.w2-destino', qdlg).value].fichas.push(...todasFichas(n));
    const hermanos = n.padre ? n.padre.hijos : PROYECTO;
    hermanos.splice(hermanos.indexOf(n), 1);
    const volver = n.padre ? n.padre.id : '';
    indexar();
    cerrarTodo();
    ir(volver);
  }

  // ───────── Eventos ─────────
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-w2]');
    if (!t) return;
    const d = t.dataset;
    const id = actual();
    switch (d.w2) {
      case 'atras': history.back(); break;
      case 'adelante': history.forward(); break;
      case 'anadir': abrirAnadir(d.fam ? null : nodoActual(), d.fam); break;
      case 'ficha': if (nodoActual()) nuevaFicha(nodoActual()); break;
      case 'pestana': pestana = d.p; pintar(); break;
      case 'vista': vista = d.v; pintar(); break;
      case 'fuente': verFuente = !verFuente; pintar(); break;
      case 'quitar': abrirQuitar(NODO[id]); break;
      case 'quitar-si': quitar(d.id); break;
      case 'fam': elegirFam(d.f); pintarDlg(); $('.w2-izq .w2-res.sel', dlg)?.scrollIntoView({ block: 'nearest' }); verEnArbol('.w2-aqui'); break;
      case 'dlg-elegir': elegirTipo(d.f, d.t); pintarDlg(); verEnArbol('.w2-aqui'); break;
      case 'dlg-anadir':
      case 'dlg-jerarquia': anadirElegidos(d.w2 === 'dlg-jerarquia'); pintarDlg(); verEnArbol('.w2-t.sel'); break;
      case 'dlg-nodo': elegirNodo(d.f, d.k); break;
      case 'dlg-descartar': descartar(d.f, d.k); pintarDlg(); break;
      case 'dlg-plegar': A.plegadas[A.plegadas.has(d.c) ? 'delete' : 'add'](d.c); arbolDlg(); break;
      case 'abrir-g': { const s = bd().abiertos; s[s.has(d.g) ? 'delete' : 'add'](d.g); izq(); break; }
      case 'aplicar': aplicarDlg(); break;
      case 'campo': abrirCampo(t); break;
      case 'campo-add': agregarCampos([d.c]); break;
      case 'bloque': agregarCampos(bloquesDe(famDeP())[d.b].map(([c]) => c).filter((c) => !tieneP().has(c))); break;
      case 'campo-propio': {
        const nom = $('.w2-propio-n', pop).value.trim();
        if (!nom || tieneP().has(nom)) return;
        CAMPO_PROPIO[nom] = $('.w2-propio-t', pop).value;
        agregarCampos([nom], CAMPO_PROPIO[nom]);
        break;
      }
      case 'campo-quitar': {
        const f = FICHA[id];
        if (f.campos[+d.i].v) confirmar = +d.i;
        else f.campos.splice(+d.i, 1);
        pintar();
        break;
      }
      case 'campo-si': FICHA[id].campos.splice(+d.i, 1); confirmar = null; pintar(); break;
      case 'campo-no': confirmar = null; pintar(); break;
      case 'nace-quitar':
      case 'nace-volver': {
        const n = d.en ? nodoSel() : NODO[id];
        if (d.w2 === 'nace-quitar') quitarCampo(n, d.c);
        else n.menos = n.menos.filter((c) => c !== d.c);
        if (d.en) {
          det();
          pieDlg();
          break;
        }
        avisoNace(n, [d.c], d.w2 === 'nace-quitar' ? 'menos' : 'mas');
        pintar();
        break;
      }
      case 'aviso-ok': aviso = ''; pintar(); break;
      case 'aviso-todas': {
        const cs = d.c.split('|');
        let k = 0;
        todasFichas(NODO[id]).forEach((f) => {
          if (d.op === 'mas') cs.forEach((c) => { if (!f.campos.some((x) => x.n === c)) { f.campos.push({ n: c, v: '', propio: CAMPO[c] ? undefined : tipoDe(c) }); k++; } });
          else { const antes = f.campos.length; f.campos = f.campos.filter((x) => !cs.includes(x.n)); k += antes - f.campos.length; }
        });
        aviso = `<div class="w2-aviso">Listo: ${d.op === 'mas' ? 'se agregó a' : 'se quitó de'} las fichas que ya existían (${plurales(k, 'cambio')}).${d.op === 'menos' ? ' En la app, si alguna tenía algo escrito, pide confirmación antes.' : ''}</div>`;
        pintar();
        break;
      }
    }
  });
  // La flecha del árbol solo pliega o despliega; el nombre abre la ventana.
  document.addEventListener('click', (e) => {
    const tg = e.target.closest('#raiz-wb2 .tg');
    if (!tg) return;
    e.preventDefault();
    e.stopPropagation();
    tg.closest('li').classList.toggle('plegada');
    actualizarPlegar();
  }, true);
  // Clic derecho en una carpeta del árbol: la ventana de añadir, con esa carpeta elegida.
  document.addEventListener('contextmenu', (e) => {
    const a = e.target.closest('#raiz-wb2 a.c');
    if (!a) return;
    e.preventDefault();
    const id = a.getAttribute('href').replace(/^#wb2\/?/, '');
    abrirAnadir(id ? NODO[id] : null);
  });
  window.addEventListener('hashchange', pintar);

  indexar();
  PROYECTO.forEach(aDiferencias);
  pintarArbol();
  pintar();

  // Para el mapa y el grafo (cargan después): las fichas del proyecto de ejemplo y cómo abrirlas.
  window.WB2 = {
    categorias: () => PROYECTO.map((n) => ({ id: n.fam, nombre: n.nombre })),
    fichas: () => Object.values(FICHA).map((f) => ({ nombre: f.nombre, fam: f.nodo.fam, campos: f.campos, manuscrito: f.manuscrito, ruta: f.ruta })),
    ruta: (nombre) => (POR_NOMBRE[nombre] ? 'wb2/' + POR_NOMBRE[nombre].id : null),
    rutaCategoria: (fam) => { const n = PROYECTO.find((x) => x.fam === fam); return n ? 'wb2/' + n.id : 'wb2'; },
  };
})();
