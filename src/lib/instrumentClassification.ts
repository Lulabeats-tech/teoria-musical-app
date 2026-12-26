// src/lib/instrumentClassification.ts
// Clasificación determinista y aislamiento estricto por instrumento + comparativa conceptual cruzada.

import type { InstrumentFocus } from "../context/InstrumentContext";
import type { RoutineMaterial } from "../data/routines";
import type { SyllabusEntry } from "../data/syllabusMap";
import type { FullSection, PracticeConfig, RichGlossaryEntry } from "./data";

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

const GUITAR_RE =
  /\b(guitarra|guitar|diapason|caged|ted greene|sistema v|leavitt|crespo|kingstone|rasguido|bordoneo|manouche|flamenco|pua|sweep|chord melody|cuerdas 1-2-3|cuerdas 2-3-4|trastes|solea|buleria|alegrias)\b/;
const BASS_RE =
  /\b(bajo|contrabajo|bass|walking|friedland|willis|del puerto|simandl|tapping|decimas en el bajo|bajo de acercamiento|linea de bajo|101 bass)\b/;
const MELODIC_RE =
  /\b(viento|vientos|trompeta|saxo|saxofon|flauta|clarinete|oboe|fagot|corno|trombon|tuba|violin|viola|cello|violonchelo|arco|lengueta|valvula|valvulas|sordina|sordinas|metales|maderas|transpositor|transposicion|tesitura|voz|canto|bergonzi|lefkowitz|arban|videla|pagliaro|polanuer|celula motivica|celulas|permutacion|permutaciones)\b/;
const PIANO_RE =
  /\b(piano|pianista|teclado|88 teclas|mehegan|dobbins|hanon|peterson|bill evans|moody|paleta de moody|shearing|block chord|block chords|rootless|sin fundamental|mano izquierda|mano derecha|reparto lh|lh\/rh|boogie|neo soul|neo-soul|salsa|montuno|terefenko|armonizar sobre el bajo)\b/;
const THEORY_RE =
  /\b(contrapunto|orquestacion|big band|direccion orquestal|batuta|fux|piston|schoenberg|persichetti|russell|lidiocromatico|coker|18 actividades|analisis funcional|cadencia|cadencias|sustitucion|intercambio modal|armonia negativa|slonimsky|oido|entrenamiento auditivo|bateria|percusion|genealogia|clave|hemiola|polirritm|metrica|forma del solo|serie armonica|acorde pivote|real e irreal)\b/;

export function classifySectionInstruments(sec: FullSection): InstrumentFocus[] {
  const hay = norm(
    `${sec.id} ${sec.titulo} ${sec.autor} ${sec.resumen} ${sec.categoriaOriginal} ${sec.instrumentoOriginal} ${sec.tags.join(" ")}`
  );
  const insts = sec.instrumento;

  const isExplicitGuitar = insts.includes("guitarra") || GUITAR_RE.test(hay);
  const isExplicitBass = insts.includes("bajo") || BASS_RE.test(hay);
  const isExplicitMelodic =
    insts.includes("vientos") ||
    insts.includes("cuerdas") ||
    typeof sec.vol === "number" ||
    MELODIC_RE.test(hay);
  const isOnlyPianoTag = insts.length === 1 && insts[0] === "piano";
  const isExplicitPiano = isOnlyPianoTag || PIANO_RE.test(hay);

  const scopes = new Set<InstrumentFocus>();

  if (isExplicitGuitar) scopes.add("guitar");
  if (isExplicitBass) scopes.add("bass");
  if (isExplicitMelodic) scopes.add("melodic");
  if (isExplicitPiano) scopes.add("piano");

  // Shared voicings/drop concepts (without guitar/bass/melodic exclusivity) belong to Piano too when tagged piano+todos and explicitly voicing-focused
  if (scopes.size === 0 && /\b(drop 2|drop 3|voicing|cuartal|shell)\b/.test(hay)) {
    scopes.add("piano");
  }

  // If tagged "todos" or theory-focused and not strictly trapped inside a single-instrument technique
  if (
    THEORY_RE.test(hay) ||
    insts.includes("percusion") ||
    (insts.includes("todos") && scopes.size === 0) ||
    scopes.size === 0
  ) {
    scopes.add("theory");
  }

  return Array.from(scopes);
}

