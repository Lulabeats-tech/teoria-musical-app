import { NOTE_NAMES } from "./audio";

export type VoiceLeadingMode = "piano_rootless" | "piano_drop2" | "piano_shell" | "guitar_drop2";
export type GuitarSetKey = "1-2-3-4" | "2-3-4-5" | "3-4-5-6";

export interface ParsedChord {
  symbol: string;
  rootPc: number;
  quality: "maj" | "min" | "dom" | "hdim" | "dim" | "sus";
  essentialPcs: number[]; // 3rd and 7th (highest priority for voice leading)
  colorPcs: number[];     // 9th, b9, #9, 11, #11, 13, b13
  optionalPcs: number[];  // root and 5th
  allTargetPcs: number[]; // ordered priority set
}

export interface FretNotePosition {
  stringIdx: number; // 0 = low E (6th string) .. 5 = high E (1st string)
  stringNum: number; // 6 .. 1
  fret: number;
  midi: number;
}

export interface VoicingCandidate {
  midis: number[]; // sorted low -> high
  fretPositions?: FretNotePosition[];
  label: string;
}

export interface VoiceMovement {
  fromMidi: number;
  toMidi: number;
  delta: number; // semitones
}

export interface SolvedVoicingStep {
  chord: ParsedChord;
  voicing: VoicingCandidate;
  noteNames: string[];
  stepCost: number;
  movements: VoiceMovement[];
}

export interface VoiceLeadingResult {
  steps: SolvedVoicingStep[];
  totalSemitoneMovement: number;
  naiveRootMovement: number;
  savedSemitones: number;
}

const NOTE_TO_PC: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11
};

const GUITAR_OPEN_MIDIS = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4

const GUITAR_SET_INDICES: Record<GuitarSetKey, number[]> = {
  "1-2-3-4": [2, 3, 4, 5],
  "2-3-4-5": [1, 2, 3, 4],
  "3-4-5-6": [0, 1, 2, 3]
};

