import type { LabSubTab } from '../components/genres/genreTraditionsData';
import type { AppPillar, ReturnToStudyTopic } from '../context/PracticeContext';
import type { Topic } from '../types/lab';

export interface MappedCabinDestination {
  topicId: string;
  pillar: AppPillar;
  subTab: string;
  toolId: string;
  explorerMode?: 'acorde' | 'escala';
  presetId?: string;
  genreLab?: LabSubTab;
  bpm: number;
  label: string;
  returnToStudyTopic: ReturnToStudyTopic;
}

interface TopicRouteSpec {
  pillar: 'practicar' | 'componer';
  subTab: string;
  toolId: string;
  explorerMode?: 'acorde' | 'escala';
  presetId?: string;
  genreLab?: LabSubTab;
  label: string;
}

/**
 * Exhaustive verified route map for 100% (75/75) of topics in src/data/studyPaths.json.
 * Every presetId matches SCALE_PRESETS / CHORD_PRESETS in src/lib/audio.ts.
 * Every toolId matches PracticeStudio or ComponerWorkspace valid tool IDs.
 */
export const TOPIC_TO_CABIN_MAP: Record<string, TopicRouteSpec> = {
  // Camino 1: Melodía (20 temas · 5 Niveles)
  'mel-scales-2oct': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'escala',
    presetId: 'ionian',
    label: 'Piano 88 · Escalas a 2 octavas',
  },
  'mel-broken-intervals': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'diapason',
    explorerMode: 'escala',
    presetId: 'ionian',
    label: 'Diapasón · Intervalos quebrados',
  },
  'mel-colli-energy-unlp': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'universal',
    explorerMode: 'escala',
    presetId: 'ionian',
    label: 'Voicings · Energía Melódica y Puntos Climáticos (Colli UNLP)',
  },
  'mel-motivic-qa': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Motivos, Pregunta–Respuesta y Desarrollo Temático',
  },
  'mel-coker-digital': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Patrones digitales Coker',
  },
  'mel-ligon-outlines': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'generador',
    label: 'Impro · Outlines 1–2–3 (Bert Ligon)',
  },
  'mel-target-forward-motion': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'generador',
    label: 'Impro · Target Notes y Forward Motion (Hal Galper)',
  },
  'mel-bop-barry-harris': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'generador',
    label: 'Impro · Escala Bebop y Barry Harris',
  },
  'mel-enclosures-chromatic': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Enclosures y Aproximaciones Cromáticas',
  },
  'mel-bergonzi-cells': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Células Bergonzi (24 Permutaciones)',
  },
  'mel-bergonzi-pentatonics': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Pentatónicas Bergonzi',
  },
  'mel-triad-pairs-hex': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Pares de Tríadas y Hexatónicas (Weiskopf & Bergonzi)',
  },
  'mel-diorio-intervallic': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'diapason',
    explorerMode: 'escala',
    presetId: 'dorian',
    label: 'Diapasón · Diseños Interválicos 21st Century (Joe Diorio)',
  },
  'mel-martino-coltrane': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'progresiones',
    label: 'Impro · Conversión Menor (Pat Martino) y Ciclos Coltrane',
  },
  'mel-slonimsky': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'escala',
    presetId: 'wholetone',
    label: 'Piano 88 · Escala tonos enteros (Slonimsky)',
  },
  'mel-lateef': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'universal',
    explorerMode: 'escala',
    presetId: 'phrygdom',
    label: 'Voicings · Frigia dominante (Lateef)',
  },
  'mel-messiaen-modes': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'escala',
    presetId: 'dimhw',
    label: 'Piano 88 · Modos de Transposición Limitada (Messiaen & Russell)',
  },
  'mel-liebman-chromatic': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'progresiones',
    label: 'Impro · Superposición cromática y Triadic Chromatic (Liebman & Garzone)',
  },
  'mel-genre-phrasing-south': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'estilos',
    genreLab: 'tango',
    label: 'Géneros · Fraseo Estilístico (Tango, Folklore, Brasil y Manouche)',
  },
  'mel-classical-technique': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'escala',
    presetId: 'melmin',
    label: 'Piano 88 · Técnica Clásica Aplicada (Hanon, Czerny, Bartók y Hindemith)',
  },

  // Camino 2: Armonía (27 temas · 6 Niveles)
  'har-triads-area': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'acorde',
    presetId: 'maj',
    label: 'Piano 88 · Tríadas, Tetradas y Áreas Funcionales',
  },
  'har-close-open-inv': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'acorde',
    presetId: 'maj7',
    label: 'Piano 88 · Inversiones Maj7',
  },
  'har-functional-minor14': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'progresiones',
    label: 'Impro · Dominantes Secundarios y 14 Acordes del Modo Menor',
  },
  'har-drops': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'diapason',
    explorerMode: 'acorde',
    presetId: 'maj7',
    label: 'Diapasón · Drop 2, 3 y 2&4',
  },
  'har-quartal-rootless': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'universal',
    explorerMode: 'acorde',
    presetId: 'maj9',
    label: 'Voicings · Cuartales y Rootless A/B',
  },
  'har-block-chords-shearing': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'acorde',
    presetId: 'maj6',
    label: 'Piano 88 · Block Chords (Locked Hands) y Shearing',
  },
  'har-two-hand-upper': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'upper',
    label: 'Componer · Upper Structures (Grafos)',
  },
  'har-inner-voice-movement': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'universal',
    explorerMode: 'acorde',
    presetId: 'm9',
    label: 'Voicings · Movimiento de Voces Internas y Clichés',
  },
  'har-goodrick-7cycles': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'diapason',
    explorerMode: 'acorde',
    presetId: 'maj7',
    label: 'Diapasón · Los 7 Ciclos de Voice Leading (Mick Goodrick)',
  },
  'har-counterpoint-invertible': {
    pillar: 'componer',
    subTab: 'contrapunto',
    toolId: 'fux',
    label: 'Contrapunto · 5 Especies (Fux) y Contrapunto Invertible',
  },
  'har-pivot-swing-tenths': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'acorde',
    presetId: 'maj7',
    label: 'Piano 88 · Pivot Voicings, Décimas Swing y Stride',
  },
  'har-guide-tones-subs': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'progresiones',
    label: 'Impro · Tonos guía II–V–I y Sustituciones',
  },
  'har-reharm-functional-tritone': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    label: 'Componer · Rearmonización Funcional, Tritonal y Coltrane (Felts & LaVerne)',
  },
  'har-unlp-chromatic-bass': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    label: 'Componer · Rearmonización y bajos cromáticos',
  },
  'har-tango': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'estilos',
    genreLab: 'tango',
    label: 'Géneros · Laboratorio de Tango',
  },
  'har-folklore-ar': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'estilos',
    genreLab: 'folklore',
    label: 'Géneros · Folklore Argentino',
  },
  'har-brasil': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'brasil',
    label: 'Géneros · Música Brasileña',
  },
  'har-salsa-neosoul-flamenco': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'estilos',
    genreLab: 'neosoul',
    label: 'Géneros · Salsa/Timba, Neo-Soul, Flamenco y Gipsy Jazz',
  },
  // Matías Arriazu · Obra 1: Libro Armonía I (Caps. 1–5)
  'har-arriazu-a1-cap1': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_armonia_1',
    label: 'Matías Arriazu · Armonía I (Cap. 1: Densidad 3–7 voces y Caracol 7/8)',
  },
  'har-arriazu-a1-cap2': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_armonia_1',
    label: 'Matías Arriazu · Armonía I (Cap. 2: Búsqueda Estadística 1 Nota/12 Acordes)',
  },
  'har-arriazu-a1-cap3': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_armonia_1',
    label: 'Matías Arriazu · Armonía I (Cap. 3: Estructuras Constantes y Simetría)',
  },
  'har-arriazu-a1-cap4': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_armonia_1',
    label: 'Matías Arriazu · Armonía I (Cap. 4: Menor Melódica 4ªs, Tríadas y Lidio #2)',
  },
  'har-arriazu-a1-cap5': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_armonia_1',
    label: 'Matías Arriazu · Armonía I (Cap. 5: Intercambio Modal y Falsa Relación)',
  },
  // Matías Arriazu · Obra 2: Curso de Rearmonización 2026 (Clases 1–4)
  'har-arriazu-c26-cl1': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_curso_2026',
    label: 'Matías Arriazu · Curso 2026 (Clase 1: La Pomeña y Db7sus4(9))',
  },
  'har-arriazu-c26-cl2': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_curso_2026',
    label: 'Matías Arriazu · Curso 2026 (Clase 2: Am6 → C#m/G# y Nota Pivote)',
  },
  'har-arriazu-c26-cl3': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_curso_2026',
    label: 'Matías Arriazu · Curso 2026 (Clase 3: Indian Summer y Plateado)',
  },
  'har-arriazu-c26-cl4': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'rearm',
    presetId: 'arriazu_curso_2026',
    label: 'Matías Arriazu · Curso 2026 (Clase 4: Zamba de mi Esperanza y Cuartas)',
  },

  // Camino 3: Ritmo (10 temas · 4 Niveles)
  'rhy-scale-pulse': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'subdivisiones',
    label: 'Ritmo · Subdivisiones y Escala rítmica',
  },
  'rhy-rudiments-stickings': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'subdivisiones',
    label: 'Ritmo · Stick Control, Rudimentos y Polimetría de Manos (Stone & Chaffee)',
  },
  'rhy-amalgams': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'subdivisiones',
    label: 'Ritmo · Amalgamas irregulares',
  },
  'rhy-4way-independence': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'corporal',
    label: 'Ritmo · Independencia a 4 Vías y Ostinatos (Chester, Chapin & Dahlgren)',
  },
  'rhy-gavin-displacement': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'desplaza',
    label: 'Ritmo · Desplazamiento y ritmo negativo',
  },
  'rhy-hoenig-gramani-poly': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'claves',
    label: 'Ritmo · Polimetrías (Hoenig & Gramani)',
  },
  'rhy-afrocuban-euclidean': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'claves',
    label: 'Ritmo · Claves Afrocubanas, Polirritmia y Ritmos Euclidianos (Toussaint & Hernández)',
  },
  'rhy-body-percussion': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'corporal',
    label: 'Ritmo · Percusión corporal y coordinación',
  },
  'rhy-bombometro': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'bombometro',
    label: 'Ritmo · Bombómetro Folklore',
  },
  'rhy-tango-brasil-flamenco': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'estilos',
    genreLab: 'tango',
    label: 'Géneros · Ritmos del Sur: Tango, Brasil, Candombe y Compás Flamenco',
  },

  // Camino 4: Orquestación y Arreglo (6 temas)
  'orch-idiomatism-families': {
    pillar: 'componer',
    subTab: 'contrapunto',
    toolId: 'rango',
    label: 'Orquestación · Validador de Tesituras y Familias',
  },
  'orch-rhythm-section-comodin': {
    pillar: 'componer',
    subTab: 'contrapunto',
    toolId: 'solis',
    label: 'Orquestación · Sección Rítmica y Arreglos Comodín',
  },
  'orch-soli-234-voices': {
    pillar: 'componer',
    subTab: 'contrapunto',
    toolId: 'solis',
    label: 'Orquestación · Escritura Soli (2–4 voces) y Spread',
  },
  'orch-bitonal-block-voicings': {
    pillar: 'componer',
    subTab: 'contrapunto',
    toolId: 'comparado',
    label: 'Orquestación · Bitonalidad y Contracantos',
  },
  'orch-texture-balance': {
    pillar: 'componer',
    subTab: 'contrapunto',
    toolId: 'rango',
    label: 'Orquestación · Textura Funcional y Balance',
  },
  'orch-piano-to-strings': {
    pillar: 'componer',
    subTab: 'contrapunto',
    toolId: 'fux',
    label: 'Orquestación · Traducción Piano-Cuerdas y SATB',
  },

  // Camino 5: Acústica (3 temas)
  'aco-harmonic-series': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'acustica',
    label: 'Acústica · Laboratorio de Serie Armónica',
  },
  'aco-volume-vs-intensity': {
    pillar: 'practicar',
    subTab: 'oido',
    toolId: 'eq',
    label: 'Acústica · Oído Tímbrico (Volumen vs. Intensidad)',
  },
  'aco-tubes-brass-tuning': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'acustica',
    label: 'Acústica · Física de Tubos y Afinación Justa/Temperada',
  },

  // Camino 6: Luthería (3 temas)
  'lut-bowed-strings-anatomy': {
    pillar: 'componer',
    subTab: 'contrapunto',
    toolId: 'rango',
    label: 'Luthería · Cuerdas Frotadas y Registros',
  },
  'lut-reeds-woodwinds-care': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'estilos',
    genreLab: 'flauta',
    label: 'Luthería · Lengüetas, Maderas y Flauta Dulce (Videla)',
  },
  'lut-valves-pistons-instruments': {
    pillar: 'componer',
    subTab: 'generos',
    toolId: 'estilos',
    genreLab: 'flauta',
    label: 'Luthería · Pistones, Calibración y Fichas Técnicas',
  },

  // Camino 7: Mezcla y Producción de Audio (3 temas)
  'prod-self-recording-live': {
    pillar: 'practicar',
    subTab: 'oido',
    toolId: 'en_vivo',
    label: 'Producción · Grabador Crítico y Mic / MIDI en Vivo',
  },
  'prod-ear-transcription-ab': {
    pillar: 'practicar',
    subTab: 'oido',
    toolId: 'transcribir',
    label: 'Producción · Estación de Transcripción (Loops A–B)',
  },
  'prod-functional-mix-export': {
    pillar: 'practicar',
    subTab: 'oido',
    toolId: 'stems',
    label: 'Producción · Mixer de Stems y Planos Funcionales',
  },

  // Camino 8: Cancionero y Repertorio Real (3 temas)
  'song-jazz-standards-lens': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'standards',
    label: 'Cancionero · Lente Armónico de Standards',
  },
  'song-popular-repertoire': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'cancionero',
    label: 'Cancionero · Repertorio Popular (Tango, Folklore y Brasil)',
  },
  'song-live-atril-print': {
    pillar: 'practicar',
    subTab: 'cuaderno',
    toolId: 'cuaderno',
    label: 'Cancionero · Atril en Vivo, 12 Tonalidades y Cuaderno PDF',
  },
};

