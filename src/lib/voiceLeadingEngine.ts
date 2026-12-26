import { NOTE_NAMES } from "./audio";

export type VoiceLeadingMode =
  | "piano_rootless"
  | "piano_drop2"
  | "piano_shell"
  | "piano_two_hands"
  | "guitar_drop2"
  | "string_drop3"
  | "string_shell"
  | "string_upper_triad"
  | "melodic_arpeggio";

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
  stringIdx: number; // 0 = lowest string .. N-1 = highest string
  stringNum: number; // N .. 1 (1 = highest string)
  fret: number;
  midi: number;
}

export interface VoicingCandidate {
  midis: number[]; // sorted low -> high (sounding pitch)
  lhMidis?: number[]; // optional explicit left-hand split for Grand Staff / Piano88
  rhMidis?: number[]; // optional explicit right-hand split for Grand Staff / Piano88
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
  if (mode === "piano_shell" || mode === "string_shell") {
    return Array.from(new Set([chord.rootPc, ...chord.essentialPcs]));
  }
  if (mode === "piano_rootless" || mode === "melodic_arpeggio") {
    // Prioritize 3rd, 7th, 9th/b9, 13th/b13/5th
    const list = [...chord.essentialPcs, ...chord.colorPcs];
    if (list.length < 4 && !list.includes(pc5)) list.push(pc5);
    if (list.length < 4 && !list.includes(chord.rootPc)) list.push(chord.rootPc);
    return Array.from(new Set(list)).slice(0, 4);
  }
  if (mode === "piano_two_hands") {
    // LH: [root, 7th], RH: [3rd, 9th/color or 5th]
    const third = chord.essentialPcs[0] ?? chord.rootPc;
    const seventh = chord.essentialPcs[1] ?? pc5;
    const top = chord.colorPcs[0] ?? pc5;
    return Array.from(new Set([chord.rootPc, seventh, third, top])).slice(0, 4);
  }
  if (mode === "string_upper_triad") {
    // Upper structure triad: 3rd, 7th, color (or 5th)
    const third = chord.essentialPcs[0] ?? chord.rootPc;
    const seventh = chord.essentialPcs[1] ?? pc5;
    const colorOr5 = chord.colorPcs[0] ?? pc5;
    return Array.from(new Set([third, seventh, colorOr5])).slice(0, 3);
  }
  // Drop 2 / Drop 3: 3rd, 7th, best color or 5th/root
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

function permuteCloseToDrop3(closeFour: number[]): number[] {
  const sorted = [...closeFour].sort((a, b) => a - b);
  if (sorted.length < 4) return sorted;
  // Drop 3rd highest note down one octave
  const drop = [sorted[1] - 12, sorted[0], sorted[2], sorted[3]];
  return drop.sort((a, b) => a - b);
}

function generatePianoTwoHandsCandidates(chord: ParsedChord): VoicingCandidate[] {
  const pc5 = (chord.rootPc + (chord.quality === "hdim" || chord.quality === "dim" ? 6 : 7)) % 12;
  const third = chord.essentialPcs[0] ?? chord.rootPc;
  const seventh = chord.essentialPcs[1] ?? pc5;
  const color = chord.colorPcs[0] ?? pc5;

  const candidates: VoicingCandidate[] = [];
  const seen = new Set<string>();

  // LH holds Root + 7th in clean bass/tenor range (C2–G3..C4)
  for (const lhRootOct of [36, 48]) {
    const lhRoot = lhRootOct + chord.rootPc;
    if (lhRoot < 38 || lhRoot > 54) continue;
    let lh7 = lhRoot + 1;
    while (lh7 % 12 !== seventh) lh7++;
    if (lh7 - lhRoot > 11) lh7 -= 12;
    if (lh7 < lhRoot) lh7 += 12;
    if (lh7 > 62) continue;

    // RH holds 3rd + 9th/color (above LH, cleanly voiced in E4–A5 or C4–G5)
    for (const rhBase of [55, 60, 64, 67]) {
      let n3 = rhBase;
      while (n3 % 12 !== third) n3++;
      if (n3 < 58 || n3 > 74 || n3 <= lh7 + 1) continue;
      let nTop = n3 + 1;
      while (nTop % 12 !== color) nTop++;
      if (nTop - n3 > 12) continue;
      const rhMidis = [n3, nTop].sort((a, b) => a - b);
      const lhMidis = [lhRoot, lh7].sort((a, b) => a - b);
      const all = [...lhMidis, ...rhMidis];
      const key = all.join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push({
        midis: all,
        lhMidis,
        rhMidis,
        label: "2 Manos · 1–7 / 3–9",
      });
    }
  }

  return candidates.length > 0 ? candidates : generatePianoCandidates(chord, "piano_drop2");
}

function generatePianoCandidates(chord: ParsedChord, mode: VoiceLeadingMode): VoicingCandidate[] {
  if (mode === "piano_two_hands") {
    return generatePianoTwoHandsCandidates(chord);
  }
  const pcs = getCoreFourPcs(chord, mode);
  const candidates: VoicingCandidate[] = [];
  const seen = new Set<string>();

  const minMidi = mode === "piano_shell" ? 45 : 48; // A2 / C3
  const maxMidi = 79; // G5

  // Generate compact inversions across octaves
  for (let inv = 0; inv < pcs.length; inv++) {
    const bassPc = pcs[inv];
    // Sort remaining pitch classes in ascending cyclic distance above bassPc (true close position!)
    const orderedPcs = [
      bassPc,
      ...pcs
        .filter((p) => p !== bassPc)
        .sort((a, b) => ((a - bassPc + 12) % 12) - ((b - bassPc + 12) % 12)),
    ];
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
      const maxSpan = mode === "piano_drop2" ? 21 : 16;
      if (finalMidis[finalMidis.length - 1] - finalMidis[0] > maxSpan) continue;

      const key = finalMidis.join(",");
      if (seen.has(key)) continue;
      seen.add(key);

      const invLabel =
        mode === "piano_rootless"
          ? bassPc === chord.essentialPcs[0]
            ? "Forma A (3ª abajo)"
            : bassPc === chord.essentialPcs[1]
            ? "Forma B (7ª abajo)"
            : `Inv. ${NOTE_NAMES[bassPc]}`
          : mode === "piano_drop2"
          ? `Drop 2 · ${NOTE_NAMES[finalMidis[0] % 12]} en bajo`
          : `Shell · ${bassPc === chord.rootPc ? "Fund." : `Inv. ${NOTE_NAMES[bassPc]}`}`;

      let lhMidis: number[] | undefined;
      let rhMidis: number[] | undefined;
      if (mode === "piano_drop2" && finalMidis.length >= 4) {
        lhMidis = finalMidis.slice(0, 2);
        rhMidis = finalMidis.slice(2);
      } else if (mode === "piano_shell") {
        lhMidis = finalMidis.slice(0, 1);
        rhMidis = finalMidis.slice(1);
      } else {
        // Rootless splits cleanly around middle C (60) for Grand Staff clarity
        const low = finalMidis.filter((m) => m < 60);
        const high = finalMidis.filter((m) => m >= 60);
        if (low.length > 0 && high.length > 0) {
          lhMidis = low;
          rhMidis = high;
        } else if (low.length === 0) {
          lhMidis = [];
          rhMidis = high;
        } else {
          lhMidis = low;
          rhMidis = [];
        }
      }

      candidates.push({ midis: finalMidis, lhMidis, rhMidis, label: invLabel });
    }
  }

