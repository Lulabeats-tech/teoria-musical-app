// src/data/auditExtras.ts
// Datos auditados y extraídos fielmente de:
// - public/original-labs.html (George Russell, Jerry Coker, Charlie Parker, Barry Harris,
//   Lefkowitz-Brown, John Mehegan, David Baker, válvulas de trompeta, guía práctica de 12 puntos,
//   espaciados de tríada D3 y sistema V de Ted Greene D4)
// - public/assets/aistudio/Teor_a_Musical_2__con_Biblioteca_de_fuentes__7d0e937f.md
//   (Armaduras, Transformaciones Neo-Riemannianas P/R/L, Bajo cifrado, Drops 13x4 + LH/RH 12 tonalidades,
//   Afinación justa por voz y Progresión afinada con tercera neutra)

export interface RussellMode {
  rn: string;
  off: number;
  name: string;
  f: number[];
  chordF: number[];
  chordLbl: string;
  tens: string;
  ver: boolean;
}

export const RUS_MODES: RussellMode[] = [
  { rn: "I", off: 0, name: "Lidio", f: [0, 2, 4, 6, 7, 9, 11], chordF: [0, 4, 7, 11], chordLbl: "Maj7", tens: "9, ♯11, 13 (todas naturales)", ver: true },
  { rn: "II", off: 2, name: "Mixolidio", f: [0, 2, 4, 5, 7, 9, 10], chordF: [0, 4, 7, 10], chordLbl: "7", tens: "9, 11, 13 (todas naturales)", ver: false },
  { rn: "III", off: 4, name: "Eólico", f: [0, 2, 3, 5, 7, 8, 10], chordF: [0, 3, 7, 10], chordLbl: "m7", tens: "9, 11, ♭13", ver: false },
  { rn: "IV", off: 6, name: "Locrio", f: [0, 1, 3, 5, 6, 8, 10], chordF: [0, 3, 6, 10], chordLbl: "m7(♭5)", tens: "♭9, 11, ♭13", ver: false },
  { rn: "V", off: 7, name: "Jónico", f: [0, 2, 4, 5, 7, 9, 11], chordF: [0, 4, 7, 11], chordLbl: "Maj7", tens: "9, 13 (11 evitada: choca con la 3ª)", ver: false },
  { rn: "VI", off: 9, name: "Dórico", f: [0, 2, 3, 5, 7, 9, 10], chordF: [0, 3, 7, 10], chordLbl: "m7", tens: "9, 11, 13 (todas naturales)", ver: true },
  { rn: "VII", off: 11, name: "Frigio", f: [0, 1, 3, 5, 7, 8, 10], chordF: [0, 3, 7, 10], chordLbl: "m7", tens: "♭9, 11, ♭13", ver: true }
];

export interface RussellGravityStep {
  order: number;
  rn: string;
  semi: number;
  deg: string;
  zone: "Adentro (cercano)" | "Medio" | "Afuera (lejano)";
}

const RUS_GRAV_RN = ["I", "V", "II", "VI", "III", "VII", "+IV", "+V", "♭III", "♭VII", "IV", "♭II"];
const RUS_GRAV_IV = [0, 7, 2, 9, 4, 11, 6, 8, 3, 10, 5, 1];
const RUS_GRAV_DEG = "1 5 2 6 3 7 4 5 3 7 4 2".split(" ");

export const RUS_GRAV_TABLE: RussellGravityStep[] = RUS_GRAV_RN.map((rn, idx) => ({
  order: idx + 1,
  rn,
  semi: RUS_GRAV_IV[idx],
  deg: RUS_GRAV_DEG[idx],
  zone: idx < 4 ? "Adentro (cercano)" : idx < 8 ? "Medio" : "Afuera (lejano)"
}));

export interface RussellPrincipalScale {
  name: string;
  f: number[];
  deg: string;
  rns: string[];
}

export const RUS_PRINCIPAL_SCALES: RussellPrincipalScale[] = [
  { name: "1 · Lidia", f: [0, 2, 4, 6, 7, 9, 11], deg: "1 2 3 4 5 6 7", rns: ["I", "II", "III", "+IV", "V", "VI", "VII"] },
  { name: "2 · Lidia aumentada", f: [0, 2, 4, 6, 8, 9, 11], deg: "1 2 3 4 5 6 7", rns: ["I", "II", "III", "+IV", "+V", "VI", "VII"] },
  { name: "3 · Lidia disminuida", f: [0, 2, 3, 6, 7, 9, 11], deg: "1 2 3 4 5 6 7", rns: ["I", "II", "♭III", "+IV", "V", "VI", "VII"] },
  { name: "4 · Lidia con 7ª bemol", f: [0, 2, 4, 6, 7, 9, 10], deg: "1 2 3 4 5 6 7", rns: ["I", "II", "III", "+IV", "V", "VI", "♭VII"] },
  { name: "5 · Auxiliar aumentada", f: [0, 2, 4, 6, 8, 10], deg: "1 2 3 4 5 7", rns: ["I", "II", "III", "+IV", "+V", "♭VII"] },
  { name: "6 · Auxiliar disminuida", f: [0, 2, 3, 5, 6, 8, 9, 11], deg: "1 2 3 4 4 5 6 7", rns: ["I", "II", "♭III", "IV", "+IV", "+V", "VI", "VII"] },
  { name: "7 · Auxiliar disminuida blues", f: [0, 1, 3, 4, 6, 7, 9, 10], deg: "1 2 3 3 4 5 6 7", rns: ["I", "♭II", "♭III", "III", "+IV", "V", "VI", "♭VII"] }
];

export interface CokerActivity {
  id: string;
  label: string;
  level: "E" | "M" | "L";
  minutes: number;
}