export function parseChordSymbol(raw: string): ParsedChord | null {
  const symbol = raw.trim().replace(/♭/g, "b").replace(/♯/g, "#").replace(/Δ/g, "maj7").replace(/ø/g, "m7b5");
  if (!symbol) return null;

  const match = symbol.match(/^([A-Ga-g])([#b]?)(.*)$/);
  if (!match) return null;

  const letter = match[1].toUpperCase();
  const acc = match[2];
  const rest = match[3].replace(/\/.*$/, "").trim(); // ignore slash bass for inner voicing

  const rootPc = NOTE_TO_PC[`${letter}${acc}`];
  if (rootPc === undefined) return null;

  const rLow = rest.toLowerCase();
  const pc = (semi: number) => (rootPc + semi + 24) % 12;

  let quality: ParsedChord["quality"] = "maj";
  let third = 4;
  let fifth = 7;
  let seventh = 11;
  const colorIntervals: number[] = [];

  if (rLow.includes("m7b5") || rLow.includes("-7b5") || rLow.includes("min7b5")) {
    quality = "hdim";
    third = 3;
    fifth = 6;
    seventh = 10;
    if (rLow.includes("9")) colorIntervals.push(2);
    if (rLow.includes("11")) colorIntervals.push(5);
  } else if (rLow.includes("dim") || rLow.includes("°")) {
    quality = "dim";
    third = 3;
    fifth = 6;
    seventh = 9;
  } else if (rLow.startsWith("maj") || rLow.startsWith("ma") || rLow.startsWith("m7+")) {
    quality = "maj";
    third = 4;
    fifth = 7;
    seventh = rLow.includes("6") ? 9 : 11;
    if (rLow.includes("9") || rLow.includes("13")) colorIntervals.push(2);
    if (rLow.includes("#11")) colorIntervals.push(6);
    if (rLow.includes("13")) colorIntervals.push(9);
  } else if (rLow.startsWith("m") || rLow.startsWith("-") || rLow.startsWith("min")) {
    quality = "min";
    third = 3;
    fifth = 7;
    seventh = rLow.includes("6") && !rLow.includes("7") ? 9 : 10;
    if (rLow.includes("9") || rLow.includes("11") || rLow.includes("13")) colorIntervals.push(2);
    if (rLow.includes("11")) colorIntervals.push(5);
    if (rLow.includes("13")) colorIntervals.push(9);
  } else if (rLow.includes("sus")) {
    quality = "sus";
    third = rLow.includes("sus2") ? 2 : 5;
    fifth = 7;
    seventh = 10;
    if (rLow.includes("9") || rLow.includes("13")) colorIntervals.push(2);
    if (rLow.includes("13")) colorIntervals.push(9);
  } else if (rLow.includes("7") || rLow.includes("9") || rLow.includes("13") || rLow.includes("alt")) {
    quality = "dom";
    third = 4;
    fifth = 7;
    seventh = 10;
    if (rLow.includes("alt")) {
      colorIntervals.push(1, 8); // b9, b13
    } else {
      if (rLow.includes("b9")) colorIntervals.push(1);
      else if (rLow.includes("#9")) colorIntervals.push(3);
      else if (rLow.includes("9") || rLow.includes("13")) colorIntervals.push(2);

      if (rLow.includes("#11")) colorIntervals.push(6);

      if (rLow.includes("b13")) colorIntervals.push(8);
      else if (rLow.includes("13")) colorIntervals.push(9);
    }
    if (rLow.includes("b5")) fifth = 6;
    if (rLow.includes("#5")) fifth = 8;
  } else {
    // Plain major triad / 6th
    quality = "maj";
    third = 4;
    fifth = 7;
    seventh = rLow.includes("6") ? 9 : 7;
    if (rLow.includes("69")) colorIntervals.push(2, 9);
  }

  const essentialPcs = Array.from(new Set([pc(third), pc(seventh)]));
  const colorPcs = Array.from(new Set(colorIntervals.map(pc))).filter(
    (x) => !essentialPcs.includes(x)
  );
  const optionalPcs = Array.from(new Set([pc(0), pc(fifth)])).filter(
    (x) => !essentialPcs.includes(x) && !colorPcs.includes(x)
  );

  // Pick 4 core notes prioritized by jazz voicing rules: 3rd, 7th, color tensions, then 5th/root
  const allTargetPcs = Array.from(new Set([...essentialPcs, ...colorPcs, ...optionalPcs]));

  return {
    symbol: raw.trim(),
    rootPc,
    quality,
    essentialPcs,
    colorPcs,
    optionalPcs,
    allTargetPcs
  };
}

export function parseProgressionText(input: string): ParsedChord[] {
  return input
    .split(/[\s|,;→>-]+/)
    .map((t) => parseChordSymbol(t))
    .filter((c): c is ParsedChord => c !== null);
}

function getCoreFourPcs(chord: ParsedChord, mode: VoiceLeadingMode): number[] {
  const pc5 = (chord.rootPc + (chord.quality === "hdim" || chord.quality === "dim" ? 6 : 7)) % 12;
  if (mode === "piano_shell") {
    return Array.from(new Set([chord.rootPc, ...chord.essentialPcs]));
  }
  if (mode === "piano_rootless") {
    // Prioritize 3rd, 7th, 9th/b9, 13th/b13/5th
    const list = [...chord.essentialPcs, ...chord.colorPcs];
    if (list.length < 4 && !list.includes(pc5)) list.push(pc5);
    if (list.length < 4 && !list.includes(chord.rootPc)) list.push(chord.rootPc);
    return Array.from(new Set(list)).slice(0, 4);
  }
  // Drop 2 (piano or guitar): 3rd, 7th, best color or 5th/root
  const list = [...chord.essentialPcs];
  if (chord.colorPcs.length > 0) list.push(chord.colorPcs[0]);
  if (!list.includes(chord.rootPc)) list.push(chord.rootPc);
  if (list.length < 4 && !list.includes(pc5)) list.push(pc5);
  return Array.from(new Set(list)).slice(0, 4);
}

function permuteCloseToDrop2(closeFour: number[]): number[] {
  const sorted = [...closeFour].sort((a, b) => a - b);
  if (sorted.length < 4) return sorted;
  // Drop 2nd highest note down one octave
  const drop = [sorted[2] - 12, sorted[0], sorted[1], sorted[3]];
  return drop.sort((a, b) => a - b);
}

function generatePianoCandidates(chord: ParsedChord, mode: VoiceLeadingMode): VoicingCandidate[] {
  const pcs = getCoreFourPcs(chord, mode);
  const candidates: VoicingCandidate[] = [];
  const seen = new Set<string>();

  const minMidi = mode === "piano_shell" ? 45 : 48; // A2 / C3
  const maxMidi = 79; // G5

  // Generate inversions across octaves
  for (let inv = 0; inv < pcs.length; inv++) {
    const orderedPcs = [...pcs.slice(inv), ...pcs.slice(0, inv)];
    for (let baseOct = 2; baseOct <= 5; baseOct++) {
      let current = (baseOct + 1) * 12 + orderedPcs[0];
      const close: number[] = [current];
      for (let i = 1; i < orderedPcs.length; i++) {
        let next = current + 1;
        while (next % 12 !== orderedPcs[i]) next++;
        close.push(next);
        current = next;
      }

      const finalMidis = mode === "piano_drop2" ? permuteCloseToDrop2(close) : close;
      if (finalMidis[0] < minMidi || finalMidis[finalMidis.length - 1] > maxMidi) continue;
      // Avoid excessive hand span (> 20 semitones for 2-hand drop2, > 15 for single-hand rootless)
      const maxSpan = mode === "piano_drop2" ? 21 : 15;
      if (finalMidis[finalMidis.length - 1] - finalMidis[0] > maxSpan) continue;

      const key = finalMidis.join(",");
      if (seen.has(key)) continue;
      seen.add(key);

      const invLabel =
        mode === "piano_rootless"
          ? inv === 0
            ? "Forma A (3ª abajo)"
            : inv === 1
            ? "Forma B (7ª abajo)"
            : `Inv. ${inv + 1}`
          : mode === "piano_drop2"
          ? `Drop 2 · ${NOTE_NAMES[finalMidis[0] % 12]} en bajo`
          : `Shell · ${inv === 0 ? "Fund." : `Inv. ${inv + 1}`}`;

      candidates.push({ midis: finalMidis, label: invLabel });
    }
  }

  return candidates.length > 0
    ? candidates
    : [{ midis: pcs.map((p, i) => 55 + p + (i > 1 ? 12 : 0)).sort((a, b) => a - b), label: "Estándar" }];
}

function generateGuitarCandidates(chord: ParsedChord, stringSet: GuitarSetKey): VoicingCandidate[] {
  const stringIndices = GUITAR_SET_INDICES[stringSet]; // 4 strings low -> high
  const targetPcs = new Set(getCoreFourPcs(chord, "guitar_drop2"));
  const essentialSet = new Set(chord.essentialPcs);
  const candidates: VoicingCandidate[] = [];
  const seen = new Set<string>();

  // Slide fret window along neck (frets 0..14)
  for (let startFret = 0; startFret <= 11; startFret++) {
    const endFret = startFret + 4;
    const optionsPerString: FretNotePosition[][] = stringIndices.map((sIdx) => {
      const openMidi = GUITAR_OPEN_MIDIS[sIdx];
      const opts: FretNotePosition[] = [];
      for (let f = Math.max(0, startFret); f <= Math.min(15, endFret); f++) {
        const midi = openMidi + f;
        if (targetPcs.has(midi % 12)) {
          opts.push({ stringIdx: sIdx, stringNum: 6 - sIdx, fret: f, midi });
        }
      }
      return opts;
    });

    if (optionsPerString.some((arr) => arr.length === 0)) continue;

    // Cartesian search over 4 strings inside the 4-fret window (tiny search space)
    for (const n0 of optionsPerString[0]) {
      for (const n1 of optionsPerString[1]) {
        for (const n2 of optionsPerString[2]) {
          for (const n3 of optionsPerString[3]) {
            const combo = [n0, n1, n2, n3];
            const pcsUsed = new Set(combo.map((n) => n.midi % 12));
            // Must contain all essential guide tones (3rd & 7th) and at least 3 distinct pitch classes
            let hasEssentials = true;
            for (const e of essentialSet) {
              if (!pcsUsed.has(e)) {
                hasEssentials = false;
                break;
              }
            }
            if (!hasEssentials || pcsUsed.size < Math.min(4, targetPcs.size)) continue;

            const fretted = combo.map((n) => n.fret).filter((f) => f > 0);
            const span = fretted.length > 0 ? Math.max(...fretted) - Math.min(...fretted) : 0;
            if (span > 4) continue;

            const sortedMidis = combo.map((n) => n.midi).sort((a, b) => a - b);
            const key = combo.map((n) => `${n.stringNum}:${n.fret}`).join(",");
            if (seen.has(key)) continue;
            seen.add(key);

            const minF = fretted.length > 0 ? Math.min(...fretted) : 0;
            candidates.push({
              midis: sortedMidis,
              fretPositions: combo,
              label: `Tr. ${minF} · Set ${stringSet}`
            });
          }
        }
      }
    }
  }

  return candidates.length > 0 ? candidates : generatePianoCandidates(chord, "piano_drop2");
}

export function transitionCost(prev: VoicingCandidate, next: VoicingCandidate): number {
  const n = Math.min(prev.midis.length, next.midis.length);
  let cost = 0;

  for (let i = 0; i < n; i++) {
    cost += Math.abs(next.midis[i] - prev.midis[i]);
  }

  // Low-interval limit penalty (avoid muddy intervals below C3)
  for (let i = 0; i < next.midis.length - 1; i++) {
    if (next.midis[i] < 48 && next.midis[i + 1] - next.midis[i] < 5) {
      cost += 12;
    }
  }

  // Reward common tones held across chord changes
  const prevSet = new Set(prev.midis);
  const common = next.midis.filter((m) => prevSet.has(m)).length;
  cost -= common * 1.5;

  // Penalize wide leaps in the top melodic voice
  const topJump = Math.abs(next.midis[next.midis.length - 1] - prev.midis[prev.midis.length - 1]);
  if (topJump > 7) cost += (topJump - 7) * 1.5;

  // Guitar-specific neck position shift penalty
  if (prev.fretPositions && next.fretPositions) {
    const avgPrev =
      prev.fretPositions.reduce((s, p) => s + p.fret, 0) / prev.fretPositions.length;
    const avgNext =
      next.fretPositions.reduce((s, p) => s + p.fret, 0) / next.fretPositions.length;
    cost += Math.abs(avgNext - avgPrev) * 2.5;
  }

  return cost;
}

function buildNaiveRootMidis(chord: ParsedChord): number[] {
  const base = 52 + chord.rootPc; // unoptimized root-position stack
  const pcs = Array.from(new Set([chord.rootPc, ...chord.essentialPcs, ...chord.colorPcs])).slice(0, 4);
  const out = [base];
  for (let i = 1; i < pcs.length; i++) {
    let m = out[out.length - 1] + 1;
    while (m % 12 !== pcs[i]) m++;
    out.push(m);
  }
  return out;
}

export function solveProgressionVoiceLeading(
  chords: ParsedChord[],
  mode: VoiceLeadingMode,
  stringSet: GuitarSetKey = "1-2-3-4",
  preferredCenterMidi = 60
): VoiceLeadingResult {
  if (chords.length === 0) {
    return { steps: [], totalSemitoneMovement: 0, naiveRootMovement: 0, savedSemitones: 0 };
  }

  const allCandidates = chords.map((c) =>
    mode === "guitar_drop2" ? generateGuitarCandidates(c, stringSet) : generatePianoCandidates(c, mode)
  );

  // Viterbi Dynamic Programming for globally optimal voice leading path
  const dp: Array<Array<{ cost: number; prevIdx: number }>> = [];
  dp[0] = allCandidates[0].map((cand) => {
    const avg = cand.midis.reduce((a, b) => a + b, 0) / cand.midis.length;
    return { cost: Math.abs(avg - preferredCenterMidi) * 0.6, prevIdx: -1 };
  });

  for (let t = 1; t < chords.length; t++) {
    dp[t] = allCandidates[t].map((curr) => {
      let bestCost = Infinity;
      let bestPrev = 0;
      for (let p = 0; p < allCandidates[t - 1].length; p++) {
        const score = dp[t - 1][p].cost + transitionCost(allCandidates[t - 1][p], curr);
        if (score < bestCost) {
          bestCost = score;
          bestPrev = p;
        }
      }
      return { cost: bestCost, prevIdx: bestPrev };
    });
  }

  const chosen: VoicingCandidate[] = new Array(chords.length);
  let bestEndIdx = 0;
  for (let i = 1; i < dp[chords.length - 1].length; i++) {
    if (dp[chords.length - 1][i].cost < dp[chords.length - 1][bestEndIdx].cost) {
      bestEndIdx = i;
    }
  }
  for (let t = chords.length - 1; t >= 0; t--) {
    chosen[t] = allCandidates[t][bestEndIdx];
    bestEndIdx = dp[t][bestEndIdx].prevIdx;
  }

  let totalSemitoneMovement = 0;
  let naiveRootMovement = 0;
  const naiveList = chords.map(buildNaiveRootMidis);

  const steps: SolvedVoicingStep[] = chords.map((chord, idx) => {
    const voicing = chosen[idx];
    const noteNames = voicing.midis.map((m) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`);
    const movements: VoiceMovement[] = [];
    let stepCost = 0;

    if (idx > 0) {
      const prevMidis = chosen[idx - 1].midis;
      const count = Math.min(prevMidis.length, voicing.midis.length);
      for (let i = 0; i < count; i++) {
        const delta = voicing.midis[i] - prevMidis[i];
        movements.push({ fromMidi: prevMidis[i], toMidi: voicing.midis[i], delta });
        stepCost += Math.abs(delta);
      }
      totalSemitoneMovement += stepCost;

      const prevNaive = naiveList[idx - 1];
      const currNaive = naiveList[idx];
      const nCount = Math.min(prevNaive.length, currNaive.length);
      for (let i = 0; i < nCount; i++) {
        naiveRootMovement += Math.abs(currNaive[i] - prevNaive[i]);
      }
    }

    return { chord, voicing, noteNames, stepCost, movements };
  });

  return {
    steps,
    totalSemitoneMovement,
    naiveRootMovement,
    savedSemitones: Math.max(0, naiveRootMovement - totalSemitoneMovement)
  };
}
