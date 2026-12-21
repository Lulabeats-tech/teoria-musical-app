import { NOTE_NAMES_ES_SHARP } from "./htmlArchive";
import type { ProgressionPreset, ProgressionChord } from "../lib/audio";

export type ReharmonizationLayerId =
  | "original"
  | "levine"
  | "barry_harris"
  | "voice_leading";

export interface StandardChord {
  measure: number;
  degree: string;
  suffix: string;
  chordName: string;
  rootOffset: number; // Semitones relative to standard's tonic (0..11)
  durationBeats: number;
  voicing: number[]; // Relative to key root MIDI (for polyphonic rendering)
  bassOffset?: number; // Inversion bass note offset if slash chord
  scaleSuggestion: string;
  harmonicAnalysis: string;
  authorNote?: string;
}

export interface ReharmonizationLayer {
  id: ReharmonizationLayerId;
  name: string;
  author: string;
  authorRole: "Mark Levine" | "Barry Harris" | "Ted Greene" | "Real Book" | "Jerry Bergonzi";
  tagline: string;
  description: string;
  keyPedagogy: string;
  chords: StandardChord[];
  instrumentTips: {
    piano: string;
    guitar: string;
    bass: string;
    melodic: string;
  };
}

export interface StandardSong {
  id: string;
  title: string;
  composer: string;
  year: number;
  style: "Swing" | "Bossa Nova" | "Bebop" | "Ballad" | "Blues";
  defaultKeyRoot: number; // 0 = C, 2 = D, 3 = Eb, 5 = F, 7 = G, 10 = Bb, etc.
  defaultKeyName: string;
  defaultBpm: number;
  timeSignature: "4/4" | "3/4";
  form: string;
  historicalContext: string;
  analysisOverview: string;
  layers: Record<ReharmonizationLayerId, ReharmonizationLayer>;
}

// Helper to calculate transposed chord name
export function getTransposedChordName(
  rootOffset: number,
  keyRootPc: number,
  suffix: string,
  bassOffset?: number
): string {
  const chordRootPc = ((keyRootPc + rootOffset) % 12 + 12) % 12;
  const rootName = NOTE_NAMES_ES_SHARP[chordRootPc];
  if (bassOffset !== undefined) {
    const bassPc = ((keyRootPc + bassOffset) % 12 + 12) % 12;
    return `${rootName}${suffix}/${NOTE_NAMES_ES_SHARP[bassPc]}`;
  }
  return `${rootName}${suffix}`;
}