export const COKER_18_ACTIVITIES: CokerActivity[] = [
  { id: "cok_1", label: "Calidad de sonido", level: "E", minutes: 10 },
  { id: "cok_2", label: "Intervalos", level: "E", minutes: 15 },
  { id: "cok_3", label: "Arpegios de acorde", level: "E", minutes: 10 },
  { id: "cok_4", label: "Escalas", level: "E", minutes: 10 },
  { id: "cok_5", label: "Patrones y licks", level: "E", minutes: 15 },
  { id: "cok_6", label: "Práctica en fermata (sostener cada acorde)", level: "M", minutes: 10 },
  { id: "cok_7", label: "Igualar las doce tonalidades", level: "M", minutes: 30 },
  { id: "cok_8", label: "El lenguaje del jazz (vocabulario de solos transcriptos)", level: "M", minutes: 20 },
  { id: "cok_9", label: "Tocar solos transcriptos", level: "M", minutes: 20 },
  { id: "cok_10", label: "Aprender temas", level: "M", minutes: 20 },
  { id: "cok_11", label: "Cromatismo", level: "M", minutes: 15 },
  { id: "cok_12", label: "Progresiones típicas y su sustitución", level: "M", minutes: 20 },
  { id: "cok_13", label: "Cintas de entrenamiento auditivo", level: "M", minutes: 15 },
  { id: "cok_14", label: "Tipos de vehículo (standard, modal, blues, contemporáneo, balada, free)", level: "L", minutes: 30 },
  { id: "cok_15", label: "Solapar frases entre un acorde y el siguiente", level: "L", minutes: 10 },
  { id: "cok_16", label: "Estudio de tempo", level: "L", minutes: 20 },
  { id: "cok_17", label: "Lectura a primera vista", level: "L", minutes: 10 },
  { id: "cok_18", label: "Desarrollo melódico", level: "L", minutes: 10 }
];

export interface ParkerRhythmPattern {
  id: string;
  title: string;
  cells: Array<[number, number]>; // [duración en corcheas, 1=nota | 0=silencio]
  desc: string;
  tunes: string;
}

export const PARKER_RHYTHM_PATTERNS: ParkerRhythmPattern[] = [
  {
    id: "pk_1",
    title: "1 · El más frecuente",
    cells: [[2, 1], [1, 0], [1, 1], [1, 1], [1, 1], [2, 1]],
    desc: "negra, corchea (silencio), tres corcheas, negra",
    tunes: "«Moose the Mooch», «Billie’s Bounce», «Relaxin’ at Camarillo», «Au Privave», «Bongo Bop», «Driftin’ on a Reed», «Perhaps» — y prácticamente cualquier improvisación de Parker"
  },
  {
    id: "pk_2",
    title: "2 · Anacrusa larga",
    cells: [[1, 0], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1]],
    desc: "corchea (silencio) y cinco corcheas seguidas",
    tunes: "«Bongo Bop», «Au Privave», «An Oscar for Treadwell»"
  },
  {
    id: "pk_3",
    title: "3 · Negra + corchea con silencio, dos veces",
    cells: [[2, 1], [1, 0], [1, 1], [2, 1], [1, 0], [1, 1]],
    desc: "negra, corchea (silencio), corchea — dos veces seguidas",
    tunes: "«Perhaps», «Au Privave», «Bloomdido»"
  },
  {
    id: "pk_4",
    title: "4 · Negra + tres síncopas",
    cells: [[2, 1], [1, 0], [1, 1], [1, 0], [1, 1], [1, 0], [1, 1]],
    desc: "negra y después tres veces corchea (silencio) + corchea",
    tunes: "«Ornithology», «Visa», «Chi-Chi», «Scrapple From The Apple»"
  }
];

export interface BarryHarrisFormula {
  id: string;
  name: string;
  desc: string;
  semis: number[];
}

export const BARRY_HARRIS_FORMULAS: BarryHarrisFormula[] = [
  { id: "bh_1", name: "Five (el pivot)", desc: "El arpegio del V7 desde la fundamental (1 3 5 ♭7, bajando a la 3ª para arrancar) y la ♭7 cae por grado en la 3ª del I.", semis: [7, -1, 2, 5, 4] },
  { id: "bh_2", name: "Escala hasta la 5ª + pivot", desc: "Subís por la escala del I hasta la 5ª (que es la fundamental del V7) y desde ahí hacés el five.", semis: [0, 2, 4, 5, 7, -1, 2, 5, 4] },
  { id: "bh_3", name: "Hasta la 7ª, vuelve a la 5ª + pivot", desc: "Subís hasta la 7ª, volvés a la 5ª y hacés el five.", semis: [0, 2, 4, 5, 7, 9, 11, 9, 7, -1, 2, 5, 4] },
  { id: "bh_4", name: "Bebop bajando + pivot", desc: "Bajás desde la tónica con el semitono entre la 6ª y la 5ª (escala bebop) y hacés el five.", semis: [12, 11, 9, 8, 7, -1, 2, 5, 4] },
  { id: "bh_5", name: "Four", desc: "Desde la fundamental del V7: su ♭7, su 5ª, el semitono de abajo y la 3ª del I.", semis: [7, 5, 2, 3, 4] },
  { id: "bh_6", name: "Escala hasta la 4ª + four", desc: "«Cada vez que llegan a la 4ª, hacen four»: subís hasta la 4ª del I, bajás a la 5ª del V7 y subís cromático a la 3ª.", semis: [0, 2, 4, 5, 2, 3, 4] },
  { id: "bh_7", name: "Three", desc: "Fundamental, ♭7 y 13ª del V7, y el arpegio de la tríada del V desde abajo.", semis: [7, 5, 4, -5, -1, 2] },
  { id: "bh_8", name: "Four + three", desc: "De la tónica a la 5ª, four y three encadenados.", semis: [0, 2, 4, 5, 7, 5, 2, 3, 4, -5, -1, 2] },
  { id: "bh_9", name: "Five + four + three", desc: "Las tres fórmulas encadenadas.", semis: [7, -1, 2, 5, 4, 7, 5, 2, 3, 4, 7, 6, 4, -5, -1, 2] },
  { id: "bh_10", name: "Two", desc: "Baja por la escala desde la fundamental del V7 y llega a la 5ª del V7 subiendo cromático.", semis: [7, 5, 4, 2, -5, 0, 1, 2] },
  { id: "bh_11", name: "The short · cromático", desc: "Desde la 3ª del I baja por semitonos hasta la tónica.", semis: [4, 3, 2, 1, 0] },
  { id: "bh_12", name: "The short · aumentado", desc: "Arpegio aumentado del V bajando (5ª, ♯5, 3ª, fundamental) y cae en la tónica. Harris dice que «son lo mismo» que el cromático.", semis: [7, 3, -1, -5, 0] },
  { id: "bh_13", name: "The short · mayor", desc: "Arpegio de la tríada del V bajando y cae en la tónica.", semis: [7, 2, -1, -5, 0] },
  { id: "bh_14", name: "The short · mezcla", desc: "Empieza cromático y sigue por el arpegio.", semis: [4, 3, -1, -5, 0] }
];

