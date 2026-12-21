import { parseChordSymbol } from "./voiceLeadingEngine";

const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_PREF_ROOTS = new Set([0, 1, 3, 5, 7, 8, 10]);

export interface GuideTonesInfo {
  symbol: string;
  thirdPc: number;
  thirdName: string;
  seventhPc: number;
  seventhName: string;
  thirdLabel: "3ª" | "sus";
  seventhLabel: "7ª" | "6ª" | "5ª";
}

export interface GuideToneLink {
  fromRole: "3ª" | "7ª" | "6ª" | "sus" | "5ª";
  fromNote: string;
  toRole: "3ª" | "7ª" | "6ª" | "sus" | "5ª";
  toNote: string;
  deltaSemitones: number;
  isCommonTone: boolean;
}

export interface GuideToneAnalysis {
  from: GuideTonesInfo;
  to: GuideTonesInfo;
  links: GuideToneLink[];
  summary: string;
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function signedMinDelta(fromPc: number, toPc: number): number {
  let d = mod12(toPc - fromPc);
  if (d > 6) d -= 12;
  return d;
}

function noteName(pc: number, useFlats: boolean): string {
  return (useFlats ? FLAT_NAMES : SHARP_NAMES)[mod12(pc)];
}

export function extractGuideTones(symbol: string, preferFlats?: boolean): GuideTonesInfo | null {
  const parsed = parseChordSymbol(symbol);
  if (!parsed) return null;
  const useFlats = preferFlats ?? FLAT_PREF_ROOTS.has(parsed.rootPc);

  const thirdPc = parsed.essentialPcs[0] ?? mod12(parsed.rootPc + 4);
  const seventhPc = parsed.essentialPcs[1] ?? parsed.essentialPcs[0] ?? mod12(parsed.rootPc + 10);

  const low = symbol.toLowerCase();
  const thirdLabel: GuideTonesInfo["thirdLabel"] = parsed.quality === "sus" ? "sus" : "3ª";
  const seventhLabel: GuideTonesInfo["seventhLabel"] =
    low.includes("6") && !low.includes("7") && !low.includes("9") && !low.includes("maj7")
      ? "6ª"
      : mod12(seventhPc - parsed.rootPc) === 7
      ? "5ª"
      : "7ª";

  return {
    symbol: parsed.symbol,
    thirdPc,
    thirdName: noteName(thirdPc, useFlats),
    seventhPc,
    seventhName: noteName(seventhPc, useFlats),
    thirdLabel,
    seventhLabel
  };
}

function describeDelta(delta: number): string {
  if (delta === 0) return "nota común mantenida";
  const abs = Math.abs(delta);
  const dir = delta > 0 ? "ascendiendo" : "descendiendo";
  if (abs === 1) return delta > 0 ? "asciende por semitono" : "desciende por semitono";
  if (abs === 2) return delta > 0 ? "asciende por tono" : "desciende por tono";
  return `${dir} ${abs} semitonos`;
}

export function analyzeGuideToneTransition(
  fromSymbol: string,
  toSymbol: string,
  preferFlats?: boolean
): GuideToneAnalysis | null {
  const from = extractGuideTones(fromSymbol, preferFlats);
  const to = extractGuideTones(toSymbol, preferFlats);
  if (!from || !to) return null;

  const pairings: [GuideToneLink[], GuideToneLink[]] = [
    [
      {
        fromRole: from.thirdLabel,
        fromNote: from.thirdName,
        toRole: to.thirdLabel,
        toNote: to.thirdName,
        deltaSemitones: signedMinDelta(from.thirdPc, to.thirdPc),
        isCommonTone: from.thirdPc === to.thirdPc
      },
      {
        fromRole: from.seventhLabel,
        fromNote: from.seventhName,
        toRole: to.seventhLabel,
        toNote: to.seventhName,
        deltaSemitones: signedMinDelta(from.seventhPc, to.seventhPc),
        isCommonTone: from.seventhPc === to.seventhPc
      }
    ],
    [
      {
        fromRole: from.thirdLabel,
        fromNote: from.thirdName,
        toRole: to.seventhLabel,
        toNote: to.seventhName,
        deltaSemitones: signedMinDelta(from.thirdPc, to.seventhPc),
        isCommonTone: from.thirdPc === to.seventhPc
      },
      {
        fromRole: from.seventhLabel,
        fromNote: from.seventhName,
        toRole: to.thirdLabel,
        toNote: to.thirdName,
        deltaSemitones: signedMinDelta(from.seventhPc, to.thirdPc),
        isCommonTone: from.seventhPc === to.thirdPc
      }
    ]
  ];

  const cost = (arr: GuideToneLink[]) =>
    arr.reduce((sum, lk) => sum + Math.abs(lk.deltaSemitones), 0);
  const best = cost(pairings[1]) <= cost(pairings[0]) ? pairings[1] : pairings[0];

  // Prioritize highlighting the most informative moving voice (or common tone)
  const lead =
    best.find((lk) => !lk.isCommonTone && Math.abs(lk.deltaSemitones) === 1) ??
    best.find((lk) => lk.isCommonTone) ??
    best[0];

  const summary = lead.isCommonTone
    ? `${lead.fromRole} de ${from.symbol} (${lead.fromNote}) se mantiene como ${lead.toRole} de ${to.symbol} (${lead.toNote})`
    : `${lead.fromRole} de ${from.symbol} (${lead.fromNote}) ${describeDelta(lead.deltaSemitones)} a ${lead.toRole} de ${to.symbol} (${lead.toNote})`;

  return { from, to, links: best, summary };
}