export function classifyRoutineInstruments(mat: RoutineMaterial): InstrumentFocus[] {
  const hay = norm(`${mat.id} ${mat.titulo} ${mat.categoria} ${mat.descripcion}`);
  const scopes = new Set<InstrumentFocus>();

  if (GUITAR_RE.test(hay) || mat.id === "html_gtvoc" || mat.id === "guitarra_drops" || mat.id === "html_drp") {
    scopes.add("guitar");
  }
  if (BASS_RE.test(hay) || mat.id === "bajo_caminante" || mat.id === "html_bjovoc") {
    scopes.add("bass");
  }
  if (
    MELODIC_RE.test(hay) ||
    mat.id === "html_trpvoc" ||
    mat.id === "bergonzi_celulas" ||
    mat.id === "pentatonicas_rot" ||
    mat.id === "triadas_superpuestas" ||
    mat.id === "cromatismo_ritmo" ||
    mat.id === "patrones_bebop" ||
    mat.id === "html_frm" ||
    mat.id === "html_mel" ||
    mat.id === "html_esa"
  ) {
    scopes.add("melodic");
  }
  if (
    PIANO_RE.test(hay) ||
    mat.id === "voicings_drops" ||
    mat.id === "cuartales_modal" ||
    mat.id === "terefenko_4notas" ||
    mat.id === "html_piavoc" ||
    mat.id === "html_moo" ||
    mat.id === "html_dsv" ||
    mat.id === "escala_mayor_menores" ||
    mat.id === "figuras_12" ||
    mat.id === "html_inv"
  ) {
    scopes.add("piano");
  }
  if (
    THEORY_RE.test(hay) ||
    mat.track === "oido" ||
    mat.id === "modos_griegos" ||
    mat.id === "notas_guia_enlaces" ||
    mat.id === "barry_harris_6dim" ||
    mat.id === "html_cla" ||
    mat.id === "html_eje" ||
    mat.id === "html_cte" ||
    mat.id === "html_cad" ||
    mat.id === "html_fun" ||
    mat.id === "html_rit" ||
    mat.id === "html_tod" ||
    mat.id === "html_cic" ||
    mat.id === "html_ivs" ||
    scopes.size === 0
  ) {
    scopes.add("theory");
  }

  return Array.from(scopes);
}

export function classifyConceptInstruments(entry: RichGlossaryEntry): InstrumentFocus[] {
  const hay = norm(`${entry.id} ${entry.label} ${entry.def}`);
  const scopes = new Set<InstrumentFocus>();

  if (GUITAR_RE.test(hay) || /\b(drop 2|tr[ií]adas en guitarra|chord melody|sweep|manouche|rasguido|flamenco|guitarratango)\b/.test(hay)) {
    scopes.add("guitar");
  }
  if (BASS_RE.test(hay) || /\b(bajo|contrabajo|walking|decimas|movfundamentales)\b/.test(hay)) {
    scopes.add("bass");
  }
  if (MELODIC_RE.test(hay) || /\b(viento|sordina|lengueta|arco|inflexion|celula|motivo|hexatonica|pardostriadas|goalnote|notameta|guidetone)\b/.test(hay)) {
    scopes.add("melodic");
  }
  if (PIANO_RE.test(hay) || /\b(piano|voicing|blockchord|bloqueshearing|comping|cuartal|disposicionacordes|salsapiano|neosoul|boogiewoogie)\b/.test(hay)) {
    scopes.add("piano");
  }
  if (THEORY_RE.test(hay) || scopes.size === 0 || entry.category === "Rearmonización y Armonía" || entry.category === "Arreglo y Contrapunto") {
    scopes.add("theory");
  }
  return Array.from(scopes);
}

export function classifySyllabusEntryInstruments(
  entry: SyllabusEntry,
  sectionById?: Record<string, FullSection>,
  routineById?: Record<string, RoutineMaterial>,
  conceptById?: Record<string, RichGlossaryEntry>
): InstrumentFocus[] {
  if (entry.type === "section" && sectionById?.[entry.refId]) {
    return classifySectionInstruments(sectionById[entry.refId]);
  }
  if (entry.type === "routine" && routineById?.[entry.refId]) {
    return classifyRoutineInstruments(routineById[entry.refId]);
  }
  if (entry.type === "concept" && conceptById?.[entry.refId]) {
    return classifyConceptInstruments(conceptById[entry.refId]);
  }
  if (entry.instrument === "guitar_6") return ["guitar"];
  if (entry.instrument === "bass_4") return ["bass"];
  if (entry.instrument === "vientos") return ["melodic"];
  return ["piano", "theory"];
}