export const BARRY_HARRIS_RULES: Array<{ id: string; label: string }> = [
  { id: "a", label: "Sin cromatismos" },
  { id: "1", label: "Regla 1" },
  { id: "9", label: "Regla de la 9ª + regla 1" },
  { id: "3", label: "Regla de la 3ª + regla 1" }
];

export interface LefkowitzBrownScale {
  id: string;
  label: string;
  semis: number[];
  pages: string;
}

export const LEFKOWITZ_BROWN_SCALES: LefkowitzBrownScale[] = [
  { id: "maj", label: "Mayor (Jónico) — Maj7", semis: [0, 2, 4, 5, 7, 9, 11], pages: "14–36" },
  { id: "mix", label: "Mixolidio — Dominante", semis: [0, 2, 4, 5, 7, 9, 10], pages: "37–60" },
  { id: "dor", label: "Dórico — Min7", semis: [0, 2, 3, 5, 7, 9, 10], pages: "61–84" },
  { id: "loc", label: "Locrio — Min7(♭5)", semis: [0, 1, 3, 5, 6, 8, 10], pages: "85–108" },
  { id: "locn2", label: "Locrio ♮2 — Min7(♭5)", semis: [0, 2, 3, 5, 6, 8, 10], pages: "109–132" },
  { id: "whdim", label: "Disminuida tono-semitono — Dim7", semis: [0, 2, 3, 5, 6, 8, 9, 11], pages: "133–156" },
  { id: "lyd", label: "Lidio — Maj7(♯11)", semis: [0, 2, 4, 6, 7, 9, 11], pages: "157–180" },
  { id: "lydaug", label: "Lidio aumentado — Maj7(♯5)", semis: [0, 2, 4, 6, 8, 9, 11], pages: "181–204" },
  { id: "hwdim", label: "Disminuida semitono-tono — Dom7(♭9/♯9)", semis: [0, 1, 3, 4, 6, 7, 9, 10], pages: "205–228" },
  { id: "mixb6", label: "Mixolidio ♭6 — Dom7(♭13)", semis: [0, 2, 4, 5, 7, 8, 10], pages: "229–252" },
  { id: "alt", label: "Alterada — Alt7", semis: [0, 1, 3, 4, 6, 8, 10], pages: "253–276" },
  { id: "frigdom", label: "Frigio dominante — Dom7(♭9)", semis: [0, 1, 4, 5, 7, 8, 10], pages: "277–300" },
  { id: "lyddom", label: "Lidio dominante — Dom7(♯11)", semis: [0, 2, 4, 6, 7, 9, 10], pages: "301–324" },
  { id: "wt", label: "Tonos enteros — Dom7(♯5)", semis: [0, 2, 4, 6, 8, 10], pages: "325–348" },
  { id: "mm", label: "Menor melódica — min(Maj7)", semis: [0, 2, 3, 5, 7, 9, 11], pages: "349–372" },
  { id: "eol", label: "Eólico — min7(♭6)", semis: [0, 2, 3, 5, 7, 8, 10], pages: "373–396" },
  { id: "frig", label: "Frigio — Sus4(♭9)", semis: [0, 1, 3, 5, 7, 8, 10], pages: "397–420" },
  { id: "dorb2", label: "Dórico ♭2 — Sus13(♭9)", semis: [0, 1, 3, 5, 7, 9, 10], pages: "421–444" }
];

export interface MeheganPivotPath {
  id: string;
  label: string;
  offsets: (r: number) => number[];
}

const m12 = (n: number) => ((n % 12) + 12) % 12;

export const MEHEGAN_PIVOT_PATHS: MeheganPivotPath[] = [
  { id: "5tas", label: "Ciclo de quintas (VI–II–V–I)", offsets: (r) => [m12(r + 9), m12(r + 2), m12(r + 7), m12(r)] },
  { id: "diat", label: "Diatónico (4-3-2-1 de la escala)", offsets: (r) => [m12(r + 5), m12(r + 4), m12(r + 2), m12(r)] },
  { id: "crom", label: "Cromático (acercamiento por semitono)", offsets: (r) => [m12(r + 3), m12(r + 2), m12(r + 1), m12(r)] }
];

