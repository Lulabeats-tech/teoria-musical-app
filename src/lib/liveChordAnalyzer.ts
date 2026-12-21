import { NOTE_NAMES } from "./audio";

interface ChordTemplate {
  suffix: string;
  label: string;
  intervals: number[]; // relative to root pitch class (0..11)
  scales: string[];    // compatible scale recommendations
  priority: number;    // lower = preferred when tied
}

const CHORD_TEMPLATES: ChordTemplate[] = [
  // Rich extensions & jazz colors first
  { suffix: "maj9#11", label: "Mayor 9♯11 (Lidio)", intervals: [0, 2, 4, 6, 7, 11], scales: ["Lidio"], priority: 1 },
  { suffix: "maj9#11", label: "Mayor 9♯11 (sin 5ª)", intervals: [0, 2, 4, 6, 11], scales: ["Lidio"], priority: 2 },
  { suffix: "13b9", label: "Dominante 13♭9", intervals: [0, 1, 4, 9, 10], scales: ["Disminuida H-W", "Frigio dom."], priority: 2 },
  { suffix: "7b9#11", label: "Dominante 7♭9♯11", intervals: [0, 1, 4, 6, 10], scales: ["Disminuida H-W"], priority: 2 },
  { suffix: "7alt", label: "Dominante Alterado", intervals: [0, 1, 4, 8, 10], scales: ["Alterada (Superlocrio)"], priority: 2 },
  { suffix: "7alt", label: "Dominante 7♯9♭13", intervals: [0, 3, 4, 8, 10], scales: ["Alterada (Superlocrio)"], priority: 2 },
  { suffix: "13", label: "Dominante 13", intervals: [0, 2, 4, 9, 10], scales: ["Mixolidio", "Lidio dom."], priority: 3 },
  { suffix: "13", label: "Dominante 13 (shell)", intervals: [0, 4, 9, 10], scales: ["Mixolidio"], priority: 4 },
  { suffix: "7#11", label: "Dominante Lidio ♭7", intervals: [0, 4, 6, 7, 10], scales: ["Lidio dominante"], priority: 3 },
  { suffix: "7#11", label: "Dominante 7♯11 (sin 5ª)", intervals: [0, 4, 6, 10], scales: ["Lidio dominante"], priority: 4 },
  { suffix: "7b9", label: "Dominante 7♭9", intervals: [0, 1, 4, 7, 10], scales: ["Frigio dominante", "Disminuida H-W"], priority: 3 },
  { suffix: "7b9", label: "Dominante 7♭9 (sin 5ª)", intervals: [0, 1, 4, 10], scales: ["Frigio dominante", "Disminuida H-W"], priority: 4 },
  { suffix: "7#9", label: "Dominante 7♯9", intervals: [0, 3, 4, 7, 10], scales: ["Alterada", "Blues menor"], priority: 3 },
  { suffix: "maj9", label: "Mayor 9", intervals: [0, 2, 4, 7, 11], scales: ["Jónico", "Lidio"], priority: 3 },
  { suffix: "maj9", label: "Mayor 9 (sin 5ª)", intervals: [0, 2, 4, 11], scales: ["Jónico", "Lidio"], priority: 4 },
  { suffix: "m9", label: "Menor 9", intervals: [0, 2, 3, 7, 10], scales: ["Dórico", "Eólico"], priority: 3 },
  { suffix: "m9", label: "Menor 9 (sin 5ª)", intervals: [0, 2, 3, 10], scales: ["Dórico"], priority: 4 },
  { suffix: "9", label: "Dominante 9", intervals: [0, 2, 4, 7, 10], scales: ["Mixolidio"], priority: 3 },
  { suffix: "9", label: "Dominante 9 (sin 5ª)", intervals: [0, 2, 4, 10], scales: ["Mixolidio"], priority: 4 },
  { suffix: "mMaj7", label: "Menor Maj7", intervals: [0, 3, 7, 11], scales: ["Menor melódica", "Menor armónica"], priority: 4 },
  { suffix: "m7b5", label: "Semidisminuido (ø)", intervals: [0, 3, 6, 10], scales: ["Locrio", "Locrio ♮2"], priority: 3 },
  { suffix: "dim7", label: "Disminuido 7", intervals: [0, 3, 6, 9], scales: ["Disminuida W-H"], priority: 3 },
  { suffix: "maj7#11", label: "Mayor 7♯11", intervals: [0, 4, 6, 7, 11], scales: ["Lidio"], priority: 3 },
  { suffix: "maj7", label: "Mayor 7", intervals: [0, 4, 7, 11], scales: ["Jónico", "Lidio"], priority: 4 },
  { suffix: "m7", label: "Menor 7", intervals: [0, 3, 7, 10], scales: ["Dórico", "Eólico", "Frigio"], priority: 4 },
  { suffix: "7", label: "Dominante 7", intervals: [0, 4, 7, 10], scales: ["Mixolidio", "Blues"], priority: 4 },
  { suffix: "7sus4", label: "Dominante 7sus4", intervals: [0, 5, 7, 10], scales: ["Mixolidio"], priority: 4 },
  { suffix: "6/9", label: "Mayor 6/9", intervals: [0, 2, 4, 9], scales: ["Pentatónica mayor", "Jónico"], priority: 5 },
  { suffix: "6", label: "Mayor 6", intervals: [0, 4, 7, 9], scales: ["Jónico", "Pentatónica mayor"], priority: 5 },
  { suffix: "m6", label: "Menor 6", intervals: [0, 3, 7, 9], scales: ["Menor melódica", "Dórico"], priority: 5 },
  { suffix: "add9", label: "Tríada add9", intervals: [0, 2, 4, 7], scales: ["Jónico", "Mixolidio"], priority: 5 },
  { suffix: "m(add9)", label: "Menor add9", intervals: [0, 2, 3, 7], scales: ["Dórico", "Eólico"], priority: 5 },
  // Triads & dyads
  { suffix: "", label: "Tríada Mayor", intervals: [0, 4, 7], scales: ["Jónico", "Mixolidio", "Lidio"], priority: 6 },
  { suffix: "m", label: "Tríada Menor", intervals: [0, 3, 7], scales: ["Dórico", "Eólico", "Menor melódica"], priority: 6 },
  { suffix: "dim", label: "Tríada Disminuida", intervals: [0, 3, 6], scales: ["Locrio", "Disminuida"], priority: 6 },
  { suffix: "aug", label: "Tríada Aumentada", intervals: [0, 4, 8], scales: ["Tonos enteros", "Lidio aumentado"], priority: 6 },
  { suffix: "sus4", label: "Suspendido 4", intervals: [0, 5, 7], scales: ["Mixolidio", "Dórico"], priority: 6 },
  { suffix: "sus2", label: "Suspendido 2", intervals: [0, 2, 7], scales: ["Pentatónica mayor", "Jónico"], priority: 6 },
  { suffix: "5", label: "Power chord (5ª)", intervals: [0, 7], scales: ["Pentatónica menor", "Dórico", "Eólico"], priority: 7 }
];

