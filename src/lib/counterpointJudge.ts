export type MotionType = "contrary" | "oblique" | "similar" | "parallel" | "static";
export type RuleSeverity = "error" | "warning";
export type CounterpointMode = "species1" | "satb";

export interface VerticalSlice {
  voices: number[]; // ordered low -> high ([CF, CP] or [Bass, Tenor, Alto, Soprano])
}

export interface CounterpointIssue {
  id: string;
  barIndex: number;
  voicePair: [number, number];
  rule:
    | "parallel_5th"
    | "parallel_8ve"
    | "hidden_5th"
    | "hidden_8ve"
    | "voice_crossing"
    | "unresolved_leading_tone"
    | "forbidden_leap"
    | "dissonance_first_species"
    | "spacing_gap";
  severity: RuleSeverity;
  message: string;
}

export interface CounterpointPreset {
  id: string;
  title: string;
  mode: CounterpointMode;
  tonicPc: number;
  description: string;
  slices: VerticalSlice[];
}

export interface CounterpointJudgment {
  score: number;
  issues: CounterpointIssue[];
  motions: MotionType[]; // outer-voice motion for transitions 0->1, 1->2, ...
  stats: {
    contrary: number;
    oblique: number;
    similar: number;
    parallel: number;
    errors: number;
    warnings: number;
  };
}

const PERFECT_MOD12 = new Set([0, 7]);
const CONSONANT_MOD12 = new Set([0, 3, 4, 7, 8, 9]);
const FORBIDDEN_LEAPS = new Set([6, 10, 11]); // tritono, 7ªm, 7ªM

export function classifyMotion(a1: number, a2: number, b1: number, b2: number): MotionType {
  const da = a2 - a1;
  const db = b2 - b1;
  if (da === 0 && db === 0) return "static";
  if (da === 0 || db === 0) return "oblique";
  if (Math.sign(da) !== Math.sign(db)) return "contrary";
  return Math.abs(da) === Math.abs(db) ? "parallel" : "similar";
}

export function judgeCounterpoint(
  slices: VerticalSlice[],
  options: { tonicPc?: number; mode?: CounterpointMode } = {}
): CounterpointJudgment {
  const mode = options.mode ?? "species1";
  const tonicPc = options.tonicPc ?? 0;
  const leadingTonePc = (tonicPc + 11) % 12;

  const issues: CounterpointIssue[] = [];
  const motions: MotionType[] = [];

  for (let i = 0; i < slices.length; i++) {
    const curr = slices[i].voices;
    if (curr.length < 2) continue;

    // 1. Voice crossing & SATB spacing checks
    for (let v = 0; v < curr.length - 1; v++) {
      if (curr[v] > curr[v + 1]) {
        issues.push({
          id: `cross_${i}_${v}`,
          barIndex: i,
          voicePair: [v, v + 1],
          rule: "voice_crossing",
          severity: "error",
          message: `Cruce de voces entre V${v + 1} y V${v + 2} en compás ${i + 1}.`
        });
      }
      if (mode === "satb" && v >= 1 && curr[v + 1] - curr[v] > 12) {
        issues.push({
          id: `gap_${i}_${v}`,
          barIndex: i,
          voicePair: [v, v + 1],
          rule: "spacing_gap",
          severity: "warning",
          message: `Separación > 8ª entre voces superiores V${v + 1}–V${v + 2} (c. ${i + 1}).`
        });
      }
    }

    // 2. First species consonance requirement
    if (mode === "species1" && curr.length === 2) {
      const iv = Math.abs(curr[1] - curr[0]) % 12;
      if (!CONSONANT_MOD12.has(iv)) {
        issues.push({
          id: `diss_${i}`,
          barIndex: i,
          voicePair: [0, 1],
          rule: "dissonance_first_species",
          severity: "error",
          message: `Disonancia en tiempo fuerte (c. ${i + 1}). Solo se permiten 3ª, 5ª, 6ª u 8ª.`
        });
      }
    }

    if (i === 0) continue;
    const prev = slices[i - 1].voices;
    if (prev.length !== curr.length) continue;

    // 3. Pairwise motion, parallels & hidden perfects
    for (let a = 0; a < curr.length - 1; a++) {
      for (let b = a + 1; b < curr.length; b++) {
        const motion = classifyMotion(prev[a], curr[a], prev[b], curr[b]);
        if (a === 0 && b === curr.length - 1) motions.push(motion);

        const prevIv = Math.abs(prev[b] - prev[a]) % 12;
        const currIv = Math.abs(curr[b] - curr[a]) % 12;
        const sameDir = motion === "parallel" || motion === "similar";

        if (sameDir && PERFECT_MOD12.has(currIv)) {
          if (prevIv === currIv) {
            issues.push({
              id: `par_${currIv}_${i}_${a}_${b}`,
              barIndex: i,
              voicePair: [a, b],
              rule: currIv === 7 ? "parallel_5th" : "parallel_8ve",
              severity: "error",
              message: `${currIv === 7 ? "Quintas" : "Octavas"} paralelas entre V${a + 1} y V${b + 1} (c. ${i}→${i + 1}).`
            });
          } else if (a === 0 && b === curr.length - 1 && Math.abs(curr[b] - prev[b]) > 2) {
            issues.push({
              id: `hid_${currIv}_${i}_${a}_${b}`,
              barIndex: i,
              voicePair: [a, b],
              rule: currIv === 7 ? "hidden_5th" : "hidden_8ve",
              severity: "warning",
              message: `${currIv === 7 ? "Quinta" : "Octava"} directa (oculta) con salto en voz superior (c. ${i}→${i + 1}).`
            });
          }
        }
      }
    }

    // 4. Forbidden melodic leaps & leading-tone resolution
    for (let v = 0; v < curr.length; v++) {
      const leap = Math.abs(curr[v] - prev[v]);
      if (FORBIDDEN_LEAPS.has(leap) || leap > 12) {
        issues.push({
          id: `leap_${i}_${v}`,
          barIndex: i,
          voicePair: [v, v],
          rule: "forbidden_leap",
          severity: "warning",
          message: `Salto melódico amplio o disonante (${leap} st) en V${v + 1} (c. ${i}→${i + 1}).`
        });
      }
      if (v === curr.length - 1 && prev[v] % 12 === leadingTonePc) {
        const diff = curr[v] - prev[v];
        if (diff !== 1 && diff !== 0) {
          issues.push({
            id: `lt_${i}_${v}`,
            barIndex: i,
            voicePair: [v, v],
            rule: "unresolved_leading_tone",
            severity: "warning",
            message: `Sensible en soprano sin resolver +1 semitono a la tónica (c. ${i}→${i + 1}).`
          });
        }
      }
    }
  }

  const errors = issues.filter((it) => it.severity === "error").length;
  const warnings = issues.filter((it) => it.severity === "warning").length;
  const score = Math.max(0, 100 - errors * 18 - warnings * 6);

  return {
    score,
    issues,
    motions,
    stats: {
      contrary: motions.filter((m) => m === "contrary").length,
      oblique: motions.filter((m) => m === "oblique").length,
      similar: motions.filter((m) => m === "similar").length,
      parallel: motions.filter((m) => m === "parallel").length,
      errors,
      warnings
    }
  };
}