export const MEHEGAN_QUALITIES: Array<{ code: string; label: string }> = [
  { code: "M", label: "Mayor con 7ma mayor" },
  { code: "D", label: "Dominante" },
  { code: "m", label: "menor" },
  { code: "h", label: "Semidisminuido" },
  { code: "o", label: "Disminuido" }
];

export interface BakerDomScale {
  id: string;
  label: string;
  semis: number[];
  desc: string;
}

export const BAKER_DOM_SCALES: BakerDomScale[] = [
  { id: "mix", label: "Mixolidia", semis: [0, 2, 4, 5, 7, 9, 10], desc: "El dominante llano: resuelve una 5ª abajo hacia un acorde mayor." },
  { id: "lyd", label: "Lidia dominante (♯11)", semis: [0, 2, 4, 6, 7, 9, 10], desc: "Para un dominante que no resuelve, o que resuelve por semitono (sustituto de tritono)." },
  { id: "wt", label: "Tonos enteros (♯5)", semis: [0, 2, 4, 6, 8, 10], desc: "Todo a distancia de tono: trae la ♯5 y la ♯11 a la vez, y no tiene 5ª justa." }
];

export const TRUMPET_VALVES: Array<{ note: string; semi: number; valves: string }> = [
  { note: "Do", semi: 0, valves: "0" },
  { note: "Do♯/Re♭", semi: 1, valves: "1-2-3" },
  { note: "Re", semi: 2, valves: "1-3" },
  { note: "Re♯/Mi♭", semi: 3, valves: "2-3" },
  { note: "Mi", semi: 4, valves: "1-2" },
  { note: "Fa", semi: 5, valves: "1" },
  { note: "Fa♯/Sol♭", semi: 6, valves: "2" },
  { note: "Sol", semi: 7, valves: "0" },
  { note: "Sol♯/La♭", semi: 8, valves: "2-3" },
  { note: "La", semi: 9, valves: "1-2" },
  { note: "La♯/Si♭", semi: 10, valves: "1" },
  { note: "Si", semi: 11, valves: "2" }
];

export interface NeoRiemannRow {
  chord: string;
  rootPc: number;
  quality: "maj" | "min";
  pChord: string;
  pNotes: string;
  pMidis: number[];
  rChord: string;
  rNotes: string;
  rMidis: number[];
  lChord: string;
  lNotes: string;
  lMidis: number[];
}

const NAMES_NR = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Sib", "Si"];

function buildTriadMidis(pc: number, q: "maj" | "min"): number[] {
  const base = 60 + m12(pc);
  return q === "maj" ? [base, base + 4, base + 7] : [base, base + 3, base + 7];
}

function buildTriadLabel(pc: number, q: "maj" | "min"): { chord: string; notes: string } {
  const r = m12(pc);
  const third = m12(r + (q === "maj" ? 4 : 3));
  const fifth = m12(r + 7);
  return {
    chord: `${NAMES_NR[r]}${q === "min" ? "m" : ""}`,
    notes: `${NAMES_NR[r]}–${NAMES_NR[third]}–${NAMES_NR[fifth]}`
  };
}

export const NEO_RIEMANN_MAJOR: NeoRiemannRow[] = Array.from({ length: 12 }, (_, r) => {
  const p = buildTriadLabel(r, "min");
  const rel = buildTriadLabel(r + 9, "min");
  const l = buildTriadLabel(r + 4, "min");
  return {
    chord: NAMES_NR[r],
    rootPc: r,
    quality: "maj",
    pChord: p.chord,
    pNotes: p.notes,
    pMidis: buildTriadMidis(r, "min"),
    rChord: rel.chord,
    rNotes: rel.notes,
    rMidis: buildTriadMidis(r + 9, "min"),
    lChord: l.chord,
    lNotes: l.notes,
    lMidis: buildTriadMidis(r + 4, "min")
  };
});

export const NEO_RIEMANN_MINOR: NeoRiemannRow[] = Array.from({ length: 12 }, (_, r) => {
  const p = buildTriadLabel(r, "maj");
  const rel = buildTriadLabel(r + 3, "maj");
  const l = buildTriadLabel(r + 8, "maj");
  return {
    chord: `${NAMES_NR[r]}m`,
    rootPc: r,
    quality: "min",
    pChord: p.chord,
    pNotes: p.notes,
    pMidis: buildTriadMidis(r, "maj"),
    rChord: rel.chord,
    rNotes: rel.notes,
    rMidis: buildTriadMidis(r + 3, "maj"),
    lChord: l.chord,
    lNotes: l.notes,
    lMidis: buildTriadMidis(r + 8, "maj")
  };
});

export interface JustChordTuning {
  id: string;
  title: string;
  ratio: string;
  voices: Array<{ voice: string; note: string; ratio: string; cents: string; ratioNum: number; semi: number }>;
}

