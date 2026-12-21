import {
  playHiHat,
  playPercClave,
  playPercCowbell,
  playPercKick,
  playPercRim,
} from "./audio";

export type BrazilianGrooveId =
  | "baiao"
  | "polymeter_6_8_3_4"
  | "maracatu"
  | "frevo";

export interface GrooveCell {
  step: number;
  kick: boolean;      // Zabumba / Surdo / Alfaia (accented 6/8 pulse in polymeter)
  rim: boolean;       // Caixa / Rim / 3/4 cross-accent
  cowbell: boolean;   // Agogô / Gonguê
  hihat: boolean;     // Ganzá / Shaker
  chordAccent: boolean;
}

export interface BrazilianGroovePreset {
  id: BrazilianGrooveId;
  name: string;
  reference: string;
  meterLabel: string;
  bpm: number;
  totalSteps: number; // 16 for 4/4(2/4), 12 for 6/8 vs 3/4
  description: string;
  cells: GrooveCell[];
}

export const BRAZILIAN_GROOVES: BrazilianGroovePreset[] = [
  {
    id: "baiao",
    name: "Baião Nordestino (3+3+2)",
    reference: "Luiz Gonzaga / Hermeto Pascoal",
    meterLabel: "2/4 · 16 semicorcheas",
    bpm: 108,
    totalSteps: 16,
    description:
      "Pulso clásico de zabumba (bacalhau + bumbo) con síncopa 3+3+2 y triángulo brillante.",
    cells: Array.from({ length: 16 }, (_, s) => ({
      step: s,
      kick: s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14,
      rim: s === 4 || s === 12,
      cowbell: s === 0 || s === 3 || s === 6 || s === 8 || s === 14,
      hihat: s % 2 === 0 || s % 4 === 2,
      chordAccent: s === 0 || s === 6 || s === 12,
    })),
  },
  {
    id: "polymeter_6_8_3_4",
    name: "Polimetría 6/8 vs 3/4 (Hemiola)",
    reference: "Egberto Gismonti · Violão & Piano",
    meterLabel: "12 subdivisiones (6/8 sobre 3/4)",
    bpm: 116,
    totalSteps: 12,
    description:
      "El bombo marca dos pulsos compuestos de 6/8 (pasos 1 y 7) mientras el aro/agogô marca tres negras de 3/4 (pasos 1, 5 y 9).",
    cells: Array.from({ length: 12 }, (_, s) => ({
      step: s,
      kick: s === 0 || s === 6,               // 6/8 binary compound feel
      rim: s === 0 || s === 4 || s === 8,     // 3/4 triple feel
      cowbell: s === 3 || s === 9 || s === 10,
      hihat: s % 2 === 0,
      chordAccent: s === 0 || s === 4 || s === 6 || s === 8,
    })),
  },
  {
    id: "maracatu",
    name: "Maracatu Nação (Baque Virado)",
    reference: "Percusión Pernambucana / Naná Vasconcelos",
    meterLabel: "4/4 · 16 semicorcheas",
    bpm: 102,
    totalSteps: 16,
    description:
      "Alfaia pesada combinada con campana gonguê sincopada de herencia afro-brasileña.",
    cells: Array.from({ length: 16 }, (_, s) => ({
      step: s,
      kick: s === 0 || s === 4 || s === 7 || s === 10 || s === 12,
      rim: s === 2 || s === 6 || s === 8 || s === 14,
      cowbell: s === 0 || s === 2 || s === 5 || s === 8 || s === 10 || s === 13,
      hihat: s % 2 === 1,
      chordAccent: s === 0 || s === 7 || s === 10,
    })),
  },
  {
    id: "frevo",
    name: "Frevo de Rua (Alta Energía)",
    reference: "Recife / Egberto Gismonti",
    meterLabel: "2/4 · 16 semicorcheas",
    bpm: 136,
    totalSteps: 16,
    description:
      "Aceleración pernambucana con anticipaciones en la última semicorchea y caja nerviosa.",
    cells: Array.from({ length: 16 }, (_, s) => ({
      step: s,
      kick: s === 0 || s === 4 || s === 8 || s === 12,
      rim: s === 2 || s === 3 || s === 6 || s === 10 || s === 11 || s === 14,
      cowbell: s === 0 || s === 3 || s === 6 || s === 9 || s === 12 || s === 15,
      hihat: true,
      chordAccent: s === 0 || s === 3 || s === 8 || s === 11,
    })),
  },
];

export function playBrazilianGrooveTick(
  groove: BrazilianGroovePreset,
  stepIndex: number
): GrooveCell {
  const cell = groove.cells[stepIndex % groove.totalSteps];
  if (cell.kick) playPercKick(cell.step === 0, 0.34);
  if (cell.rim) playPercRim(cell.step === 4 || cell.step === 8, 0.2);
  if (cell.cowbell) {
    if (groove.id === "polymeter_6_8_3_4") {
      playPercClave(false, 0.2);
    } else {
      playPercCowbell(cell.step === 0, 0.14);
    }
  }
  if (cell.hihat) playHiHat(0, 0.06, false);
  return cell;
}
