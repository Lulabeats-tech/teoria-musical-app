import { NOTE_NAMES } from "./audio";
import { parseProgressionText, type ParsedChord } from "./voiceLeadingEngine";

export interface UpperTriadCandidate {
  triadLabel: string; // ej. "D mayor (9, #11, 13)"
  role: string;       // ej. "US II"
  midis: number[];    // 3 sorted voices ascending
  noteNames: string[];
}

export interface UpperStructureStep {
  chord: ParsedChord;
  chosen: UpperTriadCandidate;
  deltas: number[]; // movement per voice from previous step
  stepDistance: number;
  commonTones: number;
}

export interface UpperStructurePathResult {
  label: string;
  targetCenterMidi: number;
  steps: UpperStructureStep[];
  totalDistance: number;
  parallelFifthCount: number;
}

interface TriadTemplate {
  offset: number;
  type: "maj" | "min" | "dim";
  role: string;
  tensions: string;
}

const TEMPLATES_BY_QUALITY: Record<ParsedChord["quality"], TriadTemplate[]> = {
  dom: [
    { offset: 2, type: "maj", role: "US II", tensions: "9, #11, 13" },
    { offset: 8, type: "maj", role: "US bVI", tensions: "b13, 1, #9" },
    { offset: 9, type: "maj", role: "US VI", tensions: "13, b9, 3" },
    { offset: 1, type: "min", role: "US bII", tensions: "b9, 3, b13" },
    { offset: 10, type: "maj", role: "bVII", tensions: "b7, 9, 11" }
  ],
  maj: [
    { offset: 7, type: "maj", role: "V", tensions: "5, 7, 9" },
    { offset: 4, type: "min", role: "iii", tensions: "3, 5, 7" },
    { offset: 2, type: "maj", role: "II (Lidio)", tensions: "9, #11, 13" },
    { offset: 11, type: "min", role: "vii", tensions: "7, 9, #11" }
  ],
  min: [
    { offset: 3, type: "maj", role: "bIII", tensions: "b3, 5, b7" },
    { offset: 10, type: "maj", role: "bVII", tensions: "b7, 9, 11" },
    { offset: 7, type: "min", role: "v", tensions: "5, b7, 9" },
    { offset: 5, type: "maj", role: "IV (Dórico)", tensions: "11, 13, 1" }
  ],
  hdim: [
    { offset: 3, type: "min", role: "biii", tensions: "b3, b5, b7" },
    { offset: 10, type: "min", role: "bvii", tensions: "b7, b9, 11" },
    { offset: 8, type: "maj", role: "bVI", tensions: "b13, 1, b3" }
  ],
  dim: [
    { offset: 3, type: "dim", role: "biii°", tensions: "b3, b5, bb7" },
    { offset: 0, type: "dim", role: "i°", tensions: "1, b3, b5" }
  ],
  sus: [
    { offset: 10, type: "maj", role: "bVII", tensions: "b7, 9, 11" },
    { offset: 5, type: "maj", role: "IV", tensions: "11, 13, 1" },
    { offset: 2, type: "min", role: "ii", tensions: "9, 11, 13" }
  ]
};

function buildTriadPcs(rootPc: number, type: "maj" | "min" | "dim"): number[] {
  const third = type === "maj" ? 4 : 3;
  const fifth = type === "dim" ? 6 : 7;
  return [rootPc % 12, (rootPc + third) % 12, (rootPc + fifth) % 12];
}

function generateCandidatesForChord(chord: ParsedChord): UpperTriadCandidate[] {
  const templates = TEMPLATES_BY_QUALITY[chord.quality];
  const candidates: UpperTriadCandidate[] = [];

  for (const tpl of templates) {
    const triadRoot = (chord.rootPc + tpl.offset) % 12;
    const pcs = buildTriadPcs(triadRoot, tpl.type);
    const suffix = tpl.type === "maj" ? "" : tpl.type === "min" ? "m" : "°";
    const triadName = `${NOTE_NAMES[triadRoot]}${suffix}`;

    // Build all 3 inversions across octaves 4..5 (MIDI 58..82)
    for (let inv = 0; inv < 3; inv++) {
      const orderedPcs = [pcs[inv], pcs[(inv + 1) % 3], pcs[(inv + 2) % 3]];
      for (const baseOct of [4, 5]) {
        const midis: number[] = [];
        let cur = baseOct * 12 + orderedPcs[0];
        midis.push(cur);
        for (let k = 1; k < 3; k++) {
          let next = cur + 1;
          while (((next % 12) + 12) % 12 !== orderedPcs[k]) next++;
          midis.push(next);
          cur = next;
        }
        if (midis[0] >= 57 && midis[2] <= 84) {
          candidates.push({
            triadLabel: `${triadName} (${tpl.tensions})`,
            role: tpl.role,
            midis,
            noteNames: midis.map((m) => `${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}`)
          });
        }
      }
    }
  }
  return candidates;
}