export const JUST_CHORD_TUNINGS: JustChordTuning[] = [
  {
    id: "maj",
    title: "Mayor · Do",
    ratio: "4:5:6",
    voices: [
      { voice: "Fundamental", note: "Do", ratio: "1:1", cents: "0", ratioNum: 1, semi: 0 },
      { voice: "3ª mayor", note: "Mi", ratio: "5:4", cents: "−13,7 ↓", ratioNum: 5 / 4, semi: 4 },
      { voice: "5ª justa", note: "Sol", ratio: "3:2", cents: "+2,0 ↑", ratioNum: 3 / 2, semi: 7 }
    ]
  },
  {
    id: "min",
    title: "Menor · Dom",
    ratio: "10:12:15",
    voices: [
      { voice: "Fundamental", note: "Do", ratio: "1:1", cents: "0", ratioNum: 1, semi: 0 },
      { voice: "3ª menor", note: "Mi♭", ratio: "6:5", cents: "+15,6 ↑", ratioNum: 6 / 5, semi: 3 },
      { voice: "5ª justa", note: "Sol", ratio: "3:2", cents: "+2,0 ↑", ratioNum: 3 / 2, semi: 7 }
    ]
  },
  {
    id: "dom7",
    title: "Dominante 7 · Do7",
    ratio: "4:5:6:7",
    voices: [
      { voice: "Fundamental", note: "Do", ratio: "1:1", cents: "0", ratioNum: 1, semi: 0 },
      { voice: "3ª mayor", note: "Mi", ratio: "5:4", cents: "−13,7 ↓", ratioNum: 5 / 4, semi: 4 },
      { voice: "5ª justa", note: "Sol", ratio: "3:2", cents: "+2,0 ↑", ratioNum: 3 / 2, semi: 7 },
      { voice: "7ª menor", note: "Si♭", ratio: "7:4", cents: "−31,2 ↓", ratioNum: 7 / 4, semi: 10 }
    ]
  },
  {
    id: "maj7",
    title: "Mayor 7 · DoΔ7",
    ratio: "8:10:12:15",
    voices: [
      { voice: "Fundamental", note: "Do", ratio: "1:1", cents: "0", ratioNum: 1, semi: 0 },
      { voice: "3ª mayor", note: "Mi", ratio: "5:4", cents: "−13,7 ↓", ratioNum: 5 / 4, semi: 4 },
      { voice: "5ª justa", note: "Sol", ratio: "3:2", cents: "+2,0 ↑", ratioNum: 3 / 2, semi: 7 },
      { voice: "7ª mayor", note: "Si", ratio: "15:8", cents: "−11,7 ↓", ratioNum: 15 / 8, semi: 11 }
    ]
  },
  {
    id: "m7",
    title: "Menor 7 · Dom7",
    ratio: "10:12:15:18",
    voices: [
      { voice: "Fundamental", note: "Do", ratio: "1:1", cents: "0", ratioNum: 1, semi: 0 },
      { voice: "3ª menor", note: "Mi♭", ratio: "6:5", cents: "+15,6 ↑", ratioNum: 6 / 5, semi: 3 },
      { voice: "5ª justa", note: "Sol", ratio: "3:2", cents: "+2,0 ↑", ratioNum: 3 / 2, semi: 7 },
      { voice: "7ª menor", note: "Si♭", ratio: "9:5", cents: "+17,6 ↑", ratioNum: 9 / 5, semi: 10 }
    ]
  },
  {
    id: "m7b5",
    title: "Semidisminuido · Doø7",
    ratio: "5:6:7:9",
    voices: [
      { voice: "Fundamental", note: "Do", ratio: "1:1", cents: "0", ratioNum: 1, semi: 0 },
      { voice: "3ª menor", note: "Mi♭", ratio: "6:5", cents: "+15,6 ↑", ratioNum: 6 / 5, semi: 3 },
      { voice: "5ª disminuida", note: "Fa♯", ratio: "7:5", cents: "−17,5 ↓", ratioNum: 7 / 5, semi: 6 },
      { voice: "7ª menor", note: "Si♭", ratio: "9:5", cents: "+17,6 ↑", ratioNum: 9 / 5, semi: 10 }
    ]
  }
];

export const DIATONIC_NEUTRAL_THIRD_TABLE: Array<{
  degree: string;
  chord: string;
  justCorrection: string;
  neutralThird: string;
}> = [
  { degree: "II", chord: "Rem7", justCorrection: "Re 0 · Fa +15,6 · La +2,0 · Do +17,6", neutralThird: "Fa↑ (+50)" },
  { degree: "V", chord: "Sol⁷", justCorrection: "Sol 0 · Si −13,7 · Re +2,0 · Fa −31,2", neutralThird: "Si↓ (−50)" },
  { degree: "I", chord: "DoΔ7", justCorrection: "Do 0 · Mi −13,7 · Sol +2,0 · Si −11,7", neutralThird: "Mi↓ (−50)" },
  { degree: "IV", chord: "FaΔ7", justCorrection: "Fa 0 · La −13,7 · Do +2,0 · Mi −11,7", neutralThird: "La↓ (−50)" },
  { degree: "VII", chord: "Siø7", justCorrection: "Si 0 · Re +15,6 · Fa −17,5 · La +17,6", neutralThird: "Re↑ (+50)" },
  { degree: "III⁷", chord: "Mi⁷", justCorrection: "Mi 0 · Sol♯ −13,7 · Si +2,0 · Re −31,2", neutralThird: "Sol♯↓ (−50)" },
  { degree: "VI", chord: "Lam7", justCorrection: "La 0 · Do +15,6 · Mi +2,0 · Sol +17,6", neutralThird: "Do↑ (+50)" }
];

