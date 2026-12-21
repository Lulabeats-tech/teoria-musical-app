export type ReharmCategory =
  | "sustitución"
  | "dominante"
  | "intercambio_modal"
  | "cromatismo"
  | "estructura";

export interface ReharmBar {
  symbol: string;
  beats: number;
  tag?: string;
  changed?: boolean;
}

export interface ReharmRule {
  id: string;
  name: string;
  category: ReharmCategory;
  summary: string;
  whenToUse: string;
  originalBars: ReharmBar[];
  reharmBars: ReharmBar[];
}

export const REHARM_RULES: ReharmRule[] = [
  {
    id: "tritone_sub",
    name: "Sustitución Tritonal (subV7)",
    category: "sustitución",
    summary: "Reemplaza el dominante V7 por el dominante ubicado a un tritono de distancia (♭II7).",
    whenToUse: "En cualquier cadencia II–V–I para crear un bajo cromático descendente (Re → Re♭ → Do).",
    originalBars: [
      { symbol: "Dm9", beats: 4, tag: "ii7" },
      { symbol: "G13", beats: 4, tag: "V7" },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" }
    ],
    reharmBars: [
      { symbol: "Dm9", beats: 4, tag: "ii7" },
      { symbol: "Db7#11", beats: 4, tag: "subV7", changed: true },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" },
      { symbol: "A7alt", beats: 4, tag: "V/ii", changed: true }
    ]
  },
  {
    id: "secondary_dom",
    name: "Dominantes Secundarios (V/ii · V/vi)",
    category: "dominante",
    summary: "Antepone el dominante propio de un acorde diatónico destino para aumentar la tracción armónica.",
    whenToUse: "Cuando una sección permanece demasiado tiempo en un acorde estático de tónica.",
    originalBars: [
      { symbol: "Cmaj7", beats: 4, tag: "Imaj7" },
      { symbol: "Dm7", beats: 4, tag: "ii7" },
      { symbol: "G7", beats: 4, tag: "V7" },
      { symbol: "Cmaj7", beats: 4, tag: "Imaj7" }
    ],
    reharmBars: [
      { symbol: "Cmaj7", beats: 2, tag: "Imaj7" },
      { symbol: "A7b9", beats: 2, tag: "V7/ii", changed: true },
      { symbol: "Dm9", beats: 4, tag: "ii7" },
      { symbol: "G13b9", beats: 4, tag: "V7", changed: true },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" }
    ]
  },
  {
    id: "dim_passing",
    name: "Acordes de Paso Disminuidos (♯I°7 · ♯II°7)",
    category: "cromatismo",
    summary: "Conecta dos acordes diatónicos adyacentes mediante disminuidos ascendentes por semitono.",
    whenToUse: "Clásico en baladas, gospel, bossa nova y jazz swing tradicional.",
    originalBars: [
      { symbol: "Cmaj7", beats: 4, tag: "I" },
      { symbol: "Dm7", beats: 4, tag: "ii" },
      { symbol: "Em7", beats: 4, tag: "iii" },
      { symbol: "G7", beats: 4, tag: "V" }
    ],
    reharmBars: [
      { symbol: "Cmaj7", beats: 2, tag: "I" },
      { symbol: "C#dim7", beats: 2, tag: "♯I°7", changed: true },
      { symbol: "Dm7", beats: 2, tag: "ii" },
      { symbol: "D#dim7", beats: 2, tag: "♯II°7", changed: true },
      { symbol: "Em7", beats: 4, tag: "iii" },
      { symbol: "G13", beats: 4, tag: "V7" }
    ]
  },
  {
    id: "backdoor_ii_v",
    name: "Intercambio Modal Backdoor (iv7 – ♭VII7)",
    category: "intercambio_modal",
    summary: "Resuelve a I mayor desde los acordes prestados del modo menor paralelo (iv7 → ♭VII7 → I).",
    whenToUse: "Para reemplazar un V7 convencional por una cadencia suave, cinematográfica y moderna.",
    originalBars: [
      { symbol: "Dm7", beats: 4, tag: "ii7" },
      { symbol: "G7", beats: 4, tag: "V7" },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" }
    ],
    reharmBars: [
      { symbol: "Fm9", beats: 4, tag: "iv7", changed: true },
      { symbol: "Bb13", beats: 4, tag: "♭VII7", changed: true },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" }
    ]
  },
  {
    id: "backcycling_ii_v",
    name: "Cadena de II–V Relativos (Backcycling)",
    category: "estructura",
    summary: "Expande una llegada larga a la tónica insertando un II–V que apunta al ii7 (iii–VI).",
    whenToUse: "Turnarounds, finales de sección A y puentes de estándares de jazz.",
    originalBars: [
      { symbol: "Cmaj7", beats: 4, tag: "Imaj7" },
      { symbol: "Cmaj7", beats: 4, tag: "Imaj7" },
      { symbol: "Dm7", beats: 4, tag: "ii7" },
      { symbol: "G7", beats: 4, tag: "V7" }
    ],
    reharmBars: [
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" },
      { symbol: "Em7", beats: 2, tag: "iii7", changed: true },
      { symbol: "A7alt", beats: 2, tag: "VI7", changed: true },
      { symbol: "Dm9", beats: 4, tag: "ii7" },
      { symbol: "Db7#11", beats: 4, tag: "subV7", changed: true }
    ]
  },
  {
    id: "diatonic_third_sub",
    name: "Sustitución por Tercera (iii / vi por I)",
    category: "sustitución",
    summary: "Intercambia la tónica Imaj7 por su relativo iii7 o vi7, compartiendo 3 de las 4 notas.",
    whenToUse: "Cuando quieres evitar la sensación de reposo definitivo a mitad de frase.",
    originalBars: [
      { symbol: "Cmaj7", beats: 4, tag: "Imaj7" },
      { symbol: "Cmaj7", beats: 4, tag: "Imaj7" },
      { symbol: "Fmaj7", beats: 4, tag: "IVmaj7" },
      { symbol: "G7", beats: 4, tag: "V7" }
    ],
    reharmBars: [
      { symbol: "Em7", beats: 4, tag: "iii7 (sub I)", changed: true },
      { symbol: "Am9", beats: 4, tag: "vi7 (sub I)", changed: true },
      { symbol: "Fmaj7", beats: 4, tag: "IVmaj7" },
      { symbol: "G13", beats: 4, tag: "V7" }
    ]
  },
  {
    id: "dom_sus_delay",
    name: "Dominante Suspendido (V7sus4 → V7♭9)",
    category: "dominante",
    summary: "Retarda la resolución de la 3ª del dominante mediante una 4ª suspendida (estilo Herbie Hancock).",
    whenToUse: "Baladas modernas, neo-soul y cadencias II–V con aire abierto.",
    originalBars: [
      { symbol: "Dm7", beats: 4, tag: "ii7" },
      { symbol: "G7", beats: 4, tag: "V7" },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" }
    ],
    reharmBars: [
      { symbol: "Dm9", beats: 4, tag: "ii7" },
      { symbol: "G7sus4", beats: 2, tag: "V7sus4", changed: true },
      { symbol: "G13b9", beats: 2, tag: "V7♭9", changed: true },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" },
      { symbol: "Cmaj9", beats: 4, tag: "Imaj7" }
    ]
  },
  {
    id: "coltrane_thirds",
    name: "Ciclo de Terceras Mayores (Coltrane Lite)",
    category: "estructura",
    summary: "Divide el espacio de I–V–I con pivotes tonales equidistantes (C → Ab → E → C).",
    whenToUse: "Arreglos modernos y rearmonización de intros/codas de estándares.",
    originalBars: [
      { symbol: "Cmaj7", beats: 4, tag: "I" },
      { symbol: "Cmaj7", beats: 4, tag: "I" },
      { symbol: "G7", beats: 4, tag: "V" },
      { symbol: "Cmaj7", beats: 4, tag: "I" }
    ],
    reharmBars: [
      { symbol: "Cmaj7", beats: 2, tag: "I" },
      { symbol: "Eb7", beats: 2, tag: "V/bVI", changed: true },
      { symbol: "Abmaj7", beats: 2, tag: "bVI", changed: true },
      { symbol: "B7", beats: 2, tag: "V/III", changed: true },
      { symbol: "Emaj7", beats: 2, tag: "III", changed: true },
      { symbol: "G7alt", beats: 2, tag: "V7", changed: true },
      { symbol: "Cmaj9", beats: 4, tag: "I" }
    ]
  }
];