// 10 FUNDAMENTAL STANDARDS CORPUS
export const STANDARDS_CORPUS: StandardSong[] = [
  // 1. AUTUMN LEAVES
  {
    id: "autumn_leaves",
    title: "Autumn Leaves (Les Feuilles Mortes)",
    composer: "Joseph Kosma / Johnny Mercer",
    year: 1945,
    style: "Swing",
    defaultKeyRoot: 7, // Sol menor / Sib mayor
    defaultKeyName: "Sol menor (Sib Mayor)",
    defaultBpm: 120,
    timeSignature: "4/4",
    form: "AABC (32 compases)",
    historicalContext: "La piedra angular pedagógica del jazz moderno. Conecta la cadencia mayor (ii–V–I–IV) con la cadencia menor relativa (iiø–V7–i) por ciclo de cuartas perfecto.",
    analysisOverview: "Los primeros 4 compases resuelven en la tonalidad relativa mayor (Bbmaj7) y los siguientes 4 resuelven en la tónica menor (Gm7).",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Kosma / Real Book Standard",
        authorRole: "Real Book",
        tagline: "Cadencia canónica ii–V–I mayor seguida de iiø–V–i menor",
        description: "El ciclo diatónico de cuartas más puro del cancionero jazzístico, sin alteraciones cromáticas.",
        keyPedagogy: "Observa cómo la séptima de cada acorde resuelve descendiendo medio tono hacia la tercera del siguiente acorde a lo largo de toda la forma.",
        chords: [
          { measure: 1, degree: "ii7", suffix: "m7", chordName: "Cm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 5, 8, 12, 15], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "ii del relativo mayor (Bb)" },
          { measure: 2, degree: "V7", suffix: "7", chordName: "F7", rootOffset: 10, durationBeats: 4, voicing: [-2, 5, 9, 10, 15], scaleSuggestion: "Mixolidio de Fa", harmonicAnalysis: "V7 del relativo mayor" },
          { measure: 3, degree: "IΔ7", suffix: "maj7", chordName: "Bbmaj7", rootOffset: 3, durationBeats: 4, voicing: [-9, 5, 7, 10, 14], scaleSuggestion: "Jónico / Lidio de Sib", harmonicAnalysis: "Resolución I mayor relativa" },
          { measure: 4, degree: "IVΔ7", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 8, durationBeats: 4, voicing: [-4, 7, 10, 12, 15], scaleSuggestion: "Lidio de Mib", harmonicAnalysis: "IV mayor (acorde pivote hacia el área menor)" },
          { measure: 5, degree: "iiø", suffix: "m7b5", chordName: "Am7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 5, 8, 11, 14], scaleSuggestion: "Lócrio de La (o Lócrio ♮2)", harmonicAnalysis: "iiø de la tónica principal (Sol menor)" },
          { measure: 6, degree: "V7(b9)", suffix: "7(b9)", chordName: "D7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 6, 9, 12, 15], scaleSuggestion: "Alterada de Re (Superlócria)", harmonicAnalysis: "V dominante hacia Sol menor" },
          { measure: 7, degree: "im7", suffix: "m7", chordName: "Gm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 5, 7, 10, 14], scaleSuggestion: "Eólico / Dórico de Sol", harmonicAnalysis: "Tónica menor principal" },
          { measure: 8, degree: "im7", suffix: "m6", chordName: "Gm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 14], scaleSuggestion: "Melódica menor de Sol", harmonicAnalysis: "Reposo tónico con color melódico" }
        ],
        instrumentTips: {
          piano: "Voicings Tipo A (3–5–7–9) en compás 1 conectando a Tipo B (7–9–3–5) en compás 2 con movimiento mínimo en la mano izquierda.",
          guitar: "Drop 2 en juego de cuerdas 4-3-2-1. Mantén la melodía en 1ª cuerda mientras los acordes guían por semitono.",
          bass: "Tónica en tiempo 1, 5ª en tiempo 2, notas de paso diatónicas en 3 y aproximación cromática en 4.",
          melodic: "Conecta la 3ª de Cm7 (Eb) a la 7ª de F7 (Eb), y la 3ª de F7 (A) a la 7ª de Bbmaj7 (A) sin saltos."
        }
      },
      levine: {
        id: "levine",
        name: "Sustitución de Tritono & Dominantes Secundarios",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "SubV7(♯11), dominantes alterados y escalas Lidia Dominante",
        description: "Reemplazo de los dominantes primarios por sus sustitutos de tritono a distancia de 3 tonos, generando un bajo cromático descendente continuo.",
        keyPedagogy: "Al sustituir F7 por B7(♯11) y D7 por Ab7(♯11), el bajo baja por semitonos: C → B → Bb → A → Ab → G.",
        chords: [
          { measure: 1, degree: "ii7", suffix: "m7", chordName: "Cm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 5, 8, 12, 15], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "ii original" },
          { measure: 2, degree: "SubV7(#11)", suffix: "7(#11)", chordName: "B7(#11)", rootOffset: 4, durationBeats: 4, voicing: [-8, 6, 9, 11, 15], scaleSuggestion: "Lidia Dominante de Si", harmonicAnalysis: "Sustituto de tritono de F7 hacia Bb", authorNote: "Usa 9ª y #11 para maximizar la resonancia acústica." },
          { measure: 3, degree: "IΔ7", suffix: "maj7(#11)", chordName: "Bbmaj7(#11)", rootOffset: 3, durationBeats: 4, voicing: [-9, 5, 7, 10, 14], scaleSuggestion: "Lidia de Sib", harmonicAnalysis: "Resolución con color brillante de #11" },
          { measure: 4, degree: "IVΔ7", suffix: "7(#11)", chordName: "Eb7(#11)", rootOffset: 8, durationBeats: 4, voicing: [-4, 7, 10, 13, 15], scaleSuggestion: "Lidia Dominante de Mib", harmonicAnalysis: "Eb convertido en dominante secundario hacia Am7b5" },
          { measure: 5, degree: "iiø", suffix: "m7b5", chordName: "Am7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 5, 8, 11, 14], scaleSuggestion: "Lócrio ♮2 de La (6º modo menor melódica)", harmonicAnalysis: "ii menor con tensión ♮9 hermosa" },
          { measure: 6, degree: "SubV7alt", suffix: "7alt", chordName: "Ab7alt", rootOffset: 1, durationBeats: 4, voicing: [-11, 4, 8, 10, 14], scaleSuggestion: "Lidia Dominante / Alterada de Lab", harmonicAnalysis: "Sustituto de tritono de D7 hacia Gm", authorNote: "El bajo resuelve Ab → G por semitono descendente." },
          { measure: 7, degree: "imΔ7", suffix: "m(maj7)", chordName: "Gm(maj7)", rootOffset: 0, durationBeats: 4, voicing: [-12, 6, 7, 10, 14], scaleSuggestion: "Melódica menor de Sol", harmonicAnalysis: "Tónica de menor melódica (7ª mayor dramática)" },
          { measure: 8, degree: "SubV/ii", suffix: "7(#11)", chordName: "Db7(#11)", rootOffset: 6, durationBeats: 4, voicing: [-6, 5, 7, 11, 15], scaleSuggestion: "Lidia Dominante de Reb", harmonicAnalysis: "Turnaround sustituto para reiniciar en Cm7" }
        ],
        instrumentTips: {
          piano: "Mano derecha: Tríadas de estructuras superiores (Upper Structures). Sobre B7, toca tríada de C# (U.S. II).",
          guitar: "Drop 3 con tónica en 5ª cuerda y tritono en cuerdas intermedias para que el movimiento cromático sea evidente.",
          bass: "Destaca el descenso cromático en redondas: C(m1) → B(m2) → Bb(m3) → A(m5) → Ab(m6) → G(m7).",
          melodic: "Acentúa la #11 en los tiempos fuertes sobre los acordes SubV7 para contrastar con la melodía clásica."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Movimiento Cromático & Acordes Disminuidos de Paso",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Escala 6ª Disminuida, acordes de paso y resolución 'Borrowing'",
        description: "Alternancia de acordes de sexta con acordes disminuidos simétricos para mantener el movimiento armónico constante en cada tiempo.",
        keyPedagogy: "El sistema Barry Harris no ve al acorde como estático: cada Gm6 o Bb6 se expande intercalando un disminuido de paso (F#°7 o A°7) que contiene las notas guía de tensión.",
        chords: [
          { measure: 1, degree: "ii7 - ii°", suffix: "m7 - °7", chordName: "Cm7 - C#°7", rootOffset: 5, durationBeats: 4, voicing: [-7, 5, 8, 12, 16], scaleSuggestion: "Barry Harris 6ª disminuida", harmonicAnalysis: "Cm7 alternado con su disminuido auxiliar C#°7", authorNote: "El disminuido introduce tensión que resuelve en tiempo débil." },
          { measure: 2, degree: "V7 - V°", suffix: "7 - °7", chordName: "F7 - F#°7", rootOffset: 10, durationBeats: 4, voicing: [-2, 6, 9, 12, 15], scaleSuggestion: "Escala dominante bebop de Fa", harmonicAnalysis: "F7 con aproximación disminuida hacia Bb" },
          { measure: 3, degree: "I6 - I°", suffix: "6 - °7", chordName: "Bb6 - B°7", rootOffset: 3, durationBeats: 4, voicing: [-9, 5, 7, 10, 14], scaleSuggestion: "Barry Harris Mayor 6ª disminuida de Sib", harmonicAnalysis: "Bb6 expandido con B disminuido de paso" },
          { measure: 4, degree: "IV6 - IV°", suffix: "6 - °7", chordName: "Eb6 - E°7", rootOffset: 8, durationBeats: 4, voicing: [-4, 7, 10, 12, 15], scaleSuggestion: "Barry Harris Mayor 6ª disminuida de Mib", harmonicAnalysis: "Eb6 conectado a E°7 que resuelve hacia Am7b5" },
          { measure: 5, degree: "iiø (Cm6/A)", suffix: "m7b5", chordName: "Am7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 5, 8, 11, 14], scaleSuggestion: "Menor 6ª disminuida de Do sobre bajo La", harmonicAnalysis: "Am7b5 pensado como Cm6 con bajo en La (Barry rule)", authorNote: "Todo m7b5 es un m6 construido sobre su tercera menor." },
          { measure: 6, degree: "V7b9 (F#°7/D)", suffix: "7(b9)", chordName: "D7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 6, 9, 12, 15], scaleSuggestion: "Disminuida tono-semitono de Fa#", harmonicAnalysis: "D7b9 construido puramente como F# disminuido completo" },
          { measure: 7, degree: "im6 - i°", suffix: "m6 - °7", chordName: "Gm6 - F#°7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 14], scaleSuggestion: "Barry Harris Menor 6ª disminuida de Sol", harmonicAnalysis: "Alternancia canónica Gm6 y F#°7" },
          { measure: 8, degree: "im6", suffix: "m6", chordName: "Gm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 14], scaleSuggestion: "Menor melódica de Sol", harmonicAnalysis: "Resolución tónica definitiva" }
        ],
        instrumentTips: {
          piano: "Toca Gm6 en tiempo 1, F#°7 en tiempo 2, Gm6 invertido en tiempo 3 y F#°7 invertido en tiempo 4 (Drop 2 Barry Harris).",
          guitar: "Mueve los 4 bloques del acorde disminuido por intervalos de 3 semitonos (trastes 2 → 5 → 8 → 11).",
          bass: "Enfatiza el bajo cromático de los disminuidos de paso: C → C# → D, o G → F# → G.",
          melodic: "Usa la regla de notas añadidas de Barry Harris: añade la 7ª mayor como nota de paso entre tónica y 7ª menor en arpegios descendentes."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets",
        author: "Ted Greene / Bill Evans",
        authorRole: "Ted Greene",
        tagline: "Drops 2 y 3, sets de cuerdas 4-3-2-1 y voicings Rootless Tipo A-B",
        description: "Optimización absoluta del movimiento horizontal de voces: ninguna voz interna se mueve más de un tono entre acordes adyacentes.",
        keyPedagogy: "El secreto del sonido profesional radica en eliminar la tónica de las voces agudas para dejar lugar a extensiones 9, 11 y 13 con contrapunto suave.",
        chords: [
          { measure: 1, degree: "ii7 (Drop 2)", suffix: "m7(9)", chordName: "Cm9", rootOffset: 5, durationBeats: 4, voicing: [-7, 8, 12, 14, 15], scaleSuggestion: "Dórico", harmonicAnalysis: "Drop 2 con 9ª en la melodía superior (D)", authorNote: "Voz superior en D (9ª)." },
          { measure: 2, degree: "V7 (Drop 2)", suffix: "13", chordName: "F13", rootOffset: 10, durationBeats: 4, voicing: [-2, 7, 9, 10, 14], scaleSuggestion: "Mixolidio", harmonicAnalysis: "La 9ª de Cm (D) se mantiene como 13ª de F7", authorNote: "Nota pivote común: el Re no se mueve." },
          { measure: 3, degree: "IΔ7 (Drop 2)", suffix: "maj9", chordName: "Bbmaj9", rootOffset: 3, durationBeats: 4, voicing: [-9, 7, 10, 12, 14], scaleSuggestion: "Jónico", harmonicAnalysis: "La 13ª de F7 (D) resuelve descendiendo por semitono a C (9ª de Bb)" },
          { measure: 4, degree: "IVΔ7 (Drop 2)", suffix: "maj7(#11)", chordName: "Ebmaj7(#11)", rootOffset: 8, durationBeats: 4, voicing: [-4, 7, 10, 14, 15], scaleSuggestion: "Lidio", harmonicAnalysis: "La #11 (A) prepara la tónica del siguiente acorde Am7b5" },
          { measure: 5, degree: "iiø (Drop 2)", suffix: "m7b5", chordName: "Am7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 8, 11, 14, 15], scaleSuggestion: "Lócrio ♮2", harmonicAnalysis: "Drop 2 cerrado en set medio (cuerdas 5-4-3-2)" },
          { measure: 6, degree: "V7 (Drop 2)", suffix: "7(b9,b13)", chordName: "D7(b9,b13)", rootOffset: 7, durationBeats: 4, voicing: [-5, 6, 8, 12, 15], scaleSuggestion: "Alterada", harmonicAnalysis: "Tensiones simultáneas b9 y b13 con resolución directa a 5ª y tónica de Gm" },
          { measure: 7, degree: "im7 (Drop 2)", suffix: "m9", chordName: "Gm9", rootOffset: 0, durationBeats: 4, voicing: [-12, 7, 10, 14, 15], scaleSuggestion: "Dórico / Eólico", harmonicAnalysis: "Resolución de reposo con 9ª brillante" },
          { measure: 8, degree: "im6 (Drop 2)", suffix: "m6/9", chordName: "Gm6/9", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 9, 14], scaleSuggestion: "Melódica menor", harmonicAnalysis: "Cadencia final estática y transparente" }
        ],
        instrumentTips: {
          piano: "Bill Evans Rootless: Mano izquierda toca 3-5-7-9 en compás 1 y 7-9-3-13 en compás 2 sin mover la mano del centro del teclado.",
          guitar: "Ted Greene: Set de cuerdas 4-3-2-1. Observa cómo las notas de la 2ª cuerda bajan cromáticamente traste a traste.",
          bass: "Ron Carter Walking: Construye la línea pensando en notas pedales y aproximaciones por doble cromatismo.",
          melodic: "Jerry Bergonzi: Toca la celda 1-2-3-5 sobre Cm7 y su inversión 5-3-2-1 sobre F7 para una conducción melódica lineal."
        }
      }
    }
  },

  // 2. ALL THE THINGS YOU ARE
  {
    id: "all_the_things_you_are",
    title: "All The Things You Are",
    composer: "Jerome Kern",
    year: 1939,
    style: "Swing",
    defaultKeyRoot: 8, // Lab mayor
    defaultKeyName: "Lab Mayor (Modulaciones a Do, Sol y Mi)",
    defaultBpm: 130,
    timeSignature: "4/4",
    form: "ABCD (36 compases)",
    historicalContext: "La obra maestra de la modulación cromática por terceras. Viaja desde Lab mayor hacia Do mayor, Sol mayor y Mi mayor antes de regresar a la tónica original.",
    analysisOverview: "Comienza en el vi menor (Fm7) y recorre una cadena de ii-V-I que modula a la tonalidad de Do mayor en el compás 8.",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Jerome Kern / Real Book Standard",
        authorRole: "Real Book",
        tagline: "Cadena de modulaciones diatónicas por terceras mayores",
        description: "La estructura original tal como fue concebida para Very Warm for May.",
        keyPedagogy: "Fíjate cómo el Dbmaj7 del compás 5 se convierte en pivote al pasar al Dm7 del compás 6 (movimiento por semitono que prepara la modulación a Do).",
        chords: [
          { measure: 1, degree: "vi7", suffix: "m7", chordName: "Fm7", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 5, 8, 12], scaleSuggestion: "Eólico de Fa", harmonicAnalysis: "vi de Lab mayor" },
          { measure: 2, degree: "ii7", suffix: "m7", chordName: "Bbm7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 13], scaleSuggestion: "Dórico de Sib", harmonicAnalysis: "ii de Lab mayor" },
          { measure: 3, degree: "V7", suffix: "7", chordName: "Eb7", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 3, 7, 10], scaleSuggestion: "Mixolidio de Mib", harmonicAnalysis: "V7 de Lab mayor" },
          { measure: 4, degree: "IΔ7", suffix: "maj7", chordName: "Abmaj7", rootOffset: 11, durationBeats: 4, voicing: [-1, 3, 7, 8, 12], scaleSuggestion: "Jónico de Lab", harmonicAnalysis: "I de Lab mayor" },
          { measure: 5, degree: "IVΔ7", suffix: "maj7", chordName: "Dbmaj7", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 5, 8], scaleSuggestion: "Lidio de Reb", harmonicAnalysis: "IV de Lab mayor (acorde bisagra)" },
          { measure: 6, degree: "ii7/III", suffix: "m7", chordName: "Dm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 9, 12], scaleSuggestion: "Dórico de Re", harmonicAnalysis: "ii hacia Do mayor (nueva tonalidad)" },
          { measure: 7, degree: "V7/III", suffix: "7", chordName: "G7", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 7, 11], scaleSuggestion: "Mixolidio / Alterado de Sol", harmonicAnalysis: "V7 hacia Do mayor" },
          { measure: 8, degree: "IΔ7/III", suffix: "maj7", chordName: "Cmaj7", rootOffset: 3, durationBeats: 4, voicing: [-9, 0, 4, 7, 11], scaleSuggestion: "Jónico de Do", harmonicAnalysis: "Resolución modulante en Do mayor" }
        ],
        instrumentTips: {
          piano: "Enfatiza la conducción de la melodía interna: C (Fm7) → Db (Bbm7) → Eb (Eb7) → C (Abmaj7).",
          guitar: "Usa voicings de 4 notas en cuerdas 6-4-3-2 para darle peso orquestal a cada cambio de centro tonal.",
          bass: "Marca con claridad la nueva tónica Do en compás 8 para que los oyentes sientan la modulación.",
          melodic: "Presta especial atención al cambio de la nota Ab a A natural entre Dbmaj7 y Dm7."
        }
      },
      levine: {
        id: "levine",
        name: "Sustitutos de Tritono & Dominantes Alterados",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "A7alt sustituto hacia Ab, y Db7 hacia Cmaj7",
        description: "Inserción de dominantes sustitutos en las modulaciones clave para suavizar la llegada a Do.",
        keyPedagogy: "El paso de Dbmaj7 a Dm7 se enriquece con un dominante cromático secundario que conduce las voces con máxima tensión.",
        chords: [
          { measure: 1, degree: "vi7", suffix: "m9", chordName: "Fm9", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 5, 7, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "Fm9 con novena melancólica" },
          { measure: 2, degree: "ii7", suffix: "m11", chordName: "Bbm11", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 3, 8, 10], scaleSuggestion: "Dórico de Sib", harmonicAnalysis: "Voicing cuartal abierto" },
          { measure: 3, degree: "SubV7(#11)", suffix: "7(#11)", chordName: "A7(#11)", rootOffset: 0, durationBeats: 4, voicing: [-12, 1, 4, 7, 10], scaleSuggestion: "Lidia Dominante de La", harmonicAnalysis: "Sustituto de tritono de Eb7 hacia Abmaj7" },
          { measure: 4, degree: "IΔ7(#11)", suffix: "maj7(#11)", chordName: "Abmaj7(#11)", rootOffset: 11, durationBeats: 4, voicing: [-1, 2, 7, 8, 12], scaleSuggestion: "Lidia de Lab", harmonicAnalysis: "Resolución con tensión #11" },
          { measure: 5, degree: "IVΔ7", suffix: "maj9", chordName: "Dbmaj9", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 5, 8], scaleSuggestion: "Lidia de Reb", harmonicAnalysis: "IV con extensiones" },
          { measure: 6, degree: "ii7", suffix: "m9", chordName: "Dm9", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 9, 12], scaleSuggestion: "Dórico de Re", harmonicAnalysis: "ii en Do" },
          { measure: 7, degree: "SubV7alt", suffix: "7alt", chordName: "Db7alt", rootOffset: 4, durationBeats: 4, voicing: [-8, 1, 5, 7, 11], scaleSuggestion: "Alterada de Reb", harmonicAnalysis: "Sustituto de tritono de G7 hacia C" },
          { measure: 8, degree: "IΔ7", suffix: "maj7(#11)", chordName: "Cmaj7(#11)", rootOffset: 3, durationBeats: 4, voicing: [-9, 2, 4, 7, 11], scaleSuggestion: "Lidia de Do", harmonicAnalysis: "Resolución luminosa en Do" }
        ],
        instrumentTips: {
          piano: "Usa voicings de dos manos tipo Bill Evans: mano izq 7 y 3, mano der tensiones 9, #11 y 13.",
          guitar: "En compás 7 (Db7alt), toca el Drop 2 con raíz en 5ª cuerda y traste 4, aprovechando la b9 en 1ª cuerda.",
          bass: "Camina con el bajo cromático A → Ab y Db → C.",
          melodic: "Jerry Bergonzi: Utiliza la escala lidia dominante (1 2 3 #4 5 6 b7) sobre A7 y Db7."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris 6ª Disminuida & Acordes Intercalados",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Tratamiento de Fm como Ab6/F y movimiento de disminuidos",
        description: "Barry Harris enseña que Fm7 es la primera inversión de Ab6. Al entenderlo así, se aplica la escala Ab6 disminuida.",
        keyPedagogy: "Toda la sección de apertura se convierte en una conversación entre el acorde de sexta y su disminuido simétrico hermano.",
        chords: [
          { measure: 1, degree: "iim6/vi", suffix: "m6", chordName: "Fm6", rootOffset: 8, durationBeats: 4, voicing: [-4, 2, 5, 8, 12], scaleSuggestion: "Barry Harris Menor 6ª disminuida", harmonicAnalysis: "Fm6 con 6ª mayor (D) en lugar de Fm7" },
          { measure: 2, degree: "ii6 - ii°", suffix: "m6 - °7", chordName: "Bbm6 - A°7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 4, 7, 10], scaleSuggestion: "Menor 6ª disminuida de Sib", harmonicAnalysis: "Bbm6 alternado con disminuido cromático" },
          { measure: 3, degree: "V7b9", suffix: "7(b9)", chordName: "Eb7(b9)", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 4, 7, 10], scaleSuggestion: "Disminuida de Sol", harmonicAnalysis: "Eb7 visto como G°7 sobre bajo Eb" },
          { measure: 4, degree: "I6 - I°", suffix: "6 - °7", chordName: "Ab6 - G°7", rootOffset: 11, durationBeats: 4, voicing: [-1, 0, 3, 5, 8], scaleSuggestion: "Mayor 6ª disminuida de Lab", harmonicAnalysis: "Ab6 y G°7 bailando entre sí" },
          { measure: 5, degree: "IV6", suffix: "6", chordName: "Db6", rootOffset: 4, durationBeats: 4, voicing: [-8, -1, 3, 5, 8], scaleSuggestion: "Mayor 6ª disminuida de Reb", harmonicAnalysis: "Db6 estable con sexta mayor (Bb)" },
          { measure: 6, degree: "ii6/III", suffix: "m6", chordName: "Dm6", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 9, 11], scaleSuggestion: "Menor 6ª disminuida de Re", harmonicAnalysis: "Dm6 en lugar de Dm7" },
          { measure: 7, degree: "V7b9 (B°7)", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 8, 11], scaleSuggestion: "B°7 simétrico", harmonicAnalysis: "G7(b9) construido como B disminuido" },
          { measure: 8, degree: "I6/III", suffix: "6", chordName: "C6", rootOffset: 3, durationBeats: 4, voicing: [-9, 0, 4, 7, 9], scaleSuggestion: "Mayor 6ª disminuida de Do", harmonicAnalysis: "Resolución en C6 (sonido puro bebop)" }
        ],
        instrumentTips: {
          piano: "Usa el movimiento 'Drop 2 Barry Harris' tocando las inversiones de Ab6 y G°7 alternadas en cada negra.",
          guitar: "Formas de acordes de 6ª en cuerdas 5-4-3-2 y disminuidos en el mismo traste.",
          bass: "En los compases 4 y 8, toca la tónica en 1 y la 6ª en tiempo 3.",
          melodic: "Construye frases con las 8 notas de la escala de sexta disminuida (1 2 3 4 5 b6 6 7)."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets",
        author: "Ted Greene",
        authorRole: "Ted Greene",
        tagline: "Drops 2 en sets agudos y conducción de notas guía",
        description: "Sistema Ted Greene aplicado a las modulaciones de All The Things You Are.",
        keyPedagogy: "Las notas guía (terceras y séptimas) descienden estrictamente por semitono a través de todos los compases iniciales.",
        chords: [
          { measure: 1, degree: "vi7 (Drop 2)", suffix: "m7", chordName: "Fm7", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 5, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "Drop 2 con notas guía Eb y Ab" },
          { measure: 2, degree: "ii7 (Drop 2)", suffix: "m7", chordName: "Bbm7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 13], scaleSuggestion: "Dórico de Sib", harmonicAnalysis: "Ab se mantiene; Eb desciende a Db" },
          { measure: 3, degree: "V7 (Drop 2)", suffix: "7", chordName: "Eb7", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 3, 7, 10], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Db se mantiene; Ab desciende a G" },
          { measure: 4, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Abmaj7", rootOffset: 11, durationBeats: 4, voicing: [-1, 3, 7, 8, 12], scaleSuggestion: "Jónico", harmonicAnalysis: "G se mantiene; Db desciende a C" },
          { measure: 5, degree: "IVΔ7 (Drop 2)", suffix: "maj7", chordName: "Dbmaj7", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 5, 8], scaleSuggestion: "Lidio", harmonicAnalysis: "C se mantiene; G desciende a F" },
          { measure: 6, degree: "ii7 (Drop 2)", suffix: "m7", chordName: "Dm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 9, 12], scaleSuggestion: "Dórico de Re", harmonicAnalysis: "Transición suave hacia Do mayor" },
          { measure: 7, degree: "V7 (Drop 2)", suffix: "7", chordName: "G7", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 7, 11], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Conducción de F hacia E" },
          { measure: 8, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Cmaj7", rootOffset: 3, durationBeats: 4, voicing: [-9, 0, 4, 7, 11], scaleSuggestion: "Jónico", harmonicAnalysis: "Resolución cadencial en Do" }
        ],
        instrumentTips: {
          piano: "Toca las notas guía (3 y 7) en mano izquierda y melodía en mano derecha para verificar la suavidad del contrapunto.",
          guitar: "Set 4-3-2-1 de Ted Greene: nota cómo la 3ª cuerda baja traste a traste.",
          bass: "Walking bass suave evitando saltos mayores a una cuarta.",
          melodic: "Toca exclusivamente las notas guía durante una vuelta completa para interiorizar el esqueleto del tema."
        }
      }
    }
  },

  // 3. BLUE BOSSA
  {
    id: "blue_bossa",
    title: "Blue Bossa",
    composer: "Kenny Dorham",
    year: 1965,
    style: "Bossa Nova",
    defaultKeyRoot: 0, // Do menor
    defaultKeyName: "Do menor (Modulación a Reb Mayor)",
    defaultBpm: 135,
    timeSignature: "4/4",
    form: "AB (16 compases)",
    historicalContext: "La síntesis perfecta entre el bebop neoyorquino y la bossa nova brasileña de Jobim. Escrito tras la visita de Kenny Dorham al festival de jazz de Río de Janeiro en 1962.",
    analysisOverview: "Comienza en Do menor (compases 1-8), modula abruptamente a Reb mayor por medio de un ii-V-I (compases 9-12), y regresa a Do menor (compases 13-16).",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Kenny Dorham / Page One",
        authorRole: "Real Book",
        tagline: "Estructura canónica de 16 compases en Do menor y Reb mayor",
        description: "El formato clásico tocado por Kenny Dorham y Joe Henderson en el álbum Page One.",
        keyPedagogy: "La modulación a Reb mayor (un semitono arriba de la tonalidad base) crea un contraste cromático deslumbrante.",
        chords: [
          { measure: 1, degree: "im7", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico / Dórico de Do", harmonicAnalysis: "Tónica menor" },
          { measure: 2, degree: "im7", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico de Do", harmonicAnalysis: "Tónica menor prolongada" },
          { measure: 3, degree: "iv7", suffix: "m7", chordName: "Fm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 5, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "iv subdominante menor" },
          { measure: 4, degree: "iv7", suffix: "m7", chordName: "Fm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 5, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "iv prolongado" },
          { measure: 5, degree: "iiø", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio de Re", harmonicAnalysis: "ii menor hacia Cm" },
          { measure: 6, degree: "V7(b9)", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "Alterada de Sol", harmonicAnalysis: "V dominante hacia Cm" },
          { measure: 7, degree: "im7", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico de Do", harmonicAnalysis: "Resolución tónica" },
          { measure: 8, degree: "im7", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico de Do", harmonicAnalysis: "Preparación para la modulación" },
          { measure: 9, degree: "ii7/bII", suffix: "m7", chordName: "Ebm7", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 6, 10, 13], scaleSuggestion: "Dórico de Mib", harmonicAnalysis: "ii de la nueva tonalidad (Reb mayor)" },
          { measure: 10, degree: "V7/bII", suffix: "7", chordName: "Ab7", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 6, 8, 12], scaleSuggestion: "Mixolidio de Lab", harmonicAnalysis: "V7 de Reb mayor" },
          { measure: 11, degree: "IΔ7/bII", suffix: "maj7", chordName: "Dbmaj7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Jónico / Lidio de Reb", harmonicAnalysis: "Resolución modulante en Reb mayor" },
          { measure: 12, degree: "IΔ7/bII", suffix: "maj7", chordName: "Dbmaj7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Lidio de Reb", harmonicAnalysis: "Reposo en Reb" },
          { measure: 13, degree: "iiø", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio de Re", harmonicAnalysis: "Reingreso a Do menor" },
          { measure: 14, degree: "V7(b9)", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "Alterada de Sol", harmonicAnalysis: "Cadencia menor" },
          { measure: 15, degree: "im7", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico de Do", harmonicAnalysis: "Tónica de llegada" },
          { measure: 16, degree: "V7alt", suffix: "7alt", chordName: "G7alt", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 8, 11, 14], scaleSuggestion: "Alterada de Sol", harmonicAnalysis: "Turnaround para reiniciar" }
        ],
        instrumentTips: {
          piano: "Patrón rítmico de bossa nova: síncopa en compases 1 y 3 en mano izquierda con acordes sin fundamental.",
          guitar: "Levanta el acorde en tiempo débil con el pulgar marcando el bajo en tiempos 1 y 3 (patrón de João Gilberto).",
          bass: "Surdo pattern: tiempo 1 nota corta, tiempo 2 nota larga apoyada con acento en la 5ª.",
          melodic: "Frasea con suavidad y articulación legato propia de la bossa nova."
        }
      },
      levine: {
        id: "levine",
        name: "Sustituto de Tritono & Escala Alterada",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "Db7(#11) hacia Cm y D7(#11) hacia Dbmaj7",
        description: "Uso sistemático del sustituto de tritono Db7(#11) como dominante hacia Cm, y D7(#11) como dominante sustituto hacia Dbmaj7.",
        keyPedagogy: "El bajo resuelve Db → C con un movimiento descendente irresistible.",
        chords: [
          { measure: 1, degree: "im9", suffix: "m9", chordName: "Cm9", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "Cm9 moderno" },
          { measure: 2, degree: "im9", suffix: "m9", chordName: "Cm9", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "Cm9 prolongado" },
          { measure: 3, degree: "iv9", suffix: "m9", chordName: "Fm9", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "iv9 abierto" },
          { measure: 4, degree: "iv9", suffix: "m9", chordName: "Fm9", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "iv9 prolongado" },
          { measure: 5, degree: "iiø", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio ♮2 de Re", harmonicAnalysis: "ii con tensión ♮9" },
          { measure: 6, degree: "SubV7(#11)", suffix: "7(#11)", chordName: "Db7(#11)", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 7, 11], scaleSuggestion: "Lidia Dominante de Reb", harmonicAnalysis: "Sustituto de tritono de G7 hacia Cm" },
          { measure: 7, degree: "imΔ7", suffix: "m(maj7)", chordName: "Cm(maj7)", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 11, 14], scaleSuggestion: "Melódica menor de Do", harmonicAnalysis: "Tónica menor melódica" },
          { measure: 8, degree: "SubV/ii", suffix: "7(#11)", chordName: "D7(#11)", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 6, 8, 12], scaleSuggestion: "Lidia Dominante de Re", harmonicAnalysis: "Dominante cromático preparando Ebm7" },
          { measure: 9, degree: "ii7/bII", suffix: "m9", chordName: "Ebm9", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 6, 10, 13], scaleSuggestion: "Dórico de Mib", harmonicAnalysis: "ii de Reb con 9ª" },
          { measure: 10, degree: "SubV7/bII", suffix: "7(#11)", chordName: "D7(#11)", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 6, 8, 12], scaleSuggestion: "Lidia Dominante de Re", harmonicAnalysis: "Sustituto de Ab7 hacia Dbmaj7" },
          { measure: 11, degree: "IΔ7/bII", suffix: "maj7(#11)", chordName: "Dbmaj7(#11)", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Lidia de Reb", harmonicAnalysis: "Resolución lidia luminosa" },
          { measure: 12, degree: "IΔ7/bII", suffix: "maj7(#11)", chordName: "Dbmaj7(#11)", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Lidia de Reb", harmonicAnalysis: "Reposo en Reb" },
          { measure: 13, degree: "iiø", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio ♮2 de Re", harmonicAnalysis: "Retorno a Do" },
          { measure: 14, degree: "SubV7(#11)", suffix: "7(#11)", chordName: "Db7(#11)", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 7, 11], scaleSuggestion: "Lidia Dominante de Reb", harmonicAnalysis: "Sustituto de tritono hacia Cm" },
          { measure: 15, degree: "im9", suffix: "m9", chordName: "Cm9", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "Resolución tónica" },
          { measure: 16, degree: "SubV7alt", suffix: "7alt", chordName: "Db7alt", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 4, 7, 11], scaleSuggestion: "Alterada de Reb", harmonicAnalysis: "Turnaround cromático" }
        ],
        instrumentTips: {
          piano: "Aplica acordes 'So What' cuartales en Fm9 y Ebm9 para un color moderno y amplio.",
          guitar: "Drop 2 en cuerdas 4-3-2-1 con el tritono en cuerdas intermedias.",
          bass: "Bajo en bossa nova con tónica en 1 y quinta en 3, o descenso cromático directo D → Db → C.",
          melodic: "Acentúa la #11 (Sol en Db7(#11)) para darle el color característico de Mark Levine."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris Menor 6ª Disminuida & Tríadas Aumentadas",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Cm6 alternado con B°7 y uso de tríadas aumentadas",
        description: "En el sistema de Barry Harris, el reposo menor se logra con Cm6 en lugar de Cm7.",
        keyPedagogy: "Dm7b5 es idéntico a Fm6/D, y G7(b9) es idéntico a B°7/G.",
        chords: [
          { measure: 1, degree: "im6 - i°", suffix: "m6 - °7", chordName: "Cm6 - B°7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Cm6 alternado con B disminuido de paso" },
          { measure: 2, degree: "im6", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor melódica de Do", harmonicAnalysis: "Cm6 estable" },
          { measure: 3, degree: "ivm6 - iv°", suffix: "m6 - °7", chordName: "Fm6 - E°7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 12], scaleSuggestion: "Menor 6ª disminuida de Fa", harmonicAnalysis: "Fm6 alternado con E°7" },
          { measure: 4, degree: "ivm6", suffix: "m6", chordName: "Fm6", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 12], scaleSuggestion: "Menor melódica de Fa", harmonicAnalysis: "Fm6 estable" },
          { measure: 5, degree: "iiø (Fm6/D)", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Fm6 con bajo en Re", harmonicAnalysis: "Regla Barry: todo semi-disminuido es un m6 sobre su tercera menor" },
          { measure: 6, degree: "V7b9 (B°7)", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "B°7 simétrico", harmonicAnalysis: "G7(b9) pensado como B disminuido completo" },
          { measure: 7, degree: "im6", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Resolución tónica" },
          { measure: 8, degree: "im6", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Cm6 preparando modulación" },
          { measure: 9, degree: "ii6/bII", suffix: "m6", chordName: "Ebm6", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 6, 10, 12], scaleSuggestion: "Menor 6ª disminuida de Mib", harmonicAnalysis: "Ebm6 en lugar de Ebm7" },
          { measure: 10, degree: "V7b9/bII", suffix: "7(b9)", chordName: "Ab7(b9)", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 6, 9, 12], scaleSuggestion: "C°7 simétrico", harmonicAnalysis: "Ab7(b9) como C disminuido" },
          { measure: 11, degree: "I6/bII", suffix: "6", chordName: "Db6", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 10], scaleSuggestion: "Mayor 6ª disminuida de Reb", harmonicAnalysis: "Db6 resolución" },
          { measure: 12, degree: "I6/bII", suffix: "6", chordName: "Db6", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 10], scaleSuggestion: "Mayor 6ª disminuida de Reb", harmonicAnalysis: "Db6 reposo" },
          { measure: 13, degree: "iiø (Fm6/D)", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Fm6 sobre Re", harmonicAnalysis: "Retorno a Do" },
          { measure: 14, degree: "V7b9 (B°7)", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "B°7 simétrico", harmonicAnalysis: "B disminuido hacia Cm" },
          { measure: 15, degree: "im6", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor 6ª disminuida", harmonicAnalysis: "Resolución tónica" },
          { measure: 16, degree: "V7b9", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "B°7", harmonicAnalysis: "Turnaround" }
        ],
        instrumentTips: {
          piano: "Aplica las inversiones simétricas del disminuido cada 3 semitonos para generar movimiento rítmico continuo.",
          guitar: "Formas cerradas de 4 cuerdas de Cm6 alternadas con B°7 en el mismo traste.",
          bass: "Enfatiza el bajo B hacia C en la resolución de los compases 6-7 y 14-15.",
          melodic: "Usa la escala menor melódica y acentúa la 6ª mayor (A natural) para resaltar el sonido Barry Harris."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets",
        author: "Ted Greene / Joe Pass",
        authorRole: "Ted Greene",
        tagline: "Drops 2 en bossa nova con contrapunto de voces internas",
        description: "Arreglo idiomático de conducción lineal de voces para guitarra y piano solo.",
        keyPedagogy: "La nota Eb se mantiene en los primeros dos acordes, resuelve a F en Fm7 y luego a D en Dm7b5.",
        chords: [
          { measure: 1, degree: "im7 (Drop 2)", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico", harmonicAnalysis: "Drop 2 cerrado en set medio" },
          { measure: 2, degree: "im7 (Drop 2)", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico", harmonicAnalysis: "Prolongación" },
          { measure: 3, degree: "iv7 (Drop 2)", suffix: "m7", chordName: "Fm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 5, 8, 12], scaleSuggestion: "Dórico", harmonicAnalysis: "Voz superior en C" },
          { measure: 4, degree: "iv7 (Drop 2)", suffix: "m7", chordName: "Fm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 5, 8, 12], scaleSuggestion: "Dórico", harmonicAnalysis: "Prolongación" },
          { measure: 5, degree: "iiø (Drop 2)", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio", harmonicAnalysis: "C desciende a Cb/B" },
          { measure: 6, degree: "V7 (Drop 2)", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "Alterada", harmonicAnalysis: "Ab desciende a G" },
          { measure: 7, degree: "im7 (Drop 2)", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico", harmonicAnalysis: "Resolución" },
          { measure: 8, degree: "im7 (Drop 2)", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico", harmonicAnalysis: "Pivote" },
          { measure: 9, degree: "ii7 (Drop 2)", suffix: "m7", chordName: "Ebm7", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 6, 10, 13], scaleSuggestion: "Dórico", harmonicAnalysis: "Nueva tónica Eb" },
          { measure: 10, degree: "V7 (Drop 2)", suffix: "7", chordName: "Ab7", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 6, 8, 12], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Conducción hacia Db" },
          { measure: 11, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Dbmaj7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Jónico", harmonicAnalysis: "Resolución" },
          { measure: 12, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Dbmaj7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Jónico", harmonicAnalysis: "Reposo" },
          { measure: 13, degree: "iiø (Drop 2)", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio", harmonicAnalysis: "Reingreso a Do" },
          { measure: 14, degree: "V7 (Drop 2)", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "Alterada", harmonicAnalysis: "Cadencia final" },
          { measure: 15, degree: "im7 (Drop 2)", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico", harmonicAnalysis: "Llegada" },
          { measure: 16, degree: "V7 (Drop 2)", suffix: "7alt", chordName: "G7alt", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 8, 11, 14], scaleSuggestion: "Alterada", harmonicAnalysis: "Turnaround" }
        ],
        instrumentTips: {
          piano: "Mano izquierda toca notas guía (3 y 7) y mano derecha agrega la síncopa de bossa con notas de color (9 y 11).",
          guitar: "Ted Greene: Mantén los dedos anular y meñique fijos en la 1ª y 2ª cuerda mientras las voces bajas conducen.",
          bass: "Walking bass fluido cuando el tema se interpreta en tempo medio swing.",
          melodic: "Jerry Bergonzi: Toca arpegios desplegados con aproximaciones cromáticas por debajo de las notas del acorde."
        }
      }
    }
  },

  // 4. SOLAR
  {
    id: "solar",
    title: "Solar",
    composer: "Miles Davis / Chuck Wayne",
    year: 1954,
    style: "Bebop",
    defaultKeyRoot: 0, // Do menor
    defaultKeyName: "Do menor (Modulaciones a Fa, Mib y Reb)",
    defaultBpm: 150,
    timeSignature: "4/4",
    form: "Forma continua de 12 compases",
    historicalContext: "Uno de los temas más fascinantes del bebop: una estructura de 12 compases que NO es un blues tradicional, sino una cascada de modulaciones descendentes por tonos enteros.",
    analysisOverview: "Comienza en Do menor, y luego encadena tres cadencias ii-V-I mayores que descienden en tonos: Fa mayor (compás 5), Mib mayor (compás 8) y Reb mayor (compás 11).",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Miles Davis / Walkin'",
        authorRole: "Real Book",
        tagline: "Estructura canónica de 12 compases con cascada descendente",
        description: "La armonía canónica grabada por Miles Davis en Walkin' (1954).",
        keyPedagogy: "Observa el line cliché menor en los primeros compases: Cm → Cmmaj7 → Cm7 → C7 que prepara la llegada a Fa mayor.",
        chords: [
          { measure: 1, degree: "im", suffix: "m", chordName: "Cm", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 12, 15], scaleSuggestion: "Eólico de Do", harmonicAnalysis: "Tónica de Do menor" },
          { measure: 2, degree: "im", suffix: "m", chordName: "Cm", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 12, 15], scaleSuggestion: "Melódica menor de Do", harmonicAnalysis: "Line cliché menor" },
          { measure: 3, degree: "im7", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 15], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "Séptima menor en el bajo o voz interna" },
          { measure: 4, degree: "V7/IV", suffix: "7", chordName: "C7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 14], scaleSuggestion: "Mixolidio / Alterada de Do", harmonicAnalysis: "Dominante secundario hacia Fa mayor" },
          { measure: 5, degree: "IΔ7/IV", suffix: "maj7", chordName: "Fmaj7", rootOffset: 5, durationBeats: 4, voicing: [-7, 0, 5, 9, 12], scaleSuggestion: "Lidio de Fa", harmonicAnalysis: "Primera resolución mayor (Fa)" },
          { measure: 6, degree: "ii7/bIII", suffix: "m7", chordName: "Fm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 5, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "Fa se convierte en ii de Mib" },
          { measure: 7, degree: "V7/bIII", suffix: "7", chordName: "Bb7", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 8, 10], scaleSuggestion: "Mixolidio de Sib", harmonicAnalysis: "V7 hacia Mib" },
          { measure: 8, degree: "IΔ7/bIII", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 7, 10, 14], scaleSuggestion: "Lidio de Mib", harmonicAnalysis: "Segunda resolución mayor (Mib)" },
          { measure: 9, degree: "ii7/bII", suffix: "m7", chordName: "Ebm7", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 6, 10, 13], scaleSuggestion: "Dórico de Mib", harmonicAnalysis: "Mib se convierte en ii de Reb" },
          { measure: 10, degree: "V7/bII", suffix: "7", chordName: "Ab7", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 6, 8, 12], scaleSuggestion: "Mixolidio de Lab", harmonicAnalysis: "V7 hacia Reb" },
          { measure: 11, degree: "IΔ7/bII", suffix: "maj7", chordName: "Dbmaj7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Lidio de Reb", harmonicAnalysis: "Tercera resolución mayor (Reb)" },
          { measure: 12, degree: "iiø - V7", suffix: "m7b5 - 7alt", chordName: "Dm7b5 - G7alt", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 11], scaleSuggestion: "Lócrio y Alterada", harmonicAnalysis: "Turnaround rápido de 2 tiempos c/u hacia Do menor" }
        ],
        instrumentTips: {
          piano: "En compases 1 a 4, toca la línea cromática descendente C → B → Bb → A en el registro medio.",
          guitar: "Drop 3 con fundamental en 6ª cuerda en compás 1 y traslada los acordes bajando dos trastes por modulación.",
          bass: "Mantén el swing enérgico en 4 con aproximaciones cromáticas en cada compás par.",
          melodic: "Fíjate cómo la escala lidia encaja a la perfección en Fmaj7, Ebmaj7 y Dbmaj7."
        }
      },
      levine: {
        id: "levine",
        name: "Sustitutos de Tritono & Dominantes Lidia-Dominante",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "Gb7(#11) hacia Fmaj7, E7(#11) hacia Eb, y D7(#11) hacia Db",
        description: "Reemplazo de los dominantes primarios por sus sustitutos de tritono cromáticos.",
        keyPedagogy: "Genera una caída por semitonos en el bajo que anticipa cada resolución mayor.",
        chords: [
          { measure: 1, degree: "im", suffix: "m9", chordName: "Cm9", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "Cm9 moderno" },
          { measure: 2, degree: "imΔ7", suffix: "m(maj7)", chordName: "Cm(maj7)", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 11, 14], scaleSuggestion: "Melódica menor", harmonicAnalysis: "Line cliché con B natural" },
          { measure: 3, degree: "im7", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 15], scaleSuggestion: "Dórico", harmonicAnalysis: "Bb en la voz interna" },
          { measure: 4, degree: "SubV7/IV", suffix: "7(#11)", chordName: "Gb7(#11)", rootOffset: 6, durationBeats: 4, voicing: [-6, 4, 6, 10, 13], scaleSuggestion: "Lidia Dominante de Solb", harmonicAnalysis: "Sustituto de C7 hacia Fmaj7" },
          { measure: 5, degree: "IΔ7/IV", suffix: "maj7(#11)", chordName: "Fmaj7(#11)", rootOffset: 5, durationBeats: 4, voicing: [-7, 0, 5, 9, 11], scaleSuggestion: "Lidia de Fa", harmonicAnalysis: "Resolución lidia en Fa" },
          { measure: 6, degree: "ii7/bIII", suffix: "m9", chordName: "Fm9", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "ii hacia Mib" },
          { measure: 7, degree: "SubV7/bIII", suffix: "7(#11)", chordName: "E7(#11)", rootOffset: 4, durationBeats: 4, voicing: [-8, 2, 4, 8, 11], scaleSuggestion: "Lidia Dominante de Mi", harmonicAnalysis: "Sustituto de Bb7 hacia Eb" },
          { measure: 8, degree: "IΔ7/bIII", suffix: "maj7(#11)", chordName: "Ebmaj7(#11)", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 7, 10, 13], scaleSuggestion: "Lidia de Mib", harmonicAnalysis: "Resolución lidia en Mib" },
          { measure: 9, degree: "ii7/bII", suffix: "m9", chordName: "Ebm9", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 6, 10, 13], scaleSuggestion: "Dórico de Mib", harmonicAnalysis: "ii hacia Reb" },
          { measure: 10, degree: "SubV7/bII", suffix: "7(#11)", chordName: "D7(#11)", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 6, 8, 12], scaleSuggestion: "Lidia Dominante de Re", harmonicAnalysis: "Sustituto de Ab7 hacia Db" },
          { measure: 11, degree: "IΔ7/bII", suffix: "maj7(#11)", chordName: "Dbmaj7(#11)", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Lidia de Reb", harmonicAnalysis: "Resolución lidia en Reb" },
          { measure: 12, degree: "iiø - SubV", suffix: "m7b5 - 7alt", chordName: "Dm7b5 - Db7alt", rootOffset: 2, durationBeats: 4, voicing: [-10, 1, 5, 8, 11], scaleSuggestion: "Alterada", harmonicAnalysis: "Turnaround cromático Dm7b5 a Db7alt hacia Cm" }
        ],
        instrumentTips: {
          piano: "Voicings Rootless Bill Evans: deja que el bajo se encargue de la fundamental y enfócate en la sonoridad 3-7-9-#11.",
          guitar: "Drop 2 en juego de cuerdas 5-4-3-2: el bajo camina Gb → F, E → Eb, D → Db de forma totalmente fluida.",
          bass: "Enfatiza las notas de tritono en el tiempo 3 para preparar la resolución.",
          melodic: "Jerry Bergonzi: Utiliza las celdas 1-3-#4-5 de la escala lidia dominante sobre cada acorde SubV7."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris Menor 6ª & Disminuidos de Paso",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Cm6 con disminuido auxiliar y acordes disminuidos conectores",
        description: "Transformación de los compases tónicos en un juego de Cm6 y B°7, con disminuidos cromáticos entre modulaciones.",
        keyPedagogy: "Cada modulación mayor se asienta en un acorde de sexta con su disminuido de aproximación cromática.",
        chords: [
          { measure: 1, degree: "im6", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Cm6 con la 6ª mayor (A) activa" },
          { measure: 2, degree: "im6 - °7", suffix: "m6 - °7", chordName: "Cm6 - B°7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 8, 11], scaleSuggestion: "B°7 disminuido de paso", harmonicAnalysis: "B disminuido intercalado" },
          { measure: 3, degree: "im6", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Retorno a Cm6" },
          { measure: 4, degree: "V7b9/IV", suffix: "7(b9)", chordName: "C7(b9)", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 13], scaleSuggestion: "E°7 simétrico", harmonicAnalysis: "C7(b9) visto como E disminuido hacia Fa" },
          { measure: 5, degree: "I6/IV", suffix: "6", chordName: "F6", rootOffset: 5, durationBeats: 4, voicing: [-7, 0, 5, 9, 12], scaleSuggestion: "Mayor 6ª disminuida de Fa", harmonicAnalysis: "F6 tónica de llegada" },
          { measure: 6, degree: "ii6/bIII", suffix: "m6", chordName: "Fm6", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 12], scaleSuggestion: "Menor 6ª disminuida de Fa", harmonicAnalysis: "Fm6 hacia Mib" },
          { measure: 7, degree: "V7b9/bIII", suffix: "7(b9)", chordName: "Bb7(b9)", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 8, 11], scaleSuggestion: "D°7 simétrico", harmonicAnalysis: "Bb7(b9) visto como D disminuido" },
          { measure: 8, degree: "I6/bIII", suffix: "6", chordName: "Eb6", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 7, 10, 12], scaleSuggestion: "Mayor 6ª disminuida de Mib", harmonicAnalysis: "Eb6 tónica de llegada" },
          { measure: 9, degree: "ii6/bII", suffix: "m6", chordName: "Ebm6", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 6, 10, 12], scaleSuggestion: "Menor 6ª disminuida de Mib", harmonicAnalysis: "Ebm6 hacia Reb" },
          { measure: 10, degree: "V7b9/bII", suffix: "7(b9)", chordName: "Ab7(b9)", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 6, 9, 12], scaleSuggestion: "C°7 simétrico", harmonicAnalysis: "Ab7(b9) visto como C disminuido" },
          { measure: 11, degree: "I6/bII", suffix: "6", chordName: "Db6", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 10], scaleSuggestion: "Mayor 6ª disminuida de Reb", harmonicAnalysis: "Db6 tónica de llegada" },
          { measure: 12, degree: "iiø - V7b9", suffix: "m7b5 - 7(b9)", chordName: "Dm7b5 - G7(b9)", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 11], scaleSuggestion: "Fm6 y B°7", harmonicAnalysis: "Turnaround canónico Barry Harris" }
        ],
        instrumentTips: {
          piano: "Toca las inversiones de acordes de 6ª en cada resolución mayor para dar fluidez melódica.",
          guitar: "Formas de acordes de 6ª cerradas en trastes 3, 5 y 8.",
          bass: "Mantén notas de apoyo en tónica y 6ª en cada centro tonal.",
          melodic: "Practica los arpegios de 6ª disminuida enlazando las terceras de cada compás."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets",
        author: "Ted Greene",
        authorRole: "Ted Greene",
        tagline: "Drops 2 en set 4-3-2-1 con conducción cromática de notas guía",
        description: "Contrapunto estricto de cuatro voces donde cada modulación se enlaza por movimiento de semitono o tono.",
        keyPedagogy: "La nota común se retiene siempre en la misma voz interna para evitar saltos bruscos.",
        chords: [
          { measure: 1, degree: "im (Drop 2)", suffix: "m", chordName: "Cm", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 12, 15], scaleSuggestion: "Dórico", harmonicAnalysis: "Drop 2 abierto" },
          { measure: 2, degree: "imΔ7 (Drop 2)", suffix: "m(maj7)", chordName: "Cm(maj7)", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 11, 14], scaleSuggestion: "Melódica menor", harmonicAnalysis: "Voz interna desciende C a B" },
          { measure: 3, degree: "im7 (Drop 2)", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 15], scaleSuggestion: "Dórico", harmonicAnalysis: "B desciende a Bb" },
          { measure: 4, degree: "V7 (Drop 2)", suffix: "7", chordName: "C7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 14], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Bb se mantiene, Eb sube a E" },
          { measure: 5, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Fmaj7", rootOffset: 5, durationBeats: 4, voicing: [-7, 0, 5, 9, 12], scaleSuggestion: "Lidio", harmonicAnalysis: "Resolución suave a Fa" },
          { measure: 6, degree: "ii7 (Drop 2)", suffix: "m7", chordName: "Fm7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 5, 8, 12], scaleSuggestion: "Dórico", harmonicAnalysis: "A desciende a Ab" },
          { measure: 7, degree: "V7 (Drop 2)", suffix: "7", chordName: "Bb7", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 8, 10], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Ab se mantiene; C desciende a D" },
          { measure: 8, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 7, 10, 14], scaleSuggestion: "Lidio", harmonicAnalysis: "Resolución suave a Mib" },
          { measure: 9, degree: "ii7 (Drop 2)", suffix: "m7", chordName: "Ebm7", rootOffset: 3, durationBeats: 4, voicing: [-9, 3, 6, 10, 13], scaleSuggestion: "Dórico", harmonicAnalysis: "G desciende a Gb" },
          { measure: 10, degree: "V7 (Drop 2)", suffix: "7", chordName: "Ab7", rootOffset: 8, durationBeats: 4, voicing: [-4, 3, 6, 8, 12], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Gb se mantiene; Bb desciende a C" },
          { measure: 11, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Dbmaj7", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 8, 12], scaleSuggestion: "Lidio", harmonicAnalysis: "Resolución suave a Reb" },
          { measure: 12, degree: "iiø - V7 (Drop 2)", suffix: "m7b5 - 7alt", chordName: "Dm7b5 - G7alt", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 11], scaleSuggestion: "Lócrio y Alterada", harmonicAnalysis: "Cadencia de reinicio" }
        ],
        instrumentTips: {
          piano: "Voicings Rootless Tipo A en Fm7 y Ebmaj7; Tipo B en Bb7 y Dm7b5.",
          guitar: "Ted Greene: Set 4-3-2-1 con movimiento mínimo de muñeca.",
          bass: "Construye la línea con saltos de octava controlados y notas de aproximación cromáticas.",
          melodic: "Jerry Bergonzi: Conecta las notas guía 3ª y 7ª en cada compás."
        }
      }
    }
  },

  // 5. STELLA BY STARLIGHT
  {
    id: "stella_by_starlight",
    title: "Stella By Starlight",
    composer: "Victor Young",
    year: 1944,
    style: "Ballad",
    defaultKeyRoot: 10, // Sib mayor
    defaultKeyName: "Sib Mayor (Apertura en Em7b5)",
    defaultBpm: 110,
    timeSignature: "4/4",
    form: "AABA' (32 compases)",
    historicalContext: "Escrita originalmente como tema orquestal para la película The Uninvited (1944). Famosa por comenzar en el acorde no diatónico Em7b5 (#ivø respecto a Sib), una de las aperturas más misteriosas y célebres del jazz.",
    analysisOverview: "Comienza en Em7b5 - A7 (ii-V de Re menor) y se resuelve gradualmente hacia Sib mayor pasando por Mib mayor y Lab7.",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Victor Young / Real Book Standard",
        authorRole: "Real Book",
        tagline: "Apertura enigmática en Em7b5 y giros cromáticos",
        description: "La versión estándar del Real Book tocada por Bill Evans y Miles Davis.",
        keyPedagogy: "El acorde inicial Em7b5 actúa como un #ivø que engaña al oído, preparando una cadencia menor que resuelve de forma inesperada.",
        chords: [
          { measure: 1, degree: "#ivø", suffix: "m7b5", chordName: "Em7b5", rootOffset: 6, durationBeats: 4, voicing: [-6, 4, 7, 10, 14], scaleSuggestion: "Lócrio de Mi", harmonicAnalysis: "#ivø de Sib (ii de Re menor)" },
          { measure: 2, degree: "VII7alt", suffix: "7alt", chordName: "A7alt", rootOffset: 11, durationBeats: 4, voicing: [-1, 3, 7, 9, 13], scaleSuggestion: "Alterada de La", harmonicAnalysis: "V7 hacia Re menor" },
          { measure: 3, degree: "ii7", suffix: "m7", chordName: "Cm7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "Resolución inesperada en el ii de Sib" },
          { measure: 4, degree: "V7", suffix: "7", chordName: "F7", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 9, 12], scaleSuggestion: "Mixolidio de Fa", harmonicAnalysis: "V7 de Sib mayor" },
          { measure: 5, degree: "v7", suffix: "m7", chordName: "Fm7", rootOffset: 7, durationBeats: 4, voicing: [-5, 3, 5, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "ii hacia Mib mayor" },
          { measure: 6, degree: "I7", suffix: "7", chordName: "Bb7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 8, 10], scaleSuggestion: "Mixolidio de Sib", harmonicAnalysis: "V7 hacia Mib mayor" },
          { measure: 7, degree: "IVΔ7", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 10, 14], scaleSuggestion: "Lidio de Mib", harmonicAnalysis: "IV mayor" },
          { measure: 8, degree: "SubV/III", suffix: "7(#11)", chordName: "Ab7(#11)", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 6, 8, 12], scaleSuggestion: "Lidia Dominante de Lab", harmonicAnalysis: "Acorde Backdoor (bVII7) hacia Sib" }
        ],
        instrumentTips: {
          piano: "Toca la melodía aguda (Bb en compás 1) con octavas transparentes y voicings abiertos en mano izquierda.",
          guitar: "Drop 2 en cuerdas 4-3-2-1 aprovechando el bajo al aire en compás 1.",
          bass: "Toca con reverencia y espacio; cada nota de fundamental debe resonar como un pilar.",
          melodic: "Respeta el lirismo melancólico original con articulación sutil y dinámicas suaves."
        }
      },
      levine: {
        id: "levine",
        name: "Sustituto de Tritono & Backdoor Dominant",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "Eb7(#11) hacia Dm, y Ab7(#11) como Backdoor Dominant",
        description: "Análisis del compás 8 como el arquetípico acorde 'Backdoor' (bVII7) que resuelve a Imaj7 por movimiento modal.",
        keyPedagogy: "El acorde Ab7(#11) resuelve a Bbmaj7 con un movimiento suave de sus notas guía hacia la tónica y tercera.",
        chords: [
          { measure: 1, degree: "#ivø", suffix: "m7b5", chordName: "Em7b5", rootOffset: 6, durationBeats: 4, voicing: [-6, 4, 7, 10, 14], scaleSuggestion: "Lócrio ♮2 de Mi", harmonicAnalysis: "Em7b5 con tensión ♮9" },
          { measure: 2, degree: "SubV/III", suffix: "7(#11)", chordName: "Eb7(#11)", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 5, 9, 13], scaleSuggestion: "Lidia Dominante de Mib", harmonicAnalysis: "Sustituto de tritono de A7 hacia Dm" },
          { measure: 3, degree: "ii7", suffix: "m9", chordName: "Cm9", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Dórico de Do", harmonicAnalysis: "Cm9 con resonancia profunda" },
          { measure: 4, degree: "SubV7(#11)", suffix: "7(#11)", chordName: "B7(#11)", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 3, 7, 10], scaleSuggestion: "Lidia Dominante de Si", harmonicAnalysis: "Sustituto de F7 hacia Bb" },
          { measure: 5, degree: "v9", suffix: "m9", chordName: "Fm9", rootOffset: 7, durationBeats: 4, voicing: [-5, 3, 5, 8, 12], scaleSuggestion: "Dórico de Fa", harmonicAnalysis: "Fm9 abierto" },
          { measure: 6, degree: "SubV/IV", suffix: "7(#11)", chordName: "E7(#11)", rootOffset: 6, durationBeats: 4, voicing: [-6, 2, 4, 8, 11], scaleSuggestion: "Lidia Dominante de Mi", harmonicAnalysis: "Sustituto de Bb7 hacia Eb" },
          { measure: 7, degree: "IVΔ7(#11)", suffix: "maj7(#11)", chordName: "Ebmaj7(#11)", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 10, 14], scaleSuggestion: "Lidia de Mib", harmonicAnalysis: "Ebmaj7 lidio" },
          { measure: 8, degree: "bVII7(#11)", suffix: "7(#11)", chordName: "Ab7(#11)", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 6, 8, 12], scaleSuggestion: "Lidia Dominante de Lab (Backdoor)", harmonicAnalysis: "Backdoor dominant arquetípico hacia Bbmaj7" }
        ],
        instrumentTips: {
          piano: "Sobre Ab7(#11), toca tríada de Bb mayor en mano derecha (Upper Structure de Ab7#11).",
          guitar: "Drop 3 con tónica en 5ª y 6ª cuerda para proyectar las notas de sustitución de tritono.",
          bass: "Enfatiza el bajo Eb → D y B → Bb.",
          melodic: "Usa la escala lidia dominante de Lab (Lab Sib Do Re Mib Fa Solb) sobre el compás 8."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris Regla del m6 & Disminuidos de Paso",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Em7b5 pensado como Gm6/E, con acordes disminuidos intercalados",
        description: "Barry Harris enseña que Em7b5 no es un acorde aislado, sino un Gm6 con bajo en Mi.",
        keyPedagogy: "Esto permite conectar el Gm6 de apertura con la familia de 6ª disminuida de Sol.",
        chords: [
          { measure: 1, degree: "Gm6/E", suffix: "m7b5", chordName: "Em7b5", rootOffset: 6, durationBeats: 4, voicing: [-6, 4, 7, 10, 14], scaleSuggestion: "Gm6 sobre Mi", harmonicAnalysis: "Gm6 con bajo en Mi (Regla Barry m6)" },
          { measure: 2, degree: "A7b9 (C#°7)", suffix: "7(b9)", chordName: "A7(b9)", rootOffset: 11, durationBeats: 4, voicing: [-1, 3, 7, 9, 13], scaleSuggestion: "C#°7 simétrico", harmonicAnalysis: "C# disminuido completo" },
          { measure: 3, degree: "Cm6 - B°7", suffix: "m6 - °7", chordName: "Cm6 - B°7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Cm6 con disminuido de paso" },
          { measure: 4, degree: "F7b9 (A°7)", suffix: "7(b9)", chordName: "F7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 9, 12], scaleSuggestion: "A°7 simétrico", harmonicAnalysis: "F7b9 pensado como A disminuido" },
          { measure: 5, degree: "Fm6", suffix: "m6", chordName: "Fm6", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 8, 12], scaleSuggestion: "Menor 6ª disminuida de Fa", harmonicAnalysis: "Fm6 en lugar de Fm7" },
          { measure: 6, degree: "Bb7b9 (D°7)", suffix: "7(b9)", chordName: "Bb7(b9)", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 8, 10], scaleSuggestion: "D°7 simétrico", harmonicAnalysis: "Bb7b9 pensado como D disminuido" },
          { measure: 7, degree: "Eb6 - E°7", suffix: "6 - °7", chordName: "Eb6 - E°7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 10, 12], scaleSuggestion: "Mayor 6ª disminuida de Mib", harmonicAnalysis: "Eb6 con disminuido de paso" },
          { measure: 8, degree: "Ab7b9", suffix: "7(b9)", chordName: "Ab7(b9)", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 6, 8, 12], scaleSuggestion: "C°7 simétrico", harmonicAnalysis: "Ab7b9 resolviendo hacia Bb" }
        ],
        instrumentTips: {
          piano: "Aplica los voicings de 4 notas de Barry Harris con tónica en la voz interior.",
          guitar: "Mueve el disminuido C#°7 a través de sus 4 inversiones en el compás 2.",
          bass: "Bajo en compás 1 y 2 apoyando el semitono E → A.",
          melodic: "Toca frases bebop de 8 notas conectadas con la escala de menor 6ª disminuida."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets",
        author: "Ted Greene",
        authorRole: "Ted Greene",
        tagline: "Drops 2 y 3 con la melodía en la voz superior",
        description: "Arreglo maestro de contrapunto armónico para guitarra solista y trío.",
        keyPedagogy: "La melodía de la primera frase (Bb - A - D - C) se proyecta sin interferencias en la cuerda superior.",
        chords: [
          { measure: 1, degree: "#ivø (Drop 2)", suffix: "m7b5", chordName: "Em7b5", rootOffset: 6, durationBeats: 4, voicing: [-6, 4, 7, 10, 14], scaleSuggestion: "Lócrio", harmonicAnalysis: "Drop 2 con melodía en Bb" },
          { measure: 2, degree: "VII7 (Drop 2)", suffix: "7alt", chordName: "A7alt", rootOffset: 11, durationBeats: 4, voicing: [-1, 3, 7, 9, 13], scaleSuggestion: "Alterada", harmonicAnalysis: "Drop 2 con melodía en A" },
          { measure: 3, degree: "ii7 (Drop 2)", suffix: "m7", chordName: "Cm7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Dórico", harmonicAnalysis: "Drop 2 con melodía en D" },
          { measure: 4, degree: "V7 (Drop 2)", suffix: "7", chordName: "F7", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 9, 12], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Drop 2 con melodía en C" },
          { measure: 5, degree: "v7 (Drop 2)", suffix: "m7", chordName: "Fm7", rootOffset: 7, durationBeats: 4, voicing: [-5, 3, 5, 8, 12], scaleSuggestion: "Dórico", harmonicAnalysis: "Drop 2 set medio" },
          { measure: 6, degree: "I7 (Drop 2)", suffix: "7", chordName: "Bb7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 8, 10], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Conducción suave hacia Eb" },
          { measure: 7, degree: "IVΔ7 (Drop 2)", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 10, 14], scaleSuggestion: "Lidio", harmonicAnalysis: "Resolución" },
          { measure: 8, degree: "bVII7 (Drop 2)", suffix: "7", chordName: "Ab7", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 6, 8, 12], scaleSuggestion: "Lidia Dominante", harmonicAnalysis: "Backdoor Drop 2" }
        ],
        instrumentTips: {
          piano: "Voicings Rootless Bill Evans en registro medio para no saturar con el bajo.",
          guitar: "Ted Greene: Set 4-3-2-1 manteniendo la resonancia de las cuerdas agudas.",
          bass: "Ron Carter: Uso de notas pedal y contrapunto en balada lenta.",
          melodic: "Articula con vibrato amplio en las notas largas de los compases 1 y 3."
        }
      }
    }
  },

  // 6. BLUES EN F (JAZZ BLUES)
  {
    id: "blues_in_f",
    title: "Blues en F (Jazz Blues de 12 compases)",
    composer: "Tradicional / Charlie Parker (Bird Blues)",
    year: 1940,
    style: "Blues",
    defaultKeyRoot: 5, // Fa
    defaultKeyName: "Fa (12 compases con turnaround jazz)",
    defaultBpm: 140,
    timeSignature: "4/4",
    form: "Forma canónica de Blues (12 compases)",
    historicalContext: "La evolución de la forma de blues afroamericana desde el folklore hacia el lenguaje cromático del bebop neoyorquino (Now's The Time, Billie's Bounce, Au Privave).",
    analysisOverview: "Estructura de 12 compases con cambio rápido al IV en compás 2, disminuido de paso en compás 6 (Bdim7) y turnaround I-VI-ii-V en compases 11-12.",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Jazz Blues Standard",
        authorRole: "Real Book",
        tagline: "Esqueleto canónico de 12 compases con Bdim7 en compás 6",
        description: "El formato de blues de 12 compases tocado en cualquier jam session del mundo.",
        keyPedagogy: "El paso de Bb7 a Bdim7 en compás 6 crea una conducción cromática ascendente del bajo (Bb → B → C) hacia el I/5.",
        chords: [
          { measure: 1, degree: "I7", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Mixolidio / Blues de Fa", harmonicAnalysis: "Tónica de blues" },
          { measure: 2, degree: "IV7", suffix: "7", chordName: "Bb7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 10], scaleSuggestion: "Mixolidio de Sib (Quick Change)", harmonicAnalysis: "Cambio rápido tradicional al IV7" },
          { measure: 3, degree: "I7", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Blues de Fa", harmonicAnalysis: "Retorno a la tónica" },
          { measure: 4, degree: "I7", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Mixolidio de Fa", harmonicAnalysis: "Preparación para el IV7" },
          { measure: 5, degree: "IV7", suffix: "7", chordName: "Bb7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 10], scaleSuggestion: "Mixolidio de Sib", harmonicAnalysis: "Área subdominante" },
          { measure: 6, degree: "#IV°7", suffix: "°7", chordName: "B°7", rootOffset: 6, durationBeats: 4, voicing: [-6, 2, 5, 8, 11], scaleSuggestion: "Disminuida de Si", harmonicAnalysis: "Disminuido de paso cromático ascendente" },
          { measure: 7, degree: "I7", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Blues de Fa", harmonicAnalysis: "Resolución tónica" },
          { measure: 8, degree: "VI7", suffix: "7(b9)", chordName: "D7(b9)", rootOffset: 9, durationBeats: 4, voicing: [-3, 3, 6, 9, 12], scaleSuggestion: "Alterada de Re", harmonicAnalysis: "Dominante secundario hacia Gm7" },
          { measure: 9, degree: "ii7", suffix: "m7", chordName: "Gm7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 7, 10], scaleSuggestion: "Dórico de Sol", harmonicAnalysis: "ii menor de la cadencia final" },
          { measure: 10, degree: "V7", suffix: "7", chordName: "C7", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 7, 10, 14], scaleSuggestion: "Mixolidio de Do", harmonicAnalysis: "V dominante hacia Fa" },
          { measure: 11, degree: "I7 - VI7", suffix: "7 - 7(b9)", chordName: "F7 - D7(b9)", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 14], scaleSuggestion: "Turnaround rápido", harmonicAnalysis: "Turnaround: I7 a D7b9" },
          { measure: 12, degree: "ii7 - V7", suffix: "m7 - 7", chordName: "Gm7 - C7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 7, 10], scaleSuggestion: "Turnaround rápido", harmonicAnalysis: "Turnaround: Gm7 a C7 para reiniciar" }
        ],
        instrumentTips: {
          piano: "Shell voicings en mano izquierda: fundamental + 7ª o 3ª, dejando la mano derecha libre para blues riffs.",
          guitar: "Ritmo Freddie Green de 4 al suelo con acordes de 3 notas en cuerdas 6-4-3.",
          bass: "Línea clásica de walking bass en 4 tiempos: tónica en 1, 3ª en 2, 5ª en 3 y cromatismo en 4.",
          melodic: "Combina la escala pentatónica menor de Fa con la escala de blues (agrega la blue note B natural)."
        }
      },
      levine: {
        id: "levine",
        name: "Bird Blues (Charlie Parker Reharmonization)",
        author: "Mark Levine / Charlie Parker",
        authorRole: "Mark Levine",
        tagline: "Cascada de ii–V descendentes (Blues for Alice)",
        description: "La célebre rearmonización bebop de Charlie Parker que reemplaza la estática del blues por una cascada de cadencias ii–V descendentes por semitonos.",
        keyPedagogy: "Parker convierte los compases 2 a 5 en una bajada cromática vertiginosa: Fmaj7 → Em7b5 A7 → Dm7 G7 → Cm7 F7 → Bb7.",
        chords: [
          { measure: 1, degree: "IΔ7", suffix: "maj7", chordName: "Fmaj7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 9, 12], scaleSuggestion: "Jónico de Fa", harmonicAnalysis: "Fa Mayor en lugar de Fa dominante" },
          { measure: 2, degree: "viiø - III7", suffix: "m7b5 - 7alt", chordName: "Em7b5 - A7alt", rootOffset: 11, durationBeats: 4, voicing: [-1, 3, 7, 10, 14], scaleSuggestion: "Lócrio y Alterada", harmonicAnalysis: "ii-V hacia Re menor" },
          { measure: 3, degree: "vi7 - II7", suffix: "m7 - 7", chordName: "Dm7 - G7", rootOffset: 9, durationBeats: 4, voicing: [-3, 2, 5, 9, 12], scaleSuggestion: "Dórico y Mixolidio", harmonicAnalysis: "ii-V hacia Do" },
          { measure: 4, degree: "v7 - I7", suffix: "m7 - 7", chordName: "Cm7 - F7", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 8, 12], scaleSuggestion: "Dórico y Mixolidio", harmonicAnalysis: "ii-V hacia Bb7" },
          { measure: 5, degree: "IV7", suffix: "7", chordName: "Bb7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 10], scaleSuggestion: "Lidia Dominante de Sib", harmonicAnalysis: "Llegada al compás 5 de blues" },
          { measure: 6, degree: "iv7 - bVII7", suffix: "m7 - 7", chordName: "Bbm7 - Eb7", rootOffset: 5, durationBeats: 4, voicing: [-7, 1, 5, 8, 10], scaleSuggestion: "Dórico y Mixolidio", harmonicAnalysis: "Cadencia menor hacia Am7" },
          { measure: 7, degree: "iii7 - VI7", suffix: "m7 - 7alt", chordName: "Am7 - D7alt", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 4, 7, 11], scaleSuggestion: "Dórico y Alterada", harmonicAnalysis: "Am7 a D7alt" },
          { measure: 8, degree: "biii7 - bVI7", suffix: "m7 - 7alt", chordName: "Abm7 - Db7alt", rootOffset: 3, durationBeats: 4, voicing: [-9, -1, 3, 6, 10], scaleSuggestion: "Dórico y Alterada", harmonicAnalysis: "ii-V cromático sustituto de paso" },
          { measure: 9, degree: "ii7", suffix: "m7", chordName: "Gm7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 7, 10], scaleSuggestion: "Dórico de Sol", harmonicAnalysis: "ii de la tonalidad" },
          { measure: 10, degree: "V7", suffix: "7alt", chordName: "C7alt", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 6, 10, 14], scaleSuggestion: "Alterada de Do", harmonicAnalysis: "V alterado hacia Fa" },
          { measure: 11, degree: "IΔ7 - VI7", suffix: "maj7 - 7alt", chordName: "Fmaj7 - D7alt", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 9, 12], scaleSuggestion: "Jónico y Alterada", harmonicAnalysis: "Turnaround bebop" },
          { measure: 12, degree: "ii7 - SubV", suffix: "m7 - 7(#11)", chordName: "Gm7 - Gb7(#11)", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 7, 10], scaleSuggestion: "Lidia Dominante de Solb", harmonicAnalysis: "SubV7 final hacia Fa" }
        ],
        instrumentTips: {
          piano: "Voicings de dos compases con cambios a dos tiempos por acorde. Mantén la tensión rítmica constante.",
          guitar: "Ted Greene: Drops 2 en cuerdas 4-3-2-1 saltando entre posiciones cerradas.",
          bass: "Ray Brown style: camina con saltos melódicos que delineen las tónicas de cada ii-V.",
          melodic: "Jerry Bergonzi: Utiliza patrones de bebop que conecten la 7ª del ii con la 3ª del V en cada compás."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris Escala Bebop & Disminuidos de Paso",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Escala dominante bebop y movimiento cromático continuo",
        description: "Barry Harris enseña a improvisar y acompañar el blues usando la escala dominante bebop de 8 notas y sus disminuidos de paso asociados.",
        keyPedagogy: "En compás 6, el B°7 se expande a través de sus cuatro inversiones para acompañar la melodía.",
        chords: [
          { measure: 1, degree: "I7 - I°", suffix: "7 - °7", chordName: "F7 - F#°7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Escala dominante bebop de Fa", harmonicAnalysis: "F7 con su disminuido auxiliar" },
          { measure: 2, degree: "IV7 - IV°", suffix: "7 - °7", chordName: "Bb7 - B°7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 10], scaleSuggestion: "Dominante bebop de Sib", harmonicAnalysis: "Bb7 con B disminuido" },
          { measure: 3, degree: "I7", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Dominante bebop de Fa", harmonicAnalysis: "Tónica estable" },
          { measure: 4, degree: "v7 - I7b9", suffix: "m7 - 7(b9)", chordName: "Cm7 - F7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 8, 12], scaleSuggestion: "A°7 simétrico", harmonicAnalysis: "ii-V hacia Bb con disminuido" },
          { measure: 5, degree: "IV7", suffix: "7", chordName: "Bb7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 10], scaleSuggestion: "Mixolidio de Sib", harmonicAnalysis: "Subdominante" },
          { measure: 6, degree: "#IV°7", suffix: "°7", chordName: "B°7", rootOffset: 6, durationBeats: 4, voicing: [-6, 2, 5, 8, 11], scaleSuggestion: "Disminuida de Si completa", harmonicAnalysis: "Cuatro inversiones simétricas de B°7" },
          { measure: 7, degree: "I7", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Dominante bebop de Fa", harmonicAnalysis: "Resolución tónica" },
          { measure: 8, degree: "VI7b9 (F#°7)", suffix: "7(b9)", chordName: "D7(b9)", rootOffset: 9, durationBeats: 4, voicing: [-3, 3, 6, 9, 12], scaleSuggestion: "F#°7 simétrico", harmonicAnalysis: "D7b9 pensado como F# disminuido" },
          { measure: 9, degree: "ii7 - ii°", suffix: "m7 - °7", chordName: "Gm7 - G#°7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 7, 10], scaleSuggestion: "Menor 6ª disminuida de Sol", harmonicAnalysis: "Gm7 con disminuido de paso" },
          { measure: 10, degree: "V7b9 (E°7)", suffix: "7(b9)", chordName: "C7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 7, 10, 13], scaleSuggestion: "E°7 simétrico", harmonicAnalysis: "C7b9 como E disminuido" },
          { measure: 11, degree: "I6 - VI7b9", suffix: "6 - 7(b9)", chordName: "F6 - D7(b9)", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 9, 12], scaleSuggestion: "Mayor 6ª disminuida de Fa", harmonicAnalysis: "F6 tónica bebop" },
          { measure: 12, degree: "ii7 - V7b9", suffix: "m7 - 7(b9)", chordName: "Gm7 - C7(b9)", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 7, 10], scaleSuggestion: "Turnaround Barry Harris", harmonicAnalysis: "Turnaround de 6ª y disminuido" }
        ],
        instrumentTips: {
          piano: "En compás 6, toca las inversiones de B°7 cada dos tiempos moviendo la mano por terceras menores.",
          guitar: "Forma de disminuido en trastes 6, 9 y 12 en compás 6.",
          bass: "Enfatiza el bajo Bb → B → C en los compases 5 a 7.",
          melodic: "Usa la escala bebop de dominante (1 2 3 4 5 6 b7 7) enfatizando la nota cromática de paso en tiempo débil."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets",
        author: "Ted Greene / Joe Pass",
        authorRole: "Ted Greene",
        tagline: "Drops 2 y Shell Voicings con movimiento mínimo de voces",
        description: "Contrapunto de voces con conducción rigurosa entre las notas guía del blues.",
        keyPedagogy: "La 7ª de F7 (Eb) resuelve descendiendo a la 3ª de Bb7 (D), y la 3ª de F7 (A) se convierte en la 7ª de Bb7 (Ab).",
        chords: [
          { measure: 1, degree: "I7 (Drop 2)", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Drop 2 abierto" },
          { measure: 2, degree: "IV7 (Drop 2)", suffix: "7", chordName: "Bb7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 10], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Eb desciende a D" },
          { measure: 3, degree: "I7 (Drop 2)", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Mixolidio", harmonicAnalysis: "D asciende a Eb" },
          { measure: 4, degree: "I7 (Drop 2)", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Voz superior en Eb" },
          { measure: 5, degree: "IV7 (Drop 2)", suffix: "7", chordName: "Bb7", rootOffset: 5, durationBeats: 4, voicing: [-7, 2, 5, 8, 10], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Resolución" },
          { measure: 6, degree: "#IV°7 (Drop 2)", suffix: "°7", chordName: "B°7", rootOffset: 6, durationBeats: 4, voicing: [-6, 2, 5, 8, 11], scaleSuggestion: "Disminuida", harmonicAnalysis: "Bajo cromático en B" },
          { measure: 7, degree: "I7 (Drop 2)", suffix: "7", chordName: "F7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 15], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Llegada" },
          { measure: 8, degree: "VI7 (Drop 2)", suffix: "7(b9)", chordName: "D7(b9)", rootOffset: 9, durationBeats: 4, voicing: [-3, 3, 6, 9, 12], scaleSuggestion: "Alterada", harmonicAnalysis: "Conducción a Gm7" },
          { measure: 9, degree: "ii7 (Drop 2)", suffix: "m7", chordName: "Gm7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 7, 10], scaleSuggestion: "Dórico", harmonicAnalysis: "ii menor" },
          { measure: 10, degree: "V7 (Drop 2)", suffix: "7", chordName: "C7", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 7, 10, 14], scaleSuggestion: "Mixolidio", harmonicAnalysis: "V dominante" },
          { measure: 11, degree: "I7 - VI7 (Drop 2)", suffix: "7 - 7", chordName: "F7 - D7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 10, 14], scaleSuggestion: "Turnaround", harmonicAnalysis: "Turnaround suave" },
          { measure: 12, degree: "ii7 - V7 (Drop 2)", suffix: "m7 - 7", chordName: "Gm7 - C7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 7, 10], scaleSuggestion: "Turnaround", harmonicAnalysis: "Cierre" }
        ],
        instrumentTips: {
          piano: "Shell Voicings (1-7 y 1-3) para acompañar cantantes o vientos con limpieza absoluta.",
          guitar: "Ted Greene: Set 5-4-3-2 de Drops 2 con mínimo movimiento de dedos.",
          bass: "Camina con notas de paso cromáticas directas hacia el tiempo 1 de cada acorde.",
          melodic: "Jerry Bergonzi: Enfócate en las notas guía (terceras y séptimas) y sus aproximaciones por encima y por debajo."
        }
      }
    }
  },

  // 7. RHYTHM CHANGES EN Bb
  {
    id: "rhythm_changes_bb",
    title: "Rhythm Changes en Bb",
    composer: "George Gershwin (I Got Rhythm)",
    year: 1930,
    style: "Bebop",
    defaultKeyRoot: 10, // Sib mayor
    defaultKeyName: "Sib Mayor (AABA de 32 compases)",
    defaultBpm: 180,
    timeSignature: "4/4",
    form: "AABA (32 compases)",
    historicalContext: "La progresión más grabada en la historia del jazz después del blues de 12 compases (Anthropology, Oleo, Dexterity, Cottontail).",
    analysisOverview: "Sección A: Turnaround continuo I-vi-ii-V en Sib mayor. Sección B (Puente): Cadena de dominantes secundarios por cuartas (D7 → G7 → C7 → F7, dos compases c/u).",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Gershwin / Bebop Standard",
        authorRole: "Real Book",
        tagline: "Turnaround I-vi-ii-V en A y puente de dominantes por cuartas en B",
        description: "El formato tradicional de Rhythm Changes en Sib.",
        keyPedagogy: "El puente de 8 compases modula a través del ciclo de dominantes por cuartas (III7 → VI7 → II7 → V7) antes de regresar a la sección A.",
        chords: [
          { measure: 1, degree: "IΔ7 - vi7", suffix: "maj7 - m7", chordName: "Bbmaj7 - Gm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 9, 14], scaleSuggestion: "Jónico / Dórico", harmonicAnalysis: "I a vi en Sib" },
          { measure: 2, degree: "ii7 - V7", suffix: "m7 - 7", chordName: "Cm7 - F7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Dórico / Mixolidio", harmonicAnalysis: "ii a V7 hacia Sib" },
          { measure: 3, degree: "IΔ7 - vi7", suffix: "maj7 - m7", chordName: "Bbmaj7 - Gm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 9, 14], scaleSuggestion: "Jónico / Dórico", harmonicAnalysis: "Repetición del ciclo" },
          { measure: 4, degree: "v7 - I7", suffix: "m7 - 7", chordName: "Fm7 - Bb7", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 8, 10], scaleSuggestion: "ii-V hacia Eb", harmonicAnalysis: "Preparación para el compás 5" },
          { measure: 5, degree: "IVΔ7", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 10, 14], scaleSuggestion: "Lidio de Mib", harmonicAnalysis: "Llegada al IV mayor" },
          { measure: 6, degree: "#IV°7", suffix: "°7", chordName: "Edim7", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 4, 7, 10], scaleSuggestion: "Disminuida de Mi", harmonicAnalysis: "Disminuido de paso cromático hacia Bb/F" },
          { measure: 7, degree: "I/5 - vi7", suffix: "maj7 - 7", chordName: "Bb/F - G7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 9, 14], scaleSuggestion: "Jónico y Alterada", harmonicAnalysis: "Cadencia de cierre de A" },
          { measure: 8, degree: "ii7 - V7", suffix: "m7 - 7", chordName: "Cm7 - F7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Turnaround", harmonicAnalysis: "Reinicio de A o paso a B" }
        ],
        instrumentTips: {
          piano: "En tempo rápido (up-tempo), toca los acordes con comping sincopado y ligero en tiempos 2 y 4.",
          guitar: "Freddie Green 4 al suelo: apaga las notas con la palma izquierda para dar percusión swing.",
          bass: "En sección A toca en dosillos (two-feel) en la primera vuelta y pasa a 4 cuartos (walking) en la segunda.",
          melodic: "Aprende el vocabulario canónico de Charlie Parker sobre el turnaround I-VI-ii-V."
        }
      },
      levine: {
        id: "levine",
        name: "Sustitutos de Tritono & Coltrane Changes",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "SubV7 en el turnaround y puente con dominantes alterados",
        description: "Reemplazo de los dominantes primarios por sustitutos de tritono y dominantes alterados.",
        keyPedagogy: "G7 es sustituido por Db7, y F7 es sustituido por B7, generando un bajo cromático continuo.",
        chords: [
          { measure: 1, degree: "IΔ7 - SubV/ii", suffix: "maj7 - 7(#11)", chordName: "Bbmaj7 - Db7(#11)", rootOffset: 0, durationBeats: 4, voicing: [-12, 1, 5, 9, 14], scaleSuggestion: "Lidia Dominante de Reb", harmonicAnalysis: "Db7 como sustituto de G7" },
          { measure: 2, degree: "ii7 - SubV", suffix: "m7 - 7(#11)", chordName: "Cm7 - B7(#11)", rootOffset: 2, durationBeats: 4, voicing: [-10, -1, 3, 7, 10], scaleSuggestion: "Lidia Dominante de Si", harmonicAnalysis: "B7 como sustituto de F7" },
          { measure: 3, degree: "IΔ7 - SubV/ii", suffix: "maj7 - 7(#11)", chordName: "Bbmaj7 - Db7(#11)", rootOffset: 0, durationBeats: 4, voicing: [-12, 1, 5, 9, 14], scaleSuggestion: "Lidia Dominante de Reb", harmonicAnalysis: "Bajo cromático Bb → Db → C → B" },
          { measure: 4, degree: "v7 - SubV/IV", suffix: "m7 - 7(#11)", chordName: "Fm7 - E7(#11)", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 4, 8, 11], scaleSuggestion: "Lidia Dominante de Mi", harmonicAnalysis: "E7 sustituto hacia Ebmaj7" },
          { measure: 5, degree: "IVΔ7", suffix: "maj7(#11)", chordName: "Ebmaj7(#11)", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 10, 14], scaleSuggestion: "Lidia de Mib", harmonicAnalysis: "Ebmaj7 brillante" },
          { measure: 6, degree: "iv7 - bVII7", suffix: "m7 - 7", chordName: "Ebm7 - Ab7", rootOffset: 5, durationBeats: 4, voicing: [-7, 1, 5, 8, 10], scaleSuggestion: "Dórico y Mixolidio", harmonicAnalysis: "Cadencia menor hacia Bb" },
          { measure: 7, degree: "IΔ7 - SubV/ii", suffix: "maj7 - 7alt", chordName: "Bbmaj7 - Db7alt", rootOffset: 0, durationBeats: 4, voicing: [-12, 1, 5, 9, 14], scaleSuggestion: "Alterada", harmonicAnalysis: "Cadencia de cierre cromático" },
          { measure: 8, degree: "ii7 - SubV", suffix: "m7 - 7alt", chordName: "Cm7 - B7alt", rootOffset: 2, durationBeats: 4, voicing: [-10, -1, 3, 7, 10], scaleSuggestion: "Alterada", harmonicAnalysis: "Reinicio" }
        ],
        instrumentTips: {
          piano: "Upper Structures: sobre Db7 toca tríada de Eb mayor (U.S. II).",
          guitar: "Drop 2 en cuerdas intermedias con tritonos activos.",
          bass: "Enfatiza el bajo cromático Bb → Db → C → B → Bb.",
          melodic: "Jerry Bergonzi: Aplica celdas melódicas lidias dominantes en los sustitutos de tritono."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris Bebop Turnaround de 6ª y Disminuidos",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Bb6 - B°7 - Cm7 - C#°7 - Dm7 - D#°7",
        description: "El turnaround canónico de Barry Harris: la escala mayor de sexta disminuida armonizada en movimiento ascendente continuo.",
        keyPedagogy: "Cada acorde diatónico se enlaza con su disminuido de paso por medio tono ascendente.",
        chords: [
          { measure: 1, degree: "I6 - °7", suffix: "6 - °7", chordName: "Bb6 - B°7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 7, 10], scaleSuggestion: "Mayor 6ª disminuida de Sib", harmonicAnalysis: "Bb6 alternado con B disminuido" },
          { measure: 2, degree: "ii7 - °7", suffix: "m7 - °7", chordName: "Cm7 - C#°7", rootOffset: 2, durationBeats: 4, voicing: [-10, 1, 4, 7, 10], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Cm7 con C# disminuido" },
          { measure: 3, degree: "iii7 - °7", suffix: "m7 - °7", chordName: "Dm7 - D#°7", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 6, 9], scaleSuggestion: "Disminuido de paso", harmonicAnalysis: "Dm7 con D# disminuido" },
          { measure: 4, degree: "v7 - I7b9", suffix: "m7 - 7(b9)", chordName: "Fm7 - Bb7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 8, 10], scaleSuggestion: "D°7 simétrico", harmonicAnalysis: "ii-V con disminuido hacia Eb" },
          { measure: 5, degree: "IV6 - IV°", suffix: "6 - °7", chordName: "Eb6 - E°7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 10, 12], scaleSuggestion: "Mayor 6ª disminuida de Mib", harmonicAnalysis: "Eb6 con E disminuido" },
          { measure: 6, degree: "#IV°7", suffix: "°7", chordName: "Edim7", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 4, 7, 10], scaleSuggestion: "Disminuida de Mi", harmonicAnalysis: "Disminuido de paso hacia Bb" },
          { measure: 7, degree: "I6 - VI7b9", suffix: "6 - 7(b9)", chordName: "Bb6 - G7(b9)", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 7, 10], scaleSuggestion: "B°7 simétrico", harmonicAnalysis: "G7b9 pensado como B disminuido" },
          { measure: 8, degree: "ii7 - V7b9", suffix: "m7 - 7(b9)", chordName: "Cm7 - F7(b9)", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "A°7 simétrico", harmonicAnalysis: "Turnaround de cierre" }
        ],
        instrumentTips: {
          piano: "Mueve los bloques de 4 notas de Barry Harris ascendiendo por el diapasón traste a traste.",
          guitar: "Formas de acordes de 6ª y disminuidos en cuerdas 4-3-2-1 con movimiento continuo.",
          bass: "Bajo ascendente cromático: Bb → B → C → C# → D.",
          melodic: "Aplica las reglas de notas de paso de Barry Harris en la escala mayor de 6ª disminuida."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets",
        author: "Ted Greene",
        authorRole: "Ted Greene",
        tagline: "Drops 2 en up-tempo y conducción suave de notas guía",
        description: "Optimización de digitación para tocar Rhythm Changes a tempos rápidos con mínimo esfuerzo físico.",
        keyPedagogy: "Los voicings se concentran en un área de no más de 3 trastes para permitir agilidad a 200+ BPM.",
        chords: [
          { measure: 1, degree: "IΔ7 - vi7 (Drop 2)", suffix: "maj7 - m7", chordName: "Bbmaj7 - Gm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 9, 14], scaleSuggestion: "Jónico", harmonicAnalysis: "Drop 2 cerrado" },
          { measure: 2, degree: "ii7 - V7 (Drop 2)", suffix: "m7 - 7", chordName: "Cm7 - F7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Conducción mínima" },
          { measure: 3, degree: "IΔ7 - vi7 (Drop 2)", suffix: "maj7 - m7", chordName: "Bbmaj7 - Gm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 9, 14], scaleSuggestion: "Jónico", harmonicAnalysis: "Drop 2" },
          { measure: 4, degree: "v7 - I7 (Drop 2)", suffix: "m7 - 7", chordName: "Fm7 - Bb7", rootOffset: 7, durationBeats: 4, voicing: [-5, 2, 5, 8, 10], scaleSuggestion: "Mixolidio", harmonicAnalysis: "Paso al IV" },
          { measure: 5, degree: "IVΔ7 (Drop 2)", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 5, durationBeats: 4, voicing: [-7, 3, 7, 10, 14], scaleSuggestion: "Lidio", harmonicAnalysis: "Resolución" },
          { measure: 6, degree: "#IV°7 (Drop 2)", suffix: "°7", chordName: "Edim7", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 4, 7, 10], scaleSuggestion: "Disminuida", harmonicAnalysis: "Disminuido" },
          { measure: 7, degree: "I/5 - VI7 (Drop 2)", suffix: "maj7 - 7", chordName: "Bb/F - G7", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 5, 9, 14], scaleSuggestion: "Alterada", harmonicAnalysis: "Cadencia" },
          { measure: 8, degree: "ii7 - V7 (Drop 2)", suffix: "m7 - 7", chordName: "Cm7 - F7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Turnaround", harmonicAnalysis: "Turnaround" }
        ],
        instrumentTips: {
          piano: "Comping Rootless en registro de tenor con acordes sincopados cortos.",
          guitar: "Ted Greene: Set 4-3-2-1 con cejilla fija en traste 3.",
          bass: "Walking bass sólido con notas muertas (ghost notes) en los contratiempos.",
          melodic: "Jerry Bergonzi: Conecta las notas guía de cada acorde con arpegios ascendentes y escalas descendentes."
        }
      }
    }
  },

  // 8. GIANT STEPS
  {
    id: "giant_steps",
    title: "Giant Steps",
    composer: "John Coltrane",
    year: 1959,
    style: "Bebop",
    defaultKeyRoot: 11, // Si mayor
    defaultKeyName: "Si Mayor (Ciclo Coltrane de 3 centros tonales: Si, Sol, Mib)",
    defaultBpm: 220,
    timeSignature: "4/4",
    form: "Forma continua de 16 compases",
    historicalContext: "El Everest de la teoría armónica del jazz moderno. Publicado en 1960 en el álbum homónimo, revolucionó la improvisación al dividir la octava en tres partes iguales (terceras mayores: Si - Sol - Mib).",
    analysisOverview: "Estructura de 16 compases que pivota rápidamente entre Si mayor, Sol mayor y Mib mayor mediante dominantes secundarios y cadencias ii-V sin tiempo para descansar.",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "John Coltrane / Giant Steps",
        authorRole: "Real Book",
        tagline: "El Ciclo Coltrane canónico en 3 centros tonales equidistantes",
        description: "La estructura original tal como fue grabada por John Coltrane y Tommy Flanagan en 1959.",
        keyPedagogy: "Las tres tonalidades (B, G, Eb) forman un triángulo equilátero en el círculo de quintas, dividiendo los 12 semitonos en tres tercios exactos de 4 semitonos.",
        chords: [
          { measure: 1, degree: "IΔ7 - V7/bVI", suffix: "maj7 - 7", chordName: "Bmaj7 - D7", rootOffset: 0, durationBeats: 4, voicing: [-1, 3, 6, 11, 14], scaleSuggestion: "Jónico y Mixolidio", harmonicAnalysis: "Bmaj7 modula a Sol mayor vía D7" },
          { measure: 2, degree: "IΔ7/bVI - V7/III", suffix: "maj7 - 7", chordName: "Gmaj7 - Bb7", rootOffset: 8, durationBeats: 4, voicing: [-4, 0, 3, 7, 11], scaleSuggestion: "Jónico y Mixolidio", harmonicAnalysis: "Gmaj7 modula a Mib mayor vía Bb7" },
          { measure: 3, degree: "IΔ7/III", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 7, 10], scaleSuggestion: "Lidio de Mib", harmonicAnalysis: "Ebmaj7 resolución de dos compases" },
          { measure: 4, degree: "ii7 - V7/bVI", suffix: "m7 - 7", chordName: "Am7 - D7", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 9, 12], scaleSuggestion: "Dórico y Mixolidio", harmonicAnalysis: "ii-V hacia Sol mayor" },
          { measure: 5, degree: "IΔ7/bVI - V7/III", suffix: "maj7 - 7", chordName: "Gmaj7 - Bb7", rootOffset: 8, durationBeats: 4, voicing: [-4, 0, 3, 7, 11], scaleSuggestion: "Jónico y Mixolidio", harmonicAnalysis: "Gmaj7 a Bb7 hacia Mib" },
          { measure: 6, degree: "IΔ7/III - V7", suffix: "maj7 - 7", chordName: "Ebmaj7 - F#7", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 7, 10], scaleSuggestion: "Jónico y Mixolidio", harmonicAnalysis: "Ebmaj7 a F#7 hacia Si" },
          { measure: 7, degree: "IΔ7", suffix: "maj7", chordName: "Bmaj7", rootOffset: 0, durationBeats: 4, voicing: [-1, 3, 6, 11, 14], scaleSuggestion: "Jónico de Si", harmonicAnalysis: "Retorno a la tónica Si mayor" },
          { measure: 8, degree: "ii7 - V7/III", suffix: "m7 - 7", chordName: "Fm7 - Bb7", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 5, 8, 10], scaleSuggestion: "Dórico y Mixolidio", harmonicAnalysis: "ii-V hacia Mib mayor" }
        ],
        instrumentTips: {
          piano: "En compases de dos acordes, toca la fundamental en tiempo 1 con mano izq y voicing abierto en tiempo 2 con mano der.",
          guitar: "Formas cerradas de 3 notas (fundamental, 3ª y 7ª) para permitir saltos rápidos a tempos sobre 200 BPM.",
          bass: "Enfatiza las tónicas en el tiempo 1 y 3 para asentar los veloces cambios de tonalidad.",
          melodic: "Fórmulas melódicas digitales 1-2-3-5 sobre cada acorde, tal como las practicaba John Coltrane."
        }
      },
      levine: {
        id: "levine",
        name: "Análisis de Estructuras Pentatónicas & Cuartales",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "Pentatónicas mayores sobre cada centro tonal y voicings de cuarta",
        description: "Mark Levine explica cómo abordar la velocidad de Giant Steps utilizando tres pentatónicas mayores separadas por terceras mayores.",
        keyPedagogy: "En lugar de pensar en 16 acordes distintos, el músico improvisa alternando únicamente las pentatónicas de Si, Sol y Mib.",
        chords: [
          { measure: 1, degree: "IΔ7 - SubV/bVI", suffix: "maj7 - 7(#11)", chordName: "Bmaj7 - Ab7(#11)", rootOffset: 0, durationBeats: 4, voicing: [-1, 3, 6, 11, 14], scaleSuggestion: "Pentatónica de Si / Lidia Dom de Lab", harmonicAnalysis: "Sustituto de tritono hacia Sol" },
          { measure: 2, degree: "IΔ7/bVI - SubV/III", suffix: "maj7 - 7(#11)", chordName: "Gmaj7 - E7(#11)", rootOffset: 8, durationBeats: 4, voicing: [-4, 0, 3, 7, 11], scaleSuggestion: "Pentatónica de Sol / Lidia Dom de Mi", harmonicAnalysis: "Sustituto de tritono hacia Mib" },
          { measure: 3, degree: "IΔ7/III", suffix: "maj9", chordName: "Ebmaj9", rootOffset: 4, durationBeats: 4, voicing: [-8, 2, 5, 7, 10], scaleSuggestion: "Pentatónica de Mib", harmonicAnalysis: "Resolución de reposo cuartal" },
          { measure: 4, degree: "ii7 - SubV", suffix: "m7 - 7(#11)", chordName: "Am7 - Ab7(#11)", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 9, 12], scaleSuggestion: "Lidia Dominante de Lab", harmonicAnalysis: "Cadencia cromática hacia Sol" },
          { measure: 5, degree: "IΔ7/bVI - SubV", suffix: "maj7 - 7(#11)", chordName: "Gmaj7 - E7(#11)", rootOffset: 8, durationBeats: 4, voicing: [-4, 0, 3, 7, 11], scaleSuggestion: "Lidia Dominante de Mi", harmonicAnalysis: "Hacia Mib" },
          { measure: 6, degree: "IΔ7/III - SubV", suffix: "maj7 - 7(#11)", chordName: "Ebmaj7 - C7(#11)", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 7, 10], scaleSuggestion: "Lidia Dominante de Do", harmonicAnalysis: "Hacia Si" },
          { measure: 7, degree: "IΔ7", suffix: "maj9", chordName: "Bmaj9", rootOffset: 0, durationBeats: 4, voicing: [-1, 1, 4, 6, 11], scaleSuggestion: "Pentatónica de Si", harmonicAnalysis: "Tónica" },
          { measure: 8, degree: "ii7 - SubV", suffix: "m7 - 7(#11)", chordName: "Fm7 - E7(#11)", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 5, 8, 10], scaleSuggestion: "Lidia Dominante de Mi", harmonicAnalysis: "Hacia Mib" }
        ],
        instrumentTips: {
          piano: "Voicings de cuartas justas tipo McCoy Tyner para cada uno de los tres centros tonales.",
          guitar: "Arpegios pentatónicos en una sola posición conectando las notas pivote.",
          bass: "Camina con notas pedal en los acordes de llegada y aproximaciones cromáticas.",
          melodic: "Superpón la pentatónica mayor construida desde la 5ª justa de cada acorde de resolución."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris Conexión de 6ªs Disminuidas en Giant Steps",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Resolución de dominantes a través de acordes disminuidos hermanos",
        description: "Enfoque Barry Harris para conectar los tres centros tonales utilizando las escalas de sexta disminuida de Si, Sol y Mib.",
        keyPedagogy: "Cada acorde dominante se ejecuta a través de su disminuido simétrico, facilitando la improvisación lineal rápida.",
        chords: [
          { measure: 1, degree: "I6 - V7b9", suffix: "6 - 7(b9)", chordName: "B6 - D7(b9)", rootOffset: 0, durationBeats: 4, voicing: [-1, 3, 6, 8, 11], scaleSuggestion: "Mayor 6ª disminuida de Si y F#°7", harmonicAnalysis: "B6 hacia Sol" },
          { measure: 2, degree: "I6/bVI - V7b9", suffix: "6 - 7(b9)", chordName: "G6 - Bb7(b9)", rootOffset: 8, durationBeats: 4, voicing: [-4, 0, 4, 7, 11], scaleSuggestion: "Mayor 6ª disminuida de Sol y D°7", harmonicAnalysis: "G6 hacia Mib" },
          { measure: 3, degree: "I6/III", suffix: "6", chordName: "Eb6", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 7, 10], scaleSuggestion: "Mayor 6ª disminuida de Mib", harmonicAnalysis: "Eb6 reposo" },
          { measure: 4, degree: "ii6 - V7b9", suffix: "m6 - 7(b9)", chordName: "Am6 - D7(b9)", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 9, 12], scaleSuggestion: "Menor 6ª disminuida de La", harmonicAnalysis: "Hacia Sol" },
          { measure: 5, degree: "I6/bVI - V7b9", suffix: "6 - 7(b9)", chordName: "G6 - Bb7(b9)", rootOffset: 8, durationBeats: 4, voicing: [-4, 0, 4, 7, 11], scaleSuggestion: "Mayor 6ª disminuida de Sol", harmonicAnalysis: "Hacia Mib" },
          { measure: 6, degree: "I6/III - V7b9", suffix: "6 - 7(b9)", chordName: "Eb6 - F#7(b9)", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 7, 10], scaleSuggestion: "Mayor 6ª disminuida de Mib", harmonicAnalysis: "Hacia Si" },
          { measure: 7, degree: "I6", suffix: "6", chordName: "B6", rootOffset: 0, durationBeats: 4, voicing: [-1, 3, 6, 8, 11], scaleSuggestion: "Mayor 6ª disminuida de Si", harmonicAnalysis: "Retorno a Si6" },
          { measure: 8, degree: "ii6 - V7b9", suffix: "m6 - 7(b9)", chordName: "Fm6 - Bb7(b9)", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 5, 8, 10], scaleSuggestion: "Menor 6ª disminuida de Fa", harmonicAnalysis: "Hacia Mib" }
        ],
        instrumentTips: {
          piano: "Toca el acorde de 6ª en tiempo 1 y su disminuido asociado en tiempo 2.",
          guitar: "Digitaciones simétricas de disminuidos que se mueven de a 3 trastes.",
          bass: "Enfócate en la nota fundamental y su aproximación por semitono inferior.",
          melodic: "Aplica la regla de notas añadidas de Barry Harris sobre las 3 escalas de sexta."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets",
        author: "Ted Greene",
        authorRole: "Ted Greene",
        tagline: "Drops 2 y conducción estricta de notas guía a tempo veloz",
        description: "Cómo dominar los cambios de Giant Steps mediante la mínima distancia entre posiciones en el diapasón.",
        keyPedagogy: "Las notas guía de los dominantes conducen directamente a la 3ª del siguiente acorde de llegada.",
        chords: [
          { measure: 1, degree: "IΔ7 - V7 (Drop 2)", suffix: "maj7 - 7", chordName: "Bmaj7 - D7", rootOffset: 0, durationBeats: 4, voicing: [-1, 3, 6, 11, 14], scaleSuggestion: "Jónico y Mixolidio", harmonicAnalysis: "Drop 2 cerrado" },
          { measure: 2, degree: "IΔ7 - V7 (Drop 2)", suffix: "maj7 - 7", chordName: "Gmaj7 - Bb7", rootOffset: 8, durationBeats: 4, voicing: [-4, 0, 3, 7, 11], scaleSuggestion: "Jónico y Mixolidio", harmonicAnalysis: "Drop 2 cerrado" },
          { measure: 3, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Ebmaj7", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 7, 10], scaleSuggestion: "Lidio", harmonicAnalysis: "Drop 2 dos compases" },
          { measure: 4, degree: "ii7 - V7 (Drop 2)", suffix: "m7 - 7", chordName: "Am7 - D7", rootOffset: 10, durationBeats: 4, voicing: [-2, 2, 5, 9, 12], scaleSuggestion: "Dórico y Mixolidio", harmonicAnalysis: "ii-V suave" },
          { measure: 5, degree: "IΔ7 - V7 (Drop 2)", suffix: "maj7 - 7", chordName: "Gmaj7 - Bb7", rootOffset: 8, durationBeats: 4, voicing: [-4, 0, 3, 7, 11], scaleSuggestion: "Jónico y Mixolidio", harmonicAnalysis: "Hacia Mib" },
          { measure: 6, degree: "IΔ7 - V7 (Drop 2)", suffix: "maj7 - 7", chordName: "Ebmaj7 - F#7", rootOffset: 4, durationBeats: 4, voicing: [-8, 0, 3, 7, 10], scaleSuggestion: "Jónico y Mixolidio", harmonicAnalysis: "Hacia Si" },
          { measure: 7, degree: "IΔ7 (Drop 2)", suffix: "maj7", chordName: "Bmaj7", rootOffset: 0, durationBeats: 4, voicing: [-1, 3, 6, 11, 14], scaleSuggestion: "Jónico", harmonicAnalysis: "Llegada" },
          { measure: 8, degree: "ii7 - V7 (Drop 2)", suffix: "m7 - 7", chordName: "Fm7 - Bb7", rootOffset: 6, durationBeats: 4, voicing: [-6, 1, 5, 8, 10], scaleSuggestion: "Dórico y Mixolidio", harmonicAnalysis: "Turnaround" }
        ],
        instrumentTips: {
          piano: "Voicings Rootless Bill Evans en registro medio para no saturar con el bajo.",
          guitar: "Ted Greene: Mantén la posición entre trastes 5 y 8 sin deslizar la mano por el mástil.",
          bass: "Toca con articulación staccato para mantener la claridad a tempos rápidos.",
          melodic: "Jerry Bergonzi: Aplica la fórmula melódica 1-2-3-5 sobre cada acorde mayor."
        }
      }
    }
  },

  // 9. II–V–I MAYOR (CADENCIA JAZZ FUNDAMENTAL)
  {
    id: "ii_v_i_major",
    title: "II–V–I Mayor (Cadencia Jazz Fundamental)",
    composer: "Progresión Diatónica Tradicional",
    year: 1920,
    style: "Swing",
    defaultKeyRoot: 0, // Do mayor
    defaultKeyName: "Do Mayor (Dm7 → G7 → Cmaj7)",
    defaultBpm: 120,
    timeSignature: "4/4",
    form: "Ciclo de 4 compases",
    historicalContext: "La progresión más importante de la música occidental y la columna vertebral del repertorio jazzístico. Ocupa más del 70% de los cambios armónicos del cancionero popular estadounidense.",
    analysisOverview: "Compás 1: Dm7 (ii7). Compás 2: G7 (V7). Compases 3-4: Cmaj7 (IΔ7).",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Diatonic Standard",
        authorRole: "Real Book",
        tagline: "Cadencia diatónica canónica en 4 compases",
        description: "La forma clásica de la cadencia mayor sin notas cromáticas añadidas.",
        keyPedagogy: "La séptima del Dm7 (C) resuelve bajando por semitono a la tercera del G7 (B). La séptima del G7 (F) resuelve bajando por semitono a la tercera del Cmaj7 (E).",
        chords: [
          { measure: 1, degree: "ii7", suffix: "m7", chordName: "Dm7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 9, 12], scaleSuggestion: "Dórico de Re", harmonicAnalysis: "Subdominante diatónico (ii7)" },
          { measure: 2, degree: "V7", suffix: "7", chordName: "G7", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 9, 11, 14], scaleSuggestion: "Mixolidio de Sol", harmonicAnalysis: "Dominante diatónico con tritono B-F" },
          { measure: 3, degree: "IΔ7", suffix: "maj7", chordName: "Cmaj7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 11, 14], scaleSuggestion: "Jónico de Do", harmonicAnalysis: "Resolución tónica" },
          { measure: 4, degree: "IΔ7", suffix: "maj7", chordName: "Cmaj7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 11, 14], scaleSuggestion: "Lidio de Do", harmonicAnalysis: "Prolongación tónica" }
        ],
        instrumentTips: {
          piano: "Voicing Tipo A: Mano izquierda toca 3-5-7-9 en Dm7 (F-A-C-E) y resuelve a 7-9-3-13 en G7 (F-A-B-E).",
          guitar: "Drop 2 en cuerdas 4-3-2-1: F-C-E-A (Dm9) a F-B-D-A (G9) a E-B-D-G (Cmaj9).",
          bass: "Tónica en 1, 5ª en 2, nota de escala en 3 y aproximación cromática en 4.",
          melodic: "Conduce la 3ª de Dm7 (F) hacia la 7ª de G7 (F) y la 3ª de G7 (B) hacia la 7ª de Cmaj7 (B)."
        }
      },
      levine: {
        id: "levine",
        name: "Sustitución de Tritono SubV7(#11) (Mark Levine)",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "Dm7 → Db7(#11) → Cmaj7(#11) con bajo cromático",
        description: "Reemplazo del acorde dominante G7 por su sustituto de tritono Db7(#11).",
        keyPedagogy: "El bajo baja cromáticamente D → Db → C, y el acorde Db7 comparte el mismo tritono F-B/Cb que el G7 original.",
        chords: [
          { measure: 1, degree: "ii7", suffix: "m9", chordName: "Dm9", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 9, 12], scaleSuggestion: "Dórico de Re", harmonicAnalysis: "ii con tensión 9ª" },
          { measure: 2, degree: "SubV7(#11)", suffix: "7(#11)", chordName: "Db7(#11)", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 5, 7, 11], scaleSuggestion: "Lidia Dominante de Reb", harmonicAnalysis: "Sustituto de tritono con sonido brillante de #11 (Sol)" },
          { measure: 3, degree: "IΔ7(#11)", suffix: "maj7(#11)", chordName: "Cmaj7(#11)", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 6, 11, 14], scaleSuggestion: "Lidia de Do", harmonicAnalysis: "Resolución tónica con color lidio" },
          { measure: 4, degree: "IΔ7", suffix: "maj9", chordName: "Cmaj9", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 4, 7, 11], scaleSuggestion: "Jónico de Do", harmonicAnalysis: "Reposo tónico" }
        ],
        instrumentTips: {
          piano: "Upper Structure: Sobre Db7, toca la tríada de Eb mayor (U.S. II) en mano derecha.",
          guitar: "Drop 3 con fundamental en 5ª cuerda y tritonos en cuerdas 4 y 3.",
          bass: "Enfatiza el descenso cromático en redondas: Re → Reb → Do.",
          melodic: "Jerry Bergonzi: Aplica la escala lidia dominante de Reb (Reb Mib Fa Sol Lab Sib Dob)."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris Movimiento de 6ª y Disminuidos",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Dm7 → D#°7 → Em7 → A7b9 → Dm7 → G7b9 → C6",
        description: "Barry Harris expande la cadencia ii-V intercalando acordes disminuidos simétricos de paso.",
        keyPedagogy: "El acorde final se concibe como C6 en lugar de Cmaj7, permitiendo alternar C6 con B°7 indefinidamente.",
        chords: [
          { measure: 1, degree: "ii7 - °7", suffix: "m7 - °7", chordName: "Dm7 - D#°7", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Menor 6ª disminuida de Re", harmonicAnalysis: "Dm7 con disminuido de paso ascendente" },
          { measure: 2, degree: "V7b9 (B°7)", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "B°7 simétrico", harmonicAnalysis: "G7b9 pensado como B disminuido completo" },
          { measure: 3, degree: "I6 - °7", suffix: "6 - °7", chordName: "C6 - B°7", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 9, 14], scaleSuggestion: "Mayor 6ª disminuida de Do", harmonicAnalysis: "C6 alternado con su disminuido hermano B°7" },
          { measure: 4, degree: "I6", suffix: "6", chordName: "C6", rootOffset: 0, durationBeats: 4, voicing: [-12, 4, 7, 9, 14], scaleSuggestion: "Mayor 6ª disminuida de Do", harmonicAnalysis: "Resolución bebop definitiva" }
        ],
        instrumentTips: {
          piano: "Mueve los acordes de C6 y B°7 enDrop 2 arriba y abajo del teclado.",
          guitar: "Formas de 4 notas en cuerdas 5-4-3-2 sin quintas.",
          bass: "Enfatiza el semitono B → C en la resolución.",
          melodic: "Usa la escala mayor de 6ª disminuida de Do (Do Re Mi Fa Sol Lab La Si)."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets (Ted Greene)",
        author: "Ted Greene",
        authorRole: "Ted Greene",
        tagline: "Drops 2 en cuerdas 4-3-2-1 con conducción estricta",
        description: "El modelo definitivo de conducción de 4 voces para guitarra y piano.",
        keyPedagogy: "Ninguna voz interna se desplaza más de un semitono o tono entre acordes consecutivos.",
        chords: [
          { measure: 1, degree: "ii7 (Drop 2)", suffix: "m9", chordName: "Dm9", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 9, 12], scaleSuggestion: "Dórico de Re", harmonicAnalysis: "Voz superior en E (9ª)" },
          { measure: 2, degree: "V7 (Drop 2)", suffix: "13", chordName: "G13", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 7, 11, 14], scaleSuggestion: "Mixolidio de Sol", harmonicAnalysis: "La 9ª de Dm (E) se retiene como 13ª de G7" },
          { measure: 3, degree: "IΔ7 (Drop 2)", suffix: "maj9", chordName: "Cmaj9", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 4, 7, 11], scaleSuggestion: "Jónico de Do", harmonicAnalysis: "La 13ª de G7 (E) resuelve a D (9ª de C)" },
          { measure: 4, degree: "I6 (Drop 2)", suffix: "6/9", chordName: "C6/9", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 4, 9, 12], scaleSuggestion: "Lidio de Do", harmonicAnalysis: "Reposo transparente" }
        ],
        instrumentTips: {
          piano: "Rootless Bill Evans Tipo A: 3-5-7-9 (Dm9) a 7-9-3-13 (G13) a 3-5-7-9 (Cmaj9).",
          guitar: "Ted Greene: Set de cuerdas 4-3-2-1, cuerdas 1 y 2 conducen la melodía.",
          bass: "Walking bass suave con contrapunto en tiempo 3.",
          melodic: "Jerry Bergonzi: Celdas melódicas diatónicas conectadas por notas pivote."
        }
      }
    }
  },

  // 10. II–V–I MENOR (CADENCIA JAZZ MENOR)
  {
    id: "ii_v_i_minor",
    title: "II–V–I Menor (Cadencia Jazz Menor)",
    composer: "Progresión Menor Tradicional",
    year: 1930,
    style: "Ballad",
    defaultKeyRoot: 0, // Do menor
    defaultKeyName: "Do menor (Dm7b5 → G7alt → Cm(maj7))",
    defaultBpm: 100,
    timeSignature: "4/4",
    form: "Ciclo de 4 compases",
    historicalContext: "La contraparte dramática y melancólica del II-V-I mayor. Utiliza el acorde semidisminuido (m7b5) y el dominante alterado (7alt) para generar máxima tensión hacia la tónica menor.",
    analysisOverview: "Compás 1: Dm7b5 (iiø). Compás 2: G7alt (V7alt con b9 y b13). Compases 3-4: Cm(maj7) o Cm6.",
    layers: {
      original: {
        id: "original",
        name: "Armonía Original / Real Book",
        author: "Minor Jazz Standard",
        authorRole: "Real Book",
        tagline: "Cadencia menor canónica con m7b5 y dominante alterado",
        description: "El formato canónico de la cadencia menor jazzística.",
        keyPedagogy: "La quinta disminuida de Dm7b5 (Ab) es la novena bemol de G7(b9), actuando como nota común y de gran tensión antes de resolver a la quinta de Cm (G).",
        chords: [
          { measure: 1, degree: "iiø", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio de Re", harmonicAnalysis: "Subdominante menor (iiø)" },
          { measure: 2, degree: "V7alt", suffix: "7(b9,b13)", chordName: "G7alt", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 8, 11, 14], scaleSuggestion: "Alterada de Sol (Superlócria)", harmonicAnalysis: "Dominante con tensiones b9 y b13" },
          { measure: 3, degree: "im7", suffix: "m7", chordName: "Cm7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 10, 14], scaleSuggestion: "Eólico de Do", harmonicAnalysis: "Resolución tónica menor" },
          { measure: 4, degree: "im6", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Melódica menor de Do", harmonicAnalysis: "Color melódico tónico" }
        ],
        instrumentTips: {
          piano: "En mano izquierda toca F-Ab-C en Dm7b5 y F-B-Eb en G7alt sin mover la mano.",
          guitar: "Drop 2 en cuerdas 5-4-3-2 con tónica en 5ª cuerda.",
          bass: "Enfatiza el bajo D → G → C con notas de paso por semitono.",
          melodic: "Usa la escala menor melódica de Lab sobre G7alt (la escala alterada de Sol es el 7º modo de Lab melódica menor)."
        }
      },
      levine: {
        id: "levine",
        name: "Sustituto de Tritono SubV7alt (Mark Levine)",
        author: "Mark Levine",
        authorRole: "Mark Levine",
        tagline: "Dm7b5 → Db7alt → Cm(maj7) con bajo cromático",
        description: "Sustitución de G7alt por Db7alt, permitiendo una resolución cromática directa hacia Cm(maj7).",
        keyPedagogy: "La escala alterada de Db comparte las mismas notas de color que el G7alt pero ofrece un bajo cromático descendente.",
        chords: [
          { measure: 1, degree: "iiø", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio ♮2 de Re", harmonicAnalysis: "iiø con tensión ♮9 (Mi natural)" },
          { measure: 2, degree: "SubV7alt", suffix: "7alt", chordName: "Db7alt", rootOffset: 1, durationBeats: 4, voicing: [-11, 1, 4, 7, 11], scaleSuggestion: "Alterada de Reb", harmonicAnalysis: "Sustituto de tritono alterado" },
          { measure: 3, degree: "imΔ7", suffix: "m(maj7)", chordName: "Cm(maj7)", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 11, 14], scaleSuggestion: "Melódica menor de Do", harmonicAnalysis: "Tónica de menor melódica dramática" },
          { measure: 4, degree: "im6", suffix: "m6/9", chordName: "Cm6/9", rootOffset: 0, durationBeats: 4, voicing: [-12, 2, 3, 7, 9], scaleSuggestion: "Melódica menor", harmonicAnalysis: "Reposo suave" }
        ],
        instrumentTips: {
          piano: "Mano derecha: Tríada de Eb menor sobre Db7alt para un color superalterado rico.",
          guitar: "Drop 2 en cuerdas 4-3-2-1 con el tritono en cuerdas 3 y 2.",
          bass: "Descenso cromático estricto: Re → Reb → Do.",
          melodic: "Jerry Bergonzi: Aplica celdas melódicas de menor melódica sobre cada acorde."
        }
      },
      barry_harris: {
        id: "barry_harris",
        name: "Barry Harris Menor 6ª & Familia de Disminuidos",
        author: "Barry Harris",
        authorRole: "Barry Harris",
        tagline: "Fm6/D → B°7/G → Cm6 → B°7",
        description: "En el sistema de Barry Harris, Dm7b5 es idéntico a Fm6/D, y G7b9 es idéntico a B°7.",
        keyPedagogy: "Toda la cadencia menor se reduce a la interacción entre dos acordes: Fm6 (y su disminuido) y Cm6 (y su disminuido).",
        chords: [
          { measure: 1, degree: "Fm6/D", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Menor 6ª disminuida de Fa sobre Re", harmonicAnalysis: "Regla Barry: m7b5 = m6 en su tercera menor" },
          { measure: 2, degree: "B°7/G", suffix: "7(b9)", chordName: "G7(b9)", rootOffset: 7, durationBeats: 4, voicing: [-5, 5, 8, 11, 14], scaleSuggestion: "B°7 simétrico", harmonicAnalysis: "Dominante pensado puramente como acorde disminuido" },
          { measure: 3, degree: "im6 - °7", suffix: "m6 - °7", chordName: "Cm6 - B°7", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Cm6 alternado con su disminuido de paso" },
          { measure: 4, degree: "im6", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Menor 6ª disminuida de Do", harmonicAnalysis: "Resolución definitiva" }
        ],
        instrumentTips: {
          piano: "Toca las 4 inversiones de B°7 en cada tiempo del compás 2.",
          guitar: "Formas cerradas de 4 cuerdas de Cm6 en trastes 3, 5 y 8.",
          bass: "Enfatiza el bajo B → C en la resolución.",
          melodic: "Usa la escala menor 6ª disminuida de Do (Do Re Mib Fa Sol Lab La Si)."
        }
      },
      voice_leading: {
        id: "voice_leading",
        name: "Conducción de Voces & Drops por Sets (Ted Greene)",
        author: "Ted Greene",
        authorRole: "Ted Greene",
        tagline: "Drops 2 en cuerdas 4-3-2-1 con conducción cromática",
        description: "Contrapunto de 4 voces con resolución semitonal estricta.",
        keyPedagogy: "Ab (5ª de Dm7b5) se retiene como b9 de G7alt y resuelve a G (5ª de Cm). C (7ª de Dm7b5) resuelve a B (3ª de G7) y a C (tónica de Cm).",
        chords: [
          { measure: 1, degree: "iiø (Drop 2)", suffix: "m7b5", chordName: "Dm7b5", rootOffset: 2, durationBeats: 4, voicing: [-10, 2, 5, 8, 12], scaleSuggestion: "Lócrio", harmonicAnalysis: "Voz superior en C" },
          { measure: 2, degree: "V7alt (Drop 2)", suffix: "7(b9,b13)", chordName: "G7(b9,b13)", rootOffset: 7, durationBeats: 4, voicing: [-5, 4, 8, 11, 14], scaleSuggestion: "Alterada", harmonicAnalysis: "C resuelve a B, Ab se retiene" },
          { measure: 3, degree: "imΔ7 (Drop 2)", suffix: "m(maj7)", chordName: "Cm(maj7)", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 11, 14], scaleSuggestion: "Melódica menor", harmonicAnalysis: "B asciende a C o se retiene como 7ª mayor" },
          { measure: 4, degree: "im6 (Drop 2)", suffix: "m6", chordName: "Cm6", rootOffset: 0, durationBeats: 4, voicing: [-12, 3, 7, 9, 14], scaleSuggestion: "Melódica menor", harmonicAnalysis: "Resolución final" }
        ],
        instrumentTips: {
          piano: "Rootless Bill Evans Tipo A: Mano izquierda toca Ab-C-D-F y resuelve a Ab-B-Eb-F.",
          guitar: "Ted Greene: Set 4-3-2-1 con cejilla en traste 3.",
          bass: "Walking bass melancólico con espacio y articulación legato.",
          melodic: "Jerry Bergonzi: Celdas melódicas de menor melódica con notas guía 3ª y 7ª."
        }
      }
    }
  }
];

// Helper to convert standard song layer to a ProgressionPreset for PracticeStudio
export function standardLayerToProgressionPreset(
  standard: StandardSong,
  layerId: ReharmonizationLayerId = "original"
): ProgressionPreset {
  const layer = standard.layers[layerId] ?? standard.layers.original;
  const chords: ProgressionChord[] = layer.chords.map((ch) => ({
    degree: ch.degree,
    suffix: ch.suffix,
    rootOffset: ch.rootOffset,
    voicing: ch.voicing,
    beats: ch.durationBeats
  }));

  return {
    id: `std_${standard.id}_${layerId}`,
    label: `${standard.title} · ${layer.name}`,
    desc: `${standard.composer} (${standard.style}) — ${layer.tagline}`,
    chords
  };
}

// All presets generated from standards for PracticeStudio
export const STANDARDS_PROGRESSION_PRESETS: ProgressionPreset[] = STANDARDS_CORPUS.flatMap((std) => [
  standardLayerToProgressionPreset(std, "original"),
  standardLayerToProgressionPreset(std, "levine"),
  standardLayerToProgressionPreset(std, "barry_harris"),
  standardLayerToProgressionPreset(std, "voice_leading")
]);