export const KEY_SIGNATURES_12: Array<{
  major: string;
  rootPc: number;
  relativeMinor: string;
  signature: string;
  accidentals: string;
}> = [
  { major: "Do", rootPc: 0, relativeMinor: "La menor", signature: "sin alteraciones", accidentals: "—" },
  { major: "Sol", rootPc: 7, relativeMinor: "Mi menor", signature: "1 ♯", accidentals: "Fa♯" },
  { major: "Re", rootPc: 2, relativeMinor: "Si menor", signature: "2 ♯", accidentals: "Fa♯ · Do♯" },
  { major: "La", rootPc: 9, relativeMinor: "Fa♯ menor", signature: "3 ♯", accidentals: "Do♯ · Fa♯ · Sol♯" },
  { major: "Mi", rootPc: 4, relativeMinor: "Do♯ menor", signature: "4 ♯", accidentals: "Fa♯ · Sol♯ · Do♯ · Re♯" },
  { major: "Si", rootPc: 11, relativeMinor: "Sol♯ menor", signature: "5 ♯", accidentals: "Do♯ · Re♯ · Fa♯ · Sol♯ · La♯" },
  { major: "Fa♯ / Sol♭", rootPc: 6, relativeMinor: "Re♯ menor", signature: "6 ♯ / 6 ♭", accidentals: "Fa♯ · Sol♯ · La♯ · Do♯ · Re♯ · Mi♯" },
  { major: "Re♭ / Do♯", rootPc: 1, relativeMinor: "Si♭ menor", signature: "5 ♭ / 7 ♯", accidentals: "Re♭ · Mi♭ · Sol♭ · La♭ · Si♭" },
  { major: "La♭", rootPc: 8, relativeMinor: "Fa menor", signature: "4 ♭", accidentals: "La♭ · Si♭ · Re♭ · Mi♭" },
  { major: "Mi♭", rootPc: 3, relativeMinor: "Do menor", signature: "3 ♭", accidentals: "Mi♭ · La♭ · Si♭" },
  { major: "Si♭", rootPc: 10, relativeMinor: "Sol menor", signature: "2 ♭", accidentals: "Si♭ · Mi♭" },
  { major: "Fa", rootPc: 5, relativeMinor: "Re menor", signature: "1 ♭", accidentals: "Si♭" }
];

export const FIGURED_BASS_TABLE: Array<{
  state: string;
  bass: string;
  notes: string;
  intervals: string;
  fullCipher: string;
  shortCipher: string;
  american: string;
  midis: number[];
}> = [
  {
    state: "Estado fundamental",
    bass: "la fundamental · Do",
    notes: "Do – Mi – Sol",
    intervals: "3ª M · 5ª J",
    fullCipher: "I 5/3",
    shortCipher: "I",
    american: "Do",
    midis: [48, 52, 55]
  },
  {
    state: "Primera inversión",
    bass: "la 3ª · Mi",
    notes: "Mi – Sol – Do",
    intervals: "3ª m · 6ª m",
    fullCipher: "I 6/3",
    shortCipher: "I 6",
    american: "Do/Mi",
    midis: [52, 55, 60]
  },
  {
    state: "Segunda inversión",
    bass: "la 5ª · Sol",
    notes: "Sol – Do – Mi",
    intervals: "4ª J · 6ª M",
    fullCipher: "I 6/4",
    shortCipher: "I 6/4",
    american: "Do/Sol",
    midis: [55, 60, 64]
  }
];

export const DROPS_COLUMNS = [
  "Cerrada",
  "Drop 2",
  "Drop 3",
  "Drop 2 y 4",
  "Drop 4",
  "Drop 3 y 4",
  "Drop 2, 3 y 4",
  "Doble drop 2 / 3 (V-8)",
  "V-7",
  "V-9",
  "V-10",
  "V-11",
  "V-12"
] as const;

export interface DropMatrixCell {
  lh: string;
  rh: string;
  midis: number[];
}