export function mapTopicToCabin(topic: Topic, bpmOverride?: number): MappedCabinDestination {
  const mapped = TOPIC_TO_CABIN_MAP[topic.id];
  const fallbackBpm = topic.lab?.bpmDefault ?? 90;
  const safeBpm =
    typeof bpmOverride === 'number' && Number.isFinite(bpmOverride)
      ? Math.max(30, Math.min(260, Math.round(bpmOverride)))
      : fallbackBpm;

  const returnToStudyTopic: ReturnToStudyTopic = {
    pathId: topic.pathId,
    topicId: topic.id,
    levelId: topic.levelId,
    title: topic.title,
  };

  if (mapped) {
    return {
      topicId: topic.id,
      pillar: mapped.pillar,
      subTab: mapped.subTab,
      toolId: mapped.toolId,
      explorerMode: mapped.explorerMode,
      presetId: mapped.presetId,
      genreLab: mapped.genreLab,
      bpm: safeBpm,
      label: mapped.label,
      returnToStudyTopic,
    };
  }

  // Fallback deriving from cabinLink for any future topics
  const link = topic.lab.cabinLink;
  const fallbackPillar: 'practicar' | 'componer' =
    link.pillar === 'componer' ||
    topic.pathId === 'orchestration' ||
    topic.pathId === 'acoustics' ||
    topic.pathId === 'lutherie'
      ? 'componer'
      : 'practicar';

  const fallbackSubTab =
    link.subTab ??
    (topic.pathId === 'rhythm'
      ? 'ritmo'
      : topic.pathId === 'melody'
        ? 'impro'
        : topic.pathId === 'orchestration'
          ? 'contrapunto'
          : topic.pathId === 'acoustics' || topic.pathId === 'lutherie'
            ? 'generos'
            : topic.pathId === 'production'
              ? 'oido'
              : topic.pathId === 'songbook'
                ? 'impro'
                : 'voicings');

  const fallbackToolId =
    link.toolId ??
    (topic.pathId === 'rhythm'
      ? 'subdivisiones'
      : topic.pathId === 'melody'
        ? 'celulas'
        : topic.pathId === 'orchestration'
          ? 'solis'
          : topic.pathId === 'acoustics'
            ? 'acustica'
            : topic.pathId === 'lutherie'
              ? 'estilos'
              : topic.pathId === 'production'
                ? 'stems'
                : topic.pathId === 'songbook'
                  ? 'cancionero'
                  : 'universal');

  return {
    topicId: topic.id,
    pillar: fallbackPillar,
    subTab: fallbackSubTab,
    toolId: fallbackToolId,
    explorerMode: link.explorerMode,
    presetId: link.presetId,
    genreLab: link.genreLab as LabSubTab | undefined,
    bpm: safeBpm,
    label: link.label || topic.title,
    returnToStudyTopic,
  };
}

