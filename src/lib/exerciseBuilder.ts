// src/lib/exerciseBuilder.ts
// Fábrica paramétrica de ejercicios, motor de mutación, deducción bibliográfica
// y auto-vínculo con las 639 citas de PDF y 80 escalas del Atlas.

import { HTML_ARCHIVE } from "../data/htmlArchive";
import { NOTE_NAMES, playChord, playPianoNote } from "./audio";
import { ALL_SECTIONS, GLOSSARY_RICH_LIST } from "./data";
import type {
  CustomExercise,
  ExerciseBookLink,
  ExerciseDirectionMode,
  ExerciseExecutionMode,
  ExerciseInstrumentId,
  ExerciseIntervalDistance,
  ExerciseIntervalQuality
} from "./storage";
import { todayISO } from "./storage";
import type { PracticeConfig } from "../context/PracticeContext";
import type { VexScoreEvent } from "../components/VexFlowScore";

export interface AtlasScaleOption {
  id: string;
  name: string;
  intervals: number[];
  group: "Básicas (28)" | "Catálogo (45)" | "Messiaen (7)";
  source: string;
}

function buildMessiaenIntervals(pat: number[]): number[] {
  const out = [0];
  let acc = 0;
  for (let i = 0; i < pat.length; i++) {
    acc += pat[i];
    if (acc < 12) out.push(acc);
  }
  return out;
}