export const DROPS_FULL_MATRIX: Array<{
  bassLabel: string;
  invLabel: string;
  cells: DropMatrixCell[];
}> = [
  {
    bassLabel: "Fundamental",
    invLabel: "estado fundamental",
    cells: [
      { lh: "Do", rh: "Do Mi Sol Si", midis: [48, 60, 64, 67, 71] },
      { lh: "Do", rh: "Sol Si Mi", midis: [48, 55, 59, 64] },
      { lh: "Do", rh: "Si Mi Sol", midis: [48, 59, 64, 67] },
      { lh: "Do Sol", rh: "Mi Si", midis: [48, 55, 64, 71] },
      { lh: "Do", rh: "Mi Sol Si", midis: [48, 64, 67, 71] },
      { lh: "Do Mi", rh: "Sol Si", midis: [48, 52, 67, 71] },
      { lh: "Do Mi Sol", rh: "Si", midis: [48, 52, 55, 71] },
      { lh: "Do Si", rh: "Sol Mi", midis: [48, 59, 67, 76] },
      { lh: "Do", rh: "Sol Si Mi", midis: [48, 55, 59, 64] },
      { lh: "Do Sol Si", rh: "Mi", midis: [48, 55, 59, 76] },
      { lh: "Do Sol", rh: "Si Mi", midis: [48, 55, 59, 64] },
      { lh: "Do Si Mi", rh: "Sol", midis: [48, 59, 64, 79] },
      { lh: "Do", rh: "Mi Si Sol", midis: [48, 64, 71, 79] }
    ]
  },
  {
    bassLabel: "3ª",
    invLabel: "1ª inversión",
    cells: [
      { lh: "Mi", rh: "Mi Sol Si Do", midis: [52, 64, 67, 71, 72] },
      { lh: "Mi", rh: "Si Do Sol", midis: [52, 59, 60, 67] },
      { lh: "Mi", rh: "Do Sol Si", midis: [52, 60, 67, 71] },
      { lh: "Mi Si", rh: "Sol Do", midis: [52, 59, 67, 72] },
      { lh: "Mi", rh: "Sol Si Do", midis: [52, 67, 71, 72] },
      { lh: "Mi Sol", rh: "Si Do", midis: [52, 55, 71, 72] },
      { lh: "Mi Sol Si", rh: "Do", midis: [52, 55, 59, 72] },
      { lh: "Mi Do", rh: "Si Sol", midis: [52, 60, 71, 79] },
      { lh: "Mi", rh: "Si Do Sol", midis: [52, 59, 60, 67] },
      { lh: "Mi Si Do", rh: "Sol", midis: [52, 59, 60, 79] },
      { lh: "Mi Si", rh: "Do Sol", midis: [52, 59, 60, 67] },
      { lh: "Mi Do Sol", rh: "Si", midis: [52, 60, 67, 83] },
      { lh: "Mi", rh: "Sol Do Si", midis: [52, 67, 72, 83] }
    ]
  },
  {
    bassLabel: "5ª",
    invLabel: "2ª inversión",
    cells: [
      { lh: "Sol", rh: "Sol Si Do Mi", midis: [55, 67, 71, 72, 76] },
      { lh: "Sol", rh: "Do Mi Si", midis: [55, 60, 64, 71] },
      { lh: "Sol", rh: "Mi Si Do", midis: [55, 64, 71, 72] },
      { lh: "Sol Do", rh: "Si Mi", midis: [55, 60, 71, 76] },
      { lh: "Sol", rh: "Si Do Mi", midis: [55, 71, 72, 76] },
      { lh: "Sol Si", rh: "Do Mi", midis: [55, 59, 72, 76] },
      { lh: "Sol Si Do", rh: "Mi", midis: [55, 59, 60, 76] },
      { lh: "Sol Mi", rh: "Do Si", midis: [55, 64, 72, 83] },
      { lh: "Sol", rh: "Do Mi Si", midis: [55, 60, 64, 71] },
      { lh: "Sol Do Mi", rh: "Si", midis: [55, 60, 64, 83] },
      { lh: "Sol Do", rh: "Mi Si", midis: [55, 60, 64, 71] },
      { lh: "Sol Mi Si", rh: "Do", midis: [55, 64, 71, 84] },
      { lh: "Sol", rh: "Si Mi Do", midis: [55, 71, 76, 84] }
    ]
  },
  {
    bassLabel: "7ª",
    invLabel: "3ª inversión",
    cells: [
      { lh: "Si", rh: "Si Do Mi Sol", midis: [59, 71, 72, 76, 79] },
      { lh: "Si", rh: "Mi Sol Do", midis: [59, 64, 67, 72] },
      { lh: "Si", rh: "Sol Do Mi", midis: [59, 67, 72, 76] },
      { lh: "Si Mi", rh: "Do Sol", midis: [59, 64, 72, 79] },
      { lh: "Si", rh: "Do Mi Sol", midis: [59, 72, 76, 79] },
      { lh: "Si Do", rh: "Mi Sol", midis: [59, 60, 76, 79] },
      { lh: "Si Do Mi", rh: "Sol", midis: [59, 60, 64, 79] },
      { lh: "Si Sol", rh: "Mi Do", midis: [59, 67, 76, 84] },
      { lh: "Si", rh: "Mi Sol Do", midis: [59, 64, 67, 72] },
      { lh: "Si Mi Sol", rh: "Do", midis: [59, 64, 67, 84] },
      { lh: "Si Mi", rh: "Sol Do", midis: [59, 64, 67, 72] },
      { lh: "Si Sol Do", rh: "Mi", midis: [59, 67, 72, 88] },
      { lh: "Si", rh: "Do Sol Mi", midis: [59, 72, 79, 88] }
    ]
  }
];

export const DROPS_LH_RH_12: Array<{ chord: string; lh: string; rh: string; midis: number[] }> = [
  { chord: "DoΔ7", lh: "Do", rh: "Sol Si Mi", midis: [48, 55, 59, 64] },
  { chord: "FaΔ7", lh: "Fa", rh: "Do Mi La", midis: [53, 60, 64, 69] },
  { chord: "Si♭Δ7", lh: "Si♭", rh: "Fa La Re", midis: [46, 53, 57, 62] },
  { chord: "Mi♭Δ7", lh: "Mi♭", rh: "Si♭ Re Sol", midis: [51, 58, 62, 67] },
  { chord: "La♭Δ7", lh: "La♭", rh: "Mi♭ Sol Do", midis: [44, 51, 55, 60] },
  { chord: "Re♭Δ7", lh: "Re♭", rh: "La♭ Do Fa", midis: [49, 56, 60, 65] },
  { chord: "Sol♭Δ7", lh: "Sol♭", rh: "Re♭ Fa Si♭", midis: [42, 49, 53, 58] },
  { chord: "SiΔ7", lh: "Si", rh: "Fa♯ La♯ Re♯", midis: [47, 54, 58, 63] },
  { chord: "MiΔ7", lh: "Mi", rh: "Si Re♯ Sol♯", midis: [52, 59, 63, 68] },
  { chord: "LaΔ7", lh: "La", rh: "Mi Sol♯ Do♯", midis: [45, 52, 56, 61] },
  { chord: "ReΔ7", lh: "Re", rh: "La Do♯ Fa♯", midis: [50, 57, 61, 66] },
  { chord: "SolΔ7", lh: "Sol", rh: "Re Fa♯ Si", midis: [43, 50, 54, 59] }
];

export const TRIAD_SPACINGS_D3: Array<{ id: string; label: string }> = [
  { id: "c", label: "cerrada (huecos 0 0)" },
  { id: "d2", label: "abierta, drop 2 (1 1)" },
  { id: "d3", label: "drop 3 (3 0)" },
  { id: "d23", label: "drop 2 y 3 (0 3)" },
  { id: "t41", label: "abierta con el bajo una octava abajo (4 1)" },
  { id: "t14", label: "abierta con la voz de arriba una octava arriba (1 4)" },
  { id: "t33", label: "una nota por octava (3 3)" },
  { id: "t44", label: "abierta doble (4 4)" }
];