export interface ReadingContentRoutingInput {
  sectionId?: string;
  title?: string;
  author?: string;
  category?: string;
  pilar?: string;
  tags?: string[];
  conceptIds?: string[];
  blockHeading?: string;
  blockText?: string;
}

export interface ResolvedReadingCabinRoute {
  domain: 'melody_impro' | 'rhythm' | 'ear' | 'progressions' | 'voicings';
  tab: 'celulas' | 'progresiones' | 'ritmo' | 'oido' | 'piano' | 'diapason';
  improTool?: 'celulas' | 'progresiones' | 'backing' | 'cancionero';
  melodicViewMode?: 'celulas' | 'generador' | 'abc';
  melodicApproach?:
    | 'arpeggios'
    | 'permutations'
    | 'guide_tones'
    | 'bergonzi'
    | 'barry_harris'
    | 'lefkowitz';
  cellId?: string;
  progressionId?: string;
  ritmoViewMode?:
    | 'radar'
    | 'subdivisiones'
    | 'desplaza'
    | 'claves'
    | 'bombometro'
    | 'corporal'
    | 'rasgueo'
    | 'dictado';
  oidoTool?:
    | 'funcional'
    | 'funciones'
    | 'clasico'
    | 'gimnasio'
    | 'transcribir'
    | 'solfeo'
    | 'en_vivo'
    | 'fsrs'
    | 'eq'
    | 'stems';
  earCategory?: 'intervalos' | 'acordes' | 'cadencias';
  voicingTool?:
    | 'universal'
    | 'piano88'
    | 'diapason'
    | 'goodrick'
    | 'fingering'
    | 'flashcards'
    | 'drop_legacy';
  bpm?: number;
  practiceGuide: string;
}