function hasParallelFifth(prev: number[], next: number[]): boolean {
  for (let i = 0; i < prev.length - 1; i++) {
    for (let j = i + 1; j < prev.length; j++) {
      const pIv = Math.abs(prev[j] - prev[i]) % 12;
      const nIv = Math.abs(next[j] - next[i]) % 12;
      if (pIv === 7 && nIv === 7 && prev[i] !== next[i]) {
        return true;
      }
    }
  }
  return false;
}

function solveSinglePath(
  chords: ParsedChord[],
  allCands: UpperTriadCandidate[][],
  centerMidi: number,
  label: string
): UpperStructurePathResult {
  const n = chords.length;
  const dp: Array<Array<{ cost: number; prev: number }>> = [];

  dp[0] = allCands[0].map((c) => {
    const avg = (c.midis[0] + c.midis[1] + c.midis[2]) / 3;
    return { cost: Math.abs(avg - centerMidi) * 0.85, prev: -1 };
  });

  for (let t = 1; t < n; t++) {
    dp[t] = allCands[t].map((curr) => {
      const avg = (curr.midis[0] + curr.midis[1] + curr.midis[2]) / 3;
      const regBias = Math.abs(avg - centerMidi) * 0.28;
      let bestCost = Infinity;
      let bestPrev = 0;

      for (let p = 0; p < allCands[t - 1].length; p++) {
        const prevCand = allCands[t - 1][p];
        const moveSum =
          Math.abs(curr.midis[0] - prevCand.midis[0]) +
          Math.abs(curr.midis[1] - prevCand.midis[1]) +
          Math.abs(curr.midis[2] - prevCand.midis[2]);
        const common = prevCand.midis.filter((m) => curr.midis.includes(m)).length;
        const parPenalty = hasParallelFifth(prevCand.midis, curr.midis) ? 12 : 0;
        const total = dp[t - 1][p].cost + moveSum - common * 1.1 + parPenalty + regBias;
        if (total < bestCost) {
          bestCost = total;
          bestPrev = p;
        }
      }
      return { cost: bestCost, prev: bestPrev };
    });
  }

  let endIdx = 0;
  for (let i = 1; i < dp[n - 1].length; i++) {
    if (dp[n - 1][i].cost < dp[n - 1][endIdx].cost) endIdx = i;
  }

  const chosen: UpperTriadCandidate[] = new Array(n);
  let cursor = endIdx;
  for (let t = n - 1; t >= 0; t--) {
    chosen[t] = allCands[t][cursor];
    cursor = dp[t][cursor].prev;
  }

  let totalDistance = 0;
  let parallelFifthCount = 0;
  const steps: UpperStructureStep[] = chosen.map((cand, t) => {
    if (t === 0) {
      return { chord: chords[t], chosen: cand, deltas: [0, 0, 0], stepDistance: 0, commonTones: 0 };
    }
    const prev = chosen[t - 1];
    const deltas = cand.midis.map((m, i) => m - prev.midis[i]);
    const dist = deltas.reduce((a, d) => a + Math.abs(d), 0);
    const common = prev.midis.filter((m) => cand.midis.includes(m)).length;
    totalDistance += dist;
    if (hasParallelFifth(prev.midis, cand.midis)) parallelFifthCount += 1;
    return { chord: chords[t], chosen: cand, deltas, stepDistance: dist, commonTones: common };
  });

  return { label, targetCenterMidi: centerMidi, steps, totalDistance, parallelFifthCount };
}

export function solveUpperStructurePaths(progressionInput: string): UpperStructurePathResult[] {
  const chords = parseProgressionText(progressionInput);
  if (chords.length === 0) return [];
  const allCands = chords.map(generateCandidatesForChord);
  if (allCands.some((list) => list.length === 0)) return [];

  return [
    solveSinglePath(chords, allCands, 64, "Registro Grave"),
    solveSinglePath(chords, allCands, 70, "Óptimo Central"),
    solveSinglePath(chords, allCands, 76, "Registro Agudo")
  ];
}
