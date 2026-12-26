import { NOTE_NAMES } from "../lib/audio";
import type { AdaptiveScoreEvent } from "../components/AdaptiveInstrumentScore";

export interface BookPedagogyEntry {
  id: string;
  author: string;
  workTitle: string;
  matchKeywords: string[];
  topicIds: string[];
  explanation: string;
  whenToUse: string;
  formulas: string[];
  timeSignature: string;
  /** Offset semitones relative to active concertRootPc (C = 0) */
  scorePattern: Array<{
    semis: number[];
    duration: "w" | "h" | "q" | "8";
    label?: string;
    isRest?: boolean;
  }>;
}

export const BOOK_PEDAGOGY_LIBRARY: BookPedagogyEntry[] = [
  {
    id: "coker_patterns",
    author: "Jerry Coker",
    workTitle: "Patterns for Jazz / How to Practice Jazz",
    matchKeywords: ["coker", "patterns for jazz", "digital", "how to practice"],
    topicIds: ["mel-scales-2oct", "mel-broken-intervals", "mel-coker-digital"],
    explanation:
      "Coker sistematiza el vocabulario del jazz en patrones digitales y secuencias de intervalos aplicables a acordes mayores, menores, dominantes y semidisminuidos en las 12 tonalidades. El objetivo es automatizar la conexión entre el oído interno y los dedos para tocar frases con dirección clara sin depender de la digitación escalar lineal.",
    whenToUse:
      "Úsalo en el calentamiento diario para afianzar escalas a 2 octavas, intervalos quebrados (2as a 10as) y células de 4 notas (1-2-3-5) sobre cadencias II–V–I.",
    formulas: [
      "Patrón digital mayor: 1 - 2 - 3 - 5 sobre Maj7 y 6/9.",
      "Patrón digital menor: 1 - 2 - ♭3 - 5 sobre m7 y m6.",
      "Intervalos quebrados: 1-3, 2-4, 3-5, 4-6, 5-7, 6-8 (ida ascendente, vuelta descendente).",
      "Ciclo de cuartas obligatorio: C → F → B♭ → E♭ → A♭ → D♭ → G♭ → B → E → A → D → G.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [5], duration: "8", label: "4" },
      { semis: [9], duration: "8", label: "6" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [5], duration: "8", label: "4" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [11], duration: "8", label: "7" },
      { semis: [12], duration: "q", label: "8" },
      { semis: [7], duration: "q", label: "5" },
    ],
  },
  {
    id: "barry_harris",
    author: "Barry Harris",
    workTitle: "Método Bebop & Escalas de 6ª Disminuida",
    matchKeywords: ["barry harris", "6a disminuida", "6ª disminuida", "bebop"],
    topicIds: ["mel-bop-barry-harris", "mel-enclosures-chromatic"],
    explanation:
      "Barry Harris unifica melodía y armonía mediante escalas de 8 notas (escala mayor o menor de 6ª disminuida, agregando la ♭6 cromática entre la 5ª y la 6ª) y reglas precisas de notas de paso cromáticas descendentes para que las notas del acorde caigan SIEMPRE en tiempo fuerte (tiempos 1, 2, 3 y 4).",
    whenToUse:
      "Aplícalo en estándares de swing/bebop para que tus líneas fluyan con pulso natural y para rearmonizar acordes estáticos alternando I6 ↔ vii°7.",
    formulas: [
      "Mayor 6ª disminuida: 1 - 2 - 3 - 4 - 5 - ♭6 - 6 - 7 (alterna I6 y vii°7).",
      "Regla de 1 semitono descendente: desde la tónica (1), 3ª o 5ª al bajar en corcheas.",
      "Escala dominante bebop: 1 - 2 - 3 - 4 - 5 - 6 - ♭7 - ♮7 (agrega la 7ª mayor).",
      "Préstamo de 4 acordes: sobre C6 tocás el arpegio de Dm7, Em7, Fmaj7, G7, Am7 o Bø.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [12], duration: "8", label: "8" },
      { semis: [11], duration: "8", label: "7" },
      { semis: [10], duration: "8", label: "♭7" },
      { semis: [9], duration: "8", label: "6" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [5], duration: "8", label: "4" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [0], duration: "8", label: "1" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [9], duration: "8", label: "6" },
      { semis: [8], duration: "q", label: "♭6" },
      { semis: [7], duration: "q", label: "5" },
    ],
  },
  {
    id: "slonimsky",
    author: "Nicolas Slonimsky",
    workTitle: "Thesaurus of Scales and Melodic Patterns",
    matchKeywords: ["slonimsky", "thesaurus", "interpolacion", "interpolación", "tritone"],
    topicIds: ["mel-slonimsky"],
    explanation:
      "Slonimsky divide la octava (o varias octavas) en partes simétricas iguales —tritono, tercera mayor, tercera menor o segunda mayor— e intercala notas adicionales antes, dentro o después de los polos principales (interpolación, ultrapolación e infrapolación).",
    whenToUse:
      "Ideal para expandir la audición moderna (estilo Coltrane/Brecker) y para generar tensiones simétricas sobre acordes pedal, sus4 o dominantes alterados.",
    formulas: [
      "Tritone Progression (división en 2): polos 1 y ♯4 (C y F♯).",
      "Interpolación de 1 nota: entre cada par de polos se inserta 1 grado intermedio.",
      "Ultrapolación: salta arriba del polo antes de resolver a él (ej. C → G♭ → G → F♯).",
      "Infrapolación: anticipa el polo por debajo con semitono o tono inferior.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [6], duration: "8", label: "♯4" },
      { semis: [8], duration: "8", label: "♯5" },
      { semis: [12], duration: "8", label: "8" },
      { semis: [14], duration: "8", label: "9" },
      { semis: [12], duration: "8", label: "8" },
      { semis: [8], duration: "8", label: "♯5" },
      { semis: [6], duration: "8", label: "♯4" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [0], duration: "h", label: "1" },
      { semis: [], duration: "q", isRest: true },
    ],
  },
  {
    id: "yusef_lateef",
    author: "Yusef Lateef",
    workTitle: "Repository of Scales and Melodic Patterns",
    matchKeywords: ["lateef", "repository", "sintetic", "sintétic", "autóctona"],
    topicIds: ["mel-lateef"],
    explanation:
      "El Repository reúne cientos de escalas sintéticas, pentatónicas no occidentales, modos simétricos y células melódicas multiculturales. Permite salir del eje diatónico tradicional aportando timbres modales, japoneses, árabes, indios y contemporáneos.",
    whenToUse:
      "Excelente en secciones modales largas (un solo acorde m7 o pedal), introducciones libres, composición y contraste tímbrico en solos.",
    formulas: [
      "Pentatónica Hirajoshi: 1 - 2 - ♭3 - 5 - ♭6.",
      "Escala Kumoi: 1 - 2 - ♭3 - 5 - 6.",
      "Escala Lidia Aumentada: 1 - 2 - 3 - ♯4 - ♯5 - 6 - 7.",
      "Aplica cada escala sintética como célula de 4 notas o en pedales graves.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [3], duration: "8", label: "♭3" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [8], duration: "8", label: "♭6" },
      { semis: [12], duration: "8", label: "8" },
      { semis: [8], duration: "8", label: "♭6" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [3], duration: "8", label: "♭3" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [0], duration: "h", label: "1" },
      { semis: [], duration: "q", isRest: true },
    ],
  },
  {
    id: "david_liebman",
    author: "David Liebman",
    workTitle: "A Chromatic Approach to Jazz Harmony and Melody",
    matchKeywords: ["liebman", "chromatic", "cromátic", "superposic"],
    topicIds: ["mel-liebman-chromatic", "har-guide-tones-subs"],
    explanation:
      "Liebman organiza el cromatismo de forma estructural (no azarosa) mediante el concepto de superposición cromática: líneas o tríadas tocadas a medio tono de distancia del centro tonal (side-slipping) que crean tensión deliberada y siempre resuelven a notas guía firmes.",
    whenToUse:
      "Úsalo sobre acordes estáticos de 4 a 8 compases o en el V7 antes de resolver al I para agregar energía moderna tipo Shorter/Coltrane.",
    formulas: [
      "Superposición paralela: tocá un motivo en el acorde real, desplázalo +1 semitono y regresá.",
      "Principio de tensión-resolución: cuanto más lejos te vas, más fuerte debe ser la resolución final a 3ª/7ª.",
      "Línea cromática de notas guía: conecta 7ª → 3ª y 3ª → 7ª con bordaduras de semitono.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [11], duration: "8", label: "7" },
      { semis: [1], duration: "8", label: "♭2" },
      { semis: [5], duration: "8", label: "4" },
      { semis: [8], duration: "8", label: "♭6" },
      { semis: [12], duration: "8", label: "8" },
      { semis: [11], duration: "8", label: "7" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [4], duration: "q", label: "3" },
      { semis: [0], duration: "h", label: "1" },
    ],
  },
  {
    id: "mark_levine",
    author: "Mark Levine",
    workTitle: "The Jazz Theory Book / The Jazz Piano Book",
    matchKeywords: ["levine", "jazz theory", "jazz piano", "rootless", "cuartal", "so what"],
    topicIds: ["har-quartal-rootless", "har-guide-tones-subs"],
    explanation:
      "Levine condensa el lenguaje armónico del jazz moderno: voicings sin fundamental (rootless Tipos A y B de Bill Evans), voicings cuartales (So What chord), la relación acorde-escala y el uso expresivo de la menor melódica y la sustitución de tritono.",
    whenToUse:
      "Base indispensable cuando tocás con contrabajo o backing track para no chocar con el bajo y mantener enlaces suaves por semitono.",
    formulas: [
      "Rootless Tipo A (Dm9): ♭3 - 5 - ♭7 - 9 (F - A - C - E).",
      "Rootless Tipo B (G13): ♭7 - 9 - 3 - 13 (F - A - B - E).",
      "Acorde So What (Dm11): 3 cuartas justas + 1 tercera mayor (D - G - C - F - A).",
      "Sustitución de tritono: G7alt ↔ D♭7♯11 (comparten exactamente las mismas notas guía B y F).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-7, -3, 0, 4], duration: "w", label: "Dm9 (A)" },
      { semis: [-7, -3, -1, 4], duration: "w", label: "G13 (B)" },
      { semis: [-8, -5, -1, 2], duration: "w", label: "Cmaj9 (A)" },
      { semis: [-9, -5, -2, 2], duration: "w", label: "A7alt" },
    ],
  },
  {
    id: "bill_dobbins",
    author: "Bill Dobbins",
    workTitle: "A Creative Approach to Jazz Piano Harmony",
    matchKeywords: ["dobbins", "creative approach", "upper structure", "estructuras superiores"],
    topicIds: ["har-two-hand-upper", "har-quartal-rootless"],
    explanation:
      "Dobbins organiza la armonía a dos manos combinando un shell o tritono limpio en la mano izquierda (3ª y 7ª) con tríadas completas en la mano derecha llamadas estructuras superiores (Upper Structures), logrando sonoridades orquestales nítidas y llenas de color.",
    whenToUse:
      "Úsalo en introducciones, baladas, comping de trío y arreglos a solo donde necesitás tensiones claras (9, ♯11, 13, ♭9, ♭13) sin enturbiar el grave.",
    formulas: [
      "US II (sobre C7): tríada de D mayor arriba → genera 9, ♯11, 13.",
      "US ♭VI (sobre C7): tríada de A♭ mayor arriba → genera ♭13, 1, ♯9.",
      "US VI (sobre C7): tríada de A mayor arriba → genera 13, ♭9, 3.",
      "US ♭III (sobre C7): tríada de E♭ mayor arriba → genera ♯9, 5, ♭7.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-8, -2, 2, 6, 9], duration: "w", label: "C13♯11" },
      { semis: [-8, -2, 0, 3, 8], duration: "w", label: "C7♯9♭13" },
      { semis: [-8, -2, 1, 4, 9], duration: "w", label: "C13♭9" },
      { semis: [-8, -2, 0, 3, 7], duration: "w", label: "Cmaj7/C" },
    ],
  },
  {
    id: "mick_goodrick",
    author: "Mick Goodrick",
    workTitle: "The Advancing Guitarist & Almanacs of Guitar Voice-Leading",
    matchKeywords: ["goodrick", "advancing guitarist", "almanac", "unitar", "cuerda"],
    topicIds: ["har-drops", "har-close-open-inv", "har-goodrick-7cycles", "har-inner-voice-movement"],
    explanation:
      "Goodrick revoluciona el estudio del mástil y del enlace de voces con su enfoque de la 'unitar' (tocar en una sola cuerda para escuchar la melodía real), los ciclos diatónicos de conducción de voces y las inversiones en grupos de cuerdas.",
    whenToUse:
      "Ideal para guitarristas y bajistas que buscan liberarse de las 'cajas' verticales y para cualquier instrumentista que quiera dominar ciclos de 2as, 3as, 4as, 5as, 6as y 7as.",
    formulas: [
      "Ejercicio Unitar: improvisa 2 minutos enteros en UNA sola cuerda antes de abrir a 2 o 3.",
      "Ciclos de Voice Leading: mueve solo la nota mínima necesaria al siguiente acorde diatónico.",
      "Sets de cuerdas Drop 2: 1-2-3-4, 2-3-4-5 y 3-4-5-6 recorriendo las 4 inversiones.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, -5, -1, 4], duration: "w", label: "Drop 2 (I)" },
      { semis: [-10, -5, 0, 4], duration: "w", label: "Ciclo 4ª" },
      { semis: [-10, -3, 0, 5], duration: "w", label: "Inversión 2" },
      { semis: [-8, -3, 2, 5], duration: "w", label: "Inversión 3" },
    ],
  },
  {
    id: "randy_felts",
    author: "Randy Felts",
    workTitle: "Reharmonization Techniques (Berklee)",
    matchKeywords: ["felts", "reharmonization", "rearmonización", "berklee"],
    topicIds: ["har-guide-tones-subs", "har-two-hand-upper", "har-reharm-functional-tritone"],
    explanation:
      "Felts sistematiza las herramientas reales de rearmonización de Berklee: sustitución diatónica, dominantes secundarios y extendidos, intercambio modal, interpolación de II–V, sustitución de tritono y conducción cromática del bajo.",
    whenToUse:
      "Cuando querés transformar una melodía simple o un estándar repetido en un arreglo más rico respetando siempre la nota melódica superior.",
    formulas: [
      "Intercambio modal: en Do mayor, prestá Fm7, B♭7 o A♭maj7 desde Do menor paralelo.",
      "II–V interpolado: antes de cualquier V7 podés insertar su ii relativo (2 tiempos cada uno).",
      "Inversión cromática del bajo: baja el bajo por semitono (C → C/B → Am7 → Am7/G → Fmaj7).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0, 4, 7, 11], duration: "h", label: "Cmaj7" },
      { semis: [-1, 2, 5, 9], duration: "h", label: "Dm/B" },
      { semis: [-3, 0, 4, 7], duration: "h", label: "Am7" },
      { semis: [-5, 0, 4, 7], duration: "h", label: "Am/G" },
      { semis: [-7, -3, 0, 4], duration: "w", label: "Fmaj7" },
    ],
  },
  {
    id: "andy_laverne",
    author: "Andy LaVerne",
    workTitle: "Handbook of Chord Substitutions / Tons of Runs",
    matchKeywords: ["laverne", "chord substitutions", "tons of runs"],
    topicIds: ["har-guide-tones-subs", "har-quartal-rootless"],
    explanation:
      "LaVerne muestra cómo sustituir progresiones enteras y construir frases vertiginosas manteniendo un hilo conductor melódico claro mediante ciclos de terceras mayores (Coltrane changes) y notas guía compartidas.",
    whenToUse:
      "Úsalo para renovar cadencias II–V–I gastadas y para practicar transiciones modernas con sabor post-bop.",
    formulas: [
      "Cadena de terceras mayores (Coltrane): C → E♭7 → A♭ → B7 → E → G7 → C.",
      "Sustitución de dominante por m7♭5: sobre G7 tocá Bm7♭5 (da G9 sin fundamental).",
      "Anticipación del II–V: resolvé un compás antes al color del destino.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0, 4, 7, 11], duration: "h", label: "Cmaj7" },
      { semis: [3, 7, 10, 13], duration: "h", label: "Eb7" },
      { semis: [8, 12, 15, 19], duration: "h", label: "Abmaj7" },
      { semis: [11, 15, 18, 21], duration: "h", label: "B7" },
      { semis: [4, 8, 11, 15], duration: "w", label: "Emaj7" },
    ],
  },
  {
    id: "daniel_fascio",
    author: "Daniel Fascio",
    workTitle: "Armonía Moderna / Piano y Rearmonización",
    matchKeywords: ["fascio", "daniel fascio"],
    topicIds: ["har-close-open-inv", "har-two-hand-upper"],
    explanation:
      "El enfoque de Daniel Fascio integra la precisión de la armonía funcional clásica/moderna con el lenguaje rioplatense y contemporáneo, cuidando el equilibrio entre la línea de bajo, las notas internas y la melodía cantable.",
    whenToUse:
      "Aplícalo al arreglar canciones populares, boleros, tangos y estándares cuidando la respiración y la densidad de cada acorde.",
    formulas: [
      "Equilibrio de registro: mantené intervalos amplios (5ª/8ª) en graves y cerrados (2ª/3ª) en agudos.",
      "Progresión interna: desplazá una sola voz cromáticamente dentro de un mismo acorde largo.",
      "Clímax armónico: reservá la mayor tensión (♭9/♯11/♭13) para el penúltimo compás antes de resolver.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, -5, -1, 4], duration: "w", label: "Imaj9" },
      { semis: [-10, -3, 0, 5], duration: "w", label: "iim11" },
      { semis: [-5, -1, 5, 8], duration: "w", label: "V7♭13" },
      { semis: [-12, -5, 0, 4], duration: "w", label: "I6/9" },
    ],
  },
  {
    id: "alejandro_colli_unlp",
    author: "Alejandro Colli (UNLP)",
    workTitle: "Armonía, Bajos Cromáticos y Enlaces de Voces (UNLP)",
    matchKeywords: ["colli", "unlp", "bajos cromáticos", "croma", "disposición cerrada"],
    topicIds: ["har-close-open-inv", "har-drops", "har-unlp-chromatic-bass"],
    explanation:
      "El material de cátedra de la UNLP (Alejandro Colli y equipo) explica con rigor cómo enlazar acordes cerrados, abiertos y Drop 2/Drop 3 evitando saltos innecesarios y aprovechando bajos cromáticos e inversiones para dar continuidad contrapuntística.",
    whenToUse:
      "Fundamental para entender la arquitectura de los acordes desde la teoría clásica/popular y lograr conducciones limpias a 4 voces.",
    formulas: [
      "Disposición cerrada: todas las voces caben dentro de una octava.",
      "Drop 2: se baja una octava la 2ª voz desde arriba.",
      "Drop 3: se baja una octava la 3ª voz desde arriba.",
      "Drop 2&4: se bajan una octava la 2ª y la 4ª voz desde arriba.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, -8, -5, -1], duration: "w", label: "Cerrado" },
      { semis: [-5, -12, -8, -1], duration: "w", label: "Drop 2" },
      { semis: [-8, -12, -5, -1], duration: "w", label: "Drop 3" },
      { semis: [-12, -1, -5, -8], duration: "w", label: "Drop 2&4" },
    ],
  },
  {
    id: "horacio_salgan_tango",
    author: "Horacio Salgán (Tango)",
    workTitle: "Curso de Tango — Marcato, Síncopa y Bordoneos",
    matchKeywords: ["salgán", "salgan", "tango", "marcato", "bordoneo", "yumba"],
    topicIds: ["har-tango"],
    explanation:
      "Horacio Salgán sistematiza los pilares del lenguaje tanguero: el marcato en 4 (con acentos 1 y 3), el marcato en 2, la síncopa porteña (anticipada o a tierra), la yumba pugliesiana y el bordoneo contrapuntístico en los graves.",
    whenToUse:
      "Esencial para acompañar o arreglar tangos, valses y milongas con articulación seca, peso rítmico en la mano izquierda y respiración rubato.",
    formulas: [
      "Marcato en 4: acento firme en 1 y 3, pulso 2 y 4 más livianos y secos.",
      "Síncopa porteña: anticipación en la 4ª semicorchea/corchea previa al tiempo 1.",
      "Cadencia andaluza porteña / II–V menor: Dm7♭5 → E7♭9 → Am (con bajos cromáticos).",
      "Bordoneo: línea descendente en graves desde la tónica (A → G → F → E).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-3, 0, 4, 9], duration: "q", label: "Am" },
      { semis: [-5, 0, 4, 9], duration: "q", label: "Am/G" },
      { semis: [-7, -3, 0, 5], duration: "q", label: "Fmaj7" },
      { semis: [-8, -4, 2, 5], duration: "q", label: "E7♭9" },
      { semis: [-3, 0, 4, 9], duration: "h", label: "Marcato" },
      { semis: [-8, -1, 2, 5], duration: "h", label: "Arrastre" },
    ],
  },
  {
    id: "folklore_argentino",
    author: "Matías Arriazu / Folklore Argentino",
    workTitle: "Folklore Argentino — Chacarera, Zamba, Rasgueos y Bombómetro",
    matchKeywords: ["folklore", "arriazu", "chacarera", "zamba", "bombómetro", "bombometro", "vidala"],
    topicIds: ["har-folklore-ar", "rhy-bombometro"],
    explanation:
      "El folklore argentino combina la birritmia 6/8 + 3/4 (la célebre hemiola entre aro y parche del bombo legüero) con armonías modales, sextas paralelas y rasgueos con chasquido característico en chacarera, zamba, gato y vidala.",
    whenToUse:
      "Estúdialo siempre sintiendo el pulso ternario (6/8) y el binario (3/4) en paralelo: el aro marca el 1-3-4-6 del 6/8 y el parche afirma el 2 y 3 del 3/4.",
    formulas: [
      "Patrón base de chacarera (bombo legüero): Aro (1) · Parche (3) · Aro (4) · Parche (5).",
      "Patrón de zamba: respiración más lenta y cantable, acento grave en el 2 y 3 del 3/4.",
      "Textura de guitarra (Arriazu): arpegios abiertos combinando cuerdas al aire con tensiones 9 y 11.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "q", label: "Aro" },
      { semis: [4], duration: "8", label: "Aro" },
      { semis: [-5], duration: "8", label: "Parche" },
      { semis: [7], duration: "q", label: "Aro" },
      { semis: [-5], duration: "q", label: "Parche" },
    ],
  },
  {
    id: "musica_brasilena",
    author: "Chediak / Faria / Hermeto Pascoal",
    workTitle: "Música Brasileña — Samba, Bossa Nova y Chorinho",
    matchKeywords: ["brasil", "chediak", "faria", "hermeto", "bossa", "samba", "choro"],
    topicIds: ["har-brasil"],
    explanation:
      "La armonía brasileña (Almir Chediak, Nelson Faria, Hermeto Pascoal) une la sofisticación jazzística (acordes con 6ª, 9ª, ♯11 y bajos invertidos) con el balanço sincopado de la clave de samba/bossa y la conducción melódica contrapuntística del choro.",
    whenToUse:
      "Fundamental para tocar bossa nova, samba-jazz y MPB manteniendo el swing brasileño de semicorchea (ligeramente adelantada en la 2ª y 4ª subdivisión).",
    formulas: [
      "Bossa nova (Compás 1): Bajo en 1 y 3 · Acorde en 1, 'y' del 2, y 4.",
      "Bossa nova (Compás 2): Acorde en el 'y' del 1 y en el 3.",
      "Cliché armónico Chediak: Imaj7 → #Idim → iim7 → V7♭13.",
      "Enfoque Hermeto: mezcla melodías cantables con poliacordes y asimetrías rítmicas.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0, 4, 9, 14], duration: "q", label: "I6/9" },
      { semis: [1, 4, 7, 10], duration: "q", label: "♯I°7" },
      { semis: [2, 5, 9, 12], duration: "q", label: "iim7" },
      { semis: [-5, -1, 5, 8], duration: "q", label: "V7♭13" },
    ],
  },
  {
    id: "jose_eduardo_gramani",
    author: "José Eduardo Gramani",
    workTitle: "Rítmica / Rítmica Viva",
    matchKeywords: ["gramani", "rítmica viva", "ritmica viva"],
    topicIds: ["rhy-scale-pulse", "rhy-amalgams", "rhy-hoenig-gramani-poly"],
    explanation:
      "Gramani propone desarrollar la independencia rítmica a través de series matemáticas y contrapunto entre dos voces (una línea constante en pies/palmas y una figura irregular arriba) sin perder nunca la sensación de pulso interno.",
    whenToUse:
      "Practícalo antes de cualquier pieza compleja en 5/4, 7/8 o con tresillos desplazados, cantando siempre una voz y percutiendo la otra.",
    formulas: [
      "Serie aditiva básica: combina grupos de 2 y 3 (ej. 2+2+3 = 7/8, 3+2+2 = 7/8).",
      "Contrapunto 3 contra 2: cantá 3 en voz alta mientras marcás 2 con el pie.",
      "Serie progresiva de acentos: desplaza un acento +1 semicorchea cada compás.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [4], duration: "8", label: "2" },
      { semis: [7], duration: "8", label: "1" },
      { semis: [4], duration: "8", label: "2" },
      { semis: [12], duration: "8", label: "1" },
      { semis: [7], duration: "8", label: "2" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [0], duration: "8", label: "1" },
    ],
  },
  {
    id: "gavin_harrison",
    author: "Gavin Harrison",
    workTitle: "Rhythmic Illusions / Rhythmic Perspectives",
    matchKeywords: ["gavin", "harrison", "illusions", "desplazamiento", "ritmo negativo"],
    topicIds: ["rhy-gavin-displacement"],
    explanation:
      "Gavin Harrison desarrolla las 'ilusiones rítmicas': desplazar un groove o motivo completo una corchea o semicorchea hacia adelante/atrás, cambiar la modulación métrica o invertir el acento (override) para engañar al oído manteniendo intacto el compás real.",
    whenToUse:
      "Ideal para bateristas, bajistas y solistas que buscan crear tensión rítmica de alto impacto antes de volver a resolver al tiempo 1.",
    formulas: [
      "Desplazamiento +1 corchea: el motivo que empezaba en 1 ahora inicia en el 'y' del 1.",
      "Ritmo negativo (override): re-acentúa un compás de 4/4 en grupos de 3 (3+3+3+3+4).",
      "Regreso obligatorio: sostené el desplazamiento 2 compases y volvé exacto al tiempo 1 del 3º.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [7], duration: "8", label: "&" },
      { semis: [0], duration: "q", label: "2" },
      { semis: [7], duration: "8", label: "&" },
      { semis: [0], duration: "8", label: "4" },
      { semis: [12], duration: "q", label: "!" },
    ],
  },
  {
    id: "ari_hoenig",
    author: "Ari Hoenig",
    workTitle: "Intro to Polyrhythms / Melodic Drumming",
    matchKeywords: ["hoenig", "ari hoenig", "polyrhythm", "polimetr", "metric modulation"],
    topicIds: ["rhy-hoenig-gramani-poly", "rhy-scale-pulse", "rhy-body-percussion"],
    explanation:
      "Ari Hoenig enseña a interiorizar polirritmias (3:2, 4:3, 5:4, 5:2) y modulaciones métricas de forma melódica y musical, cantando frases de jazz sobre distintos pulsos simultáneos para que el ritmo sea siempre expresivo y natural.",
    whenToUse:
      "Aplícalo en solos de trío, intros de estándares y sesiones de coordinación corporal para flexibilizar la percepción del tiempo.",
    formulas: [
      "Polirritmia 4:3 (cuatro contra tres): frase nemotécnica clara y pulso constante en el pie.",
      "Modulación métrica: convierte la corchea del tresillo en la nueva negra del siguiente tempo.",
      "Melodic phrasing: superponé una melodía de 3 tiempos sobre un estándar en 4/4.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "q", label: "1" },
      { semis: [4], duration: "q", label: "2" },
      { semis: [7], duration: "q", label: "3" },
      { semis: [12], duration: "q", label: "4" },
      { semis: [12], duration: "8", label: "5a" },
      { semis: [9], duration: "8", label: "5b" },
      { semis: [7], duration: "8", label: "5c" },
      { semis: [4], duration: "8", label: "5d" },
      { semis: [0], duration: "h", label: "5e" },
    ],
  },
  {
    id: "hindemith_bartok",
    author: "Paul Hindemith · Béla Bartók",
    workTitle: "Adiestramiento elemental para músicos / Mikrokosmos",
    matchKeywords: ["hindemith", "adiestramiento", "bartok", "bartók", "mikrokosmos", "bulgaro", "búlgaro"],
    topicIds: ["mel-scales-2oct", "mel-broken-intervals", "mel-classical-technique", "rhy-amalgams"],
    explanation:
      "Hindemith entrena el oído rítmico-melódico combinando lectura precisa de alturas, dictado e independencia entre pulso y voz. Bartók lleva estos principios al instrumento en Mikrokosmos mediante modos no convencionales, simetrías interválicas y danzas en compases aditivos (5/8, 7/8, 9/8).",
    whenToUse:
      "Úsalo para reforzar lectura entonada, precisión de intervalos y naturalidad en compases irregulares sin perder el fraseo cantabile.",
    formulas: [
      "Hindemith: golpea el pulso con una mano mientras cantas o tocas el ritmo independiente con la otra.",
      "Bartók (modos simétricos): alterna pentacordios lidio/frigio y compases búlgaros 2+2+3 o 3+2+2.",
      "Práctica a 2 voces: lee la línea superior y entona mentalmente la inferior antes de juntarlas.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [6], duration: "8", label: "#4" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [9], duration: "8", label: "6" },
      { semis: [10], duration: "8", label: "♭7" },
      { semis: [12], duration: "8", label: "8" },
    ],
  },
  {
    id: "howard_martin_mto",
    author: "Howard Martin",
    workTitle: "The Evolution of Improvisation in Early Jazz Piano Pedagogy (MTO 31.3, 2025)",
    matchKeywords: ["howard martin", "music theory online", "mto 31.3", "early jazz", "stride"],
    topicIds: ["mel-bop-barry-harris", "har-close-open-inv", "har-pivot-swing-tenths"],
    explanation:
      "El estudio de Howard Martin (Music Theory Online 31.3, 2025) documenta cómo los métodos históricos de piano jazz temprano codificaron la transición desde el ragtime y el stride hacia la improvisación moderna: conducciones de décimas en izquierda, bordaduras cromáticas y ornamentación armónica en tiempo real.",
    whenToUse:
      "Aplícalo para entender la raíz histórica del comping y las resoluciones melódicas sobre cambios tradicionales de jazz.",
    formulas: [
      "Mano izquierda stride: alternancia bajo (1 o 5) en tiempos 1–3 y acorde guía en 2–4.",
      "Décima abierta (1–5–10): base resonante que libera a la mano derecha para improvisar.",
      "Ornamentación histórica: apoyatura de semitono inferior hacia la 3ª o 6ª del acorde.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, 4], duration: "q", label: "10ª" },
      { semis: [7, 11, 14], duration: "q", label: "Maj9" },
      { semis: [-5, 7], duration: "q", label: "5ª" },
      { semis: [4, 9, 12], duration: "q", label: "6" },
    ],
  },
  {
    id: "mastrogiannidis_konnakol",
    author: "Carlos Mastrogiannidis",
    workTitle: "Konnakol · Percusión Vocal y Ciclos Aditivos",
    matchKeywords: ["konnakol", "mastrogiannidis", "lisa young", "jati", "tala", "korvai", "ta ka di mi"],
    topicIds: ["rhy-body-percussion", "rhy-scale-pulse", "rhy-amalgams"],
    explanation:
      "El sistema Konnakol traduce cualquier subdivisión o polimetría a sílabas articulables (Ta Ka Di Mi para 4, Ta Ki Ta para 3, Ta Di Gi Na Tom para 5, Ta Ki Ta Ta Ka Di Mi para 7). Verbalizar el ritmo antes de tocarlo elimina la duda motora y consolida la independencia corporal.",
    whenToUse:
      "Úsalo en caminatas, calentamientos sin instrumento y sesiones de polimetría o compases impares antes de pasar al instrumento.",
    formulas: [
      "Grupo de 3 (Tisra): Ta - Ki - Ta.",
      "Grupo de 4 (Chatusra): Ta - Ka - Di - Mi.",
      "Grupo de 5 (Khanda): Ta - Di - Gi - Na - Tom (o 2+3: Ta-Ka Ta-Ki-Ta).",
      "Grupo de 7 (Misra): Ta - Ki - Ta + Ta - Ka - Di - Mi (3+4).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "Ta" },
      { semis: [2], duration: "8", label: "Ki" },
      { semis: [4], duration: "8", label: "Ta" },
      { semis: [7], duration: "8", label: "Ta" },
      { semis: [5], duration: "8", label: "Ka" },
      { semis: [4], duration: "8", label: "Di" },
      { semis: [2], duration: "8", label: "Mi" },
      { semis: [0], duration: "8", label: "Tom" },
    ],
  },
  {
    id: "adler_berlioz_families",
    author: "Samuel Adler · Hector Berlioz & Richard Strauss",
    workTitle: "The Study of Orchestration / Treatise on Instrumentation",
    matchKeywords: ["adler", "berlioz", "strauss", "orquestacion", "orquestación", "tesitura", "familias", "idiomatismo"],
    topicIds: ["orch-idiomatism-families"],
    explanation:
      "Adler y Berlioz/Strauss establecen el mapa acústico de la orquesta: cada familia (cuerdas, maderas, metales y percusión) posee zonas de registro con color, proyección y resistencia física específicos. Escribir idiomáticamente implica asignar cada línea al registro donde el instrumento florece sin esfuerzo.",
    whenToUse:
      "Consúltalo antes de distribuir una melodía o colchón armónico entre instrumentos transpositores y de concierto.",
    formulas: [
      "Cuerdas: registro cálido en cuerdas interiores; divisi claro y arcos explícitos.",
      "Maderas: flauta brillante desde C5; oboe penetrante en registro medio; clarinete cálido en chalumeau.",
      "Metales: trompa ideal para colchón central (F3–F5); trompeta y trombón proyectan en bloque.",
      "Espaciado piramidal: intervalos amplios en el grave (8ª/5ª) y cerrados en el agudo (3ª/4ª).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, -5, 4, 11], duration: "h", label: "Cuerdas" },
      { semis: [0, 7, 14, 16], duration: "h", label: "Maderas" },
    ],
  },
  {
    id: "alchourron_rhythm_section",
    author: "Rodolfo Alchourrón · Bill Dobbins · Ian Guest",
    workTitle: "Composición y arreglos de música popular (Sección rítmica y arreglos comodín)",
    matchKeywords: ["alchourron", "alchourrón", "comodin", "comodín", "seccion ritmica", "sección rítmica", "ian guest", "dobbins"],
    topicIds: ["orch-rhythm-section-comodin"],
    explanation:
      "Rodolfo Alchourrón sistematiza la escritura práctica para música popular: definir con precisión la jerarquía entre melodía, contracanto, relleno armónico y base rítmica, evitando que piano y guitarra compitan en la misma franja y diseñando arreglos 'comodín' adaptables a cualquier formación.",
    whenToUse:
      "Aplícalo cuando escribas partituras para banda, combo de jazz, ensamble popular o sesiones con tiempo limitado de ensayo.",
    formulas: [
      "Regla de los 4 planos: (1) Tema principal, (2) Contracanto en huecos, (3) Colchón/comping, (4) Bajo + batería.",
      "Parte de sección rítmica: combina barras de comping (slashes) con cortes obligados (kicks) arriba del pentagrama.",
      "Arreglo comodín: voz 1 (lead), voz 2 (3ª/6ª debajo), voz 3 (guía/contra) + cifrado funcional completo.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, 4, 11, 14], duration: "h", label: "Imaj9" },
      { semis: [-10, 3, 10, 14], duration: "q", label: "IIm9" },
      { semis: [-5, -1, 4, 9], duration: "q", label: "V13" },
    ],
  },
  {
    id: "nestico_lindsay_soli",
    author: "Sammy Nestico · Gary Lindsay · César Chaves · UNLP Soli · David Baker",
    workTitle: "Escritura a 2, 3 y 4 voces · Soli, Spread y Bitonalidad",
    matchKeywords: ["nestico", "lindsay", "soli", "spread", "chaves", "johansen", "david baker", "bitonal", "4 voces"],
    topicIds: ["orch-soli-234-voices", "orch-bitonal-block-voicings"],
    explanation:
      "La técnica de Soli en bloque (Close, Drop 2, Drop 2&4) permite que 3, 4 o 5 vientos respiren y fraseen como un solo instrumento gigante. Cuando la melodía desciende o requiere amplitud tutti, el Spread voicing y la bitonalidad (David Baker) abren la sonoridad sin empastar el registro grave.",
    whenToUse:
      "Úsalo para escribir secciones de saxos, metales en big band, arreglos vocales y clímax instrumentales.",
    formulas: [
      "Close 4-way: las 4 voces dentro de una octava debajo de la melodía líder.",
      "Drop 2: baja la 2ª voz desde arriba una octava (sonido clásico de sección de saxos).",
      "Drop 2&4: baja 2ª y 4ª voz una octava (ideal para trombones o cuerdas amplias).",
      "Bitonalidad (Baker): superpone una tríada mayor ajena (ej. D mayor sobre Cmaj7 o E♭ sobre G7).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [4, 7, 11, 14], duration: "q", label: "Close" },
      { semis: [-1, 4, 7, 14], duration: "q", label: "Drop 2" },
      { semis: [-5, -1, 4, 14], duration: "q", label: "Drop 2&4" },
      { semis: [-12, -1, 4, 14], duration: "q", label: "Spread" },
    ],
  },
  {
    id: "piston_rimsky_grieg",
    author: "Walter Piston · Alfred Blatter · Charles Koechlin · Nikolai Rimsky-Korsakov · Edvard Grieg",
    workTitle: "Balance Orquestal y Traducción Piano-Cuerdas (Holberg Suite Op. 40)",
    matchKeywords: ["piston", "blatter", "koechlin", "rimsky", "korsakov", "grieg", "holberg", "piano-cuerdas", "direccion", "dirección"],
    topicIds: ["orch-texture-balance", "orch-piano-to-strings"],
    explanation:
      "Piston, Blatter y Rimsky-Korsakov formulan las leyes de claridad orquestal: equilibrio dinámico entre familias, doblajes inteligentes y distribución de resonancia. La Holberg Suite Op. 40 de Edvard Grieg es el modelo definitivo de cómo traducir una obra pianística (pedal, arpegios y acentos) en escritura idiomatica de orquesta de cuerdas.",
    whenToUse:
      "Aplícalo al transcribir tus composiciones de piano a cuarteto/orquesta de cuerdas o al auditar el balance de una partitura sinfónica.",
    formulas: [
      "Sustitución del pedal de piano: convierte el sustain en notas tenidas en violas y violines II.",
      "Equivalencia dinámica (Rimsky): 1 trompeta f equivale a toda una sección de maderas o cuerdas en registro medio.",
      "Holberg Suite (Grieg): transforma bajos albertinos en figuras rítmicas de arco repartidas entre chelos y violas.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, 0, 4, 7], duration: "q", label: "I" },
      { semis: [-8, 0, 5, 9], duration: "q", label: "IV6" },
      { semis: [-5, -1, 2, 7], duration: "q", label: "V" },
      { semis: [-12, 0, 4, 12], duration: "q", label: "I" },
    ],
  },
  {
    id: "brent_modalogy_acoustics",
    author: "Jeff Brent · Charles Koechlin · Hector Berlioz & Richard Strauss",
    workTitle: "Modalogy (Serie Armónica Natural) · Volumen vs. Intensidad",
    matchKeywords: ["modalogy", "jeff brent", "serie armonica", "serie armónica", "volumen", "intensidad", "parciales", "acustica", "acústica"],
    topicIds: ["aco-harmonic-series", "aco-volume-vs-intensity"],
    explanation:
      "Toda nota musical real es un acorde oculto: la serie armónica natural genera sucesivamente 8ª, 5ª, 4ª, 3ªM, 3ªm y la #11 lidia. Por su parte, Koechlin y Berlioz distinguen volumen (presión sonora) de intensidad (riqueza de armónicos agudos): un instrumento en su registro tenso atraviesa la mezcla incluso en dinámica piano.",
    whenToUse:
      "Úsalo para entender por qué ciertos voicings suenan 'sucios' en el registro grave (batimientos) y para ecualizar o balancear timbres en ensamble.",
    formulas: [
      "Parciales 1–8: Fundamental (1) · 8ª (2) · 5ª (3) · 8ª (4) · 3ªM (5) · 5ª (6) · ♭7 natural (7) · 8ª (8).",
      "Parcial 11 (~#4 / #11): explica la resonancia brillante del modo Lidio (Jeff Brent · Modalogy).",
      "Volumen ≠ Intensidad: intensidad depende del esfuerzo de emisión y densidad de parciales superiores.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "f1" },
      { semis: [12], duration: "8", label: "f2" },
      { semis: [19], duration: "8", label: "f3" },
      { semis: [24], duration: "8", label: "f4" },
      { semis: [16], duration: "8", label: "f5" },
      { semis: [19], duration: "8", label: "f6" },
      { semis: [10], duration: "8", label: "f7" },
      { semis: [18], duration: "8", label: "f11" },
    ],
  },
  {
    id: "pagliaro_acoustics_tubes",
    author: "Michael J. Pagliaro",
    workTitle: "The Musical Instrument Desk Reference (Caps. 3, 4, 6 y 11 · Física de Tubos y Afinación)",
    matchKeywords: ["pagliaro", "tubo", "tubos", "clarinete", "afinacion justa", "afinación justa", "temperada", "pistones", "metales"],
    topicIds: ["aco-tubes-brass-tuning"],
    explanation:
      "Pagliaro explica con claridad física cómo vibran las columnas de aire: los tubos abiertos/cónicos (flauta, oboe, saxofón) producen todos los parciales y octavan al 2º armónico, mientras el tubo cilíndrico cerrado del clarinete refuerza solo armónicos impares y salta una duodécima. En metales, las combinaciones de pistones (1+3, 1+2+3) quedan acústicamente altas y requieren compensación con bombas.",
    whenToUse:
      "Aplícalo al afinar secciones de vientos, corregir notas tendenciosas en trompeta/trombón o comprender el paso de registro del clarinete.",
    formulas: [
      "Tubo abierto/cónico (flauta, saxo, oboe): parciales 1, 2, 3, 4... (salto de 8ª).",
      "Tubo cilíndrico cerrado (clarinete): parciales impares 1, 3, 5, 7... (salto de 12ª = 8ª + 5ª).",
      "Justa vs. Temperada: 3ª mayor justa = -14 cents; 5ª justa = +2 cents respecto al temperamento igual.",
      "Metales (pistones): 2 = -1 st, 1 = -2 st, 3 = -3 st; compensar 1–3 y 1–2–3 extendiendo la 3ª bomba.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "q", label: "f1" },
      { semis: [12], duration: "q", label: "f2(8ª)" },
      { semis: [19], duration: "q", label: "f3(12ª)" },
      { semis: [24], duration: "q", label: "f4" },
    ],
  },
  {
    id: "pagliaro_lutherie_strings",
    author: "Michael J. Pagliaro",
    workTitle: "The Musical Instrument Desk Reference (Caps. 12–14 · Anatomía de Cuerdas Frotadas)",
    matchKeywords: ["lutheria", "luthería", "puente", "alma", "barra armonica", "barra armónica", "efes", "arco", "cerda", "cuerdas frotadas"],
    topicIds: ["lut-bowed-strings-anatomy"],
    explanation:
      "En los capítulos 12 a 14, Pagliaro detalla la ingeniería acústica de violín, viola, chelo y contrabajo: el puente transmite la vibración transversal de la cuerda a la tapa de abeto; bajo el pie grave corre la barra armónica (refuerzo de bajos) y bajo el pie agudo se acuña el alma (transmisión al fondo de arce).",
    whenToUse:
      "Úsalo para diagnosticar problemas de timbre, elegir juegos de cuerdas, regular la tensión de la cerda del arco y mantener la humedad ideal (45–55%).",
    formulas: [
      "Tapa armónica: abeto (spruce) ligero y elástico; fondo y aros: arce (maple) reflector.",
      "Alma (soundpost): bajo el pie agudo del puente, acopla tapa y fondo para proyectar agudos.",
      "Barra armónica (bass bar): bajo el pie grave, soporta la tensión y distribuye frecuencias bajas.",
      "Arco: aflojar siempre la cerda al terminar de tocar para preservar la curvatura de la vara de pernambuco.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-5], duration: "q", label: "G3" },
      { semis: [2], duration: "q", label: "D4" },
      { semis: [9], duration: "q", label: "A4" },
      { semis: [16], duration: "q", label: "E5" },
    ],
  },
  {
    id: "pagliaro_videla_reeds",
    author: "Michael J. Pagliaro · Mario Videla",
    workTitle: "Lengüetas Simples/Dobles, Maderas y Método de Flauta Dulce (Caps. 4, 6, 7)",
    matchKeywords: ["lengueta", "lengüeta", "cana", "caña", "videla", "flauta dulce", "zapatillas", "maderas"],
    topicIds: ["lut-reeds-woodwinds-care"],
    explanation:
      "La calidad sonora en maderas depende del acople entre embocadura, lengüeta y columna de aire. Pagliaro cubre el cuidado de lengüetas simples/dobles, secado de cuerpo y estanqueidad de zapatillas; Mario Videla profundiza la digitación barroca, el ataque con sílabas ('tu/du/ru') y el cuidado de la flauta dulce de madera.",
    whenToUse:
      "Aplícalo en tu rutina diaria de armado, rotación de cañas, humidificación y estudio técnico de digitaciones en maderas y flauta dulce.",
    formulas: [
      "Rotación de cañas: alterna 3–4 cañas numeradas para prolongar vida útil y estabilizar respuesta.",
      "Secado obligatorio: pasar escobillón tras cada sesión para proteger zapatillas y evitar grietas.",
      "Flauta dulce (Videla): articulación barroca alternada y apoyo de aire constante en el registro agudo (pulgar entornado).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [5], duration: "q", label: "Fa" },
      { semis: [7], duration: "q", label: "Sol" },
      { semis: [9], duration: "q", label: "La" },
      { semis: [12], duration: "q", label: "Do" },
    ],
  },
  {
    id: "pagliaro_arban_instruments",
    author: "Michael J. Pagliaro · J. B. Arban · Ed Friedland · Jaco Pastorius · Gary Willis · William Leavitt · Matteo Carcassi",
    workTitle: "Mecánica de Pistones y Fichas Técnicas Instrumentales",
    matchKeywords: ["arban", "trompeta", "friedland", "pastorius", "willis", "empa", "tapping", "leavitt", "carcassi", "valvulas", "válvulas"],
    topicIds: ["lut-valves-pistons-instruments"],
    explanation:
      "Une la mecánica preventiva (lubricación de pistones y bombas en Pagliaro cap. 11; calibración de puente y octavación en cuerdas) con los pilares metodológicos de cada instrumento: flexibilidad y picado en Arban, groove y 1-dedo-por-traste en Friedland/Pastorius/Willis/EMPA, y lectura/posición en Leavitt y Carcassi.",
    whenToUse:
      "Consúltalo al revisar tu instrumento activo en la ficha técnica y elegir la rutina diaria de mantenimiento + técnica.",
    formulas: [
      "Trompeta (Arban): notas largas + flexibilidad labial (parciales sin pistón) + picado simple/doble/triple.",
      "Bajo (Friedland / Pastorius / Willis / EMPA): 1 dedo por traste, mano derecha estable, muteo limpio y tapping armónico.",
      "Guitarra (Leavitt / Carcassi): posiciones fijas en el mástil, arpegios p-i-m-a y calibración de acción/octavación.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [12], duration: "8", label: "8" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [0], duration: "q", label: "1" },
    ],
  },
  {
    id: "production_recording_mix",
    author: "Laboratorio de Producción · Rodolfo Alchourrón · Charles Koechlin",
    workTitle: "Autograbación Crítica, Transcripción A–B, Mezcla por Planos y MIDI/MusicXML",
    matchKeywords: ["mezcla", "stems", "transcripcion", "transcripción", "autograbacion", "autograbación", "midi", "musicxml", "produccion", "producción"],
    topicIds: ["prod-self-recording-live", "prod-ear-transcription-ab", "prod-functional-mix-export"],
    explanation:
      "Grabar tu propia práctica elimina ilusiones perceptivas sobre el tiempo y la afinación. Combinando el grabador de sesión, el analizador en vivo, la estación de transcripción con loops A–B, el mixer de stems por planos funcionales (sección mez) y la exportación MIDI/MusicXML, cierras el ciclo completo entre estudio y producción.",
    whenToUse:
      "Úsalo al final de cada práctica para auditarte en audio real, transcribir un solo de oído o preparar stems y partituras exportables.",
    formulas: [
      "Ciclo de autograbación: Grabar 16 compases → Escuchar sin tocar → Anotar 1 corrección → Regrabar.",
      "Transcripción A–B: (1) Loop de 2 compases, (2) Velocidad 70%, (3) Cantar, (4) Tocar y verificar.",
      "Mezcla por planos (sección mez): Base (batería/bajo) al centro, Armonía en soporte medio, Melodía al frente sin enmascaramiento.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, 0], duration: "q", label: "Bajo" },
      { semis: [4, 7, 11], duration: "q", label: "Armonía" },
      { semis: [14], duration: "q", label: "Tema" },
      { semis: [12], duration: "q", label: "Mix" },
    ],
  },
  {
    id: "songbook_repertorio_atril",
    author: "Cancionero Real · Estándares de Jazz · Repertorio Popular",
    workTitle: "Standards (II–V–I, Blues, Rhythm Changes, Modales) · Tango, Folklore, Brasil y Atril 12 Tonalidades",
    matchKeywords: ["cancionero", "repertorio", "standard", "standards", "rhythm changes", "blues", "atril", "12 tonalidades", "pdf"],
    topicIds: ["song-jazz-standards-lens", "song-popular-repertoire", "song-live-atril-print"],
    explanation:
      "Toda técnica teórica cobra sentido al tocar repertorio real de memoria y con solvencia escénica. El Camino 8 unifica los estándares troncales del jazz (analizados por capas), el repertorio popular sudamericano (Tango, Folklore y Brasil) y el flujo profesional de Atril en Vivo con transporte a 12 tonalidades e impresión PDF.",
    whenToUse:
      "Dedica el último bloque de cada jornada a tocar al menos un estándar o tema popular completo usando el Lente de Standards, el Cancionero o el Modo Atril.",
    formulas: [
      "Jazz esencial: Forma AABA / ABAC, enlaces 3ª→7ª en II–V–I, Blues de 12 compases y puentes de Rhythm Changes.",
      "Popular del Sur: marcato/síncopa en Tango, 6/8–3/4 en Folklore AR y anticipación sincopada en Bossa/Samba.",
      "Protocolo Atril: memorizar melodía + guía armónica y transportar al menos a 3 tonalidades nuevas cada semana.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [2, 5, 9, 12], duration: "q", label: "IIm7" },
      { semis: [-5, -1, 2, 5], duration: "q", label: "V7" },
      { semis: [0, 4, 7, 11], duration: "h", label: "IMaj7" },
    ],
  },
  {
    id: "arriazu_armonia_1",
    author: "Matías Arriazu",
    workTitle: "Libro: Armonía I (Capítulos 1 a 5)",
    matchKeywords: [
      "arriazu",
      "armonia i",
      "armonía i",
      "densidad armonica",
      "densidad armónica",
      "caracol",
      "busqueda estadistica",
      "búsqueda estadística",
      "estructuras constantes",
      "falsa relacion",
      "falsa relación",
      "lidio #2",
    ],
    topicIds: [
      "har-arriazu-a1-cap1",
      "har-arriazu-a1-cap2",
      "har-arriazu-a1-cap3",
      "har-arriazu-a1-cap4",
      "har-arriazu-a1-cap5",
    ],
    explanation:
      "Tratado sistemático de armonía contemporánea en 5 capítulos diseñado para guitarra (6 y 7 cuerdas) y piano: progresión de densidad armónica de 3 a 7 voces, arpegios extendidos sobre modos paralelos en 6/8 y 7/8 (Caracol), búsqueda estadística de fundamentales (1 nota → 12 acordes), estructuras constantes (círculos y división simétrica de la octava), menor melódica por cuartas, pares de tríadas (E/D, D/C, E/B, D/A), Lidio #2 y tabla completa de intercambio modal con la Regla de Falsa Relación.",
    whenToUse:
      "Úsalo como laboratorio armónico diario para expandir tu paleta de voicings en guitarra y piano, rearmonizar melodías con fundamento modal y evitar falsas relaciones abruptas.",
    formulas: [
      "Cap. 1 · Densidad 3→7 voces: F-5-3 → F-5-3-9 → F-5-3-9-7 → F-5-3-9-7-11 → F-5-3-9-7-11-13.",
      "Cap. 2 · Nota pivote: una misma nota melódica armonizada sobre los 12 grados cromáticos del bajo.",
      "Cap. 3 · Estructuras constantes: desplazamiento paralelo por 4ªs, 5ªs, relativas Am7(add11) y partición simétrica (2, 3, 4 y 6 ejes).",
      "Cap. 4 · Pares de tríadas (E/D, D/C, E/B, D/A), Locrio #2 a 5 voces y Lidio #2 (4 funciones: II°-, I°-, I°, Dominante).",
      "Cap. 5 · Falsa Relación: Modo original → Intercambio Modal ✓ (fluido) vs. Intercambio → Original ✗ (choque).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-12, -5, 4, 14], duration: "q", label: "4v (9ª)" },
      { semis: [-12, -5, 4, 11, 14], duration: "q", label: "5v (Maj9)" },
      { semis: [-12, -5, 4, 11, 14, 18], duration: "q", label: "6v (#11)" },
      { semis: [-12, -5, 4, 11, 14, 18, 21], duration: "q", label: "7v (13)" },
    ],
  },
  {
    id: "arriazu_curso_2026",
    author: "Matías Arriazu",
    workTitle: "Curso de Rearmonización 2026 (Clases 1 a 4)",
    matchKeywords: [
      "arriazu",
      "curso de rearmonizacion 2026",
      "curso de rearmonización 2026",
      "la pomena",
      "la pomeña",
      "my foolish heart",
      "all the things you are",
      "indian summer",
      "plateado",
      "zamba de mi esperanza",
      "db7sus4",
    ],
    topicIds: [
      "har-arriazu-c26-cl1",
      "har-arriazu-c26-cl2",
      "har-arriazu-c26-cl3",
      "har-arriazu-c26-cl4",
    ],
    explanation:
      "Aplicación directa de la rearmonización moderna sobre estándares y folklore argentino en 4 clases: (1) los 6 grados de la menor melódica como sustitutos de V7 (excluyendo el VI), III Lidio Aumentado (Gmaj7#5) en La Pomeña y Db7sus4(9) en My Foolish Heart / All The Things You Are; (2) I grado menor melódica como dominante (Am6 → C#m/G#, sustituto tritonal sin fundamental de D9); (3) estructuras constantes en Indian Summer y Plateado; (4) menor melódica por cuartas, pares de tríadas e intercambio al IV menor melódico en Zamba de mi Esperanza.",
    whenToUse:
      "Ábrelo cuando quieras transformar un cifrado tradicional (zamba o standard) en un arreglo moderno manteniendo intacta la cantabilidad de la melodía original.",
    formulas: [
      "Clase 1 · Sustitutos de V7 desde Menor Melódica: grados I, II, III, IV, V y VII (se excluye el VI Locrio #2).",
      "Clase 1 · La Pomeña: III Lidio Aumentado (Gmaj7#5) cuando la melodía canta 3ªM o 9ª; My Foolish Heart / ATTYA: Db7sus4(9).",
      "Clase 2 · Am6 → C#m/G#: sustituto tritonal sin fundamental de D9 para enlaces cadenciales suaves.",
      "Clase 3–4 · Estructuras constantes en Indian Summer / Plateado y giro al IV menor melódico en Zamba de mi Esperanza.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-10, 0, 4, 5, 9], duration: "q", label: "IIm9" },
      { semis: [-5, -1, 3, 6, 11], duration: "q", label: "Gmaj7#5" },
      { semis: [-11, -5, -1, 3, 6], duration: "q", label: "Db7sus4(9)" },
      { semis: [-12, -1, 2, 4, 7], duration: "q", label: "Imaj9" },
    ],
  },
  {
    id: "colli_unlp_melodic_energy",
    author: "Alejandro Colli (UNLP) · Hal Crook",
    workTitle: "Energía Melódica, Puntos Climáticos y Desarrollo Motívico",
    matchKeywords: ["energia melodica", "energía melódica", "punto climatico", "climax", "pregunta-respuesta", "motivo"],
    topicIds: ["mel-colli-energy-unlp", "mel-motivic-qa"],
    explanation:
      "El modelo de energía melódica (Colli / UNLP) analiza cada línea por tres vectores: dirección del contorno (ascenso acumula tensión, descenso relaja), salto interválico (saltos grandes piden compensación por grado conjunto en sentido contrario) y densidad rítmica. Combinado con pregunta–respuesta (antecedente/consecuente), convierte escalas neutras en frases con arco narrativo.",
    whenToUse:
      "Aplícalo desde las primeras improvisaciones y composiciones para diseñar un clímax único por frase y evitar líneas planas.",
    formulas: [
      "Ley de compensación: tras un salto ascendente (≥ 4ª), responde por grado conjunto descendente.",
      "Arco climático: ubica la nota más aguda una sola vez cerca del 65–75% de la frase.",
      "Pregunta–Respuesta: repite el ritmo del motivo A cambiando la resolución tonal en B (semicadencia → cadencia).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "q", label: "1" },
      { semis: [7], duration: "q", label: "5↑" },
      { semis: [5], duration: "8", label: "4↓" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [2], duration: "q", label: "2" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [9], duration: "8", label: "6↑" },
      { semis: [12], duration: "q", label: "Clímax" },
      { semis: [11], duration: "q", label: "7" },
      { semis: [7], duration: "q", label: "5" },
      { semis: [16], duration: "q", label: "3↓" },
      { semis: [14], duration: "q", label: "2" },
      { semis: [12], duration: "h", label: "1" },
    ],
  },
  {
    id: "ligon_galper_linear_jazz",
    author: "Bert Ligon · Hal Galper · Shelton Berg",
    workTitle: "Connecting Chords with Linear Harmony & Forward Motion",
    matchKeywords: ["ligon", "outline", "outlines", "galper", "forward motion", "target", "shelton berg"],
    topicIds: ["mel-ligon-outlines", "mel-target-forward-motion"],
    explanation:
      "Bert Ligon reduce miles de solos clásicos de jazz a tres esquemas troncales (Outlines 1, 2 y 3) que conectan la 3ª y la 7ª a través de II–V–I. Hal Galper complementa este mapa con Forward Motion: el fraseo profesional apunta SIEMPRE hacia el siguiente tiempo fuerte (downbeat), impulsando la línea hacia notas objetivo en lugar de partir estáticamente desde el 1.",
    whenToUse:
      "Practicá los 3 Outlines sobre estándares reales (Autumn Leaves, All The Things You Are) respirando en contratiempo y aterrizando en la 3ª del acorde destino.",
    formulas: [
      "Outline No. 1: 3ª de IIm7 → sube por arpegio (♭3–5–♭7–9) → baja cromático/diatónico hacia 3ª de V7 → 3ª de Imaj7.",
      "Outline No. 2: guía descendente ♭7(IIm7) → 3ª(V7) → 7ª(Imaj7) adornada con bordaduras.",
      "Forward Motion (Galper): empieza en el 'y' del 1 o tiempo 2 y dirige la energía al próximo tiempo 1.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [5], duration: "8", label: "♭3(ii)" },
      { semis: [9], duration: "8", label: "5" },
      { semis: [12], duration: "8", label: "♭7" },
      { semis: [16], duration: "8", label: "9" },
      { semis: [14], duration: "8", label: "5(V)" },
      { semis: [12], duration: "8", label: "4" },
      { semis: [11], duration: "q", label: "3(V)→" },
      { semis: [9], duration: "8", label: "6" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [5], duration: "8", label: "4" },
      { semis: [4], duration: "8", label: "3(I)" },
      { semis: [0], duration: "h", label: "1" },
    ],
  },
  {
    id: "diorio_weiskopf_martino_modern",
    author: "Joe Diorio · Walt Weiskopf · Pat Martino · Jerry Bergonzi",
    workTitle: "Pares de Tríadas, Diseños Interválicos y Conversión Menor",
    matchKeywords: ["diorio", "weiskopf", "ricker", "triad pairs", "pares de triadas", "martino", "coltrane"],
    topicIds: ["mel-triad-pairs-hex", "mel-diorio-intervallic", "mel-martino-coltrane"],
    explanation:
      "Tres pilares del lenguaje moderno: (1) los pares de tríadas adyacentes sin notas comunes (Weiskopf/Bergonzi Vol. 7) producen líneas hexatónicas claras y angulares; (2) Joe Diorio rompe el movimiento por grado conjunto mediante secuencias fijas de 4ªs, 5ªs, 6ªs y 7ªs; (3) Pat Martino simplifica dominantes y cambios rápidos convirtiéndolos a su eje menor relativo (Minor Conversion).",
    whenToUse:
      "Úsalo sobre acordes modales prolongados (Dórico, Lidio, Alterado) y cadencias rápidas para modernizar instantáneamente tu contorno melódico.",
    formulas: [
      "Par de tríadas Lidio (Cmaj7#11): tríada de C mayor + tríada de D mayor (hexatónica 1-2-3-#4-5-6).",
      "Par de tríadas Dórico (Dm7): tríada de F mayor + tríada de G mayor (o Dm + Em).",
      "Diorio (4ªs diatónicas): 1-4, 2-5, 3-6, 4-7 alternando direcciones.",
      "Conversión Menor (Martino): sobre G7alt pensá en A♭m (o Fm sobre G7sus4).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "C" },
      { semis: [4], duration: "8", label: "E" },
      { semis: [7], duration: "8", label: "G" },
      { semis: [2], duration: "8", label: "D" },
      { semis: [6], duration: "8", label: "F#" },
      { semis: [9], duration: "8", label: "A" },
      { semis: [12], duration: "8", label: "C" },
      { semis: [14], duration: "8", label: "D" },
    ],
  },
  {
    id: "messiaen_russell_garzone",
    author: "Olivier Messiaen · George Russell · George Garzone",
    workTitle: "Modos de Transposición Limitada, Concepto Lidio Cromático y Triadic Chromatic",
    matchKeywords: ["messiaen", "transposicion limitada", "russell", "lydian chromatic", "garzone", "triadic chromatic"],
    topicIds: ["mel-messiaen-modes"],
    explanation:
      "Messiaen cataloga 7 modos simétricos que agotan sus transposiciones en menos de 12 pasos (tonos enteros, octatónica/disminuida, aumentada 9 notas, etc.). George Russell replantea la gravedad tonal tomando el modo Lidio como centro consonante (por la serie armónica), y George Garzone enseña a encadenar tríadas cromáticas libres sin perder coherencia motívica.",
    whenToUse:
      "Aplícalo en composición contemporánea, improvisación post-bop/modal y dominantes simétricos donde buscas color atonal controlado.",
    formulas: [
      "Messiaen Modo 1 (Tonos enteros): 2 transposiciones (1-2-3-#4-#5-♭7).",
      "Messiaen Modo 2 (Octatónica S-T / T-S): 3 transposiciones (escala disminuida de 8 notas).",
      "Messiaen Modo 3 (Simétrica de 9 notas): 4 transposiciones (T-S-S repetido 3 veces).",
      "Russell (Gravedad Lidia): sobre Cmaj7 el eje natural es C Lidio (F# evita el choque del 4º grado).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [1], duration: "8", label: "♭2" },
      { semis: [3], duration: "8", label: "♭3" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [6], duration: "8", label: "#4" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [9], duration: "8", label: "6" },
      { semis: [10], duration: "8", label: "♭7" },
    ],
  },
  {
    id: "phrasing_south_manouche",
    author: "Paulina Fain · Horacio Salgán · Nelson Faria · Django Reinhardt",
    workTitle: "Fraseo Estilístico: Tango, Folklore, Choro Brasileño y Gipsy Jazz",
    matchKeywords: ["fraseo", "fain", "manouche", "gypsy", "choro", "rubato", "arrastre"],
    topicIds: ["mel-genre-phrasing-south"],
    explanation:
      "Una misma escala suena completamente distinta según su articulación, respiración y micro-timing. Paulina Fain codifica los yeites del tango (arrastre, síncopa, fraseo rubato), el folklore argentino acentúa la birritmia 6/8–3/4, el choro brasileño desplaza semicorcheas ligadas con precisión vocal y el jazz manouche ataca arpegios disminuidos y 6/9 con púa rest-stroke.",
    whenToUse:
      "Úsalo al interpretar melodías populares para sonar idiomático desde la primera frase sin sonar rígido ni académico.",
    formulas: [
      "Tango (Fain): fraseo rubato sobre acompañamiento estable; arrastre cromático hacia el tiempo 1.",
      "Choro / Brasil: síncopa ligada entre la última semicorchea del pulso 1 y la primera del pulso 2.",
      "Manouche (Django): arpegios m6 y disminuidos con adornos de trino rápido y ataque hacia abajo en cambios de cuerda.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [11], duration: "8", label: "Arr" },
      { semis: [12], duration: "q", label: "1" },
      { semis: [11], duration: "8", label: "7" },
      { semis: [9], duration: "8", label: "6" },
      { semis: [8], duration: "8", label: "♭6" },
      { semis: [7], duration: "q", label: "5" },
    ],
  },
  {
    id: "functional_harmony_block_counterpoint",
    author: "Enric Herrera · Claudio Gabis · J. J. Fux · Kent Kennan · George Shearing",
    workTitle: "Armonía Funcional (14 Acordes Menores), Block Chords y Contrapunto de Especies",
    matchKeywords: ["herrera", "gabis", "14 acordes", "block chords", "shearing", "fux", "contrapunto", "kennan", "goetschius"],
    topicIds: ["har-triads-area", "har-functional-minor14", "har-block-chords-shearing", "har-counterpoint-invertible"],
    explanation:
      "Consolida los cimientos verticales y horizontales de la armonía: (1) las tres áreas funcionales (Tónica, Subdominante, Dominante) y los 14 acordes diatónicos del modo menor combinando natural, armónica y melódica; (2) armonización de melodías en Block Chords / Locked Hands (Shearing, Drop 2 con disminuidos de paso); (3) conducción independiente de voces según las 5 especies de Fux y el contrapunto invertible.",
    whenToUse:
      "Estúdialo para analizar cualquier canción en minutos, armonizar temas a 5 voces en piano/vientos y escribir líneas de bajo y contracantos independientes.",
    formulas: [
      "Áreas funcionales: Tónica (I, III, VI) · Subdominante (II, IV) · Dominante (V, VII).",
      "Block Chords (Shearing): notas del acorde con I6/Imaj7 + notas de paso armonizadas con vii°7.",
      "Contrapunto (Fux): prioriza movimiento contrario y oblicuo; evita quintas y octavas paralelas.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0, 4, 7, 9, 12], duration: "q", label: "C6" },
      { semis: [2, 5, 8, 11, 14], duration: "q", label: "B°7" },
      { semis: [4, 7, 9, 12, 16], duration: "q", label: "C6/E" },
      { semis: [5, 8, 11, 14, 17], duration: "q", label: "D°7" },
    ],
  },
  {
    id: "world_harmony_salsa_neosoul_flamenco",
    author: "Rebeca Mauleón · Armonía Neo-Soul · Compás y Modo Flamenco",
    workTitle: "Salsa/Timba (Montunos), Neo-Soul/Gospel y Cadencia Andaluza Flamenca",
    matchKeywords: ["mauleon", "salsa", "timba", "montuno", "neo-soul", "neosoul", "flamenco", "andaluza"],
    topicIds: ["har-salsa-neosoul-flamenco", "rhy-tango-brasil-flamenco"],
    explanation:
      "Integra tres lenguajes armónico-rítmicos de altísima riqueza expresiva: los montunos y tumbaos sobre clave 2–3 / 3–2 en Salsa y Timba (Rebeca Mauleón), los acordes m9/m11, tritone passings y dominantes alterados con grace notes del Neo-Soul/Gospel, y la cadencia andaluza (Am → G → F → E7♭9) sobre el compás de 12 tiempos del Flamenco.",
    whenToUse:
      "Úsalo para acompañar música latina, groove contemporáneo o fusión mediterránea entendiendo cómo la armonía nace del patrón rítmico.",
    formulas: [
      "Salsa / Montuno: anticipa el acorde en la última corchea del compás (ponche / bajo anticipado).",
      "Neo-Soul: encadena m9 con deslizamientos cromáticos de 2ªs (ej. Fm9 → F#m9 → Gm9) y dominantes 7sus4(9).",
      "Flamenco (Frigio): Am → G6 → Fmaj7(♯11) → E7(♭9) con acentos en 3, 6, 8, 10 y 12.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [-3, 0, 4, 7], duration: "q", label: "Am7" },
      { semis: [-5, -1, 2, 7], duration: "q", label: "G6" },
      { semis: [-7, -3, 0, 4], duration: "q", label: "Fmaj7" },
      { semis: [-8, -4, -1, 5], duration: "q", label: "E7♭9" },
    ],
  },
  {
    id: "rhythm_rudiments_independence_afrocuban",
    author: "George Lawrence Stone · Gary Chaffee · Gary Chester · Godfried Toussaint · Horacio Hernández",
    workTitle: "Stick Control, Independencia 4 Vías, Claves Afrocubanas y Ritmos Euclidianos",
    matchKeywords: ["stick control", "stone", "chaffee", "chester", "chapin", "toussaint", "euclidiano", "afrocubano", "clave", "hernandez"],
    topicIds: ["rhy-rudiments-stickings", "rhy-4way-independence", "rhy-afrocuban-euclidean"],
    explanation:
      "Reúne el entrenamiento motor y estructural del ritmo moderno: control parejo de manos y permutaciones (Stone/Chaffee), lectura melódica sobre ostinatos independientes a 4 extremidades (Chester/Chapin), la arquitectura de la Clave de Son/Rumba 2–3 y 3–2 (Horacio Hernández/Mauleón) y la geometría de los ritmos euclidianos de Godfried Toussaint.",
    whenToUse:
      "Practícalo con metrónomo limpio a tempos lentos (60–80 BPM) interiorizando primero la clave con la voz o el pie antes de superponer frases.",
    formulas: [
      "Stick Control (Stone): R-L-R-L, R-R-L-L, R-L-R-R / L-R-L-L (paradiddle) con acentos rotativos.",
      "Euclidiano E(3,8) = Tresillo cubano [x . . x . . x .]; E(5,8) = Cinquillo [x . x x . x x .].",
      "Clave de Son 3–2: [1, &, 4] en compás 1 · [2, 3] en compás 2.",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "E1" },
      { semis: [4], duration: "8", label: "." },
      { semis: [7], duration: "8", label: "." },
      { semis: [0], duration: "8", label: "E2" },
      { semis: [4], duration: "8", label: "." },
      { semis: [7], duration: "8", label: "." },
      { semis: [12], duration: "8", label: "E3" },
      { semis: [7], duration: "8", label: "." },
    ],
  },
  {
    id: "jerry_bergonzi_inside",
    author: "Jerry Bergonzi",
    workTitle: "Inside Improvisation Series (Vols. 1–7 · Melodic Structures, Pentatonics & Hexatonics)",
    matchKeywords: ["bergonzi", "inside improvisation", "melodic structures", "1-2-3-5", "pentatonica", "pentatónica", "hexatonica"],
    topicIds: ["mel-bergonzi-cells", "mel-bergonzi-pentatonics"],
    explanation:
      "La serie Inside Improvisation (7 volúmenes, 111 capítulos) construye vocabulario jazzístico desde células de 4 notas (las 24 permutaciones de 1-2-3-5), escalas pentatónicas superpuestas con sus 24 fórmulas melódicas (Vol. 2), ritmo melódico (Vol. 4), tesauro de líneas (Vol. 5) y pares de tríadas hexatónicos (Vol. 7).",
    whenToUse:
      "Practícalo sobre cadencias II–V–I y acordes modales rotando las 24 permutaciones de 1-2-3-5 y superponiendo pentatónicas a distancia de 2ª, 5ª o 6ª para proyectar 9, 11 y 13.",
    formulas: [
      "Vol. 1 · 24 permutaciones de 1-2-3-5: ej. 1-2-3-5, 1-3-5-2, 3-5-2-1, 5-3-2-1 enlazadas por cercanía.",
      "Vol. 2 · Pentatónicas superpuestas sobre Cmaj7: C pent (1-2-3-5-6), G pent (5-6-7-9-3) y D pent (Lidia: 9-3-#11-6-7).",
      "Vol. 7 · Hexatónicas: alternancia de 2 tríadas sin notas comunes (ej. C + D sobre Cmaj7#11).",
    ],
    timeSignature: "4/4",
    scorePattern: [
      { semis: [0], duration: "8", label: "1" },
      { semis: [2], duration: "8", label: "2" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [9], duration: "8", label: "6" },
      { semis: [7], duration: "8", label: "5" },
      { semis: [4], duration: "8", label: "3" },
      { semis: [2], duration: "8", label: "2" },
    ],
  },
];

