import { useEffect, useMemo, useState } from "react";
import {
  Play,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowLeftRight
} from "lucide-react";
import { HTML_ARCHIVE, NOTE_NAMES_ES_SHARP, RECORDER_DATA } from "../data/htmlArchive";
import {
  BAKER_DOM_SCALES,
  BARRY_HARRIS_FORMULAS,
  BARRY_HARRIS_RULES,
  COKER_18_ACTIVITIES,
  DROPS_COLUMNS,
  DROPS_FULL_MATRIX,
  DROPS_LH_RH_12,
  LEFKOWITZ_BROWN_SCALES,
  MEHEGAN_PIVOT_PATHS,
  MEHEGAN_QUALITIES,
  PARKER_RHYTHM_PATTERNS,
  RUS_GRAV_TABLE,
  RUS_MODES,
  RUS_PRINCIPAL_SCALES,
  TETRAD_V_GROUPS_D4,
  TRIAD_SPACINGS_D3,
  TRUMPET_VALVES
} from "../data/auditExtras";
import { playBassNote, playChord, playPianoNote, playTimedSequence } from "../lib/audio";
import type { PracticeConfig } from "../lib/data";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../lib/storage";
import { InstrumentFocusBar, useInstrument } from "../context/InstrumentContext";
import { isLabVisibleForFocus } from "../lib/instrumentClassification";
import type { ConnectionsTarget } from "./ConnectionsDrawer";
import FretboardVisualizer from "./FretboardVisualizer";
import { TRANSPOSITION_OPTIONS, type MelodicTransposition } from "./MelodicCellPlayer";
import { VexFlowScore, type VexScoreEvent } from "./VexFlowScore";

export type LabSubTab =
  | "folklore"
  | "tango"
  | "flamenco"
  | "espejo_partitura"
  | "contrapunto"
  | "voicings"
  | "russell"
  | "coker"
  | "parker_bh"
  | "lefkowitz"
  | "boogie"
  | "neosoul"
  | "cifrados"
  | "flauta"
  | "sesion";

interface GenreTraditionsLabProps {
  initialLab?: LabSubTab;
  onStartPractice: (config: PracticeConfig) => void;
  onOpenConnections?: (target: ConnectionsTarget) => void;
}

const LAB_TABS: Array<{ id: LabSubTab; label: string }> = [
  { id: "folklore", label: "Folklore AR (5)" },
  { id: "tango", label: "Tango (5)" },
  { id: "flamenco", label: "Flamenco (5)" },
  { id: "espejo_partitura", label: "Espejo VexFlow" },
  { id: "contrapunto", label: "Contrapunto" },
  { id: "voicings", label: "Voicings & Drops" },
  { id: "russell", label: "Russell Lidio (7)" },
  { id: "coker", label: "Coker (18 Act.)" },
  { id: "parker_bh", label: "Parker & Harris" },
  { id: "lefkowitz", label: "Lefkowitz & Válvulas" },
  { id: "boogie", label: "Boogie-Woogie" },
  { id: "neosoul", label: "Neo-Soul" },
  { id: "cifrados", label: "Cifrados" },
  { id: "flauta", label: "Flauta & Inst." },
  { id: "sesion", label: "Sesión & ORD4" }
];

const CHORD_QUALITIES: Record<string, { label: string; semis: number[] }> = {
  maj7: { label: "Maj7", semis: [0, 4, 7, 11] },
  "7": { label: "7 (Dom)", semis: [0, 4, 7, 10] },
  m7: { label: "m7", semis: [0, 3, 7, 10] },
  m7b5: { label: "m7♭5", semis: [0, 3, 6, 10] },
  dim7: { label: "°7", semis: [0, 3, 6, 9] },
  m6: { label: "m6", semis: [0, 3, 7, 9] },
  maj: { label: "Mayor", semis: [0, 4, 7] },
  min: { label: "Menor", semis: [0, 3, 7] }
};

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

const RECORDER_HOLES = ["p", "1", "2", "3", "4", "5", "6", "7"];
const NOTE_LATIN_KEYS = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Sib", "Si"];