export const COUNTERPOINT_PRESETS: CounterpointPreset[] = [
  {
    id: "fux_c_clean",
    title: "Fux 1ª Especie en Do (Válido)",
    mode: "species1",
    tonicPc: 0,
    description: "Cantus Firmus en el bajo con movimiento contrario predominante y cadencia en 8ª.",
    slices: [
      { voices: [48, 60] },
      { voices: [50, 59] },
      { voices: [52, 60] },
      { voices: [53, 62] },
      { voices: [55, 64] },
      { voices: [53, 65] },
      { voices: [52, 64] },
      { voices: [50, 62] },
      { voices: [48, 60] }
    ]
  },
  {
    id: "fux_errors_demo",
    title: "Ejemplo con Paralelas y Cruce (Debug)",
    mode: "species1",
    tonicPc: 0,
    description: "Contiene quintas paralelas, octavas paralelas y una disonancia para probar el juez.",
    slices: [
      { voices: [48, 55] }, // 5ª
      { voices: [50, 57] }, // 5ª paralela!
      { voices: [52, 64] }, // 8ª
      { voices: [53, 65] }, // 8ª paralela!
      { voices: [55, 66] }, // tritono!
      { voices: [53, 52] }, // cruce!
      { voices: [50, 59] }, // 6ªM
      { voices: [48, 60] }  // 8ª
    ]
  },
  {
    id: "bach_satb_cadence",
    title: "Coral SATB I–IV–ii–V–I (Estilo Bach)",
    mode: "satb",
    tonicPc: 0,
    description: "Enlace clásico a 4 voces con sensible en soprano resolviendo por semitono.",
    slices: [
      { voices: [48, 55, 60, 64] }, // C
      { voices: [53, 57, 60, 65] }, // F
      { voices: [50, 57, 62, 65] }, // Dm
      { voices: [43, 55, 59, 62] }, // G
      { voices: [48, 55, 60, 64] }, // C
      { voices: [45, 52, 57, 60] }, // Am
      { voices: [43, 53, 59, 59] }, // G7
      { voices: [48, 52, 55, 60] }  // C
    ]
  }
];