export function classifySourceInstruments(
  text: string,
  secIds: string[] = [],
  sectionById?: Record<string, FullSection>
): InstrumentFocus[] {
  const hay = norm(text);
  const scopes = new Set<InstrumentFocus>();

  if (
    GUITAR_RE.test(hay) ||
    /\b(leavitt|ted greene|modern method for guitar|chord chemistry|guitarr|flamenco|manouche|crespo|kingstone|chord melody|paco de lucia)\b/.test(hay)
  ) {
    scopes.add("guitar");
  }
  if (
    BASS_RE.test(hay) ||
    /\b(friedland|building walking bass|simandl|del puerto|gary willis|bass tips|ed friedland|contrabajo|bajo electrico)\b/.test(hay)
  ) {
    scopes.add("bass");
  }
  if (
    MELODIC_RE.test(hay) ||
    /\b(bergonzi|inside improvisation|arban|lefkowitz|widow|pagliaro|videla|polanuer|flauta|trompeta|saxofon|clarinete|violin|cello|cuerdas frotadas|instrumentos de viento|metales|adler)\b/.test(hay)
  ) {
    scopes.add("melodic");
  }
  if (
    PIANO_RE.test(hay) ||
    /\b(mark levine|jazz piano book|bill dobbins|john mehegan|hanon|oscar peterson|bill evans|terefenko|piano|teclado|montuno|boogie|neo soul|moody|shearing)\b/.test(hay)
  ) {
    scopes.add("piano");
  }

  // Inherit explicit instrument scopes from cited sections ONLY when text didn't already pin a single instrument
  if (scopes.size === 0 && sectionById && secIds.length > 0) {
    for (const sid of secIds) {
      const sec = sectionById[sid];
      if (!sec) continue;
      for (const sc of classifySectionInstruments(sec)) {
        scopes.add(sc);
      }
    }
  }

  if (
    THEORY_RE.test(hay) ||
    /\b(piston|schoenberg|persichetti|fux|russell|lydian chromatic|coker|gabis|brent|ligon|salzer|hindemith|koechlin|berklee|real book|fake book|teoria|armonia|contrapunto|orquestacion|composicion|ritmo|solfeo|audioperceptiva)\b/.test(hay) ||
    scopes.size === 0
  ) {
    scopes.add("theory");
  }

  return Array.from(scopes);
}

// Lab sub-tabs visibility per active instrument (strict isolation)
export const LAB_INSTRUMENTS_MAP: Record<string, InstrumentFocus[]> = {
  folklore: ["guitar", "piano", "bass", "theory"],
  tango: ["piano", "guitar", "bass", "melodic"],
  flamenco: ["guitar"],
  espejo_partitura: ["piano", "melodic", "theory"],
  contrapunto: ["piano", "theory"],
  voicings: ["piano", "guitar", "bass"],
  russell: ["theory", "melodic", "piano"],
  coker: ["theory", "melodic", "piano", "guitar", "bass"],
  parker_bh: ["melodic", "piano", "guitar", "bass"],
  lefkowitz: ["melodic"],
  boogie: ["piano", "bass"],
  neosoul: ["piano", "guitar"],
  cifrados: ["theory", "piano", "guitar", "bass"],
  flauta: ["theory", "melodic", "piano", "guitar", "bass"],
  sesion: ["theory", "melodic", "piano", "guitar", "bass"]
};

export function isLabVisibleForFocus(labId: string, focus: InstrumentFocus): boolean {
  const scopes = LAB_INSTRUMENTS_MAP[labId] ?? ["theory"];
  return scopes.includes(focus);
}

export interface CrossInstrumentAngle {
  focus: InstrumentFocus;
  instrumentLabel: string;
  principle: string;
  physicalMechanics: string;
  practiceConfig: PracticeConfig;
}