  return candidates.length > 0
    ? candidates
    : [{ midis: pcs.map((p, i) => 60 + p + (i > 1 ? 12 : 0)).sort((a, b) => a - b), label: "Estándar" }];
}

function resolveStringIndices(
  openMidis: number[],
  mode: VoiceLeadingMode,
  stringSet: GuitarSetKey
): number[] {
  const n = openMidis.length;
  const isBass = n <= 5;

  if (mode === "string_upper_triad") {
    // 3 adjacent upper strings
    if (isBass) return [n - 3, n - 2, n - 1];
    if (stringSet === "3-4-5-6") return [n - 5, n - 4, n - 3];
    if (stringSet === "2-3-4-5") return [n - 4, n - 3, n - 2];
    return [n - 3, n - 2, n - 1];
  }

  if (mode === "string_shell") {
    // Bass: 2 high guide-tone strings (or root + 3rd/7th open 10th); Guitar: 3 strings [bass, middle, treble]
    if (isBass) {
      return stringSet === "2-3-4-5" ? [0, n - 2, n - 1].filter((v, i, a) => a.indexOf(v) === i) : [n - 2, n - 1];
    }
    if (stringSet === "3-4-5-6") return [n - 6, n - 4, n - 3]; // 6-4-3
    if (stringSet === "2-3-4-5") return [n - 5, n - 3, n - 2]; // 5-3-2
    return [n - 4, n - 2, n - 1]; // 4-2-1
  }

  if (mode === "string_drop3") {
    // Drop 3 skips one string above the bass note
    if (isBass) {
      if (n === 5) return [0, 2, 3, 4];
      return [0, 2, 3]; // 4-string bass: skip A string (4-2-1) for clean open 10th/shell Drop 3
    }
    if (stringSet === "3-4-5-6" || stringSet === "2-3-4-5") {
      return [n - 6, n - 4, n - 3, n - 2]; // strings 6-4-3-2
    }
    return [n - 5, n - 3, n - 2, n - 1]; // strings 5-3-2-1
  }

  // guitar_drop2 (4 adjacent strings)
  if (isBass) {
    if (n === 5) return stringSet === "2-3-4-5" ? [0, 1, 2, 3] : [1, 2, 3, 4];
    return [0, 1, 2, 3];
  }
  const baseIndices = GUITAR_SET_INDICES[stringSet]; // relative to 6 strings (0..5)
  const shift = n - 6; // +1 for 7-string guitar keeps top sets intact
  return baseIndices.map((idx) => Math.max(0, Math.min(n - 1, idx + shift)));
}

