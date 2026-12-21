import { NOTE_NAMES } from "./audio";

export type CounterpointParadigm =
  | "species_1_5"
  | "invertible_8ve"
  | "invertible_10th"
  | "invertible_12th"
  | "modern_linear";

export type SpeciesLevel = 1 | 2 | 3 | 4 | 5;

export interface ComparativeAnalysisResult {
  paradigm: CounterpointParadigm;
  invertedLower: number[];
  invertedUpper: number[];
  fifthToFourthBars: number[];
  tensionCurve: number[];      // 0..5 Hindemith-style interval tension per slice
  contraryObliquePct: number;
  axisSymmetryHits: number;
  speciesSummary: string;
  notes: string[];
}

// Hindemith-inspired vertical interval tension weights (0..5)
const INTERVAL_TENSION: Record<number, number> = {
  0: 0.2,
  7: 0.6,
  5: 1.2,
  4: 1.4,
  3: 1.6,
  9: 1.8,
  8: 2.0,
  2: 3.1,
  10: 3.3,
  6: 3.9,
  11: 4.5,
  1: 4.9
};

export function analyzeComparativeCounterpoint(
  lower: number[],
  upper: number[],
  paradigm: CounterpointParadigm,
  species: SpeciesLevel = 1
): ComparativeAnalysisResult {
  const n = Math.min(lower.length, upper.length);
  const invSemi =
    paradigm === "invertible_10th" ? 16 : paradigm === "invertible_12th" ? 19 : 12;

  const invertedLower = upper.slice(0, n).map((m) => m - invSemi);
  const invertedUpper = lower.slice(0, n);
  const fifthToFourthBars: number[] = [];
  const tensionCurve: number[] = [];

  let contraryOblique = 0;
  let axisSymmetryHits = 0;
  const referenceSum = n > 0 ? lower[0] + upper[0] : 108;

  for (let i = 0; i < n; i++) {
    const iv = Math.abs(upper[i] - lower[i]) % 12;
    tensionCurve.push(INTERVAL_TENSION[iv] ?? 2.0);

    // Check 5th -> 4th inversion issue in 8ve invertible counterpoint
    if (paradigm === "invertible_8ve" && iv === 7) {
      fifthToFourthBars.push(i);
    }
    if (Math.abs((lower[i] + upper[i]) - referenceSum) <= 1) {
      axisSymmetryHits += 1;
    }

    if (i > 0) {
      const dl = lower[i] - lower[i - 1];
      const du = upper[i] - upper[i - 1];
      if (dl === 0 || du === 0 || Math.sign(dl) !== Math.sign(du)) {
        contraryOblique += 1;
      }
    }
  }

  const contraryObliquePct = n > 1 ? Math.round((contraryOblique / (n - 1)) * 100) : 100;

  const speciesLabels: Record<SpeciesLevel, string> = {
    1: "1ª Especie (1:1 · Consonancias nota contra nota)",
    2: "2ª Especie (2:1 · Notas de paso en tiempo débil)",
    3: "3ª Especie (4:1 · Floreos, cambiata y grados conjuntos)",
    4: "4ª Especie (Síncopas y retardos 7–6 / 4–3)",
    5: "5ª Especie (Contrapunto florido mixto)"
  };

  const notes: string[] = [];
  if (paradigm.startsWith("invertible")) {
    const label = invSemi === 12 ? "8ª" : invSemi === 16 ? "10ª" : "12ª";
    notes.push(`Contrapunto invertible a la ${label}: voz superior transpuesta −${invSemi} st debajo del canto.`);
    if (paradigm === "invertible_8ve" && fifthToFourthBars.length > 0) {
      notes.push(
        `Atención en compás(es) ${fifthToFourthBars.map((b) => b + 1).join(", ")}: la 5ª justa pasa a ser 4ª justa al invertir a la octava.`
      );
    } else {
      notes.push("Inversión limpia sin 4ªs descubiertas problemáticas.");
    }
  } else if (paradigm === "modern_linear") {
    notes.push(
      `Independencia direccional (contrario + oblicuo): ${contraryObliquePct}% (recomendado ≥ 60% en estilo lineal).`
    );
    notes.push(
      `Coincidencias de eje simétrico alrededor de ${(referenceSum / 2).toFixed(1)} MIDI: ${axisSymmetryHits}/${n}.`
    );
  } else {
    notes.push(speciesLabels[species]);
    notes.push(`Movimientos independientes (contrario/oblicuo): ${contraryObliquePct}%.`);
  }

  return {
    paradigm,
    invertedLower,
    invertedUpper,
    fifthToFourthBars,
    tensionCurve,
    contraryObliquePct,
    axisSymmetryHits,
    speciesSummary: speciesLabels[species],
    notes
  };
}

export function formatMidiShort(m: number): string {
  return `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}
