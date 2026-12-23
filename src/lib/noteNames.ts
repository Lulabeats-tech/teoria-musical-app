/**
 * Canonical pitch-class / key-name normalization module.
 *
 * Single source of truth for storage keys, progress tracking, and cross-view
 * key synchronization so enharmonic spellings (C#/Db, Gb/F#, D♭/Db, etc.)
 * never duplicate or lose saved progress.
 */

export const CANONICAL_KEYS = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const;

export type CanonicalKeyName = (typeof CANONICAL_KEYS)[number];

export const CANONICAL_CIRCLE_OF_FIFTHS: readonly CanonicalKeyName[] = [
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'Db',
  'Ab',
  'Eb',
  'Bb',
  'F',
] as const;

const KEY_TO_PC_MAP: Record<string, number> = {
  C: 0,
  'B#': 0,
  'Dbb': 0,
  'C#': 1,
  Db: 1,
  'Bx': 1,
  D: 2,
  'Cx': 2,
  'Ebb': 2,
  'D#': 3,
  Eb: 3,
  'Fbb': 3,
  E: 4,
  Fb: 4,
  'Dx': 4,
  F: 5,
  'E#': 5,
  'Gbb': 5,
  'F#': 6,
  Gb: 6,
  'Ex': 6,
  G: 7,
  'Fx': 7,
  'Abb': 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'Gx': 9,
  'Bbb': 9,
  'A#': 10,
  Bb: 10,
  'Cbb': 10,
  B: 11,
  Cb: 11,
  'Ax': 11,
};

const SOLFEGE_PREFIX_MAP: Array<[RegExp, string]> = [
  [/^do/i, 'C'],
  [/^re/i, 'D'],
  [/^mi/i, 'E'],
  [/^fa/i, 'F'],
  [/^sol/i, 'G'],
  [/^la/i, 'A'],
  [/^si/i, 'B'],
];

/** Converts any key label (Unicode ♭/♯, ASCII b/#, enharmonic, or solfege) to pitch class 0..11. */
export function keyToPitchClass(input: string | number | null | undefined): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return 0;
    return ((Math.round(input) % 12) + 12) % 12;
  }
  if (typeof input !== 'string') return 0;

  let clean = input
    .trim()
    .replace(/\u266d/g, 'b')
    .replace(/\u266f/g, '#')
    .replace(/\u266e/g, '')
    .replace(/𝄫/g, 'bb')
    .replace(/𝄪/g, 'x')
    .replace(/\s+/g, '');

  if (!clean) return 0;

  for (const [regex, letter] of SOLFEGE_PREFIX_MAP) {
    if (regex.test(clean)) {
      clean = clean.replace(regex, letter);
      break;
    }
  }

  // Strip trailing octave digits or chord quality hints (e.g. "Eb4", "Dbmaj7")
  const match = clean.match(/^([A-Ga-g])(bb|##|x|b|#)?/);
  if (!match) return 0;

  const letter = match[1].toUpperCase();
  const accidentalRaw = match[2] ?? '';
  const accidental = accidentalRaw === '##' ? 'x' : accidentalRaw;
  const candidate = `${letter}${accidental}`;

  if (candidate in KEY_TO_PC_MAP) {
    return KEY_TO_PC_MAP[candidate];
  }
  return KEY_TO_PC_MAP[letter] ?? 0;
}

/** Converts a pitch class integer to the single canonical ASCII key name. */
export function pcToCanonicalKey(pc: number): CanonicalKeyName {
  const safe = Number.isFinite(pc) ? ((Math.round(pc) % 12) + 12) % 12 : 0;
  return CANONICAL_KEYS[safe];
}

/** Normalizes any enharmonic or Unicode key label to the canonical ASCII format. */
export function normalizeKeyName(input: string | number | null | undefined): CanonicalKeyName {
  return pcToCanonicalKey(keyToPitchClass(input));
}

/** Deduplicates and normalizes an array of key strings into canonical ASCII format. */
export function normalizeKeyList(keys: unknown): CanonicalKeyName[] {
  if (!Array.isArray(keys)) return [];
  const seen = new Set<CanonicalKeyName>();
  for (const item of keys) {
    if (typeof item === 'string' && item.trim().length > 0) {
      seen.add(normalizeKeyName(item));
    }
  }
  return Array.from(seen);
}

/** Formats a canonical key name for optional pretty UI display. */
export function formatKeyDisplay(input: string | number | null | undefined): string {
  return normalizeKeyName(input).replace(/b/g, '♭').replace(/#/g, '♯');
}