function RecorderSvg({ fingering }: { fingering: string }) {
  const closed = new Set(
    fingering
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
  return (
    <svg viewBox="0 0 60 175" className="w-12 h-36 mx-auto" aria-label={`Digitación ${fingering}`}>
      <rect x="20" y="6" width="20" height="162" rx="8" fill="#f3ede4" stroke="#8c7b6b" strokeWidth="1.5" />
      <text x="10" y="24" fontSize="9" fill="#6b5d51" fontWeight="600">p</text>
      {RECORDER_HOLES.map((h, i) => {
        const y = i === 0 ? 20 : 32 + i * 18;
        const x = i === 0 ? 18 : 30;
        const isClosed = closed.has(h);
        return (
          <circle
            key={h}
            cx={x}
            cy={y}
            r={i === 0 ? 5 : 5.5}
            fill={isClosed ? "#1F2421" : "#ffffff"}
            stroke="#5e4f42"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}

const INSTRUMENT_COMPARE = [
  {
    name: "Piano",
    role: "Armonía completa + melodía simultáneas. Ideal para visualizar conducción de voces, extensiones y drops.",
    range: "La0 – Do8 (88 teclas)",
    tip: "Trabajá primero voicings shell (1–3–7) en mano izquierda y melodía/color en derecha."
  },
  {
    name: "Guitarra",
    role: "Acordes transportables por formas (CAGED, drops 2 y 3) y polifonía de hasta 6 cuerdas.",
    range: "Mi2 – Mi6 (aprox.)",
    tip: "Priorizá tríadas cerradas en juegos de 3 cuerdas y enlaces por grado conjunto."
  },
  {
    name: "Bajo",
    role: "Define la función armónica, el pulso y el movimiento de inversiones en el registro grave.",
    range: "Mi1 – Sol4 (4 cuerdas)",
    tip: "Conectá tónica–3ª–5ª–cromatismo hacia la fundamental del compás siguiente."
  },
  {
    name: "Vientos / Voz / Flauta",
    role: "Fraseo melódico, articulación, respiración y oído relativo puro sobre bordón.",
    range: "Variable según instrumento (transpositores en Si♭ / Mi♭)",
    tip: "Delineá los cambios usando solo notas guía (3ª y 7ª) antes de agregar cromatismos."
  }
];

interface RhythmDef {
  id: string;
  title: string;
  meter: string;
  accents: string;
  desc: string;
  events: (rootPc: number) => Array<{ midis: number[]; offset: number; duration: number; vexDur: "q" | "8"; label: string }>;
  practicePreset?: string;
}

const FOLKLORE_RHYTHMS: RhythmDef[] = [
  {
    id: "chacarera",
    title: "Chacarera",
    meter: "6/8",
    accents: "Birritmia 6/8 + 3/4",
    desc: "Superposición clásica entre el pulso de 3 negras en el bajo y corcheas de a 3 en el rasgueo/melodía.",
    events: (r) => {
      const b = 48 + r;
      const iM = [b, b + 3, b + 7];
      const vM = [b - 5, b + 2, b + 6, b + 10];
      return [
        { midis: [b], offset: 0, duration: 0.34, vexDur: "8", label: "bajo" },
        { midis: iM, offset: 0.25, duration: 0.22, vexDur: "8", label: "rasg." },
        { midis: [b + 7], offset: 0.5, duration: 0.3, vexDur: "8", label: "5ª" },
        { midis: iM, offset: 0.75, duration: 0.22, vexDur: "8", label: "ac." },
        { midis: [b - 5], offset: 1.0, duration: 0.34, vexDur: "8", label: "V" },
        { midis: vM, offset: 1.25, duration: 0.25, vexDur: "8", label: "V7" }
      ];
    },
    practicePreset: "aeolian"
  },
  {
    id: "zamba",
    title: "Zamba",
    meter: "6/8",
    accents: "Acento en 2 y 5 (aire pausado)",
    desc: "Compás cadencioso con apoyo melódico expresivo en el grave del compás y respuesta suave en los agudos.",
    events: (r) => {
      const b = 48 + r;
      const iM = [b, b + 3, b + 7];
      const ivM = [b + 5, b + 8, b + 12];
      const vM = [b + 7, b + 11, b + 14];
      return [
        { midis: [b], offset: 0, duration: 0.45, vexDur: "8", label: "i" },
        { midis: iM, offset: 0.36, duration: 0.42, vexDur: "q", label: "ac." },
        { midis: [b + 5], offset: 0.9, duration: 0.38, vexDur: "8", label: "iv" },
        { midis: ivM, offset: 1.25, duration: 0.35, vexDur: "8", label: "iv" },
        { midis: vM, offset: 1.65, duration: 0.55, vexDur: "q", label: "V7" },
        { midis: iM, offset: 2.25, duration: 0.85, vexDur: "q", label: "i" }
      ];
    },
    practicePreset: "harmmin"
  },
  {
    id: "chamame",
    title: "Chamamé",
    meter: "6/8",
    accents: "Acentos cruzados 1–3–5",
    desc: "Polirritmia del litoral con empuje de acordeón y bajo alternado en tónica–quinta.",
    events: (r) => {
      const b = 48 + r;
      const iM = [b, b + 4, b + 7, b + 9];
      const vM = [b - 5, b + 2, b + 5, b + 10];
      return [
        { midis: [b], offset: 0, duration: 0.3, vexDur: "8", label: "1" },
        { midis: iM, offset: 0.22, duration: 0.24, vexDur: "8", label: "I6" },
        { midis: [b + 7], offset: 0.48, duration: 0.28, vexDur: "8", label: "5" },
        { midis: vM, offset: 0.72, duration: 0.24, vexDur: "8", label: "V7" },
        { midis: [b - 5], offset: 0.98, duration: 0.28, vexDur: "8", label: "V" },
        { midis: iM, offset: 1.24, duration: 0.55, vexDur: "q", label: "I6" }
      ];
    },
    practicePreset: "ionian"
  },
  {
    id: "vidala",
    title: "Vidala / Baguala",
    meter: "3/4",
    accents: "Pulso grave + 5ª justa abierta",
    desc: "Base modal y pentatónica/tritónica de raíz andina con respiración amplia sobre bordón.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b - 12, b], offset: 0, duration: 0.7, vexDur: "q", label: "bordón" },
        { midis: [b + 7], offset: 0.65, duration: 0.55, vexDur: "q", label: "5ª" },
        { midis: [b + 3, b + 10], offset: 1.25, duration: 0.55, vexDur: "q", label: "♭3·♭7" },
        { midis: [b, b + 7], offset: 1.85, duration: 0.9, vexDur: "q", label: "1·5" }
      ];
    },
    practicePreset: "pentmin"
  },
  {
    id: "gato",
    title: "Cueca / Gato",
    meter: "6/8",
    accents: "Vuelo ágil + hemiola final",
    desc: "Cierre típico en 3/4 dentro de un ciclo de 6/8 sobre I – IV – V7 – I.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b, b + 4, b + 7], offset: 0, duration: 0.24, vexDur: "8", label: "I" },
        { midis: [b + 5, b + 9, b + 12], offset: 0.26, duration: 0.24, vexDur: "8", label: "IV" },
        { midis: [b + 7, b + 11, b + 14], offset: 0.52, duration: 0.24, vexDur: "8", label: "V" },
        { midis: [b + 7, b + 11, b + 14], offset: 0.78, duration: 0.24, vexDur: "8", label: "V" },
        { midis: [b, b + 4, b + 7], offset: 1.06, duration: 0.34, vexDur: "q", label: "I" },
        { midis: [b, b + 4, b + 7], offset: 1.44, duration: 0.5, vexDur: "q", label: "I" }
      ];
    },
    practicePreset: "mixolydian"
  }
];

const TANGO_RHYTHMS: RhythmDef[] = [
  {
    id: "marcato4",
    title: "Marcato en 4",
    meter: "4/4",
    accents: "1 y 3 firmes · 2 y 4 secos",
    desc: "Cuatro pulsos marcados, columna vertebral del acompañamiento tanguero tradicional.",
    events: (r) => {
      const b = 48 + r;
      const min = [b, b + 3, b + 7];
      const dom = [b + 2, b + 5, b + 7, b + 11];
      return [
        { midis: [b - 12, ...min], offset: 0, duration: 0.3, vexDur: "q", label: "1·i" },
        { midis: min, offset: 0.45, duration: 0.2, vexDur: "q", label: "2" },
        { midis: [b - 5, ...dom], offset: 0.9, duration: 0.3, vexDur: "q", label: "3·V7" },
        { midis: dom, offset: 1.35, duration: 0.2, vexDur: "q", label: "4" }
      ];
    }
  },
  {
    id: "marcato2",
    title: "Marcato en 2 (bordoneo)",
    meter: "4/4",
    accents: "1 y 3 amplios",
    desc: "Acentuación en blancas que abre espacio para frases cantables de bandoneón o violín.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b - 12, b + 3, b + 7], offset: 0, duration: 0.65, vexDur: "q", label: "i" },
        { midis: [b - 10, b + 2, b + 5], offset: 0.65, duration: 0.28, vexDur: "8", label: "paso" },
        { midis: [b - 5, b + 2, b + 5, b + 11], offset: 1.0, duration: 0.65, vexDur: "q", label: "V7" },
        { midis: [b - 12, b + 3, b + 7], offset: 1.7, duration: 0.75, vexDur: "q", label: "i" }
      ];
    }
  },
  {
    id: "332",
    title: "3–3–2 (Piazzolla)",
    meter: "4/4",
    accents: "Corcheas 1 · 4 · 7",
    desc: "División aditiva de 8 corcheas en 3 + 3 + 2 que impulsa el tango nuevo.",
    events: (r) => {
      const b = 48 + r;
      const min = [b, b + 3, b + 7];
      const dom = [b + 2, b + 5, b + 7, b + 11];
      return [
        { midis: [b - 12, ...min], offset: 0, duration: 0.38, vexDur: "8", label: "1 (3)" },
        { midis: [b + 3], offset: 0.26, duration: 0.18, vexDur: "8", label: "·" },
        { midis: [b + 7], offset: 0.52, duration: 0.18, vexDur: "8", label: "·" },
        { midis: [b - 12, ...min], offset: 0.78, duration: 0.38, vexDur: "8", label: "4 (3)" },
        { midis: [b + 5], offset: 1.04, duration: 0.18, vexDur: "8", label: "·" },
        { midis: [b + 7], offset: 1.3, duration: 0.18, vexDur: "8", label: "·" },
        { midis: [b - 5, ...dom], offset: 1.56, duration: 0.42, vexDur: "q", label: "7 (2)" }
      ];
    }
  },
  {
    id: "sincopa_tierra",
    title: "Síncopa a tierra",
    meter: "4/4",
    accents: "Ataque fuerte en 1 + respuesta en «y» de 1",
    desc: "Gesto característico que marca el tiempo 1 con peso y anticipa el 2 con articulación seca.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b - 12, b, b + 3], offset: 0, duration: 0.25, vexDur: "8", label: "1!" },
        { midis: [b + 3, b + 7], offset: 0.26, duration: 0.45, vexDur: "q", label: "y" },
        { midis: [b - 5, b + 2, b + 11], offset: 0.85, duration: 0.35, vexDur: "q", label: "3·V" },
        { midis: [b - 12, b, b + 3, b + 7], offset: 1.4, duration: 0.7, vexDur: "q", label: "i" }
      ];
    }
  },
  {
    id: "arrastre",
    title: "Síncopa anticipada + Arrastre",
    meter: "4/4",
    accents: "Aproximación cromática hacia el 1",
    desc: "El bajo arrastra medio tono por debajo hacia la fundamental con máxima tensión expresiva.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b - 13], offset: 0, duration: 0.22, vexDur: "8", label: "arr." },
        { midis: [b - 12, b, b + 3, b + 7], offset: 0.24, duration: 0.55, vexDur: "q", label: "i" },
        { midis: [b - 6], offset: 0.88, duration: 0.22, vexDur: "8", label: "arr." },
        { midis: [b - 5, b + 2, b + 5, b + 11], offset: 1.12, duration: 0.65, vexDur: "q", label: "V7" }
      ];
    }
  }
];

interface FlamencoPalo {
  id: string;
  title: string;
  length: number;
  accents: number[];
  stepSec: number;
  desc: string;
}

const FLAMENCO_PALOS: FlamencoPalo[] = [
  { id: "solea", title: "Soleá", length: 12, accents: [3, 6, 8, 10, 12], stepSec: 0.32, desc: "Columna solemne de 12 tiempos con acentos en 3, 6, 8, 10 y 12 sobre cadencia andaluza." },
  { id: "buleria", title: "Bulería", length: 12, accents: [3, 6, 8, 10, 12], stepSec: 0.22, desc: "El mismo esqueleto de 12 tiempos pero rápido, festivo y con acentos cruzados." },
  { id: "alegrias", title: "Alegrías (Mayor)", length: 12, accents: [3, 6, 8, 10, 12], stepSec: 0.27, desc: "Palo luminoso de Cádiz en modo mayor manteniendo el compás de 12." },
  { id: "tangos_fl", title: "Tangos flamencos", length: 8, accents: [2, 4, 6, 8], stepSec: 0.28, desc: "Compás binario vivo (4/4) con remate acentuado en el cuarto pulso." },
  { id: "seguiriya", title: "Seguiriya", length: 12, accents: [1, 3, 5, 8, 11], stepSec: 0.34, desc: "Estructura jonda asimétrica (2 + 2 + 3 + 3 + 2) de profunda intensidad dramática." }
];

const VOICING_PRESETS = [
  { id: "drop2_maj7", label: "Drop 2 Maj7 (Piano/Guitarra)", semis: [0, 7, 11, 16], fingers: "1–2–3–5 · juego cuerdas 1-4" },
  { id: "drop3_dom7", label: "Drop 3 Dom7", semis: [0, 10, 16, 19], fingers: "Bajo separado · cuerdas 2-3-4-6" },
  { id: "shell_m7", label: "Shell m7 (1–♭7–♭3)", semis: [0, 10, 15], fingers: "Esqueleto mínimo de comping" },
  { id: "rootless_a", label: "Rootless Pos. A (m9: ♭3–5–♭7–9)", semis: [3, 7, 10, 14], fingers: "Bill Evans · mano izq." },
  { id: "rootless_b", label: "Rootless Pos. B (7: ♭7–9–3–13)", semis: [10, 14, 16, 21], fingers: "Resolución directa a Imaj9" },
  { id: "quartal_sw", label: "Cuartal «So What»", semis: [0, 5, 10, 15, 19], fingers: "Tres 4as justas + 3ª mayor" }
];