function generateFrettedCandidates(
  chord: ParsedChord,
  mode: VoiceLeadingMode,
  stringSet: GuitarSetKey,
  openMidis: number[]
): VoicingCandidate[] {
  const numStrings = openMidis.length;
  const isBass = numStrings <= 5;
  const stringIndices = resolveStringIndices(openMidis, mode, stringSet);
  const voiceCount = stringIndices.length;

  const targetPcs = new Set(getCoreFourPcs(chord, mode));
  const essentialSet = new Set(chord.essentialPcs);
  const candidates: VoicingCandidate[] = [];
  const seen = new Set<string>();

  const maxStart = isBass ? 12 : 11;
  const maxSpan = isBass ? 5 : 4;
  const minFretFloor = isBass && (mode === "string_shell" || mode === "string_upper_triad") ? 2 : 0;

  const search = (
    depth: number,
    optionsPerString: FretNotePosition[][],
    acc: FretNotePosition[]
  ) => {
    if (depth === voiceCount) {
      const pcsUsed = new Set(acc.map((n) => n.midi % 12));
      // Enforce essential guide tones (3rd & 7th)
      for (const e of essentialSet) {
        if (!pcsUsed.has(e)) return;
      }
      if (pcsUsed.size < Math.min(voiceCount, targetPcs.size)) return;

      const fretted = acc.map((n) => n.fret).filter((f) => f > 0);
      const span = fretted.length > 0 ? Math.max(...fretted) - Math.min(...fretted) : 0;
      if (span > maxSpan) return;

      const sortedMidis = acc.map((n) => n.midi).sort((a, b) => a - b);
      // Avoid severe mud in bass low register for tight chords
      if (isBass && sortedMidis.length >= 2 && sortedMidis[0] < 40 && sortedMidis[1] - sortedMidis[0] < 4) {
        return;
      }

      const key = acc.map((n) => `${n.stringNum}:${n.fret}`).join(",");
      if (seen.has(key)) return;
      seen.add(key);

      const minF = fretted.length > 0 ? Math.min(...fretted) : 0;
      const setLabel = acc.map((n) => n.stringNum).join("-");
      const modeTag =
        mode === "string_drop3"
          ? "Drop 3"
          : mode === "string_shell"
          ? "Shell"
          : mode === "string_upper_triad"
          ? "Tríada sup."
          : "Drop 2";

      candidates.push({
        midis: sortedMidis,
        fretPositions: [...acc],
        label: `${modeTag} · Tr. ${minF} (${setLabel})`,
      });
      return;
    }
    for (const opt of optionsPerString[depth]) {
      acc.push(opt);
      search(depth + 1, optionsPerString, acc);
      acc.pop();
    }
  };

  for (let startFret = minFretFloor; startFret <= maxStart; startFret++) {
    const endFret = Math.min(18, startFret + maxSpan);
    const optionsPerString: FretNotePosition[][] = stringIndices.map((sIdx) => {
      const openMidi = openMidis[sIdx];
      const opts: FretNotePosition[] = [];
      for (let f = Math.max(0, startFret); f <= endFret; f++) {
        const midi = openMidi + f;
        if (targetPcs.has(midi % 12)) {
          opts.push({ stringIdx: sIdx, stringNum: numStrings - sIdx, fret: f, midi });
        }
      }
      return opts;
    });
    if (optionsPerString.some((arr) => arr.length === 0)) continue;
    search(0, optionsPerString, []);
  }

  if (candidates.length > 0) return candidates;

  // Safe bass/guitar fallback using exact chord tones mapped cleanly onto active tuning
  const fallbackPcs = Array.from(targetPcs);
  const baseMidi = isBass ? 40 : 52;
  const fallbackMidis: number[] = [];
  let cursor = baseMidi;
  for (const pc of fallbackPcs.slice(0, isBass ? 2 : 3)) {
    let m = cursor;
    while (m % 12 !== pc) m++;
    fallbackMidis.push(m);
    cursor = m + (isBass ? 4 : 3);
  }
  const fbPositions: FretNotePosition[] = [];
  const used = new Set<number>();
  for (const m of fallbackMidis) {
    let best: FretNotePosition | null = null;
    for (let sIdx = 0; sIdx < numStrings; sIdx++) {
      if (used.has(sIdx)) continue;
      const fret = m - openMidis[sIdx];
      if (fret >= 0 && fret <= 17) {
        if (!best || fret < best.fret) {
          best = { stringIdx: sIdx, stringNum: numStrings - sIdx, fret, midi: m };
        }
      }
    }
    if (best) {
      used.add(best.stringIdx);
      fbPositions.push(best);
    }
  }
  return [
    {
      midis: fbPositions.length > 0 ? fbPositions.map((p) => p.midi).sort((a, b) => a - b) : fallbackMidis,
      fretPositions: fbPositions.length > 0 ? fbPositions : undefined,
      label: isBass ? "Tonos guía (Bajo)" : "Estándar",
    },
  ];
}