export interface LiveChordMatch {
  symbol: string;
  rootPc: number;
  bassPc: number;
  qualityLabel: string;
  compatibleScales: string[];
  score: number;
}

export interface LiveHarmonyAnalysis {
  primary: LiveChordMatch | null;
  alternatives: LiveChordMatch[];
  bassNote: string;
  uniquePcs: number[];
  noteNames: string[];
}

export function analyzeLiveMidis(activeMidis: number[]): LiveHarmonyAnalysis {
  if (activeMidis.length === 0) {
    return { primary: null, alternatives: [], bassNote: "—", uniquePcs: [], noteNames: [] };
  }

  const sorted = [...activeMidis].sort((a, b) => a - b);
  const bassPc = ((sorted[0] % 12) + 12) % 12;
  const uniquePcs = Array.from(new Set(sorted.map((m) => ((m % 12) + 12) % 12)));
  const noteNames = sorted.map((m) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`);

  if (uniquePcs.length < 2) {
    return {
      primary: null,
      alternatives: [],
      bassNote: NOTE_NAMES[bassPc],
      uniquePcs,
      noteNames
    };
  }

  const playedSet = new Set(uniquePcs);
  const matches: LiveChordMatch[] = [];

  for (let rootPc = 0; rootPc < 12; rootPc++) {
    if (!playedSet.has(rootPc)) continue; // require root present for crisp live detection

    for (const tpl of CHORD_TEMPLATES) {
      const tplPcs = tpl.intervals.map((i) => (rootPc + i) % 12);
      const allPresent = tplPcs.every((p) => playedSet.has(p));
      if (!allPresent) continue;

      const extraNotes = uniquePcs.filter((p) => !tplPcs.includes(p)).length;
      if (extraNotes > 1) continue;

      const isRootPosition = rootPc === bassPc;
      const symbol = `${NOTE_NAMES[rootPc]}${tpl.suffix}${isRootPosition ? "" : `/${NOTE_NAMES[bassPc]}`}`;
      // Lower score = stronger match
      const score =
        extraNotes * 10 +
        (isRootPosition ? 0 : 2.5) +
        tpl.priority -
        tplPcs.length * 0.4;

      matches.push({
        symbol,
        rootPc,
        bassPc,
        qualityLabel: tpl.label,
        compatibleScales: tpl.scales.map((sc) => `${NOTE_NAMES[rootPc]} ${sc}`),
        score
      });
    }
  }

  matches.sort((a, b) => a.score - b.score);

  // Deduplicate by symbol
  const deduped: LiveChordMatch[] = [];
  const seen = new Set<string>();
  for (const m of matches) {
    if (seen.has(m.symbol)) continue;
    seen.add(m.symbol);
    deduped.push(m);
  }

  return {
    primary: deduped[0] ?? null,
    alternatives: deduped.slice(1, 4),
    bassNote: NOTE_NAMES[bassPc],
    uniquePcs,
    noteNames
  };
}