export const ATLAS_SCALES_80: AtlasScaleOption[] = [
  ...HTML_ARCHIVE.scaleTypes.map((st) => ({
    id: `st_${st.id}`,
    name: st.label || st.name,
    intervals: st.f.filter((n) => typeof n === "number" && n >= 0 && n < 12),
    group: "Básicas (28)" as const,
    source: st.der || "Escala fundamental"
  })),
  ...HTML_ARCHIVE.catalog.map((cat, idx) => {
    const firstMode = cat.m?.[0];
    const intervals = Array.isArray(firstMode?.[2])
      ? firstMode[2].filter((n) => typeof n === "number" && n >= 0 && n < 12)
      : [0, 2, 4, 5, 7, 9, 11];
    return {
      id: `cat_${idx}_${cat.c.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      name: cat.n,
      intervals: intervals.length > 0 ? intervals : [0, 2, 4, 5, 7, 9, 11],
      group: "Catálogo (45)" as const,
      source: cat.src || "Atlas modal"
    };
  }),
  ...HTML_ARCHIVE.messiaen.map((m) => {
    const fullPat: number[] = [];
    for (let r = 0; r < m.rep; r++) fullPat.push(...m.pat);
    return {
      id: `mess_${m.n}`,
      name: `Messiaen Modo ${m.n}: ${m.name}`,
      intervals: buildMessiaenIntervals(fullPat),
      group: "Messiaen (7)" as const,
      source: "Olivier Messiaen — Técnica de mi lenguaje musical"
    };
  })
];

export const DISTANCE_OPTIONS: Array<{
  id: ExerciseIntervalDistance;
  label: string;
  short: string;
  degreeStep?: number;
}> = [
  { id: "2", label: "Segundas (2das)", short: "2ª", degreeStep: 1 },
  { id: "3", label: "Terceras (3ras)", short: "3ª", degreeStep: 2 },
  { id: "4", label: "Cuartas (4tas)", short: "4ª", degreeStep: 3 },
  { id: "5", label: "Quintas (5tas)", short: "5ª", degreeStep: 4 },
  { id: "6", label: "Sextas (6tas)", short: "6ª", degreeStep: 5 },
  { id: "7", label: "Séptimas (7mas)", short: "7ª", degreeStep: 6 },
  { id: "8", label: "Octavas (8vas)", short: "8ª", degreeStep: 7 },
  { id: "9", label: "Novenas (9nas)", short: "9ª", degreeStep: 8 },
  { id: "10", label: "Décimas (10mas)", short: "10ª", degreeStep: 9 },
  { id: "arpegio_1357", label: "Arpegios (1-3-5-7)", short: "Arp 7" },
  { id: "celula_1235", label: "Células (1-2-3-5)", short: "1-2-3-5" }
];

export const QUALITY_OPTIONS: Array<{
  id: ExerciseIntervalQuality;
  label: string;
  short: string;
}> = [
  { id: "diatonico", label: "Diatónico de la escala", short: "Diat." },
  { id: "menor", label: "Fijo Menor", short: "m" },
  { id: "mayor", label: "Fijo Mayor", short: "M" },
  { id: "justo", label: "Fijo Justo", short: "J" },
  { id: "aumentado", label: "Fijo Aumentado", short: "Aum" },
  { id: "disminuido", label: "Fijo Disminuido", short: "Dism" }
];

export const DIRECTION_OPTIONS: Array<{
  id: ExerciseDirectionMode;
  label: string;
}> = [
  { id: "paso_a_paso", label: "Subir y bajar paso a paso" },
  { id: "bloque_ida_vuelta", label: "Subir bloque entero y bajar" },
  { id: "movimiento_contrario", label: "Movimiento contrario (Piano)" },
  { id: "posiciones_7_2diag", label: "7 Posiciones y 2 Diagonales (Mástil)" }
];

export const INSTRUMENT_OPTIONS: Array<{
  id: ExerciseInstrumentId;
  label: string;
}> = [
  { id: "piano_88", label: "Piano 88" },
  { id: "guitar_6", label: "Guitarra 6 cuerdas" },
  { id: "guitar_7", label: "Guitarra 7 cuerdas" },
  { id: "bass_4", label: "Bajo 4 cuerdas" },
  { id: "bass_5", label: "Bajo 5 cuerdas" }
];

const FIXED_SEMITONE_MAP: Record<
  Exclude<ExerciseIntervalDistance, "arpegio_1357" | "celula_1235">,
  Record<Exclude<ExerciseIntervalQuality, "diatonico">, number>
> = {
  "2": { disminuido: 0, menor: 1, mayor: 2, justo: 2, aumentado: 3 },
  "3": { disminuido: 2, menor: 3, mayor: 4, justo: 4, aumentado: 5 },
  "4": { disminuido: 4, menor: 4, mayor: 5, justo: 5, aumentado: 6 },
  "5": { disminuido: 6, menor: 6, mayor: 7, justo: 7, aumentado: 8 },
  "6": { disminuido: 7, menor: 8, mayor: 9, justo: 9, aumentado: 10 },
  "7": { disminuido: 9, menor: 10, mayor: 11, justo: 11, aumentado: 12 },
  "8": { disminuido: 11, menor: 11, mayor: 12, justo: 12, aumentado: 13 },
  "9": { disminuido: 12, menor: 13, mayor: 14, justo: 14, aumentado: 15 },
  "10": { disminuido: 14, menor: 15, mayor: 16, justo: 16, aumentado: 17 }
};

function expandScaleMidis(rootPc: number, intervals: number[], octaves: 1 | 2, baseOctave = 4): number[] {
  const sorted = Array.from(new Set(intervals.map((n) => ((n % 12) + 12) % 12))).sort((a, b) => a - b);
  const startMidi = (baseOctave + 1) * 12 + rootPc;
  const out: number[] = [];
  for (let o = 0; o < octaves; o++) {
    for (const iv of sorted) {
      out.push(startMidi + o * 12 + iv);
    }
  }
  out.push(startMidi + octaves * 12);
  return out;
}

export function buildExerciseEvents(
  ex: CustomExercise,
  overrideRootPc?: number
): VexScoreEvent[] {
  const rootPc = overrideRootPc ?? ex.rootPc;
  const baseOctave = ex.instrument === "bass_4" || ex.instrument === "bass_5" ? 2 : 4;

  if (ex.freeMidis && ex.freeMidis.length > 0) {
    const delta = rootPc - ex.rootPc;
    const shifted = ex.freeMidis.map((m) => Math.max(28, Math.min(96, m + delta)));
    return shifted.map((m) => ({
      midis: [m],
      duration: ex.execution === "armonico" ? "q" : "8",
      label: NOTE_NAMES[((m % 12) + 12) % 12]
    }));
  }

  const sortedIntervals = Array.from(
    new Set(ex.scaleIntervals.map((n) => ((n % 12) + 12) % 12))
  ).sort((a, b) => a - b);
  const scaleLen = Math.max(1, sortedIntervals.length);
  const scaleUp = expandScaleMidis(rootPc, sortedIntervals, ex.octaves, baseOctave);

  // Helper to get extended diatonic note by degree index
  const getDiatonicMidi = (degIdx: number): number => {
    const startMidi = (baseOctave + 1) * 12 + rootPc;
    const oct = Math.floor(degIdx / scaleLen);
    const rem = ((degIdx % scaleLen) + scaleLen) % scaleLen;
    return startMidi + oct * 12 + sortedIntervals[rem];
  };

  const events: VexScoreEvent[] = [];
  const totalDegrees = scaleLen * ex.octaves + 1;
  const groups: number[][] = [];

  for (let i = 0; i < totalDegrees; i++) {
    const rootMidi = getDiatonicMidi(i);
    if (ex.distance === "arpegio_1357") {
      groups.push([
        rootMidi,
        getDiatonicMidi(i + 2),
        getDiatonicMidi(i + 4),
        getDiatonicMidi(i + 6)
      ]);
    } else if (ex.distance === "celula_1235") {
      groups.push([
        rootMidi,
        getDiatonicMidi(i + 1),
        getDiatonicMidi(i + 2),
        getDiatonicMidi(i + 4)
      ]);
    } else {
      const distMeta = DISTANCE_OPTIONS.find((d) => d.id === ex.distance);
      const step = distMeta?.degreeStep ?? 2;
      const topMidi =
        ex.quality === "diatonico"
          ? getDiatonicMidi(i + step)
          : rootMidi + FIXED_SEMITONE_MAP[ex.distance][ex.quality];
      groups.push([rootMidi, topMidi]);
    }
  }

  let ordered = groups;
  if (ex.direction === "bloque_ida_vuelta") {
    const down = [...groups].slice(0, -1).reverse();
    ordered = [...groups, ...down];
  } else if (ex.direction === "paso_a_paso") {
    // Alternate up / down inside each figure for step-by-step practice
    ordered = groups.map((g, idx) => (idx % 2 === 1 ? [...g].reverse() : g));
  }

  const maxEvents = ex.execution === "armonico" ? 16 : 24;
  for (const g of ordered) {
    if (events.length >= maxEvents) break;
    if (ex.execution === "armonico") {
      const chordMidis =
        ex.direction === "movimiento_contrario" && ex.instrument === "piano_88"
          ? [Math.max(36, 2 * scaleUp[0] - g[g.length - 1]), ...g]
          : g;
      events.push({
        midis: Array.from(new Set(chordMidis)).sort((a, b) => a - b),
        duration: "q",
        label: NOTE_NAMES[((g[0] % 12) + 12) % 12]
      });
    } else {
      for (const m of g) {
        if (events.length >= maxEvents) break;
        const pair =
          ex.direction === "movimiento_contrario" && ex.instrument === "piano_88"
            ? [Math.max(36, 2 * scaleUp[0] - m), m]
            : [m];
        events.push({
          midis: pair,
          duration: "8",
          label: NOTE_NAMES[((m % 12) + 12) % 12]
        });
      }
    }
  }

  return events;
}

export function playExerciseQuick(
  ex: CustomExercise,
  onStep?: (idx: number) => void,
  overrideRootPc?: number
): () => void {
  const events = buildExerciseEvents(ex, overrideRootPc);
  const stepMs = Math.max(160, Math.round((60 / Math.max(40, ex.bpm)) * (ex.execution === "armonico" ? 900 : 480)));
  const timers: number[] = [];

  events.forEach((ev, idx) => {
    const t = window.setTimeout(() => {
      onStep?.(idx);
      if (ev.midis.length > 1) {
        playChord(ev.midis, Math.min(0.85, stepMs / 1000 * 1.15), 0);
      } else if (ev.midis[0] !== undefined) {
        playPianoNote(ev.midis[0], Math.min(0.75, stepMs / 1000 * 1.05), 0, 0.2);
      }
    }, idx * stepMs);
    timers.push(t);
  });

  const endTimer = window.setTimeout(() => {
    onStep?.(-1);
  }, events.length * stepMs + 250);
  timers.push(endTimer);

  return () => {
    timers.forEach((t) => window.clearTimeout(t));
    onStep?.(-1);
  };
}

export function mutateExercise(
  ex: CustomExercise,
  mode: "invertir" | "desplazar_ritmo" | "especie"
): CustomExercise {
  const uid = `${ex.id}_m_${Date.now().toString(36)}`;
  if (mode === "invertir") {
    const nextDir: ExerciseDirectionMode =
      ex.direction === "paso_a_paso" ? "bloque_ida_vuelta" : "movimiento_contrario";
    const nextExec: ExerciseExecutionMode = ex.execution === "melodico" ? "armonico" : "melodico";
    return {
      ...ex,
      id: uid,
      title: `${ex.title} (Inversión)`,
      origin: "deducido",
      direction: nextDir,
      execution: nextExec,
      deducedFrom: `Mutación por inversión melódica/dirección de «${ex.title}»`,
      createdAt: todayISO()
    };
  }
  if (mode === "desplazar_ritmo") {
    const nextBpm = Math.min(200, ex.bpm + 12);
    const nextOct: 1 | 2 = ex.octaves === 1 ? 2 : 1;
    return {
      ...ex,
      id: uid,
      title: `${ex.title} (Desplazado · ${nextOct} oct)`,
      origin: "deducido",
      octaves: nextOct,
      bpm: nextBpm,
      direction: "bloque_ida_vuelta",
      deducedFrom: `Desplazamiento rítmico (+12 BPM, ${nextOct} oct) derivado de «${ex.title}»`,
      createdAt: todayISO()
    };
  }
  // Cambio de especie interválica
  const cycleDist: ExerciseIntervalDistance[] = ["3", "4", "5", "6", "7", "9", "10"];
  const curIdx = cycleDist.indexOf(ex.distance);
  const nextDist = cycleDist[(curIdx + 1) % cycleDist.length];
  const cycleQual: ExerciseIntervalQuality[] = ["diatonico", "menor", "mayor", "justo", "aumentado", "disminuido"];
  const qIdx = cycleQual.indexOf(ex.quality);
  const nextQual = cycleQual[(qIdx + 1) % cycleQual.length];
  const dShort = DISTANCE_OPTIONS.find((d) => d.id === nextDist)?.short ?? nextDist;
  const qShort = QUALITY_OPTIONS.find((q) => q.id === nextQual)?.short ?? nextQual;
  return {
    ...ex,
    id: uid,
    title: `${ex.scaleName} en ${dShort} (${qShort})`,
    origin: "deducido",
    distance: nextDist,
    quality: nextQual,
    deducedFrom: `Cambio de especie interválica desde «${ex.title}»`,
    createdAt: todayISO()
  };
}

export function exerciseToPracticeConfig(ex: CustomExercise, overrideRootPc?: number): PracticeConfig {
  return {
    title: ex.title,
    rootPitchClass: overrideRootPc ?? ex.rootPc,
    scaleIntervals: ex.scaleIntervals,
    scaleName: ex.scaleName,
    instrument: ex.instrument,
    octaves: ex.octaves,
    movementPattern:
      ex.distance === "arpegio_1357" || ex.distance === "celula_1235"
        ? "broken_chords_up_down"
        : ex.direction === "bloque_ida_vuelta"
        ? "thirds_all_up_then_down"
        : ex.distance === "3"
        ? "thirds_step_up_down"
        : "linear_up_down",
    fingeringSystem: ex.direction === "posiciones_7_2diag" ? "pos_1" : "all_neck",
    bpm: ex.bpm,
    atrilMode: true,
    sourceConceptId: ex.linkedConceptIds[0],
    routineLevelId: ex.id
  };
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function suggestBooksForQuery(query: string, limit = 5): ExerciseBookLink[] {
  const q = norm(query.trim());
  if (!q) return [];
  const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length === 0) return [];

  const scored: Array<{ score: number; link: ExerciseBookLink }> = [];
  const seen = new Set<string>();

  for (const m of HTML_ARCHIVE.cardMeta) {
    if (!m.book) continue;
    const hay = norm(`${m.title} ${m.author} ${m.book} ${m.loc} ${m.tags.join(" ")}`);
    let score = 0;
    for (const tk of tokens) {
      if (hay.includes(tk)) score += 1;
    }
    if (score === 0) continue;
    const key = `${m.book}|${m.loc}`;
    if (seen.has(key)) continue;
    seen.add(key);
    scored.push({
      score,
      link: {
        book: m.book,
        author: m.author || "Varios",
        loc: m.loc || "Referencia general",
        secId: m.secId
      }
    });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.link);
}

// Motor de Deducción Bibliográfica: sugiere ejercicios prácticos NO escritos literalmente
// cruzando escalas de los textos, libros de sources/cardMeta y especies interválicas (3ras..10mas).
export function buildBibliographicDeductions(): CustomExercise[] {
  const findBook = (keyword: string, fallback: ExerciseBookLink): ExerciseBookLink => {
    const found = suggestBooksForQuery(keyword, 1)[0];
    return found ?? fallback;
  };

  const findScale = (keyword: string, fallbackIdx = 0): AtlasScaleOption => {
    const k = norm(keyword);
    return ATLAS_SCALES_80.find((s) => norm(s.name).includes(k)) ?? ATLAS_SCALES_80[fallbackIdx];
  };

  const specs: Array<{
    id: string;
    title: string;
    scaleKw: string;
    distance: ExerciseIntervalDistance;
    quality: ExerciseIntervalQuality;
    execution: ExerciseExecutionMode;
    direction: ExerciseDirectionMode;
    octaves: 1 | 2;
    instrument: ExerciseInstrumentId;
    studyBlock: 1 | 2 | 3 | 4 | 5 | 6;
    level: 1 | 2 | 3 | 4;
    bpm: number;
    bookKw: string;
    deducedFrom: string;
    conceptKeywords: string[];
    fallbackBook: ExerciseBookLink;
  }> = [
    {
      id: "ded_melmin_3rds_aug",
      title: "Menor melódica en 3ras mayores fijas (cromáticas)",
      scaleKw: "menor melodica",
      distance: "3",
      quality: "mayor",
      execution: "melodico",
      direction: "paso_a_paso",
      octaves: 1,
      instrument: "piano_88",
      studyBlock: 1,
      level: 3,
      bpm: 92,
      bookKw: "modalogy menor melodica",
      deducedFrom: "Deducido de Modalogy + secciones de menor melódica: sobre cada grado de la escala, forzar una 3ª mayor cromática revela ejes politonales y tensiones.",
      conceptKeywords: ["escalasmenores", "tensiones"],
      fallbackBook: { book: "Modalogy: Scales, Modes & Chords", author: "J. Bahamonde", loc: "Cap. Menor Melódica" }
    },
    {
      id: "ded_dorian_4ths_just",
      title: "Dórico en 4tas justas paralelas (cuartal moderno)",
      scaleKw: "dorico",
      distance: "4",
      quality: "justo",
      execution: "armonico",
      direction: "bloque_ida_vuelta",
      octaves: 1,
      instrument: "piano_88",
      studyBlock: 2,
      level: 2,
      bpm: 84,
      bookKw: "cuartal modal",
      deducedFrom: "Deducido de textos de armonía cuartal y modo dórico: encadenar 4tas justas estrictas (dobles notas) evita el tritono diatónico en comping modal.",
      conceptKeywords: ["cuartal", "doriocentrico"],
      fallbackBook: { book: "The Jazz Theory Book", author: "M. Levine", loc: "Voicings cuartales" }
    },
    {
      id: "ded_lydian_5ths_aug",
      title: "Lidio en 5tas aumentadas (expansión simétrica)",
      scaleKw: "lidio",
      distance: "5",
      quality: "aumentado",
      execution: "melodico",
      direction: "paso_a_paso",
      octaves: 1,
      instrument: "piano_88",
      studyBlock: 3,
      level: 3,
      bpm: 88,
      bookKw: "aumentada weiskopf",
      deducedFrom: "Deducido de Weiskopf & Ricker (Augmented Scale): superponer 5tas aumentadas sobre cada grado lidio conecta dos tríadas aumentadas vecinas.",
      conceptKeywords: ["hexatonica", "tensiones"],
      fallbackBook: { book: "The Augmented Scale in Jazz", author: "W. Weiskopf y R. Ricker", loc: "pp. 3, 13 PDF" }
    },
    {
      id: "ded_harmmin_6ths_min",
      title: "Menor armónica en 6tas diatónicas (dobles notas)",
      scaleKw: "menor armonica",
      distance: "6",
      quality: "diatonico",
      execution: "armonico",
      direction: "bloque_ida_vuelta",
      octaves: 1,
      instrument: "guitar_6",
      studyBlock: 1,
      level: 2,
      bpm: 78,
      bookKw: "tango guitarra",
      deducedFrom: "Deducido del Método de guitarra tango: las sextas paralelas sobre menor armónica refuerzan la sonoridad arrabalera de la sensible.",
      conceptKeywords: ["escalasmenores", "guitarratango"],
      fallbackBook: { book: "Método de guitarra tango", author: "Varios", loc: "Intervalos armónicos" }
    },
    {
      id: "ded_mixo_7ths_diat",
      title: "Mixolidio en 7mas quebradas (saltos de guía)",
      scaleKw: "mixolidio",
      distance: "7",
      quality: "diatonico",
      execution: "melodico",
      direction: "paso_a_paso",
      octaves: 1,
      instrument: "bass_4",
      studyBlock: 2,
      level: 2,
      bpm: 86,
      bookKw: "bass method walking",
      deducedFrom: "Deducido de Hal Leonard Bass Method + notas guía: practicar 7mas diatónicas entrena el salto directo hacia la ♭7 en líneas de walking bass.",
      conceptKeywords: ["guidetone", "bajoelectrico"],
      fallbackBook: { book: "Hal Leonard Bass Method, Complete Edition", author: "E. Friedland", loc: "Líneas y séptimas" }
    },
    {
      id: "ded_phrygian_8vas_contrario",
      title: "Frigio dominante en octavas (movimiento contrario)",
      scaleKw: "frigio",
      distance: "8",
      quality: "justo",
      execution: "armonico",
      direction: "movimiento_contrario",
      octaves: 2,
      instrument: "piano_88",
      studyBlock: 5,
      level: 2,
      bpm: 96,
      bookKw: "flamenco frigio",
      deducedFrom: "Deducido de los capítulos de flamenco y cadencia andaluza: el movimiento contrario en octavas consolida la ♭2 y la 3ª mayor sin mirar el teclado.",
      conceptKeywords: ["flamenco", "tecnicapiano"],
      fallbackBook: { book: "Modalogy: Scales, Modes & Chords", author: "J. Bahamonde", loc: "Frigio y variantes" }
    },
    {
      id: "ded_bh_9ths_diat",
      title: "Barry Harris 6ª dism. en 9nas diatónicas",
      scaleKw: "harris",
      distance: "9",
      quality: "diatonico",
      execution: "melodico",
      direction: "paso_a_paso",
      octaves: 1,
      instrument: "piano_88",
      studyBlock: 3,
      level: 3,
      bpm: 82,
      bookKw: "barry harris",
      deducedFrom: "Deducido de los apuntes del método del semitono de Barry Harris: extender las terceras/sextas a 9nas revela los acordes de paso disminuidos abiertos.",
      conceptKeywords: ["barryharris", "tensiones"],
      fallbackBook: { book: "El método del semitono de Barry Harris", author: "B. Harris (apuntes)", loc: "6ª disminuida" }
    },
    {
      id: "ded_major_10ths_swing",
      title: "Escala mayor en décimas (10mas de swing / stride)",
      scaleKw: "mayor",
      distance: "10",
      quality: "diatonico",
      execution: "armonico",
      direction: "bloque_ida_vuelta",
      octaves: 1,
      instrument: "piano_88",
      studyBlock: 5,
      level: 2,
      bpm: 80,
      bookKw: "swing piano peterson",
      deducedFrom: "Deducido de Jazz Improvisation 3 (Swing & Early Progressive Piano): las 10mas paralelas en mano izquierda articulan armonía completa con peso orquestal.",
      conceptKeywords: ["decimasswing", "pianojazzjoven"],
      fallbackBook: { book: "Jazz Improvisation 3: Swing and Early Progressive Piano Style", author: "J. Mehegan", loc: "Décimas de swing" }
    },
    {
      id: "ded_dim_4ths_dim",
      title: "Disminuida S–T en 4tas disminuidas / tritonos",
      scaleKw: "disminuida",
      distance: "4",
      quality: "aumentado",
      execution: "melodico",
      direction: "bloque_ida_vuelta",
      octaves: 1,
      instrument: "guitar_6",
      studyBlock: 4,
      level: 4,
      bpm: 94,
      bookKw: "jazz arranging linear",
      deducedFrom: "Deducido de Jazz Arranging and Composing (A Linear Approach): recorrer tritonos fijos sobre la disminuida simétrica expone ejes de sustitución tritonal.",
      conceptKeywords: ["sustitucion", "simetriaradial"],
      fallbackBook: { book: "Jazz Arranging and Composing: A Linear Approach", author: "B. Dobbins", loc: "Simetrías y tritonos" }
    },
    {
      id: "ded_bergonzi_celula_1235",
      title: "Célula Bergonzi 1–2–3–5 sobre menor melódica",
      scaleKw: "menor melodica",
      distance: "celula_1235",
      quality: "diatonico",
      execution: "melodico",
      direction: "paso_a_paso",
      octaves: 2,
      instrument: "piano_88",
      studyBlock: 3,
      level: 3,
      bpm: 100,
      bookKw: "bergonzi",
      deducedFrom: "Deducido de Inside Improvisation Vol. 1 (Jerry Bergonzi): trasladar la permutación 1–2–3–5 al entorno menor melódico genera líneas modernas tipo altered/lidio ♭7.",
      conceptKeywords: ["celulamotivica", "patronesjazz"],
      fallbackBook: { book: "Inside Improvisation Vol. 1 — Melodic Structures", author: "J. Bergonzi", loc: "Cap. Permutaciones" }
    },
    {
      id: "ded_whole_tone_5ths_dim",
      title: "Hexatónica / tonos enteros en 5tas disminuidas",
      scaleKw: "tonos enteros",
      distance: "5",
      quality: "disminuido",
      execution: "armonico",
      direction: "bloque_ida_vuelta",
      octaves: 1,
      instrument: "piano_88",
      studyBlock: 4,
      level: 4,
      bpm: 76,
      bookKw: "messiaen",
      deducedFrom: "Deducido del Modo 1 de Messiaen y la armonía impresionista: las 5tas disminuidas paralelas flotan sin centro tonal definido.",
      conceptKeywords: ["hexatonica", "simetriaradial"],
      fallbackBook: { book: "The Technique of My Musical Language", author: "O. Messiaen", loc: "Modos de transposición limitada" }
    },
    {
      id: "ded_arpegios_1357_bajo",
      title: "Arpegios diatónicos 1–3–5–7 en 7 posiciones (mástil)",
      scaleKw: "mayor",
      distance: "arpegio_1357",
      quality: "diatonico",
      execution: "melodico",
      direction: "posiciones_7_2diag",
      octaves: 2,
      instrument: "guitar_6",
      studyBlock: 1,
      level: 2,
      bpm: 88,
      bookKw: "improvisacion 3 pasos",
      deducedFrom: "Deducido de Improvisación en 3 pasos + guía de 7 posiciones verticales: conectar los 7 arpegios sin desplazar la mano fija el mapa armónico del mástil.",
      conceptKeywords: ["arpegioacorde", "diapasoninteractivo"],
      fallbackBook: { book: "Improvisación en 3 pasos", author: "Varios", loc: "Arpegios diatónicos" }
    }
  ];

  return specs.map((sp) => {
    const scale = findScale(sp.scaleKw, 0);
    const book = findBook(sp.bookKw, sp.fallbackBook);
    const validConceptIds = sp.conceptKeywords.filter((cid) =>
      GLOSSARY_RICH_LIST.some((g) => g.id === cid)
    );
    return {
      id: sp.id,
      title: sp.title,
      origin: "deducido",
      catalogKind: sp.studyBlock === 1 ? "tecnico" : "conceptual",
      studyBlock: sp.studyBlock,
      level: sp.level,
      scaleId: scale.id,
      scaleName: scale.name,
      scaleIntervals: scale.intervals,
      rootPc: 0,
      distance: sp.distance,
      quality: sp.quality,
      execution: sp.execution,
      direction: sp.direction,
      octaves: sp.octaves,
      instrument: sp.instrument,
      bpm: sp.bpm,
      linkedConceptIds: validConceptIds,
      linkedBooks: [book],
      deducedFrom: sp.deducedFrom,
      createdAt: todayISO()
    };
  });
}

export const DEDUCED_EXERCISES_CATALOG: CustomExercise[] = buildBibliographicDeductions();

export function findSectionsByQuery(query: string, limit = 6) {
  const q = norm(query.trim());
  if (!q) return [];
  return ALL_SECTIONS.filter((s) =>
    norm(`${s.titulo} ${s.autor} ${s.resumen} ${s.tags.join(" ")}`).includes(q)
  ).slice(0, limit);
}