/**
 * Intelligent domain router for reading sections, cards, sub-blocks, and book chapters.
 * Guarantees that melodic/improvisation sources (Coker 1-2-3-5, Bergonzi, Bebop, Outlines,
 * Pentatonics, Slonimsky, Lateef, Diorio, Weiskopf, etc.), Rhythm sources, and Ear Training
 * sources ALWAYS land on their exact Cabina module rather than falling back to Universal Voicing Lab.
 */
export function resolveReadingContentDomain(
  input: ReadingContentRoutingInput
): ResolvedReadingCabinRoute | null {
  const secId = (input.sectionId ?? '').toLowerCase();
  const blockCombined = `${input.blockHeading ?? ''} ${input.blockText ?? ''}`.toLowerCase();
  const fullText = [
    secId,
    input.title ?? '',
    input.author ?? '',
    input.category ?? '',
    input.pilar ?? '',
    (input.tags ?? []).join(' '),
    (input.conceptIds ?? []).join(' '),
    blockCombined,
  ]
    .join(' ')
    .toLowerCase();

  // Priority text favors the clicked block when non-empty, falling back to full section context
  const primary = blockCombined.trim().length > 12 ? `${blockCombined} ${input.title ?? ''}`.toLowerCase() : fullText;

  // ── 1. MELODÍA / PATRONES DIGITALES / IMPROVISACIÓN (Coker, Bergonzi, Bebop, Outlines, Slonimsky, Lateef, Diorio...) ──
  // Coker digital patterns (1-2-3-5 / 5-3-2-1 / Patterns for Jazz)
  if (
    /\bcoker\b|patrones?\s+digital|digital\s+pattern|patterns\s+for\s+jazz|1[-–]2[-–]3[-–]5|5[-–]3[-–]2[-–]1|1[-–]3[-–]5[-–]3|3[-–]5[-–]2[-–]1|1[-–]2[-–]4[-–]3/.test(
      fullText
    )
  ) {
    let cellId = 'coker_1235';
    if (
      /5[-–]3[-–]2[-–]1/.test(primary) &&
      !/1[-–]2[-–]3[-–]5/.test(primary)
    ) {
      cellId = 'coker_5321';
    } else if (/1[-–]3[-–]5[-–]3/.test(primary)) {
      cellId = 'coker_1353';
    } else if (/3[-–]5[-–]2[-–]1/.test(primary)) {
      cellId = 'coker_3521';
    } else if (/1[-–]2[-–]4[-–]3/.test(primary)) {
      cellId = 'coker_1243';
    } else if (/3[-–]4[-–]5[-–]7/.test(primary)) {
      cellId = 'coker_3457';
    } else if (/1[-–]3[-–]4[-–]5/.test(primary)) {
      cellId = 'coker_1345';
    }
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'arpeggios',
      cellId,
      bpm: 96,
      practiceGuide:
        'Practicá el patrón digital de Jerry Coker (1-2-3-5 / 5-3-2-1) enlazado por cuartas en las 12 tonalidades sobre tu instrumento activo.',
    };
  }

  // Joe Diorio intervallic designs
  if (/\bdiorio\b|21st\s+century\s+intervallic|saltos\s+fijos/.test(fullText)) {
    const cellId = /5[ªa]s|7[ªa]s|quintas|s[eé]ptimas/.test(primary)
      ? 'diorio_skips_5ths_7ths'
      : 'diorio_skips_4ths';
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'bergonzi',
      cellId,
      bpm: 92,
      practiceGuide:
        'Trabajá los diseños interválicos de Joe Diorio manteniendo digitación fluida y articulación pareja.',
    };
  }

  // Nicolas Slonimsky
  if (/\bslonimsky\b|thesaurus\s+of\s+scales|interpolaci[oó]n\s+de\s+tritono|ditono|infra-?interpolaci/.test(fullText)) {
    const cellId = /ditono|3m\b/.test(primary)
      ? 'slo_ditone_interp'
      : /infra/.test(primary)
      ? 'slo_infra_whole'
      : 'slo_tritone_interp';
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'lefkowitz',
      cellId,
      bpm: 88,
      practiceGuide:
        'Recorré las interpolaciones simétricas de Slonimsky en negras y corcheas conectando cada polo de la octava.',
    };
  }

  // Yusef Lateef
  if (/\blateef\b|repository\s+of\s+scales|hirajoshi|iwato|in\s+sen|kumoi|raga\s+bhairav|raga\s+todi|politetracord/.test(fullText)) {
    const cellId = /raga\s+bhairav|doble\s+arm[oó]nic/.test(primary)
      ? 'lat_raga_bhairav'
      : /raga\s+todi/.test(primary)
      ? 'lat_raga_todi'
      : /iwato/.test(primary)
      ? 'lat_iwato'
      : /in\s+sen/.test(primary)
      ? 'lat_insen'
      : /politetracord/.test(primary)
      ? 'lat_poly_tetra'
      : 'lat_hirajoshi';
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'lefkowitz',
      cellId,
      bpm: 88,
      practiceGuide:
        'Explorá el color modal del Repository de Yusef Lateef fraseando sobre un centro tonal fijo antes de modular.',
    };
  }

  // Bert Ligon Outlines / Hal Galper Forward Motion / Enclosures / Bebop / Barry Harris
  if (/\bligon\b|\boutlines?\b|connecting\s+chords\s+with\s+linear/.test(fullText)) {
    const cellId = /outline\s*#?\s*2/.test(primary)
      ? 'ligon_outline_2'
      : /outline\s*#?\s*3/.test(primary)
      ? 'ligon_outline_3'
      : 'ligon_outline_1';
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'guide_tones',
      cellId,
      bpm: 100,
      practiceGuide:
        'Conectá los Outlines de Bert Ligon apuntando siempre a la 3ª y 7ª en el tiempo fuerte de cada acorde.',
    };
  }

  if (/\bgalper\b|forward\s+motion/.test(fullText)) {
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'guide_tones',
      cellId: 'galper_forward_motion',
      bpm: 104,
      practiceGuide:
        'Fraseá con impulso hacia adelante (Forward Motion): pensá desde el tiempo débil resolviendo al tiempo 1.',
    };
  }

  if (/enclosure|rodeo|bordadura\s+doble|aproximaci[oó]n\s+crom[aá]tic|titlebaum/.test(fullText)) {
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'guide_tones',
      cellId: /titlebaum/.test(fullText) ? 'titlebaum_enclosures' : 'enc_diat_3rd',
      bpm: 96,
      practiceGuide:
        'Rodeá las notas objetivo (3ª, 5ª, 7ª) desde arriba y abajo resolviendo en tiempo fuerte.',
    };
  }

  if (/barry\s*harris|6[ªa]\s+disminuid|bebop|escala\s+bop|david\s+baker|chris\s+alexander/.test(fullText)) {
    const cellId = /barry\s*harris|6[ªa]\s+disminuid/.test(fullText)
      ? /menor|m6/.test(primary)
        ? 'bh_6dim_min'
        : 'bh_6dim_maj'
      : /baker/.test(fullText)
      ? 'baker_spins_angular'
      : /alexander/.test(fullText)
      ? 'alexander_bb_bebop_d_halfdim'
      : /mel[oó]dic/.test(primary)
      ? 'bop_scale_melodic'
      : 'bop_scale_dorian';
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'barry_harris',
      cellId,
      bpm: 104,
      practiceGuide:
        'Mantené las notas del acorde en tiempo fuerte usando el semitono de paso bebop y la 6ª disminuida de Barry Harris.',
    };
  }

  // Triad pairs / Weiskopf / Hexatonics
  if (/weiskopf|pares\s+de\s+tr[ií]adas|triad\s+pair|hexat[oó]nic|d\/c|f#\/c|b♭\/cm/.test(fullText)) {
    const cellId = /f#\/c|tritono|alterad|eb\s*\+\s*db/.test(primary)
      ? 'wp_triad_eb_db'
      : /d\/c|d\s*\+\s*c|lidi/.test(primary)
      ? 'wp_triad_d_c'
      : /f\s*\+\s*g/.test(primary)
      ? 'wp_triad_f_g'
      : 'wp_triad_c_dm';
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'arpeggios',
      cellId,
      bpm: 94,
      practiceGuide:
        'Alterná ambas tríadas sin repetir notas para proyectar líneas modernas hexatónicas.',
    };
  }

  // Liebman / Garzone / Hal Crook
  if (/garzone|triadic\s+chromatic/.test(fullText)) {
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'bergonzi',
      cellId: 'garzone_triadic_chrom',
      bpm: 96,
      practiceGuide:
        'Enlazá tríadas cromáticas consecutivas evitando repetir la misma dirección por más de dos inversiones.',
    };
  }
  if (/liebman|side-?slip|cromatismo\s+libre|bitonalidad\s+menor/.test(fullText)) {
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'bergonzi',
      cellId: /tritono/.test(primary)
        ? 'liebman_tritone_super'
        : /bitonal/.test(primary)
        ? 'liebman_minor_bitonal'
        : 'liebman_sideslip',
      bpm: 96,
      practiceGuide:
        'Desplazá la célula un semitono afuera (side-slipping) y resolvé con decisión dentro del acorde.',
    };
  }
  if (/hal\s+crook|desarrollo\s+mot[ií]vic|pregunta[–-]respuesta/.test(fullText)) {
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'bergonzi',
      cellId: 'crook_motivic_dev',
      bpm: 92,
      practiceGuide:
        'Desarrollá un motivo breve (A → A\' → A\'\') variando ritmo, registro o terminación sin perder coherencia.',
    };
  }

  // Bergonzi Volumes & Pentatonics & Permutations
  if (/bergonzi|pentat[oó]nic|permutaci[oó]n|c[eé]lulas?\s+mel[oó]dic/.test(fullText)) {
    const cellId = /pentat[oó]nic.*alterad|locri/.test(primary)
      ? 'bg_v2_pent_alt'
      : /pentat[oó]nic.*lidi/.test(primary)
      ? 'bg_v2_pent_lydian'
      : /pentat[oó]nic.*dominante/.test(primary)
      ? 'bg_v2_pent_dom'
      : /pentat[oó]nic.*menor/.test(primary)
      ? 'bg_v2_pent_min'
      : /pentat[oó]nic/.test(primary)
      ? 'bg_v2_pent_maj'
      : /2[-–]3[-–]5[-–]1/.test(primary)
      ? 'bg_v1_perm_2341'
      : 'bg_v1_perm_1234';
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'bergonzi',
      cellId,
      bpm: 94,
      practiceGuide:
        'Estudiá la célula de Bergonzi con metrónomo en corcheas parejos y aplicala sobre un II–V–I.',
    };
  }

  // Broken diatonic intervals (terceras, cuartas, sextas, etc.)
  if (/terceras\s+diat|en\s+terceras|intervalos\s+quebrados|sextas\s+diat|en\s+sextas|cuartas\s+diat/.test(fullText)) {
    const cellId = /sextas/.test(primary)
      ? 'int_6ths'
      : /cuartas/.test(primary)
      ? 'int_4ths'
      : /quintas/.test(primary)
      ? 'int_5ths'
      : 'int_3rds';
    return {
      domain: 'melody_impro',
      tab: 'celulas',
      improTool: 'celulas',
      melodicViewMode: 'celulas',
      melodicApproach: 'arpeggios',
      cellId,
      bpm: 88,
      practiceGuide:
        'Ejecutá los intervalos quebrados cuidando la limpieza del salto y la digitación constante.',
    };
  }

  // ── 2. RITMO / CLAVE / POLIMETRÍA / KONNAKKOL / BATERÍA / FOLKLORE RÍTMICO ──
  if (
    /bomb[oó]metro|bombo\s+leg[uü]ero|chacarera|zamba|vidala|folklore\s+para\s+armar|ferraudi|6\/8\s*y\s*3\/4/.test(
      fullText
    )
  ) {
    return {
      domain: 'rhythm',
      tab: 'ritmo',
      ritmoViewMode: 'bombometro',
      bpm: 108,
      practiceGuide:
        'Escuchá la superposición bimétrica 6/8 + 3/4 equilibrando parche, aro y pulso en el Bombómetro.',
    };
  }

  if (/desplazamiento\s+r[ií]tmic|gavin\s+harrison|ritmo\s+negativo|rhythmic\s+illusions/.test(fullText)) {
    return {
      domain: 'rhythm',
      tab: 'ritmo',
      ritmoViewMode: 'desplaza',
      bpm: 92,
      practiceGuide:
        'Desplazá el patrón de a una corchea o semicorchea manteniendo el clic interno inamovible.',
    };
  }

  if (
    /\bclave\s+(de\s+son|de\s+rumba|afrocuban|bossa|3-2|2-3)|polimetr|polirritm|euclidi|gramani|hoenig|konnakkol|comp[aá]s\s+de\s+12|sole[aá]|seguiriya|candombe|afrocuban/.test(
      fullText
    )
  ) {
    return {
      domain: 'rhythm',
      tab: 'ritmo',
      ritmoViewMode: 'claves',
      bpm: 96,
      practiceGuide:
        'Interiorizá la clave o polimetría cantando el ciclo antes de superponer frases en tu instrumento.',
    };
  }

  if (/percuci[oó]n\s+corporal|percusi[oó]n\s+corporal|body\s+percussion|independencia\s+a\s+4|4\s+v[ií]as|gary\s+chester|jim\s+chapin|dahlgren|ostinato\s+r[ií]tmic/.test(fullText)) {
    return {
      domain: 'rhythm',
      tab: 'ritmo',
      ritmoViewMode: 'corporal',
      bpm: 86,
      practiceGuide:
        'Consolidá primero el ostinato base con los pies/palmas y sumá la lectura independiente de a una voz.',
    };
  }

  if (/rasgueo|strumming/.test(fullText)) {
    return {
      domain: 'rhythm',
      tab: 'ritmo',
      ritmoViewMode: 'rasgueo',
      bpm: 96,
      practiceGuide:
        'Mantené el movimiento pendular continuo de la mano derecha acentuando solo los ataques del patrón.',
    };
  }

  if (
    input.pilar === 'ritmo' ||
    /stick\s+control|rudimento|gary\s+chaffee|amalgama|subdivisi[oó]n|escala\s+r[ií]tmica|bater[ií]a|metr[oó]nomo|s[ií]ncopa|contratiempo|5\/4|7\/8/.test(
      fullText
    )
  ) {
    return {
      domain: 'rhythm',
      tab: 'ritmo',
      ritmoViewMode: 'subdivisiones',
      bpm: 90,
      practiceGuide:
        'Recorré las subdivisiones (negras, corcheas, tresillos, semicorcheas, quintillos) sin correr el pulso.',
    };
  }

  // ── 3. OÍDO / INTERVALOS AUDITIVOS / DICTADO / TRANSCRIPCIÓN / EQ ──
  if (/transcrip|loop\s*a[–-]b|sacar\s+de\s+o[ií]do/.test(fullText)) {
    return {
      domain: 'ear',
      tab: 'oido',
      oidoTool: 'transcribir',
      practiceGuide:
        'Aislá frases breves con loops A–B, cantalas primero y luego trasladalas al instrumento.',
    };
  }

  if (/frecuenc|ecualiz|\beq\b|volumen\s+vs\.?\s+intensidad|o[ií]do\s+t[ií]mbric/.test(fullText)) {
    return {
      domain: 'ear',
      tab: 'oido',
      oidoTool: 'eq',
      practiceGuide:
        'Identificá las bandas de frecuencia y el balance espectral comparando referencia y señal procesada.',
    };
  }

  if (
    input.pilar === 'oido' ||
    /\bo[ií]do\b|audiopercept|dictado\s+(mel[oó]dic|arm[oó]nic|r[ií]tmic)|solfeo|entrenamiento\s+auditivo|reconocimiento\s+de\s+intervalos/.test(
      fullText
    )
  ) {
    const earCategory: 'intervalos' | 'acordes' | 'cadencias' = /cadencia|funci[oó]n\s+arm[oó]nic/.test(
      fullText
    )
      ? 'cadencias'
      : /acorde|tr[ií]ada|cuatr[ií]ada|especie/.test(fullText)
      ? 'acordes'
      : 'intervalos';
    return {
      domain: 'ear',
      tab: 'oido',
      oidoTool: /solfeo/.test(fullText) ? 'solfeo' : 'clasico',
      earCategory,
      practiceGuide:
        'Cantá primero la tónica y el intervalo o función armónica antes de marcar tu respuesta.',
    };
  }

  // ── 4. GOODRICK / VOICINGS / DROPS / CUARTALES / ARMONÍA ──
  if (/goodrick|7\s+ciclos|voice\s+leading\s+almanac/.test(fullText)) {
    return {
      domain: 'voicings',
      tab: 'piano',
      voicingTool: 'goodrick',
      practiceGuide:
        'Recorré los ciclos de conducción de voces de Mick Goodrick enlazando cada acorde por movimiento mínimo.',
    };
  }

  if (/drop\s*2|drop\s*3|drop\s*2\+4|cuartal|rootless|voicing|block\s*chord|shearing|shell|c[aá]scara|ted\s+greene|sistema\s*v/.test(fullText)) {
    return {
      domain: 'voicings',
      tab: 'piano',
      voicingTool: 'universal',
      practiceGuide:
        'Explorá las inversiones y enlaces de voces (Drops, Cuartales o Rootless) adaptados a tu instrumento.',
    };
  }

  return null;
}