export function findPedagogyForTopic(topicId: string, title = ""): BookPedagogyEntry[] {
  const byTopic = BOOK_PEDAGOGY_LIBRARY.filter((e) => e.topicIds.includes(topicId));
  if (byTopic.length > 0) return byTopic;
  const hay = title.toLowerCase();
  const byKw = BOOK_PEDAGOGY_LIBRARY.filter((e) =>
    e.matchKeywords.some((kw) => hay.includes(kw))
  );
  return byKw.length > 0 ? byKw : [BOOK_PEDAGOGY_LIBRARY[0]];
}

export function findPedagogyForBookChapter(
  authorOrBook: string,
  chapterTitle: string
): BookPedagogyEntry | null {
  const hay = `${authorOrBook} ${chapterTitle}`.toLowerCase();
  for (const entry of BOOK_PEDAGOGY_LIBRARY) {
    if (entry.matchKeywords.some((kw) => hay.includes(kw))) {
      return entry;
    }
  }
  return null;
}

export function buildPedagogyScoreEvents(
  entry: BookPedagogyEntry,
  concertRootPc: number
): AdaptiveScoreEvent[] {
  const base = 60 + concertRootPc;
  return entry.scorePattern.map((item) => {
    if (item.isRest || item.semis.length === 0) {
      return {
        midis: [],
        duration: item.duration,
        isRest: true,
      };
    }
    return {
      midis: item.semis.map((s) => base + s),
      duration: item.duration,
      label: item.label ?? NOTE_NAMES[((base + item.semis[0]) % 12 + 12) % 12],
    };
  });
}
