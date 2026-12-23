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
 * Exhaustive verified route map for 100% (24/24) of topics in src/data/studyPaths.json.
 * Every presetId matches SCALE_PRESETS / CHORD_PRESETS in src/lib/audio.ts.
 * Every toolId matches PracticeStudio or ComponerWorkspace valid tool IDs.
 */
export const TOPIC_TO_CABIN_MAP: Record<string, TopicRouteSpec> = {
  // Camino 1: Melodía (9 temas)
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
  'mel-coker-digital': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Patrones digitales Coker',
  },
  'mel-bergonzi-cells': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Células Bergonzi',
  },
  'mel-bergonzi-pentatonics': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'celulas',
    label: 'Impro · Pentatónicas Bergonzi',
  },
  'mel-bop-barry-harris': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'generador',
    label: 'Impro · Escala Bebop y Barry Harris',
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
  'mel-liebman-chromatic': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'progresiones',
    label: 'Impro · Superposición cromática (Liebman)',
  },

  // Camino 2: Armonía (9 temas)
  'har-close-open-inv': {
    pillar: 'practicar',
    subTab: 'voicings',
    toolId: 'piano88',
    explorerMode: 'acorde',
    presetId: 'maj7',
    label: 'Piano 88 · Inversiones Maj7',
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
  'har-two-hand-upper': {
    pillar: 'componer',
    subTab: 'rearm',
    toolId: 'upper',
    label: 'Componer · Upper Structures (Grafos)',
  },
  'har-guide-tones-subs': {
    pillar: 'practicar',
    subTab: 'impro',
    toolId: 'progresiones',
    label: 'Impro · Tonos guía II–V–I',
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

  // Camino 3: Ritmo (6 temas)
  'rhy-scale-pulse': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'subdivisiones',
    label: 'Ritmo · Subdivisiones y Escala rítmica',
  },
  'rhy-amalgams': {
    pillar: 'practicar',
    subTab: 'ritmo',
    toolId: 'subdivisiones',
    label: 'Ritmo · Amalgamas irregulares',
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
  return {
    topicId: topic.id,
    pillar: link.pillar === 'componer' ? 'componer' : 'practicar',
    subTab:
      link.subTab ??
      (topic.pathId === 'rhythm' ? 'ritmo' : topic.pathId === 'melody' ? 'impro' : 'voicings'),
    toolId:
      link.toolId ??
      (topic.pathId === 'rhythm' ? 'subdivisiones' : topic.pathId === 'melody' ? 'celulas' : 'universal'),
    explorerMode: link.explorerMode,
    presetId: link.presetId,
    bpm: safeBpm,
    label: link.label || topic.title,
    returnToStudyTopic,
  };
}