export type CabinPracticeGroupId = 'voicings' | 'impro' | 'ritmo' | 'oido' | 'cuaderno';

export interface PracticeFocusLikeConfig {
  tab?: string;
  group?: CabinPracticeGroupId;
  toolId?: string;
  voicingTool?: string;
  improTool?: string;
  melodicViewMode?: string;
  ritmoViewMode?: string;
  oidoTool?: string;
  viewMode?: string;
  sourceSectionId?: string;
  sourceTitle?: string;
  label?: string;
}

/**
 * Derives the exact PracticeStudio { group, tool } for App.tsx's `practiceFocus` state
 * from a PracticeConfig and/or sectionId so `externalFocus` ALWAYS aligns with the
 * opened chapter/card/book (impro, ritmo, oido, or voicings) instead of staying stuck on "voicings".
 */
export function derivePracticeFocusFromConfig(
  config?: PracticeFocusLikeConfig | null,
  sectionId?: string
): { group: CabinPracticeGroupId; tool?: string } {
  // 1. Explicit group override on config
  if (config?.group) {
    const tool =
      config.toolId ??
      (config.group === 'voicings'
        ? config.voicingTool ?? (config.tab === 'diapason' ? 'diapason' : 'piano88')
        : config.group === 'impro'
        ? config.melodicViewMode === 'generador'
          ? 'generador'
          : config.improTool ?? (config.tab === 'progresiones' ? 'progresiones' : 'celulas')
        : config.group === 'ritmo'
        ? config.ritmoViewMode ?? 'subdivisiones'
        : config.group === 'oido'
        ? config.oidoTool ?? 'clasico'
        : undefined);
    return { group: config.group, tool };
  }

  // 2. Direct mapping from PracticeConfig.tab (already domain-resolved by inferPracticePreset / ForBlock)
  if (config?.tab === 'celulas' || config?.tab === 'impro') {
    const tool =
      config.toolId ??
      (config.melodicViewMode === 'generador' ? 'generador' : config.improTool ?? 'celulas');
    return { group: 'impro', tool };
  }
  if (config?.tab === 'progresiones') {
    return { group: 'impro', tool: config.toolId ?? config.improTool ?? 'progresiones' };
  }
  if (config?.tab === 'ritmo') {
    return { group: 'ritmo', tool: config.toolId ?? config.ritmoViewMode ?? 'subdivisiones' };
  }
  if (config?.tab === 'oido') {
    return { group: 'oido', tool: config.toolId ?? config.oidoTool ?? 'clasico' };
  }
  if (config?.tab === 'diapason') {
    return { group: 'voicings', tool: config.toolId ?? config.voicingTool ?? 'diapason' };
  }
  if (config?.tab === 'piano' || config?.tab === 'voicings') {
    // Safety net: if a caller sent generic piano/voicings without explicit voicingTool, double-check domain via sectionId/title
    if (!config.voicingTool && (sectionId || config.sourceSectionId || config.sourceTitle || config.label)) {
      const domain = resolveReadingContentDomain({
        sectionId: sectionId ?? config.sourceSectionId,
        title: config.sourceTitle ?? config.label,
      });
      if (domain?.domain === 'melody_impro') {
        return { group: 'impro', tool: domain.melodicViewMode === 'generador' ? 'generador' : domain.improTool ?? 'celulas' };
      }
      if (domain?.domain === 'rhythm') {
        return { group: 'ritmo', tool: domain.ritmoViewMode ?? 'subdivisiones' };
      }
      if (domain?.domain === 'ear') {
        return { group: 'oido', tool: domain.oidoTool ?? 'clasico' };
      }
      if (domain?.voicingTool) {
        return { group: 'voicings', tool: domain.voicingTool };
      }
    }
    return {
      group: 'voicings',
      tool: config.toolId ?? config.voicingTool ?? (config.tab === 'piano' ? 'piano88' : 'universal'),
    };
  }

  // 3. Fallback via sectionId / title domain inference (e.g. when called with only sectionId)
  const resolvedSectionId = sectionId ?? config?.sourceSectionId;
  if (resolvedSectionId || config?.sourceTitle || config?.label) {
    const domain = resolveReadingContentDomain({
      sectionId: resolvedSectionId,
      title: config?.sourceTitle ?? config?.label,
    });
    if (domain?.domain === 'melody_impro') {
      return { group: 'impro', tool: domain.improTool ?? 'celulas' };
    }
    if (domain?.domain === 'rhythm') {
      return { group: 'ritmo', tool: domain.ritmoViewMode ?? 'subdivisiones' };
    }
    if (domain?.domain === 'ear') {
      return { group: 'oido', tool: domain.oidoTool ?? 'clasico' };
    }
    if (domain?.voicingTool) {
      return { group: 'voicings', tool: domain.voicingTool };
    }
  }

  return {
    group: 'voicings',
    tool: config?.viewMode === 'diapason' ? 'diapason' : 'universal',
  };
}