function generateMelodicArpeggioCandidates(chord: ParsedChord): VoicingCandidate[] {
  // Ordered guide-tone line: 3rd -> 7th -> 9th/color -> 5th
  const pc5 = (chord.rootPc + (chord.quality === "hdim" || chord.quality === "dim" ? 6 : 7)) % 12;
  const third = chord.essentialPcs[0] ?? chord.rootPc;
  const seventh = chord.essentialPcs[1] ?? pc5;
  const ninth = chord.colorPcs[0] ?? chord.rootPc;
  const linePcs = [third, seventh, ninth, pc5];

  const candidates: VoicingCandidate[] = [];
  for (const baseOct of [48, 60]) {
    let first = baseOct + linePcs[0];
    if (first < 55) first += 12;
    if (first > 74) first -= 12;
    const midis = [first];
    for (let i = 1; i < linePcs.length; i++) {
      let next = midis[i - 1] + 1;
      while (next % 12 !== linePcs[i]) next++;
      // Keep arpeggio inside comfortable horn/voice range (~1 octave)
      if (next - first > 13 && next - 12 >= 53) next -= 12;
      midis.push(next);
    }
    candidates.push({
      midis,
      label: "3ª → 7ª → 9ª → 5ª",
    });
  }
  return candidates;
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

  // Guitar / Bass neck position shift penalty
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
  preferredCenterMidi = 60,
  customOpenMidis?: number[]
): VoiceLeadingResult {
  if (chords.length === 0) {
    return { steps: [], totalSemitoneMovement: 0, naiveRootMovement: 0, savedSemitones: 0 };
  }

  const isFretted =
    mode === "guitar_drop2" ||
    mode === "string_drop3" ||
    mode === "string_shell" ||
    mode === "string_upper_triad";
  const openMidis =
    customOpenMidis && customOpenMidis.length >= 4 ? customOpenMidis : GUITAR_OPEN_MIDIS;

  const allCandidates = chords.map((c) => {
    if (mode === "melodic_arpeggio") return generateMelodicArpeggioCandidates(c);
    if (isFretted) return generateFrettedCandidates(c, mode, stringSet, openMidis);
    return generatePianoCandidates(c, mode);
  });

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
