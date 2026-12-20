import rawArchive from "./htmlArchive.json";
import rawRecorder from "./recorderData.json";

export interface ArchiveScaleType {
  id: string;
  label: string;
  name: string;
  f: number[];
  deg: string;
  der: string;
}

export interface ArchiveCatalogScale {
  c: string;
  n: string;
  tags: string[];
  m: Array<[string, string, number[], string]>;
  g: string;
  ef: string;
  src: string;
  alt?: string;
}

export interface ArchiveMessiaen {
  n: number;
  name: string;
  pat: number[];
  rep: number;
  note: string;
}

export interface ArchiveChordType {
  key: string;
  label: string;
  formula: number[];
  sym: string;
}

export interface ArchiveInvUso {
  t: string;
  tipo: number;
  g: number[];
  m: number;
  st: Array<[number, number, number]>;
  x: string;
}

export interface ArchiveProgressionStep {
  numeral: string;
  degree: number;
  type: string;
  formula: number[];
}

export interface ArchiveProgression {
  id: string;
  label: string;
  title: string;
  desc: string;
  steps: ArchiveProgressionStep[];
}

export interface ArchiveFamilia {
  id?: string;
  n?: string;
  name?: string;
  t?: string;
  label?: string;
  desc?: string;
  tags?: string[];
  generos?: string[];
}

export interface ArchiveGenero {
  tag: string;
  titulo: string;
  subtitulo: string;
  mecanica: string;
  progresiones: string[];
  progIds: string[];
  rearmonizacion?: string;
  referentes?: string;
}

export interface ArchiveCycleDef {
  id: string;
  label: string;
  isCrom?: boolean;
  groups: Array<{ name: string; notes: string[] }>;
}

export interface ArchiveInterval {
  semi?: number;
  n?: string;
  name?: string;
  ratio?: string;
  cents?: number;
  desc?: string;
  [key: string]: unknown;
}

export interface ArchiveGuiaPaso {
  id: string;
  t: string;
  idea: string;
  ir?: unknown;
  [key: string]: unknown;
}

export interface ArchiveGuiaChapter {
  id: string;
  n: number;
  t: string;
  sub: string;
  pasos: ArchiveGuiaPaso[];
}

export interface ArchiveCardMeta {
  secId: string;
  title: string;
  author: string;
  book: string;
  loc: string;
  tags: string[];
}

export interface ArchiveSectionBook {
  sec: string;
  title: string;
  books: string[];
}

export type ArchiveTopic = [string, string, Array<[string, string]>];

export interface HtmlArchiveData {
  scaleTypes: ArchiveScaleType[];
  catalog: ArchiveCatalogScale[];
  messiaen: ArchiveMessiaen[];
  chordTypes: ArchiveChordType[];
  invUsos: ArchiveInvUso[];
  progressions: ArchiveProgression[];
  familias: ArchiveFamilia[];
  generos: ArchiveGenero[];
  cycleDefs: ArchiveCycleDef[];
  intervals: ArchiveInterval[];
  guia: ArchiveGuiaChapter[];
  topics: ArchiveTopic[];
  ord4: number[][];
  tagLabels: Record<string, string>;
  sectionBooks: ArchiveSectionBook[];
  cardMeta: ArchiveCardMeta[];
}

export const HTML_ARCHIVE = rawArchive as unknown as HtmlArchiveData;

export interface RecorderFingering {
  oct: number;
  t: string;
  n: string;
}

export interface RecorderAltItem {
  m: number;
  fg: { t: string; n: string };
  h: string;
  p: string;
  std: string;
}

export interface RecorderAltGroup {
  sec: string;
  items: RecorderAltItem[];
}

export const RECORDER_DATA = rawRecorder as unknown as {
  fg: Record<string, RecorderFingering[]>;
  alt: RecorderAltGroup[];
};

export const NOTE_NAMES_ES_SHARP = [
  "Do",
  "Do♯",
  "Re",
  "Mi♭",
  "Mi",
  "Fa",
  "Fa♯",
  "Sol",
  "Sol♯",
  "La",
  "Si♭",
  "Si"
];

export const NOTE_NAMES_LATIN = [
  "Do",
  "Do#",
  "Re",
  "Mib",
  "Mi",
  "Fa",
  "Fa#",
  "Sol",
  "Sol#",
  "La",
  "Sib",
  "Si"
];