export function GenreTraditionsLab({ initialLab = "folklore", onStartPractice, onOpenConnections }: GenreTraditionsLabProps) {
  const { focus, meta, activeKeyPc, setActiveKeyPc } = useInstrument();
  const visibleLabs = useMemo(
    () => LAB_TABS.filter((t) => isLabVisibleForFocus(t.id, focus)),
    [focus]
  );
  const [lab, setLab] = useState<LabSubTab>(initialLab);
  const [windTransp, setWindTransp] = useState<MelodicTransposition>("Bb");
  const [rootPc, setRootPc] = useState(activeKeyPc);

  useEffect(() => {
    setRootPc(activeKeyPc);
  }, [activeKeyPc]);

  useEffect(() => {
    if (!visibleLabs.some((t) => t.id === lab) && visibleLabs.length > 0) {
      setLab(visibleLabs[0].id);
    }
  }, [visibleLabs, lab]);
  const [cifChord, setCifChord] = useState<string>("maj7");
  const [cifMelPc, setCifMelPc] = useState<number>(4);
  const [cifBassPc, setCifBassPc] = useState<number>(0);
  const [cptProg, setCptProg] = useState<"251" | "1625">("251");
  const [recorderNote, setRecorderNote] = useState<string>("Do");
  const [sessionLevel, setSessionLevel] = useState<1 | 2 | 3>(1);
  const [sessionMinutes, setSessionMinutes] = useState<number>(30);
  const [ord4Idx, setOrd4Idx] = useState<number>(0);
  const [activeBeat, setActiveBeat] = useState<number>(-1);
  const [mirrorPreset, setMirrorPreset] = useState<"escala" | "arpegio" | "motivo">("motivo");
  const [mirrorAxisSemi, setMirrorAxisSemi] = useState<number>(2); // D4 pivot
  const [selectedDropCell, setSelectedDropCell] = useState<string>("0-1");
  const [rusModeIdx, setRusModeIdx] = useState<number>(0);
  const [cokerFilter, setCokerFilter] = useState<"ALL" | "E" | "M" | "L">("ALL");
  const [cokerDone, setCokerDone] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.COKER_18);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [bhFormulaIdx, setBhFormulaIdx] = useState<number>(0);
  const [bhRuleId, setBhRuleId] = useState<string>("1");
  const [lfbScaleId, setLfbScaleId] = useState<string>(LEFKOWITZ_BROWN_SCALES[0].id);

  useEffect(() => {
    const onRestore = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.COKER_18);
        setCokerDone(raw ? (JSON.parse(raw) as string[]) : []);
      } catch {
        setCokerDone([]);
      }
    };
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, []);

  const toggleCokerActivity = (id: string) => {
    setCokerDone((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(STORAGE_KEYS.COKER_18, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const playRhythmDef = (r: RhythmDef) => {
    const seq = r.events(rootPc);
    playTimedSequence(seq.map((e) => ({ midis: e.midis, offset: e.offset, duration: e.duration })));
  };

  const playFlamencoPalo = (palo: FlamencoPalo) => {
    const b = 48 + rootPc;
    const isMajor = palo.id === "alegrias";
    const accentSet = new Set(palo.accents);
    playTimedSequence(
      Array.from({ length: palo.length }, (_, idx) => {
        const beat = idx + 1;
        const chord = isMajor
          ? beat <= 6
            ? [b, b + 4, b + 7]
            : [b + 7, b + 11, b + 14]
          : beat <= 3
          ? [b, b + 3, b + 7]
          : beat <= 6
          ? [b - 2, b + 2, b + 5]
          : beat <= 9
          ? [b - 4, b, b + 3]
          : [b - 5, b - 1, b + 2, b + 5];
        return {
          midis: accentSet.has(beat) ? [chord[0] - 12, ...chord] : chord,
          offset: idx * palo.stepSec,
          duration: accentSet.has(beat) ? palo.stepSec * 0.92 : palo.stepSec * 0.42
        };
      })
    );
    palo.accents.forEach((beat) => {
      setTimeout(() => setActiveBeat(beat), (beat - 1) * palo.stepSec * 1000);
    });
    setTimeout(() => setActiveBeat(-1), palo.length * palo.stepSec * 1000 + 200);
  };

  // Mirror score (native VexFlow!)
  const mirrorBaseMidis = useMemo(() => {
    const base = 60 + rootPc;
    if (mirrorPreset === "escala") return [0, 2, 4, 5, 7, 9, 11, 12].map((s) => base + s);
    if (mirrorPreset === "arpegio") return [0, 4, 7, 11, 14, 11, 7, 4].map((s) => base + s);
    return [0, 2, 4, 7, 5, 4, 2, 0].map((s) => base + s);
  }, [rootPc, mirrorPreset]);

  const mirrorInvertedMidis = useMemo(() => {
    const axis = 60 + rootPc + mirrorAxisSemi;
    return mirrorBaseMidis.map((m) => axis - (m - axis));
  }, [mirrorBaseMidis, rootPc, mirrorAxisSemi]);

  // Cipher checker calculation
  const cipherAnalysis = useMemo(() => {
    const def = CHORD_QUALITIES[cifChord] ?? CHORD_QUALITIES.maj7;
    const interval = mod12(cifMelPc - rootPc);
    const bassInterval = mod12(cifBassPc - rootPc);
    const intLabels: Record<number, { name: string; role: string; ok: boolean }> = {
      0: { name: "1 (Fundamental)", role: "Nota del acorde — máxima estabilidad", ok: true },
      1: { name: "♭2 / ♭9", role: cifChord === "7" ? "Tensión característica en dominante" : "Nota a evitar (disonancia de semitono)", ok: cifChord === "7" },
      2: { name: "2 / 9", role: "Tensión disponible muy expresiva", ok: true },
      3: { name: "♭3 / ♯9", role: def.semis.includes(3) ? "Tercera menor (define la cualidad)" : cifChord === "7" ? "♯9 (color blues/alterado)" : "Choque con la 3ª mayor", ok: def.semis.includes(3) || cifChord === "7" },
      4: { name: "3ª mayor", role: def.semis.includes(4) ? "Tercera mayor (nota guía)" : "Choque con la 3ª menor", ok: def.semis.includes(4) },
      5: { name: "4 / 11", role: cifChord === "m7" || cifChord === "m7b5" ? "11ª disponible" : "Nota a evitar sobre Maj7/7 (suspende la 3ª)", ok: cifChord === "m7" || cifChord === "m7b5" },
      6: { name: "♯11 / ♭5", role: cifChord === "maj7" || cifChord === "7" ? "♯11 lidia (tensión luminosa)" : def.semis.includes(6) ? "5ª disminuida estructural" : "Choque con 5ª justa", ok: true },
      7: { name: "5ª justa", role: "Nota del acorde (estabilidad)", ok: true },
      8: { name: "♭6 / ♭13", role: cifChord === "7" ? "♭13 típica de dominante alterado" : "Tensión de color menor/armónico", ok: cifChord === "7" || cifChord === "min" },
      9: { name: "6 / 13", role: "13ª disponible (dulce y abierta)", ok: true },
      10: { name: "♭7", role: def.semis.includes(10) ? "Séptima menor (nota guía)" : "Cambia la función a dominante", ok: def.semis.includes(10) },
      11: { name: "7ª mayor", role: def.semis.includes(11) ? "Séptima mayor (nota guía)" : "Choque semitonal con ♭7/1", ok: def.semis.includes(11) }
    };
    const info = intLabels[interval];
    const invLabel =
      bassInterval === 0
        ? "Estado fundamental"
        : bassInterval === def.semis[1]
        ? "1ª inversión (3ª en el bajo)"
        : bassInterval === def.semis[2]
        ? "2ª inversión (5ª en el bajo)"
        : bassInterval === def.semis[3]
        ? "3ª inversión (7ª en el bajo)"
        : `Acorde híbrido / slash (${NOTE_NAMES_ES_SHARP[rootPc]}${cifChord === "maj" ? "" : cifChord}/${NOTE_NAMES_ES_SHARP[cifBassPc]})`;
    return {
      info,
      invLabel,
      chordNotes: def.semis.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]),
      chordMidis: [48 + cifBassPc, ...def.semis.map((s) => 60 + mod12(rootPc) + s), 72 + cifMelPc]
    };
  }, [cifChord, cifMelPc, cifBassPc, rootPc]);

  // Counterpoint voice-leading solver
  const cptLines = useMemo(() => {
    const chords =
      cptProg === "251"
        ? [
            { name: "ii7", bass: 50 + rootPc, tones: [62, 65, 69, 72].map((m) => m + rootPc) },
            { name: "V7", bass: 55 + rootPc, tones: [62, 65, 67, 71].map((m) => m + rootPc) },
            { name: "IΔ7", bass: 48 + rootPc, tones: [64, 67, 71, 74].map((m) => m + rootPc) },
            { name: "IΔ7", bass: 48 + rootPc, tones: [60, 64, 67, 71].map((m) => m + rootPc) }
          ]
        : [
            { name: "IΔ7", bass: 48 + rootPc, tones: [64, 67, 71, 74].map((m) => m + rootPc) },
            { name: "VI7", bass: 57 + rootPc, tones: [64, 67, 70, 73].map((m) => m + rootPc) },
            { name: "ii7", bass: 50 + rootPc, tones: [62, 65, 69, 72].map((m) => m + rootPc) },
            { name: "V7", bass: 55 + rootPc, tones: [62, 65, 67, 71].map((m) => m + rootPc) }
          ];
    const line: Array<{ name: string; bass: number; top: number; motion: string }> = [];
    let prevTop: number | null = null;
    let prevBass: number | null = null;
    for (const ch of chords) {
      let chosen = ch.tones[0];
      if (prevTop !== null && prevBass !== null) {
        const prevInt = mod12(prevTop - prevBass);
        const candidates = ch.tones
          .filter((t) => {
            const curInt = mod12(t - ch.bass);
            const sameDir = (t - prevTop!) * (ch.bass - prevBass!) > 0;
            if (sameDir && prevInt === curInt && (curInt === 0 || curInt === 7)) return false;
            return true;
          })
          .sort((a, b) => Math.abs(a - prevTop!) - Math.abs(b - prevTop!));
        chosen = candidates[0] ?? ch.tones[0];
      } else {
        chosen = ch.tones[2] ?? ch.tones[0];
      }
      const motion =
        prevTop === null || prevBass === null
          ? "Inicio"
          : chosen === prevTop
          ? "Oblicuo (nota común)"
          : (chosen - prevTop) * (ch.bass - prevBass) < 0
          ? "Contrario (ideal)"
          : "Directo (sin 5ª/8ª paralela)";
      line.push({ name: ch.name, bass: ch.bass, top: chosen, motion });
      prevTop = chosen;
      prevBass = ch.bass;
    }
    return line;
  }, [cptProg, rootPc]);

  const activeSessionPlan = useMemo(() => {
    const keys = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];
    const scaleBank =
      sessionLevel === 1
        ? HTML_ARCHIVE.scaleTypes.slice(0, 6)
        : sessionLevel === 2
        ? HTML_ARCHIVE.scaleTypes.slice(6, 18)
        : HTML_ARCHIVE.scaleTypes.slice(18);
    const progBank =
      sessionLevel === 1
        ? HTML_ARCHIVE.progressions.slice(0, 12)
        : sessionLevel === 2
        ? HTML_ARCHIVE.progressions.slice(12, 30)
        : HTML_ARCHIVE.progressions.slice(30);
    const s = scaleBank[rootPc % scaleBank.length] ?? HTML_ARCHIVE.scaleTypes[0];
    const p = progBank[(rootPc + sessionLevel) % progBank.length] ?? HTML_ARCHIVE.progressions[0];
    const perm = HTML_ARCHIVE.ord4[ord4Idx] ?? [0, 1, 2, 3];
    const permSemis = perm.map((stepIdx) => [0, 2, 4, 7][stepIdx] ?? 0);
    return {
      keyName: NOTE_NAMES_ES_SHARP[keys[rootPc % 12]],
      scale: s,
      prog: p,
      permText: perm.map((x) => x + 1).join(" – "),
      permMidis: permSemis.map((semi) => 60 + rootPc + semi),
      split: [
        { label: "Calentamiento y sonido", min: Math.round(sessionMinutes * 0.2) },
        { label: `Escala: ${s.label}`, min: Math.round(sessionMinutes * 0.3) },
        { label: `Progresión: ${p.label}`, min: Math.round(sessionMinutes * 0.35) },
        { label: "Oído e improvisación libre", min: Math.max(2, sessionMinutes - Math.round(sessionMinutes * 0.85)) }
      ]
    };
  }, [sessionLevel, sessionMinutes, rootPc, ord4Idx]);

  const recorderPositions = RECORDER_DATA.fg[recorderNote] ?? RECORDER_DATA.fg.Do ?? [];

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">
            Patrones Tradicionales y Estudios con Partitura VexFlow
          </h2>
          <p className="mt-1 text-xs text-muted max-w-2xl">
            Folklore argentino, Tango, Flamenco, George Russell, Jerry Coker, Charlie Parker, Barry Harris, Lefkowitz-Brown, Boogie, Neo-Soul y Flauta Dulce.
          </p>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Tónica: <span className="text-accent">{NOTE_NAMES_ES_SHARP[rootPc]}</span>
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {NOTE_NAMES_ES_SHARP.map((n, pc) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setRootPc(pc);
                  setActiveKeyPc(pc);
                  playPianoNote(60 + pc, 0.35);
                }}
                className={`px-2 py-1 text-xs rounded-md font-medium cursor-pointer ${
                  rootPc === pc ? "bg-accent text-white font-semibold" : "bg-subtle text-ink hover:bg-line"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      <InstrumentFocusBar
        onOpenCrossInstrument={
          onOpenConnections
            ? () =>
                onOpenConnections({
                  type: "concept",
                  id: lab === "voicings" ? "drop2" : "guidetone",
                  title: `Laboratorio: ${LAB_TABS.find((t) => t.id === lab)?.label ?? lab}`,
                  subtitle: meta.physicsTag,
                  explanation: meta.summary,
                  openCrossInstrument: true
                })
            : undefined
        }
        className="my-4"
      />

      {/* Sub-tabs filtradas estrictamente por instrumento */}
      <div className="py-4 border-b border-line flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {visibleLabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setLab(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                lab === t.id
                  ? "bg-accent text-white"
                  : "bg-surface border border-line text-ink hover:border-accent/60"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[11px] text-muted shrink-0">
          {visibleLabs.length} labs en {meta.shortLabel}
        </span>
      </div>

      {/* FOLKLORE AR (5 ritmos reales + VexFlow) */}
      {lab === "folklore" && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {FOLKLORE_RHYTHMS.map((r) => {
            const evs = r.events(rootPc);
            const vexEvs: VexScoreEvent[] = evs.map((e) => ({
              midis: e.midis,
              duration: e.vexDur,
              label: e.label
            }));
            return (
              <div key={r.id} className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono font-semibold text-accent">
                      {r.meter} · {r.accents}
                    </p>
                    <h2 className="font-display text-xl font-semibold text-ink">{r.title}</h2>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => playRhythmDef(r)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover"
                    >
                      <Play className="w-3 h-3" />
                      <span>Oír</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onStartPractice({
                          tab: focus === "guitar" || focus === "bass" ? "diapason" : "piano",
                          explorerMode: "escala",
                          presetId: r.practicePreset ?? "aeolian",
                          focusInstrument: focus,
                          fretInstrument: focus === "bass" ? "bass_4" : "guitar_6",
                          rootPc,
                          viewMode: focus === "guitar" || focus === "bass" ? "diapason" : "ambos",
                          sourceTitle: `Folklore · ${r.title}`,
                          practiceGuide: `${r.meter} · ${r.accents}. ${r.desc}`,
                          label: `Folklore · ${r.title}`
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer"
                    >
                      Practicar
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted leading-relaxed">{r.desc}</p>
                <VexFlowScore
                  events={vexEvs}
                  clef="bass"
                  timeSignature={r.meter}
                  height={128}
                  onNoteClick={(_, m) => playChord(m, 0.9)}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* TANGO (5 ritmos reales + VexFlow) */}
      {lab === "tango" && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {TANGO_RHYTHMS.map((r) => {
            const evs = r.events(rootPc);
            const vexEvs: VexScoreEvent[] = evs.map((e) => ({
              midis: e.midis,
              duration: e.vexDur,
              label: e.label
            }));
            return (
              <div key={r.id} className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono font-semibold text-accent">
                      {r.meter} · {r.accents}
                    </p>
                    <h2 className="font-display text-xl font-semibold text-ink">{r.title}</h2>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => playRhythmDef(r)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover"
                    >
                      <Play className="w-3 h-3" />
                      <span>Oír</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onStartPractice({
                          tab: "progresiones",
                          progressionId: "tango_minor",
                          rootPc,
                          bpm: 96,
                          viewMode: "ambos",
                          label: `Tango · ${r.title}`
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer"
                    >
                      Estudio
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted leading-relaxed">{r.desc}</p>
                <VexFlowScore
                  events={vexEvs}
                  clef="bass"
                  timeSignature={r.meter}
                  height={128}
                  onNoteClick={(_, m) => playChord(m, 0.9)}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* FLAMENCO (5 palos con compás interactivo) */}
      {lab === "flamenco" && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {FLAMENCO_PALOS.map((palo) => (
            <div key={palo.id} className="bg-surface border border-line rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono font-semibold text-accent">
                    Compás de {palo.length} · acentos: {palo.accents.join(" · ")}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-ink">{palo.title}</h2>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => playFlamencoPalo(palo)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Oír</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartPractice({
                        tab: focus === "guitar" || focus === "bass" ? "diapason" : "piano",
                        explorerMode: "escala",
                        presetId: palo.id === "alegrias" ? "ionian" : "phrygdom",
                        focusInstrument: focus,
                        fretInstrument: "guitar_6",
                        fretSystem: "pos_1",
                        rootPc,
                        viewMode: focus === "guitar" ? "diapason" : "ambos",
                        sourceTitle: `Flamenco · ${palo.title}`,
                        practiceGuide: `Compás de ${palo.length} tiempos (acentos: ${palo.accents.join("·")}).`,
                        label: `Flamenco · ${palo.title}`
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer"
                  >
                    Escala
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted leading-relaxed">{palo.desc}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {Array.from({ length: palo.length }, (_, idx) => {
                  const beat = idx + 1;
                  const isAcc = palo.accents.includes(beat);
                  const isNow = activeBeat === beat;
                  return (
                    <span
                      key={beat}
                      className={`w-7 h-7 rounded-md font-mono text-xs flex items-center justify-center border transition-colors ${
                        isNow
                          ? "bg-accent text-white border-accent scale-105"
                          : isAcc
                          ? "bg-accent-soft text-accent border-accent/40 font-bold"
                          : "bg-canvas text-muted border-line"
                      }`}
                    >
                      {beat}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ESPEJO DE PARTITURAS (VexFlow nativo) */}
      {lab === "espejo_partitura" && (
        <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-accent" />
                <span>Espejo perfecto de partituras (VexFlow)</span>
              </h2>
              <p className="text-xs text-muted mt-1">
                Reflejá cualquier escala, arpegio o motivo respecto al eje elegido. Escuchá cómo cada intervalo ascendente se convierte en su opuesto descendente.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["motivo", "Motivo"],
                  ["escala", "Escala mayor"],
                  ["arpegio", "Arpegio Maj9"]
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMirrorPreset(id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    mirrorPreset === id ? "bg-accent text-white" : "bg-subtle text-ink"
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <select
                value={mirrorAxisSemi}
                onChange={(e) => setMirrorAxisSemi(Number(e.target.value))}
                className="px-2.5 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink"
                aria-label="Eje de reflexión"
              >
                <option value={0}>Eje: {NOTE_NAMES_ES_SHARP[rootPc]}</option>
                <option value={2}>Eje: {NOTE_NAMES_ES_SHARP[mod12(rootPc + 2)]}</option>
                <option value={4}>Eje: {NOTE_NAMES_ES_SHARP[mod12(rootPc + 4)]}</option>
                <option value={7}>Eje: {NOTE_NAMES_ES_SHARP[mod12(rootPc + 7)]}</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Melodía original</span>
                <button
                  type="button"
                  onClick={() =>
                    playTimedSequence(
                      mirrorBaseMidis.map((m, i) => ({ midis: [m], offset: i * 0.28, duration: 0.35 }))
                    )
                  }
                  className="px-3 py-1 text-xs font-semibold bg-subtle hover:bg-line text-ink rounded-md cursor-pointer"
                >
                  ▶ Oír original
                </button>
              </div>
              <VexFlowScore
                events={mirrorBaseMidis.map((m) => ({
                  midis: [m],
                  duration: "8",
                  label: NOTE_NAMES_ES_SHARP[mod12(m)]
                }))}
                clef="treble"
                height={132}
                onNoteClick={(_, m) => playPianoNote(m[0], 0.6)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-accent">Reflejo en espejo</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        mirrorInvertedMidis.map((m, i) => ({ midis: [m], offset: i * 0.28, duration: 0.35 }))
                      )
                    }
                    className="px-3 py-1 text-xs font-semibold bg-accent-soft text-accent rounded-md cursor-pointer"
                  >
                    ▶ Oír espejo
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        mirrorBaseMidis.map((m, i) => ({
                          midis: [m, mirrorInvertedMidis[i]],
                          offset: i * 0.34,
                          duration: 0.42
                        }))
                      )
                    }
                    className="px-3 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer"
                  >
                    ▶ Oír ambas juntas
                  </button>
                </div>
              </div>
              <VexFlowScore
                events={mirrorInvertedMidis.map((m) => ({
                  midis: [m],
                  duration: "8",
                  label: NOTE_NAMES_ES_SHARP[mod12(m)]
                }))}
                clef="treble"
                height={132}
                onNoteClick={(_, m) => playPianoNote(m[0], 0.6)}
              />
            </div>
          </div>
        </div>
      )}

      {/* CONTRAPUNTO (2 pentagramas VexFlow!) */}
      {lab === "contrapunto" && (
        <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">
                Resolvedor de contrapunto a 2 voces (VexFlow)
              </h2>
              <p className="text-xs text-muted mt-1">
                Calcula una voz superior por grado conjunto evitando quintas y octavas paralelas con el bajo.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCptProg("251")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  cptProg === "251" ? "bg-accent text-white" : "bg-subtle text-ink"
                }`}
              >
                II–V–I
              </button>
              <button
                type="button"
                onClick={() => setCptProg("1625")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  cptProg === "1625" ? "bg-accent text-white" : "bg-subtle text-ink"
                }`}
              >
                I–VI–II–V
              </button>
              <button
                type="button"
                onClick={() =>
                  playTimedSequence(
                    cptLines.map((l, idx) => ({
                      midis: [l.bass, l.top],
                      offset: idx * 0.85,
                      duration: 0.9
                    }))
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Oír 2 voces</span>
              </button>
            </div>
          </div>

          <VexFlowScore
            events={cptLines.map((l) => ({
              midis: [l.top],
              duration: "q",
              label: `${l.name}: ${NOTE_NAMES_ES_SHARP[mod12(l.top)]}`
            }))}
            clef="treble"
            timeSignature="4/4"
            title="Voz superior (contrapunto)"
            height={128}
            onNoteClick={(_, m) => playPianoNote(m[0], 0.7)}
          />
          <VexFlowScore
            events={cptLines.map((l) => ({
              midis: [l.bass],
              duration: "q",
              label: `${NOTE_NAMES_ES_SHARP[mod12(l.bass)]} (${l.motion.split(" ")[0]})`
            }))}
            clef="bass"
            timeSignature="4/4"
            title="Línea de bajo"
            height={128}
            onNoteClick={(_, m) => playPianoNote(m[0], 0.7)}
          />
        </div>
      )}

      {/* VOICINGS & DROPS (adaptado físicamente a Guitarra 6c, Bajo 4c o Piano 88) */}
      {lab === "voicings" && (
        <div className="mt-6 space-y-8">
          {focus === "guitar" && (
            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-semibold text-accent">
                    GUITARRA 6 CUERDAS · SETS DE CUERDAS E INVERSIONES REALES
                  </p>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    Drops 2, 3, 2+4, Tríadas y Sistema V (Ted Greene) en el mástil
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Elegí el juego de cuerdas (1-2-3 a 4-5-6 o saltos) y alterná las 4 inversiones sin salir de la física real del instrumento.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onStartPractice({
                      tab: "diapason",
                      viewMode: "diapason",
                      explorerMode: "acorde",
                      focusInstrument: "guitar",
                      fretInstrument: "guitar_6",
                      guitarVoicingFamily: "drop2",
                      guitarStringSet: "1-2-3-4",
                      presetId: "maj7",
                      rootPc,
                      sourceTitle: "Guitarra · Drops, Tríadas y Sistema V",
                      practiceGuide: "Recorré Drop 2/3/2+4 y tríadas por cada grupo de cuerdas y sus 4 inversiones."
                    })
                  }
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  Abrir en Cabina (Guitarra) →
                </button>
              </div>
              <FretboardVisualizer
                rootPitchClass={rootPc}
                scaleIntervals={[0, 4, 7, 11]}
                scaleName={`${NOTE_NAMES_ES_SHARP[rootPc]}Maj7 · Drops y Sistema V`}
                instrument="guitar_6"
                chordMode
                voicingFamily="drop2"
                stringSet="1-2-3-4"
                onPlayNote={(m, d) => playPianoNote(m, d ?? 0.6)}
              />
            </div>
          )}

          {focus === "bass" && (
            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-semibold text-accent">
                    BAJO 4/5 CUERDAS · REGISTRO GRAVE SIN EMBARRE
                  </p>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    Décimas abiertas, Shell medio-agudo y Notas guía sobre el bajo
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Intervalos limpios para el bajo eléctrico (1-2-3-4) o contrabajo Simandl (1-2-4), más líneas de notas guía (3ª y 7ª).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onStartPractice({
                      tab: "diapason",
                      viewMode: "diapason",
                      explorerMode: "acorde",
                      focusInstrument: "bass",
                      fretInstrument: "bass_4",
                      bassStyle: "electric_1fpf",
                      bassHarmonyPreset: "tenths",
                      presetId: "maj7",
                      rootPc,
                      sourceTitle: "Bajo · Armonía abierta (10ªs y Shell)",
                      practiceGuide: "Tocá fundamental + 10ª en registro medio-agudo y alterná con shell 1–3–7."
                    })
                  }
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  Abrir en Cabina (Bajo) →
                </button>
              </div>
              <FretboardVisualizer
                rootPitchClass={rootPc}
                scaleIntervals={[0, 4, 7, 11]}
                scaleName={`${NOTE_NAMES_ES_SHARP[rootPc]}Maj7 · Décimas y Shell en Bajo`}
                instrument="bass_4"
                chordMode
                bassStyle="electric_1fpf"
                bassHarmonyPreset="tenths"
                onPlayNote={(m, d) => playBassNote(m, d ?? 0.7)}
              />
            </div>
          )}

          {focus === "piano" && (
            <div className="bg-surface border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] font-semibold text-accent">
                  PIANO 88 TECLAS · PALETA DE MOODY, LH/RH Y VOICINGS SIN FUNDAMENTAL
                </p>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Harmonizar sobre el bajo y repartir Drop 2 / Drop 3 entre ambas manos
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Probá abajo cada celda de la matriz LH/RH o abrí la Cabina con colores diferenciados para mano izquierda (LH), derecha (RH) y notas guía.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {(
                  [
                    { id: "drop2", lbl: "Drop 2 LH/RH" },
                    { id: "moody", lbl: "Paleta de Moody" },
                    { id: "rootless_a", lbl: "Rootless A" }
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      onStartPractice({
                        tab: "piano",
                        explorerMode: "acorde",
                        focusInstrument: "piano",
                        pianoVoicingMode: mode.id,
                        presetId: "maj9",
                        rootPc,
                        sourceTitle: `Piano · ${mode.lbl}`,
                        practiceGuide: "Observá en el teclado el reparto entre mano izquierda, derecha y notas guía."
                      })
                    }
                    className="px-3 py-1.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                  >
                    {mode.lbl} →
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {VOICING_PRESETS.map((v) => {
              const midis = v.semis.map((s) => 55 + rootPc + s);
              return (
                <div key={v.id} className="bg-surface border border-line rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-ink">
                        {NOTE_NAMES_ES_SHARP[rootPc]} · {v.label}
                      </h3>
                      <p className="text-xs text-muted">{v.fingers}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => playChord(midis, 1.5)}
                        className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
                      >
                        ▶
                      </button>
                      <button
                        type="button"
                        onClick={() => playChord(midis, 1.0, 0.14)}
                        className="px-2.5 py-1 text-xs font-semibold bg-subtle text-ink rounded-lg cursor-pointer"
                      >
                        Arp
                      </button>
                    </div>
                  </div>
                  <VexFlowScore
                    events={[
                      { midis, duration: "w", label: "Acorde" },
                      ...midis.map((m) => ({
                        midis: [m],
                        duration: "8" as const,
                        label: NOTE_NAMES_ES_SHARP[mod12(m)]
                      }))
                    ]}
                    clef="treble"
                    height={132}
                    onNoteClick={(_, m) => playChord(m, 0.9)}
                  />
                </div>
              );
            })}
          </div>

          {/* Matriz completa 13 Disposiciones x 4 Inversiones */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Tabla completa de Drops e Inversiones (13 disposiciones × 4 bajos sobre DoΔ7)
              </h2>
              <p className="text-xs text-muted mt-1">
                Tocá cualquier celda para escuchar la distribución exacta entre mano izquierda (izq.) y mano derecha (der.), transpuesta o en Do de referencia.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead className="bg-subtle text-muted">
                  <tr>
                    <th className="text-left p-2 font-semibold sticky left-0 bg-subtle z-10 min-w-[110px]">
                      En el bajo
                    </th>
                    {DROPS_COLUMNS.map((col) => (
                      <th key={col} className="text-left p-2 font-semibold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {DROPS_FULL_MATRIX.map((row, rIdx) => (
                    <tr key={row.bassLabel} className="hover:bg-canvas/60">
                      <td className="p-2 font-semibold text-ink sticky left-0 bg-surface border-r border-line">
                        <div>{row.bassLabel}</div>
                        <div className="text-[10px] font-normal text-muted">{row.invLabel}</div>
                      </td>
                      {row.cells.map((cell, cIdx) => {
                        const key = `${rIdx}-${cIdx}`;
                        const active = selectedDropCell === key;
                        return (
                          <td key={key} className="p-1.5 align-top">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedDropCell(key);
                                playChord(cell.midis.map((m) => m + rootPc), 1.35);
                              }}
                              className={`w-full text-left p-2 rounded-lg border cursor-pointer transition-colors min-w-[115px] ${
                                active
                                  ? "bg-accent-soft border-accent text-ink"
                                  : "bg-canvas border-line hover:border-accent/50 text-ink"
                              }`}
                            >
                              <div className="text-[10px] text-muted">
                                izq. <strong className="text-ink">{cell.lh}</strong>
                              </div>
                              <div className="text-[11px] font-semibold text-accent mt-0.5">
                                der. {cell.rh}
                              </div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Drops LH/RH 12 tonalidades + Sistema V Ted Greene */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-surface border border-line rounded-xl p-5 space-y-3">
              <h3 className="font-display text-lg font-semibold text-ink">
                Drop 2 (fundamental) a dos manos en las 12 tonalidades
              </h3>
              <p className="text-xs text-muted">
                Tocá cualquier fila para escuchar el reparto exacto entre mano izquierda y mano derecha.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DROPS_LH_RH_12.map((item) => (
                  <button
                    key={item.chord}
                    type="button"
                    onClick={() => playChord(item.midis, 1.35)}
                    className="p-2.5 rounded-lg bg-canvas border border-line hover:border-accent text-left cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-semibold text-accent">{item.chord}</p>
                    <p className="text-[11px] text-muted mt-0.5">
                      Izq: <strong className="text-ink">{item.lh}</strong>
                    </p>
                    <p className="text-[11px] text-ink/90">Der: {item.rh}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface border border-line rounded-xl p-5 space-y-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  8 espaciados de tríadas (D3)
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {TRIAD_SPACINGS_D3.map((d) => (
                    <span
                      key={d.id}
                      className="px-2.5 py-1 text-[11px] bg-canvas border border-line rounded-md text-ink"
                    >
                      {d.label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-line">
                <h3 className="font-display text-lg font-semibold text-ink">
                  Sistema V de Ted Greene (14 grupos)
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {TETRAD_V_GROUPS_D4.map((d) => (
                    <span
                      key={d.id}
                      className="px-2.5 py-1 text-[11px] bg-subtle border border-line rounded-md text-ink font-medium"
                    >
                      {d.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONCEPTOS LIDIO-CROMÁTICO DE GEORGE RUSSELL */}
      {lab === "russell" && (() => {
        const activeRus = RUS_MODES[rusModeIdx] ?? RUS_MODES[0];
        const modeMidis = activeRus.f.map((s) => 60 + rootPc + s);
        const chordMidis = activeRus.chordF.map((s) => 48 + rootPc + activeRus.off + s);
        return (
          <div className="mt-6 space-y-6">
            <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Concepto Lidio-Cromático (George Russell) · 7 Modos Lidios
                  </h2>
                  <p className="text-xs text-muted mt-1">
                    En el sistema de Russell el modo Lidio es el centro tonal sin notas evitadas («vertical»). Cada acorde diatónico deriva de un grado de la escala Lidia padre.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        activeRus.f.map((s, idx) => ({
                          midis: [60 + rootPc + activeRus.off + s],
                          offset: idx * 0.24,
                          duration: 0.35
                        }))
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Oír modo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => playChord(chordMidis, 1.4)}
                    className="px-3 py-1.5 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer"
                  >
                    ▶ Oír acorde ({activeRus.chordLbl})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {RUS_MODES.map((m, idx) => {
                  const sel = rusModeIdx === idx;
                  return (
                    <button
                      key={m.rn}
                      type="button"
                      onClick={() => setRusModeIdx(idx)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                        sel
                          ? "bg-accent-soft border-accent"
                          : "bg-canvas border-line hover:border-accent/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-accent">
                          {m.rn} · {m.name}
                        </span>
                        {m.ver && (
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                            Vertical
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-ink mt-1">
                        {NOTE_NAMES_ES_SHARP[mod12(rootPc + m.off)]} {m.chordLbl}
                      </p>
                      <p className="text-[11px] text-muted mt-0.5">{m.tens}</p>
                    </button>
                  );
                })}
              </div>

              <VexFlowScore
                events={modeMidis.map((m) => ({
                  midis: [m + activeRus.off],
                  duration: "8",
                  label: NOTE_NAMES_ES_SHARP[mod12(m + activeRus.off)]
                }))}
                clef="treble"
                height={130}
                onNoteClick={(_, m) => playPianoNote(m[0], 0.5)}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Gravedad tonal 12 grados */}
              <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">
                      Gravedad tonal en 12 grados (de adentro hacia afuera)
                    </h3>
                    <p className="text-xs text-muted">
                      Orden cromático-lidio desde la tónica {NOTE_NAMES_ES_SHARP[rootPc]} hasta la nota más tensa (♭II).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        RUS_GRAV_TABLE.map((g, i) => ({
                          midis: [60 + rootPc + g.semi],
                          offset: i * 0.28,
                          duration: 0.35
                        }))
                      )
                    }
                    className="px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
                  >
                    ▶ Oír serie
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {RUS_GRAV_TABLE.map((g) => (
                    <button
                      key={g.order}
                      type="button"
                      onClick={() => playChord([48 + rootPc, 60 + rootPc + g.semi], 1.1)}
                      className="p-2.5 rounded-lg bg-canvas border border-line hover:border-accent text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] text-muted">#{g.order}</span>
                        <span className="font-mono text-xs font-bold text-accent">{g.rn}</span>
                      </div>
                      <p className="text-sm font-semibold text-ink mt-0.5">
                        {NOTE_NAMES_ES_SHARP[mod12(rootPc + g.semi)]}
                      </p>
                      <p className="text-[10px] text-muted">{g.zone}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 7 escalas principales de Russell */}
              <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
                <h3 className="font-display text-lg font-semibold text-ink">
                  Las 7 Escalas Principales (Tónica {NOTE_NAMES_ES_SHARP[rootPc]})
                </h3>
                <div className="space-y-2">
                  {RUS_PRINCIPAL_SCALES.map((sc) => (
                    <div
                      key={sc.name}
                      className="p-3 rounded-lg bg-canvas border border-line flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink">{sc.name}</p>
                        <p className="text-[11px] font-mono text-muted mt-0.5">
                          {sc.f.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" · ")}
                        </p>
                        <p className="text-[10px] text-accent mt-0.5">{sc.rns.join(" · ")}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          playTimedSequence(
                            sc.f.map((s, i) => ({
                              midis: [60 + rootPc + s],
                              offset: i * 0.22,
                              duration: 0.3
                            }))
                          )
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
                      >
                        ▶
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 18 ACTIVIDADES DIARIAS DE JERRY COKER */}
      {lab === "coker" && (() => {
        const filtered = COKER_18_ACTIVITIES.filter((a) =>
          cokerFilter === "ALL" ? true : a.level === cokerFilter
        );
        const checkedMinutes = COKER_18_ACTIVITIES.filter((a) => cokerDone.includes(a.id)).reduce(
          (acc, a) => acc + a.minutes,
          0
        );
        const totalCatalogMinutes = COKER_18_ACTIVITIES.reduce((acc, a) => acc + a.minutes, 0);
        const levelLabels: Record<"E" | "M" | "L", string> = {
          E: "Esencial",
          M: "Intermedio",
          L: "Largo plazo"
        };
        return (
          <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Las 18 Actividades Diarias de Jerry Coker
                </h2>
                <p className="text-xs text-muted mt-1">
                  Armá tu bloque práctico combinando áreas Esenciales (E), Intermedias (M) y de Largo plazo (L). Se guarda localmente en tu navegador.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <p className="font-mono text-lg font-semibold text-accent tabular-nums">
                    {checkedMinutes} / {totalCatalogMinutes} min
                  </p>
                  <p className="text-[11px] text-muted tabular-nums">
                    {cokerDone.length} de {COKER_18_ACTIVITIES.length} marcadas
                  </p>
                </div>
                {cokerDone.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCokerDone([]);
                      try {
                        localStorage.removeItem("teoria-coker-18");
                      } catch {
                        // Ignore
                      }
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink border border-line rounded-lg cursor-pointer"
                  >
                    Reiniciar
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["ALL", `Todas (${COKER_18_ACTIVITIES.length})`],
                  ["E", "E · Esenciales (5)"],
                  ["M", "M · Intermedias (8)"],
                  ["L", "L · Largo plazo (5)"]
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCokerFilter(id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    cokerFilter === id
                      ? "bg-accent text-white"
                      : "bg-subtle text-ink hover:bg-line"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((item) => {
                const checked = cokerDone.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCokerActivity(item.id)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                      checked
                        ? "bg-emerald-50/80 border-emerald-300 text-ink"
                        : "bg-canvas border-line hover:border-accent/50 text-ink"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-semibold text-accent">
                        {item.level} · {levelLabels[item.level]}
                      </span>
                      <p className={`text-xs font-semibold mt-0.5 ${checked ? "line-through text-muted" : "text-ink"}`}>
                        {item.label}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-ink bg-surface border border-line px-2 py-0.5 rounded shrink-0">
                      {item.minutes} min
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* PARKER, BARRY HARRIS, BAKER & MEHEGAN */}
      {lab === "parker_bh" && (() => {
        const activeBh = BARRY_HARRIS_FORMULAS[bhFormulaIdx] ?? BARRY_HARRIS_FORMULAS[0];
        const activeBhMidis = activeBh.semis.map((s) => 60 + rootPc + s);
        const majorName = NOTE_NAMES_ES_SHARP[rootPc];
        return (
          <div className="mt-6 space-y-6">
            {/* 4 Patrones rítmicos de Charlie Parker */}
            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  4 Patrones Rítmicos de Charlie Parker
                </h2>
                <p className="text-xs text-muted mt-1">
                  Células rítmicas reales extraídas de los solos de Parker (corcheas y silencios).
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PARKER_RHYTHM_PATTERNS.map((pat) => (
                  <div key={pat.id} className="bg-canvas border border-line rounded-xl p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-ink">{pat.title}</h3>
                        <p className="text-xs text-muted mt-0.5">{pat.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          let offset = 0;
                          const seq: Array<{ midis: number[]; offset: number; duration: number }> = [];
                          const scale = [0, 4, 7, 9, 7, 4, 2, 0];
                          let nIdx = 0;
                          for (const [units, sound] of pat.cells) {
                            const dur = units * 0.18;
                            if (sound === 1) {
                              seq.push({
                                midis: [60 + rootPc + scale[nIdx % scale.length]],
                                offset,
                                duration: dur * 0.88
                              });
                              nIdx++;
                            }
                            offset += dur;
                          }
                          playTimedSequence(seq);
                        }}
                        className="px-3 py-1 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
                      >
                        ▶ Oír
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {pat.cells.map(([units, sound], ci) => (
                        <span
                          key={ci}
                          className={`px-2 py-1 text-[11px] font-mono rounded border ${
                            sound === 1
                              ? "bg-accent-soft border-accent/40 text-accent font-semibold"
                              : "bg-subtle border-line text-muted"
                          }`}
                        >
                          {sound === 1 ? (units === 2 ? "♩" : "♪") : "𝄾"}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed">
                      <strong>Temas:</strong> {pat.tunes}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 14 Fórmulas de Barry Harris + VexFlow */}
            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    Las 14 Fórmulas Bebop de Barry Harris (en {majorName})
                  </h2>
                  <p className="text-xs text-muted mt-1">
                    Resolución sobre V7 → I mediante escalas descendentes, pivots y arpegios combinados.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {BARRY_HARRIS_RULES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setBhRuleId(r.id)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                        bhRuleId === r.id
                          ? "bg-accent text-white border-accent"
                          : "bg-canvas text-ink border-line hover:border-accent"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        activeBhMidis.map((m, i) => ({
                          midis: [m],
                          offset: i * 0.22,
                          duration: 0.3
                        }))
                      )
                    }
                    className="px-3 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer"
                  >
                    ▶ Oír fórmula
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {BARRY_HARRIS_FORMULAS.map((f, idx) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setBhFormulaIdx(idx);
                      playTimedSequence(
                        f.semis.map((s, i) => ({
                          midis: [60 + rootPc + s],
                          offset: i * 0.2,
                          duration: 0.28
                        }))
                      );
                    }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                      bhFormulaIdx === idx
                        ? "bg-accent-soft border-accent"
                        : "bg-canvas border-line hover:border-accent/50"
                    }`}
                  >
                    <p className="text-xs font-semibold text-ink">{f.name}</p>
                    <p className="text-[11px] text-muted mt-1 line-clamp-2">{f.desc}</p>
                  </button>
                ))}
              </div>

              <VexFlowScore
                events={activeBhMidis.map((m) => ({
                  midis: [m],
                  duration: "8",
                  label: NOTE_NAMES_ES_SHARP[mod12(m)]
                }))}
                clef="treble"
                height={132}
                onNoteClick={(_, m) => playPianoNote(m[0], 0.5)}
              />
            </div>

            {/* David Baker Dominantes + John Mehegan Acorde Pivote */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
                <h3 className="font-display text-lg font-semibold text-ink">
                  3 Escalas de Dominante según David Baker ({majorName}7)
                </h3>
                <div className="space-y-2.5">
                  {BAKER_DOM_SCALES.map((sc) => (
                    <div
                      key={sc.id}
                      className="p-3 rounded-lg bg-canvas border border-line flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-ink">{sc.label}</p>
                        <p className="text-[11px] font-mono text-accent mt-0.5">
                          {sc.semis.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" · ")}
                        </p>
                        <p className="text-[11px] text-muted mt-1">{sc.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          playTimedSequence(
                            sc.semis.map((s, i) => ({
                              midis: [60 + rootPc + s],
                              offset: i * 0.22,
                              duration: 0.3
                            }))
                          )
                        }
                        className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer shrink-0"
                      >
                        ▶
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
                <h3 className="font-display text-lg font-semibold text-ink">
                  Acorde Pivote de John Mehegan (3 caminos hacia {majorName})
                </h3>
                <div className="space-y-2.5">
                  {MEHEGAN_PIVOT_PATHS.map((path) => {
                    const pcs = path.offsets(rootPc);
                    return (
                      <div
                        key={path.id}
                        className="p-3 rounded-lg bg-canvas border border-line flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs font-semibold text-ink">{path.label}</p>
                          <p className="text-xs font-mono text-accent mt-0.5">
                            {pcs.map((p) => NOTE_NAMES_ES_SHARP[p]).join(" → ")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            playTimedSequence(
                              pcs.map((p, i) => ({
                                midis: [48 + p, 60 + p, 64 + p, 67 + p],
                                offset: i * 0.65,
                                duration: 0.72
                              }))
                            )
                          }
                          className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer shrink-0"
                        >
                          ▶ Oír
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-2 border-t border-line flex flex-wrap gap-1.5">
                  {MEHEGAN_QUALITIES.map((q) => (
                    <span
                      key={q.code}
                      className="px-2 py-1 text-[11px] bg-subtle border border-line rounded text-ink font-mono"
                    >
                      <strong>{q.code}</strong>: {q.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* LEFKOWITZ-BROWN 18 ESCALAS & VÁLVULAS DE TROMPETA */}
      {lab === "lefkowitz" && (() => {
        const activeLfb =
          LEFKOWITZ_BROWN_SCALES.find((s) => s.id === lfbScaleId) ?? LEFKOWITZ_BROWN_SCALES[0];
        const transpMeta =
          TRANSPOSITION_OPTIONS.find((o) => o.id === windTransp) ?? TRANSPOSITION_OPTIONS[0];
        const lfbConcertMidis = activeLfb.semis.map((s) => 60 + rootPc + s);
        const lfbWrittenMidis = lfbConcertMidis.map((m) => m + transpMeta.semitonesUp);
        const writtenRootPc = (rootPc + transpMeta.semitonesUp) % 12;
        return (
          <div className="mt-6 space-y-6">
            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    18 Escalas-Acorde de Lefkowitz-Brown (páginas exactas)
                  </h2>
                  <p className="text-xs text-muted mt-1">
                    Sonido real: {NOTE_NAMES_ES_SHARP[rootPc]} · Escrito ({transpMeta.label}): {NOTE_NAMES_ES_SHARP[writtenRootPc]} ({transpMeta.instruments}).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg" role="group" aria-label="Transposición">
                    {TRANSPOSITION_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setWindTransp(opt.id)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                          windTransp === opt.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                        }`}
                      >
                        {opt.id === "C" ? "Do" : opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        lfbConcertMidis.map((m, i) => ({ midis: [m], offset: i * 0.22, duration: 0.3 }))
                      )
                    }
                    className="px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    ▶ Oír {activeLfb.label.split("—")[0]}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {LEFKOWITZ_BROWN_SCALES.map((sc) => {
                  const sel = sc.id === lfbScaleId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setLfbScaleId(sc.id);
                        playTimedSequence(
                          sc.semis.map((s, i) => ({
                            midis: [60 + rootPc + s],
                            offset: i * 0.2,
                            duration: 0.28
                          }))
                        );
                      }}
                      className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                        sel
                          ? "bg-accent-soft border-accent"
                          : "bg-canvas border-line hover:border-accent/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">{sc.label}</span>
                        <span className="font-mono text-[10px] text-accent shrink-0">
                          pp. {sc.pages}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-muted mt-1">
                        {sc.semis.map((s) => NOTE_NAMES_ES_SHARP[mod12(writtenRootPc + s)]).join(" · ")}
                      </p>
                    </button>
                  );
                })}
              </div>

              <VexFlowScore
                events={lfbWrittenMidis.map((m) => ({
                  midis: [m],
                  duration: "8",
                  label: NOTE_NAMES_ES_SHARP[mod12(m)]
                }))}
                clef="treble"
                height={132}
                onNoteClick={(idx) => playPianoNote(lfbConcertMidis[idx] ?? 60 + rootPc, 0.5)}
              />
            </div>

            {/* Tabla de válvulas de trompeta */}
            <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
              <h3 className="font-display text-lg font-semibold text-ink">
                Digitaciones de válvulas para Trompeta (Do4 – Si4 escrito · transposición {transpMeta.label})
              </h3>
              <p className="text-xs text-muted">
                Tocá cualquier nota para escuchar su altura real concert (en trompeta en Si♭ suena 2 semitonos debajo de la escritura).
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {TRUMPET_VALVES.map((tv) => (
                  <button
                    key={tv.note}
                    type="button"
                    onClick={() => playPianoNote(60 + tv.semi - transpMeta.semitonesUp, 0.55)}
                    className="p-3 rounded-lg bg-canvas border border-line hover:border-accent text-center cursor-pointer transition-colors"
                  >
                    <p className="text-sm font-semibold text-ink">{tv.note}</p>
                    <p className="font-mono text-xs font-bold text-accent mt-1">
                      Válvulas: {tv.valves}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* BOOGIE-WOOGIE */}
      {lab === "boogie" && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            { id: "fijo" as const, title: "Bajo caminante (ocho por compás)", semis: [0, 4, 7, 9, 10, 9, 7, 4], desc: "1–3–5–6–♭7–6–5–3 en corcheas atresilladas sobre blues." },
            { id: "caminante" as const, title: "Bajo fijo en quintas/sextas", semis: [0, 0, 4, 4, 7, 7, 9, 7], desc: "Patrón repetitivo de empuje constante típico de Albert Ammons." }
          ].map((b) => {
            const base = 48 + rootPc;
            return (
              <div key={b.id} className="bg-surface border border-line rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-ink">{b.title}</h2>
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        b.semis.map((s, idx) => ({
                          midis: idx % 2 === 0 ? [base - 12 + s, base + 16, base + 22] : [base - 12 + s],
                          offset: idx * 0.25,
                          duration: 0.24
                        }))
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Oír</span>
                  </button>
                </div>
                <p className="text-xs text-muted leading-relaxed">{b.desc}</p>
                <VexFlowScore
                  events={b.semis.map((s) => ({
                    midis: [base - 12 + s],
                    duration: "8",
                    label: NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]
                  }))}
                  clef="bass"
                  timeSignature="4/4"
                  beamSize={4}
                  height={128}
                  onNoteClick={(_, m) => playPianoNote(m[0], 0.5)}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* NEO-SOUL */}
      {lab === "neosoul" && (
        <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">
                II–V–I Neo-Soul en {NOTE_NAMES_ES_SHARP[rootPc]} (m9 → 7♭9 → Δ9)
              </h2>
              <p className="text-xs text-muted mt-1">
                Voicings densos con novenas, oncenas y notas de paso cromáticas tipo Robert Glasper y D’Angelo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const b = 48 + rootPc;
                playTimedSequence([
                  { midis: [b + 2, b + 9, b + 12, b + 16, b + 19], offset: 0, duration: 0.9 },
                  { midis: [b + 7, b + 11, b + 17, b + 20, b + 24], offset: 0.95, duration: 0.9 },
                  { midis: [b, b + 7, b + 11, b + 14, b + 16, b + 19], offset: 1.9, duration: 1.4 }
                ]);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Escuchar cadencia</span>
            </button>
          </div>

          <VexFlowScore
            events={[
              { midis: [60 + rootPc, 64 + rootPc, 67 + rootPc, 71 + rootPc], duration: "h", label: "ii9" },
              { midis: [59 + rootPc, 65 + rootPc, 68 + rootPc, 72 + rootPc], duration: "h", label: "V7♭9" },
              { midis: [59 + rootPc, 62 + rootPc, 64 + rootPc, 67 + rootPc], duration: "w", label: "IΔ9" }
            ]}
            clef="treble"
            timeSignature="4/4"
            height={145}
            onNoteClick={(_, m) => playChord(m, 1.3)}
          />
        </div>
      )}

      {/* VERIFICADOR DE CIFRADOS */}
      {lab === "cifrados" && (
        <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Verificador de cifrados, tensiones y bajo
            </h2>
            <p className="text-xs text-muted mt-1">
              Probá una nota de melodía y una nota de bajo sobre cualquier acorde en {NOTE_NAMES_ES_SHARP[rootPc]}.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-muted">Calidad del acorde</span>
              <select
                value={cifChord}
                onChange={(e) => setCifChord(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
              >
                {Object.entries(CHORD_QUALITIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {NOTE_NAMES_ES_SHARP[rootPc]} {v.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-muted">Nota de melodía</span>
              <select
                value={cifMelPc}
                onChange={(e) => setCifMelPc(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
              >
                {NOTE_NAMES_ES_SHARP.map((n, pc) => (
                  <option key={n} value={pc}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-muted">Nota en el bajo</span>
              <select
                value={cifBassPc}
                onChange={(e) => setCifBassPc(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
              >
                {NOTE_NAMES_ES_SHARP.map((n, pc) => (
                  <option key={n} value={pc}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className={`p-4 rounded-xl border ${cipherAnalysis.info.ok ? "bg-accent-soft border-accent/30" : "bg-canvas border-line"}`}>
            <div className="flex items-center gap-2">
              {cipherAnalysis.info.ok ? (
                <CheckCircle2 className="w-5 h-5 text-accent shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-muted shrink-0" />
              )}
              <p className="font-semibold text-ink">
                {cipherAnalysis.info.name} — {cipherAnalysis.info.role}
              </p>
            </div>
            <p className="text-xs text-muted mt-2">
              <strong>Notas del acorde:</strong> {cipherAnalysis.chordNotes.join(" · ")} &nbsp;|&nbsp;{" "}
              <strong>Bajo:</strong> {cipherAnalysis.invLabel}
            </p>
            <button
              type="button"
              onClick={() => playChord(cipherAnalysis.chordMidis, 1.6)}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Escuchar combinación</span>
            </button>
          </div>

          <VexFlowScore
            events={[
              { midis: cipherAnalysis.chordMidis.slice(1), duration: "w", label: `${NOTE_NAMES_ES_SHARP[rootPc]}${cifChord === "maj" ? "" : cifChord}` },
              { midis: [72 + cifMelPc], duration: "h", label: `Mel: ${NOTE_NAMES_ES_SHARP[cifMelPc]}` }
            ]}
            clef="treble"
            height={140}
            onNoteClick={(_, m) => playChord(m, 1.2)}
          />
        </div>
      )}

      {/* FLAUTA DULCE & INSTRUMENTOS */}
      {lab === "flauta" && (() => {
        const transpMeta =
          TRANSPOSITION_OPTIONS.find((o) => o.id === windTransp) ?? TRANSPOSITION_OPTIONS[0];
        return (
        <div className="mt-6 space-y-6">
          <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Digitaciones de Flauta Dulce y Transposición ({transpMeta.label})
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Referencia acústica: {transpMeta.instruments}.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg" role="group" aria-label="Transposición">
                  {TRANSPOSITION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setWindTransp(opt.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                        windTransp === opt.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      {opt.id === "C" ? "Do" : opt.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onStartPractice({
                      tab: "celulas",
                      focusInstrument: "melodic",
                      cellId: "mel_arp_maj7",
                      melodicApproach: "arpeggios",
                      melodicTransposition: windTransp,
                      rootPc,
                      sourceTitle: `Melódicos · Transposición ${transpMeta.label}`,
                      practiceGuide: "Practicá arpegios desplegados y conducción de notas guía 3ª→7ª en partitura transpuesta."
                    })
                  }
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  Abrir Partiturador ({windTransp === "C" ? "Do" : windTransp}) →
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NOTE_LATIN_KEYS.map((k, idx) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setRecorderNote(k);
                    playPianoNote(72 + idx - transpMeta.semitonesUp, 0.55);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    recorderNote === k ? "bg-accent text-white" : "bg-subtle text-ink hover:bg-line"
                  }`}
                >
                  {NOTE_NAMES_ES_SHARP[idx]}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {recorderPositions.map((pos, i) => (
                <div key={i} className="bg-canvas border border-line rounded-xl p-3 text-center space-y-1">
                  <p className="text-xs font-semibold text-ink">
                    {recorderNote}
                    {pos.oct}
                  </p>
                  <RecorderSvg fingering={pos.t} />
                  <p className="text-[11px] font-mono text-muted">{pos.t}</p>
                  {pos.n && <p className="text-[10px] text-accent">{pos.n}</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {INSTRUMENT_COMPARE.map((ins) => (
              <div key={ins.name} className="bg-surface border border-line rounded-xl p-5 space-y-2">
                <h3 className="font-display text-lg font-semibold text-ink">{ins.name}</h3>
                <p className="text-xs text-muted">
                  <strong>Registro:</strong> {ins.range}
                </p>
                <p className="text-xs text-ink/90 leading-relaxed">{ins.role}</p>
                <p className="text-xs text-accent font-medium">{ins.tip}</p>
              </div>
            ))}
          </div>
        </div>
        );
      })()}

      {/* GENERADOR DE SESIONES + 24 PERMUTACIONES BERGONZI */}
      {lab === "sesion" && (
        <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-ink flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" />
            <span>Generador de sesión + 24 permutaciones de Bergonzi (ORD4)</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span className="text-xs font-semibold text-muted block mb-1">Nivel</span>
              <div className="flex gap-1.5">
                {([1, 2, 3] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setSessionLevel(lv)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      sessionLevel === lv ? "bg-accent text-white" : "bg-subtle text-ink"
                    }`}
                  >
                    Nivel {lv}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="text-xs font-semibold text-muted block mb-1">
                Duración: {sessionMinutes} min
              </span>
              <input
                type="range"
                min={15}
                max={90}
                step={5}
                value={sessionMinutes}
                onChange={(e) => setSessionMinutes(Number(e.target.value))}
                className="w-full accent-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted block mb-1">
                Permutación Bergonzi ({ord4Idx + 1}/24)
              </span>
              <select
                value={ord4Idx}
                onChange={(e) => setOrd4Idx(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-sm bg-canvas border border-line rounded-lg text-ink font-mono"
              >
                {HTML_ARCHIVE.ord4.map((p, i) => (
                  <option key={i} value={i}>
                    #{i + 1}: {p.map((x) => x + 1).join(" – ")}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="bg-canvas border border-line rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">
                Tonalidad sugerida: <span className="text-accent">{activeSessionPlan.keyName}</span> · Permutación{" "}
                <span className="font-mono text-accent">{activeSessionPlan.permText}</span>
              </p>
              <button
                type="button"
                onClick={() =>
                  playTimedSequence(
                    activeSessionPlan.permMidis.map((m, i) => ({
                      midis: [m],
                      offset: i * 0.28,
                      duration: 0.35
                    }))
                  )
                }
                className="px-3 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer"
              >
                ▶ Oír célula
              </button>
            </div>
            <VexFlowScore
              events={activeSessionPlan.permMidis.map((m) => ({
                midis: [m],
                duration: "8",
                label: NOTE_NAMES_ES_SHARP[mod12(m)]
              }))}
              clef="treble"
              beamSize={4}
              height={128}
              onNoteClick={(_, m) => playPianoNote(m[0], 0.55)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {activeSessionPlan.split.map((blk, i) => (
                <div key={i} className="bg-surface border border-line rounded-lg p-3">
                  <p className="text-[11px] font-mono text-accent">{blk.min} min</p>
                  <p className="text-xs font-semibold text-ink mt-0.5">{blk.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