export function buildCrossInstrumentComparison(
  topicTitle: string,
  baseConfig?: Partial<PracticeConfig>
): CrossInstrumentAngle[] {
  const t = norm(topicTitle);
  const rootPc = baseConfig?.rootPc ?? 0;

  const isDropsOrVoicing = /\b(drop|voicing|acorde|tr[ií]ada|cuartal|shell|block|comping|c[aá]scara|moody|rootless|sistema v|ted greene)\b/.test(t);
  const isGuideOrWalking = /\b(gu[ií]a|guide|conducci[oó]n|enlace|ii[–-]v|walking|bajo|fundamental|caminante)\b/.test(t);
  const isBergonziOrLine = /\b(bergonzi|c[eé]lula|arpegio|permutaci|bebop|barry harris|hexat|tercera|sexta|escala|modo|d[oó]rico|lidio|alterad)\b/.test(t);

  if (isDropsOrVoicing) {
    return [
      {
        focus: "piano",
        instrumentLabel: "Piano (88 teclas)",
        principle: "Reparto LH/RH, Drop 2 / Drop 3, Shell (3ª–7ª) y Rootless A/B",
        physicalMechanics:
          "Mano izquierda en registro C3–F4 con shell o fundamental+7ª; mano derecha completa extensiones (9, 11, 13) o aplica Paleta de Moody sobre el bajo.",
        practiceConfig: {
          tab: "piano",
          explorerMode: "acorde",
          presetId: baseConfig?.presetId ?? "maj9",
          rootPc,
          pianoVoicingMode: "drop2",
          focusInstrument: "piano",
          sourceTitle: topicTitle,
          practiceGuide: "Tocá el Drop 2 repartiendo bajo+7ª en LH y 3ª+5ª en RH con conducción mínima."
        }
      },
      {
        focus: "guitar",
        instrumentLabel: "Guitarra (6 cuerdas)",
        principle: "Sets de cuerdas (1-2-3 a 4-5-6), Drop 2/3/2+4 y Sistema V (Ted Greene)",
        physicalMechanics:
          "Cada inversión vive en un juego concreto de cuerdas (ej. Drop 2 en 1-2-3-4 o 2-3-4-5; Drop 3 con salto en 2-3-4-6) manteniendo la conducción horizontal sin saltos.",
        practiceConfig: {
          tab: "diapason",
          viewMode: "diapason",
          explorerMode: "acorde",
          presetId: baseConfig?.presetId ?? "maj7",
          rootPc,
          fretInstrument: "guitar_6",
          guitarVoicingFamily: "drop2",
          guitarStringSet: "1-2-3-4",
          focusInstrument: "guitar",
          sourceTitle: topicTitle,
          practiceGuide: "Recorré las 4 inversiones del Drop 2 en el set 1-2-3-4 y luego pasá al set 2-3-4-5."
        }
      },
      {
        focus: "bass",
        instrumentLabel: "Bajo (4/5 cuerdas)",
        principle: "Armonía en registro grave: Décimas abiertas y Shell medio-agudo",
        physicalMechanics:
          "Evitá intervalos cerrados por debajo de E2; usá décimas (1 + 3ª alta), shell 1–3ª–7ª sobre trastes 7–14 y conducción Fundamental → Notas guía.",
        practiceConfig: {
          tab: "diapason",
          viewMode: "diapason",
          explorerMode: "acorde",
          presetId: baseConfig?.presetId ?? "maj7",
          rootPc,
          fretInstrument: "bass_4",
          bassHarmonyPreset: "tenths",
          bassStyle: "electric_1fpf",
          focusInstrument: "bass",
          sourceTitle: topicTitle,
          practiceGuide: "Articulá fundamental + 10ª en registro medio-agudo y conectá con 3ª–7ª."
        }
      },
      {
        focus: "melodic",
        instrumentLabel: "Melódicos (Vientos / Cuerdas)",
        principle: "Armonía lineal: arpegios desplegados y conducción 3ª → 7ª",
        physicalMechanics:
          "Los acordes polifónicos se escuchan mediante arpegios desplegados (1-3-5-7 / 3-5-7-9), permutaciones de Bergonzi y enlaces horizontales 7ª → 3ª en transposición Do/Si♭/Mi♭/Fa.",
        practiceConfig: {
          tab: "celulas",
          cellId: "b1_3579",
          rootPc,
          melodicApproach: "arpeggios",
          melodicTransposition: "Bb",
          focusInstrument: "melodic",
          sourceTitle: topicTitle,
          practiceGuide: "Desplegá el arpegio 3-5-7-9 y resolvé cada 7ª a la 3ª del siguiente acorde."
        }
      },
      {
        focus: "theory",
        instrumentLabel: "Teoría General",
        principle: "Disposición acústica, serie armónica y conducción de voces",
        physicalMechanics:
          "Límites de intervalo grave (evitar segundas/terceras bajo Do3), equilibrio entre 3ª/7ª guía y tensiones disponibles (9, 11, 13).",
        practiceConfig: {
          tab: "oido",
          earCategory: "acordes",
          earLevel: "completo",
          rootPc,
          focusInstrument: "theory",
          sourceTitle: topicTitle,
          practiceGuide: "Identificá la cualidad armónica de oído antes de llevarla al instrumento."
        }
      }
    ];
  }

  if (isGuideOrWalking) {
    return [
      {
        focus: "piano",
        instrumentLabel: "Piano (88 teclas)",
        principle: "Conducción mínima 3ª ↔ 7ª en mano izquierda + melodía derecha",
        physicalMechanics:
          "En II–V–I, la 7ª del ii7 desciende un semitono hacia la 3ª del V7 manteniendo el voicing en el rango F3–G4.",
        practiceConfig: {
          tab: "progresiones",
          progressionId: "ii_v_i_maj",
          rootPc,
          pianoVoicingMode: "shell",
          focusInstrument: "piano",
          sourceTitle: topicTitle,
          practiceGuide: "Tocá solo 3ª y 7ª en LH mientras el backing track marca el pulso."
        }
      },
      {
        focus: "guitar",
        instrumentLabel: "Guitarra (6 cuerdas)",
        principle: "Shells en cuerdas 6-4-3 y 5-4-3 + voz superior cantable",
        physicalMechanics:
          "Usá cuerdas 4 y 3 para el núcleo 3ª–7ª y deslizá un traste en cada cambio V7 → I.",
        practiceConfig: {
          tab: "diapason",
          viewMode: "diapason",
          explorerMode: "acorde",
          presetId: "dom7",
          rootPc,
          fretInstrument: "guitar_6",
          guitarVoicingFamily: "drop3",
          guitarStringSet: "skip",
          focusInstrument: "guitar",
          sourceTitle: topicTitle,
          practiceGuide: "Mantené las notas guía en cuerdas 4 y 3 moviendo solo 1 o 2 trastes."
        }
      },
      {
        focus: "bass",
        instrumentLabel: "Bajo (4/5 cuerdas)",
        principle: "Walking Bass + aproximación cromática a la fundamental siguiente",
        physicalMechanics:
          "Tiempo 1 fundamental, 2 y 3 notas guía/acorde (3ª y 5ª), tiempo 4 aproximación cromática o diatónica al próximo acorde.",
        practiceConfig: {
          tab: "diapason",
          viewMode: "diapason",
          explorerMode: "escala",
          presetId: "mixolydian",
          rootPc,
          fretInstrument: "bass_4",
          bassHarmonyPreset: "walking",
          bassStyle: "electric_1fpf",
          focusInstrument: "bass",
          sourceTitle: topicTitle,
          practiceGuide: "Conectá fundamental con 3ª, 5ª y nota de aproximación en el tiempo 4."
        }
      },
      {
        focus: "melodic",
        instrumentLabel: "Melódicos (Vientos / Cuerdas)",
        principle: "Líneas de notas guía horizontales (3ª → 7ª → 3ª)",
        physicalMechanics:
          "Tocá solo la 3ª de cada compás resolviendo por grado conjunto a la 7ª/3ª siguiente; probalo en Do, Si♭ y Mi♭.",
        practiceConfig: {
          tab: "celulas",
          cellId: "b1_1235",
          rootPc,
          melodicApproach: "guide_tones",
          melodicTransposition: "Bb",
          focusInstrument: "melodic",
          sourceTitle: topicTitle,
          practiceGuide: "Enlazá 3ª → 7ª en la partitura adaptada al II–V–I."
        }
      },
      {
        focus: "theory",
        instrumentLabel: "Teoría General",
        principle: "Resolución de tritono y movimiento de fundamentales",
        physicalMechanics:
          "El tritono entre 3ª y 7ª de V7 (sensible y 4ª de la tonalidad) resuelve por semitono convergente o divergente hacia Imaj7.",
        practiceConfig: {
          tab: "oido",
          earCategory: "cadencias",
          earLevel: "completo",
          rootPc,
          focusInstrument: "theory",
          sourceTitle: topicTitle,
          practiceGuide: "Entrená el reconocimiento auditivo directo de cadencias II–V–I y IV–iv–I."
        }
      }
    ];
  }

  // Default: Scales / Modes / Bergonzi / Intervals cross-instrument comparison
  return [
    {
      focus: "piano",
      instrumentLabel: "Piano (88 teclas)",
      principle:
        isBergonziOrLine
          ? "Digitación 1 y 2 manos (paralelo/contrario) + escalas en 3ªs/6ªs/10ªs"
          : "Escalas, patrones y manejo de registro C2–C6",
      physicalMechanics:
        "Paso del pulgar limpio (dedos 1-2-3 / 1-2-3-4) evitando apoyar 1 en tecla negra salvo necesidad; práctica a manos paralelas y contrarias.",
      practiceConfig: {
        tab: "piano",
        explorerMode: "escala",
        presetId: baseConfig?.presetId ?? "dorian",
        rootPc,
        pianoScaleApproach: "two_hands_parallel",
        focusInstrument: "piano",
        sourceTitle: topicTitle,
        practiceGuide: "Practicá a 1 y 2 octavas vigilando el paso del pulgar en RH y LH."
      }
    },
    {
      focus: "guitar",
      instrumentLabel: "Guitarra (6 cuerdas)",
      principle: "4 recorridos reales: Vertical (CAGED/3NPS), Horizontal, Sets y Diagonal",
      physicalMechanics:
        "Alterná posición vertical cerrada (pos_1..pos_7), línea horizontal en 1-2 cuerdas y desplazamiento diagonal hacia los agudos.",
      practiceConfig: {
        tab: "diapason",
        viewMode: "diapason",
        explorerMode: "escala",
        presetId: baseConfig?.presetId ?? "dorian",
        rootPc,
        fretInstrument: "guitar_6",
        fretSystem: "pos_1",
        focusInstrument: "guitar",
        sourceTitle: topicTitle,
        practiceGuide: "Alterná Posición Vertical 1 con Diagonal ↘ para conectar todo el diapasón."
      }
    },
    {
      focus: "bass",
      instrumentLabel: "Bajo (4/5 cuerdas)",
      principle: "Posición grave, digitación 1-2-3-4 vs Simandl 1-2-4 y octavas",
      physicalMechanics:
        "En trastes 1–4 aplicá técnica de contrabajo (1-2-4) para evitar tensión; desde traste 5 usá 1 dedo por traste y conectá octavas en diagonal.",
      practiceConfig: {
        tab: "diapason",
        viewMode: "diapason",
        explorerMode: "escala",
        presetId: baseConfig?.presetId ?? "dorian",
        rootPc,
        fretInstrument: "bass_4",
        fretSystem: "bass_low_pos",
        bassStyle: "upright_simandl",
        focusInstrument: "bass",
        sourceTitle: topicTitle,
        practiceGuide: "Trabajá en registro grave con 1-2-4 y luego conectá a la octava aguda."
      }
    },
    {
      focus: "melodic",
      instrumentLabel: "Melódicos (Vientos / Cuerdas)",
      principle: "Celdas Bergonzi, Barry Harris, Lefkowitz y transposición Do/Si♭/Mi♭/Fa",
      physicalMechanics:
        "Cuidá respiración, articulación (ligado/picado), tesitura cómoda y lectura transpuesta en tu tonalidad escrita.",
      practiceConfig: {
        tab: "celulas",
        cellId: baseConfig?.cellId ?? "b1_1235",
        rootPc,
        melodicApproach: "bergonzi",
        melodicTransposition: "Bb",
        focusInstrument: "melodic",
        sourceTitle: topicTitle,
        practiceGuide: "Seleccioná tu transposición (Do/Si♭/Mi♭/Fa) y ejecutá la célula con Auto-BPM."
      }
    },
    {
      focus: "theory",
      instrumentLabel: "Teoría General",
      principle: "Estructura interválica, tetracordios y reconocimiento auditivo",
      physicalMechanics:
        "Cantá cada grado contra el bordón de tónica para fijar su tensión antes de tocarlo en el instrumento.",
      practiceConfig: {
        tab: "oido",
        earCategory: "intervalos",
        earLevel: "completo",
        rootPc,
        focusInstrument: "theory",
        sourceTitle: topicTitle,
        practiceGuide: "Entrená los intervalos característicos del modo/escala antes de pasar al fraseo."
      }
    }
  ];
}