export const TETRAD_V_GROUPS_D4: Array<{ id: string; label: string }> = [
  { id: "c", label: "cerrada (V-1)" },
  { id: "d2", label: "drop 2 (V-2)" },
  { id: "d3", label: "drop 3 (V-4)" },
  { id: "d24", label: "drop 2 y 4 (V-5)" },
  { id: "d23", label: "drop 2 y 3 (V-3)" },
  { id: "v8", label: "doble drop 2 / drop 3 (V-8)" },
  { id: "d4", label: "drop 4 (V-6)" },
  { id: "d34", label: "drop 3 y 4 (V-13)" },
  { id: "d234", label: "drop 2, 3 y 4 (V-14)" },
  { id: "v7", label: "V-7" },
  { id: "v9", label: "V-9" },
  { id: "v10", label: "V-10" },
  { id: "v11", label: "V-11" },
  { id: "v12", label: "V-12" }
];

export const VOICINGS_GUIDE_12: Array<{ title: string; body: string }> = [
  {
    title: "1 · Desde dónde empieza la escala",
    body: "La tónica es lo que viene elegido: Re mayor arranca en Re, Fa menor en Fa. Es la forma de aprender una escala, porque oís cada grado en su lugar y la tónica queda como punto de llegada. La nota más grave es para cuando la escala ya salió: elegís la nota más grave de tu instrumento (en flauta dulce soprano o tenor, Do; en contralto, Fa) y cada escala arranca en la primera nota suya que hay desde ahí, recorriendo todo el registro."
  },
  {
    title: "2 · Qué toca el botón ▶",
    body: "Subir y Subir y bajar (una octava) sirven para aprender las notas. Dos octavas cubren el registro completo. Por terceras (1–3, 2–4, 3–5…) obliga a saber la escala salteada. De a tres (1–2–3, 2–3–4…) da agilidad. Arpegios de la escala recorre el acorde de cada grado (1–3–5 o 1–3–5–7). Primero escuchá y seguí con la vista; después tocá junto; al final tocá vos solo y comprobá."
  },
  {
    title: "3 · Tempo y clic",
    body: "El número es la negra; las notas van en corcheas. Empezá en 60. Cuando un patrón sale tres veces seguidas sin error, subí 10. Si aparece un error, bajá 10: lo que se repite mal se aprende mal. El clic marca el pulso (cada dos notas, o cada tres en el patrón de a tres)."
  },
  {
    title: "4 · Bordón",
    body: "Dejar sonando la tónica sirve para tres cosas: afinar (cada nota larga tiene que quedar quieta contra el bordón), cantar los grados antes de tocarlos e improvisar con una sola escala hasta reconocer su nota característica. Así un modo deja de ser «la escala mayor empezada desde otra nota» y pasa a tener sonido propio."
  },
  {
    title: "5 · En qué orden recorrer las tonalidades",
    body: "Cromático sirve para ubicar una tonalidad; 4ª Justa para estudiar (cada tonalidad cambia una sola nota respecto de la anterior); 3ª Menor, 3ª Mayor y Tritono cuando el orden por cuartas ya sale, para dejar de depender de la tonalidad vecina."
  },
  {
    title: "6 · Una sesión de veinte minutos",
    body: "3 min · Sonido (bordón en la tónica del día, notas largas). 5 min · La escala de la semana (desde la tónica, subir y bajar, a 60). 4 min · Patrones (por terceras y de a tres). 4 min · Otras tonalidades (tres nuevas siguiendo las cuartas). 4 min · Tocar (bordón e improvisación con frases que empiecen y terminen)."
  },
  {
    title: "7 · Cuando la escala ya está",
    body: "Pasá a «La nota más grave» y repetí los puntos 2 y 3. En Pentatónicas, explorá los cinco modos de cada familia. En Superposición, dejá el bordón y cambiá de pentatónica sin cambiar de registro. Marcá con ✓ cada tonalidad que ya sale en las doce."
  },
  {
    title: "8 · Acordes: arpegios",
    body: "Estudiá las cuatro tríadas y las ocho tétradas (Δ7, 7, m7, ø7, °7, mΔ7, 6 y m6) por los once ciclos: en bloque, arpegiado, ida y vuelta y por inversiones. En un instrumento melódico, un acorde se domina como arpegio, en todas sus inversiones y por cuartas."
  },
  {
    title: "9 · Tocar encima de una progresión",
    body: "Orden sugerido: (1) solo fundamentales, una nota larga por acorde; (2) solo notas guía (3ª y 7ª); (3) arpegio de cada acorde (tríada, luego tétrada); (4) tetracordio, pentacordio y hasta 8 notas; (5) improvisar cayendo en una nota guía en cada cambio. Practicá también progresiones escalonadas por el campo armónico (grado por grado, por terceras o por cuartas)."
  },
  {
    title: "10 · Instrumentos transpositores",
    body: "Elegí tu afinación (Do, Si♭, Mi♭ o Fa) para ver las notas escritas de tu instrumento y escuchar el sonido real. Con «En Si♭», un Do escrito suena Si♭ (trompeta, clarinete, saxo tenor). En Afinación siempre se muestran frecuencias reales sin transponer."
  },
  {
    title: "11 · Digitación",
    body: "En Flauta dulce soprano o contralto (alemana o barroca), trabajá cada nota con su digitación real y practicá las digitaciones alternativas para trinos y los consejos de ejecución dentro de la pestaña Flauta & Inst."
  },
  {
    title: "12 · Campo armónico y oído",
    body: "Debajo de cada escala, el Campo armónico muestra los acordes que nacen de sus notas: es el puente directo entre escala y progresión. Reservá cinco minutos al final de cada sesión para Oído (intervalos, tríadas, tétradas, modos y cadencias)."
  }
];
