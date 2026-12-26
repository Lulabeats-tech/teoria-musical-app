export type PathId =
  | 'melody'
  | 'harmony'
  | 'rhythm'
  | 'orchestration'
  | 'acoustics'
  | 'lutherie'
  | 'production'
  | 'songbook';

export const ALL_PATH_IDS: PathId[] = [
  'melody',
  'harmony',
  'rhythm',
  'orchestration',
  'acoustics',
  'lutherie',
  'production',
  'songbook',
];

export type PracticeTab = 'theory' | 'practice' | 'progress';

export type TrainerType =
  | 'scale_runner'
  | 'pattern_drill'
  | 'bergonzi_groupings'
  | 'bergonzi_pentatonic'
  | 'bergonzi_bop_scale'
  | 'voicing_drill'
  | 'rhythm_lab'
  | 'polyrhythm_lab'
  | 'coltrane_changes'
  | 'generic';

import {
  CANONICAL_CIRCLE_OF_FIFTHS,
  CANONICAL_KEYS,
  keyToPitchClass,
  pcToCanonicalKey,
  type CanonicalKeyName,
} from '../lib/noteNames';

export const KEYS_CHROMATIC = CANONICAL_KEYS;

export const KEYS_CIRCLE_OF_FIFTHS = CANONICAL_CIRCLE_OF_FIFTHS;

export type KeyLabel = CanonicalKeyName;

export function keyLabelToPc(label: string): number {
  return keyToPitchClass(label);
}

export function pcToKeyLabel(pc: number): KeyLabel {
  return pcToCanonicalKey(pc);
}

export interface CabinLink {
  label: string;
  pillar: 'ruta' | 'aprender' | 'practicar' | 'componer';
  subTab?: string;
  toolId?: string;
  genreLab?: string;
  explorerMode?: 'acorde' | 'escala';
  presetId?: string;
  sectionId?: string;
  action?: 'routines' | 'library';
}

export interface VoicingPresetChord {
  symbol: string;
  label: string;
  intervals: number[];
  rootOffset: number;
}

export interface LabPreset {
  trainer: TrainerType;
  bpmDefault: number;
  bpmRange?: [number, number];
  beatsPerBar?: number;
  instructions: string;
  scaleLabel?: string;
  scaleIntervals?: number[];
  patternLabel?: string;
  patternSteps?: number[];
  voicingStyle?: string;
  chords?: VoicingPresetChord[];
  subdivisionSteps?: number[];
  subdivisionLabels?: string[];
  accentPattern?: boolean[];
  polyA?: number;
  polyB?: number;
  polyLabelA?: string;
  polyLabelB?: string;
  cellOptions?: string[];
  cabinLink: CabinLink;
}

export interface TopicSourceRef {
  sourceId: string;
  locator?: string;
  note?: string;
}

export interface Topic {
  id: string;
  pathId: PathId;
  levelId: string;
  order: number;
  title: string;
  subtitle: string;
  summary: string;
  objectives: string[];
  durationMin: number;
  tags: string[];
  sourceRefs: TopicSourceRef[];
  sectionId?: string;
  lab: LabPreset;
}

export interface PathLevel {
  id: string;
  order: number;
  title: string;
  description: string;
  topics: Topic[];
}

export interface StudyPath {
  id: PathId;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  badgeLabel: string;
  levels: PathLevel[];
}

export interface DailyPlannerBlock {
  id: string;
  phase: 'Early' | 'Middle' | 'Latter';
  label: string;
  minutes: number;
  activities: string[];
  suggestedPathId: PathId;
  suggestedTopicId: string;
  sourceRef: TopicSourceRef;
}

export interface DailyPlannerPlan {
  totalMinutes: 60 | 120 | 240;
  title: string;
  subtitle: string;
  citation: string;
  blocks: DailyPlannerBlock[];
}

export interface StudyPathsPayload {
  paths: StudyPath[];
  dailyPlanner: DailyPlannerPlan[];
}

export interface VerifiedSourceRecord {
  id: string;
  author: string;
  title: string;
  year?: string;
  pages: string;
  locatorStatus: 'known' | 'not_applicable';
  detail: string;
  publisher?: string;
}
