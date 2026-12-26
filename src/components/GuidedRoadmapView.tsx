import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  GitBranch,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Route,
  StickyNote,
} from "lucide-react";
import { getCatalogBundle } from "../catalog/masterCatalog";
import {
  getRecommendedStudyQueue,
  type StudyRecommendation,
} from "../catalog/projections/nextStudyEngine";
import {
  useInstrument,
  type InstrumentProfile,
} from "../context/InstrumentContext";
import {
  usePractice,
  type NavigationTarget,
} from "../context/PracticeContext";
import type { SkillNodeDef } from "../data/skillTreeData";
import { SECTION_BY_ID } from "../lib/data";
import { loadProgress, type StudyProgress } from "../lib/storage";
import { SkillTreeMapPanel } from "./SkillTreeMapPanel";
import { StudyPathsHub, type RequestedStudyTopic } from "./StudyPathsHub";
import { ViewLoadingFallback } from "./ViewLoadingFallback";

const ConceptView = lazy(() =>
  import("./ConceptView").then((m) => ({ default: m.ConceptView }))
);
const ConceptTreeView = lazy(() =>
  import("./ConceptTreeView").then((m) => ({ default: m.ConceptTreeView }))
);
const StudyPathView = lazy(() =>
  import("./StudyPathView").then((m) => ({ default: m.StudyPathView }))
);
const MechanicalPracticeView = lazy(() =>
  import("./MechanicalPracticeView").then((m) => ({ default: m.MechanicalPracticeView }))
);

type RoadmapV2View = "paths8" | "branching" | "tree" | "concept" | "mecanica";

export type StudyLevel = "inicial" | "intermedio" | "avanzado";
export type MasterPlanMonth = 1 | 2 | 3 | 4 | 5 | 6;

interface GuidedRoadmapViewProps {
  progress?: StudyProgress;
  onLogMinutes?: (minutes: number) => void;
  onReadTheory?: (sectionId: string) => void;
  onPracticeSkillNode?: (node: SkillNodeDef, keyPc: number) => void;
  onNavigateFromSkillMap?: (tab: SkillNodeDef["targetTab"]) => void;
  onOpenRoutines?: () => void;
  onOpenLibrary?: () => void;
  requestedStudyTopic?: RequestedStudyTopic | null;
  onActiveStudyTopicChange?: (topicId: string) => void;
}

interface RoadmapStorageState {
  level: StudyLevel;
  month: MasterPlanMonth;
  dayCycleIndex: 0 | 1 | 2 | 3;
  completedDays: number;
  checkedBlocks: [boolean, boolean, boolean, boolean];
  todayNote: string;
  yesterdayNote: string;
}

const STORAGE_KEY = "teoria_guided_roadmap_v1";

const DAY_KEY_GROUPS: Array<{
  dayLabel: string;
  keys: Array<{ pc: number; name: string }>;
}> = [
  {
    dayLabel: "Día 1",
    keys: [
      { pc: 0, name: "C" },
      { pc: 5, name: "F" },
      { pc: 10, name: "B♭" },
    ],
  },
  {
    dayLabel: "Día 2",
    keys: [
      { pc: 3, name: "E♭" },
      { pc: 8, name: "A♭" },
      { pc: 1, name: "D♭" },
    ],
  },
  {
    dayLabel: "Día 3",
    keys: [
      { pc: 6, name: "G♭" },
      { pc: 11, name: "B" },
      { pc: 4, name: "E" },
    ],
  },
  {
    dayLabel: "Día 4",
    keys: [
      { pc: 9, name: "A" },
      { pc: 2, name: "D" },
      { pc: 7, name: "G" },
    ],
  },
];

const MASTER_MONTHS: Array<{
  month: MasterPlanMonth;
  title: string;
  subtitle: string;
}> = [
  {
    month: 1,
    title: "Mes 1 · Dominio del Instrumento y Voicings",
    subtitle: "Tríadas, Tétradas, Inversiones, Drop 2, Drop 3 y Digitación.",
  },
  {
    month: 2,
    title: "Mes 2 · Conducción de Voces y Movimiento Armónico",
    subtitle: "Ciclos de Goodrick, Voice Leading y 6ª Disminuida de Barry Harris.",
  },
  {
    month: 3,
    title: "Mes 3 · Lenguaje Melódico e Improvisación",
    subtitle: "Celdas de Bergonzi, Guide Tones, Enclosures y Backing Tracks.",
  },
  {
    month: 4,
    title: "Mes 4 · Oído Funcional, Ritmo y Transcripción",
    subtitle: "Entrenador Funcional, Radar Rítmico y Estación de Transcripción.",
  },
  {
    month: 5,
    title: "Mes 5 · Rearmonización, Contrapunto y Arreglo",
    subtitle: "Rearmonización A/B, Contrapunto, Solis y Orquestación.",
  },
  {
    month: 6,
    title: "Mes 6 · Géneros Específicos y Maestros",
    subtitle: "Armonía Brasileña, Choro, Hermeto/Guinga/Gismonti, Tango y Flamenco.",
  },
];

const ROADMAP_INSTRUMENT_BUTTONS: Array<{
  id: InstrumentProfile;
  label: string;
}> = [
  { id: "piano", label: "Piano" },
  { id: "guitar", label: "Guitarra" },
  { id: "bass", label: "Bajo" },
  { id: "melodic", label: "Melódico / Viento" },
  { id: "percussion", label: "Percusión" },
];

function loadInitialState(): RoadmapStorageState {
  if (typeof window === "undefined") {
    return {
      level: "inicial",
      month: 1,
      dayCycleIndex: 0,
      completedDays: 0,
      checkedBlocks: [false, false, false, false],
      todayNote: "",
      yesterdayNote: "",
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RoadmapStorageState>;
      return {
        level: parsed.level ?? "inicial",
        month: parsed.month ?? 1,
        dayCycleIndex: parsed.dayCycleIndex ?? 0,
        completedDays: parsed.completedDays ?? 0,
        checkedBlocks: parsed.checkedBlocks ?? [false, false, false, false],
        todayNote: parsed.todayNote ?? "",
        yesterdayNote: parsed.yesterdayNote ?? "",
      };
    }
  } catch {
    // ignore
  }
  return {
    level: "inicial",
    month: 1,
    dayCycleIndex: 0,
    completedDays: 0,
    checkedBlocks: [false, false, false, false],
    todayNote: "",
    yesterdayNote: "",
  };
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function GuidedRoadmapView({
  progress,
  onLogMinutes,
  onReadTheory,
  onPracticeSkillNode,
  onNavigateFromSkillMap,
  onOpenRoutines,
  onOpenLibrary,
  requestedStudyTopic,
  onActiveStudyTopicChange,
}: GuidedRoadmapViewProps) {
  const {
    instrumentProfile,
    setInstrumentProfile,
    activeKeyPc,
    setActiveKeyPc,
    setDailyKeys,
  } = useInstrument();
  const { navigateToTool } = usePractice();

  const [state, setState] = useState<RoadmapStorageState>(loadInitialState);
  const [secondsLeft, setSecondsLeft] = useState<number>(45 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showFullDailyPlan, setShowFullDailyPlan] = useState(false);
  const [showClassicOverview, setShowClassicOverview] = useState(false);
  const [roadmapV2View, setRoadmapV2View] = useState<RoadmapV2View>("paths8");
  const [focusedConceptId, setFocusedConceptId] = useState<string | null>(null);
  const [mechanicalTarget, setMechanicalTarget] = useState<{
    conceptId: string;
    exerciseId?: string;
    key?: "C" | "Db" | "D" | "Eb" | "E" | "F" | "F#" | "G" | "Ab" | "A" | "Bb" | "B";
  } | null>(null);

  const effectiveProgress = useMemo(
    () => progress ?? loadProgress(),
    [progress]
  );

  const studyQueue = useMemo<StudyRecommendation[]>(() => {
    try {
      const bundle = getCatalogBundle();
      return getRecommendedStudyQueue(bundle, effectiveProgress, 4);
    } catch {
      return [];
    }
  }, [effectiveProgress]);

  const handleLaunchRecommendation = (rec: StudyRecommendation) => {
    setActiveKeyPc(rec.suggestedKeyPc);
    navigateToTool({
      pillar: rec.targetPillar,
      subTab: rec.targetSubTab,
      toolId: rec.targetToolId,
      rootKey: rec.suggestedKeyPc,
      sectionId: rec.sectionId,
      instrument: activeInstrumentChoice,
    });
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const currentDayGroup = DAY_KEY_GROUPS[state.dayCycleIndex];
  useEffect(() => {
    setDailyKeys(currentDayGroup.keys.map((k) => k.pc));
  }, [currentDayGroup, setDailyKeys]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          onLogMinutes?.(45);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, onLogMinutes]);

  const activeInstrumentChoice: InstrumentProfile =
    instrumentProfile === "theory" ? "piano" : instrumentProfile;

  const activeKeyName =
    DAY_KEY_GROUPS.flatMap((g) => g.keys).find((k) => k.pc === activeKeyPc)?.name ??
    currentDayGroup.keys[0].name;

  const missions = useMemo(() => {
    const m = state.month;
    const prof = activeInstrumentChoice;
    const isPerc = prof === "percussion";
    const instLabel = isPerc
      ? "Percusión y Ritmo"
      : prof === "guitar"
      ? "Guitarra"
      : prof === "bass"
      ? "Bajo"
      : prof === "melodic"
      ? "Instrumento Melódico"
      : "Piano";

    const sectionByMonth: Record<MasterPlanMonth, string> = {
      1: prof === "guitar" ? "gts" : prof === "bass" ? "bjtri" : "pvc",
      2: prof === "guitar" ? "gtbhd" : "ten",
      3: "lfbsc",
      4: isPerc ? "mehl1" : "oid",
      5: "sla",
      6: "brp",
    };

    const readingId = sectionByMonth[m];
    const readingSec = SECTION_BY_ID[readingId];

    // Block 1: Técnica y Mapeo (exact match between title/description and target tool)
    let block1Title = "";
    let block1Description = "";
    let block1Target: NavigationTarget;

    if (isPerc) {
      block1Title = "Subdivisión y Radar Rítmico";
      block1Description =
        "Calibra subdivisión, síncopa, acentos y polirritmos con el Radar Rítmico.";
      block1Target = {
        pillar: "practicar",
        subTab: "ritmo",
        toolId: "radar",
        rootKey: activeKeyPc,
        instrument: "percussion",
      };
    } else if (m === 1) {
      if (prof === "melodic") {
        block1Title = `Celdas Melódicas y Lectura (${activeKeyName})`;
        block1Description = `Domina arpegios lineales, notas guía y celdas de Bergonzi en ${activeKeyName} con transporte automático.`;
        block1Target = {
          pillar: "practicar",
          subTab: "impro",
          toolId: "celulas",
          rootKey: activeKeyPc,
          instrument: "melodic",
        };
      } else {
        block1Title = `Drop 2 e Inversiones en ${instLabel} (${activeKeyName})`;
        block1Description = `Mapea tríadas, inversiones y voicings Drop 2 en ${instLabel} sobre la tonalidad de ${activeKeyName}.`;
        block1Target = {
          pillar: "practicar",
          subTab: "voicings",
          toolId: "universal",
          rootKey: activeKeyPc,
          instrument: prof,
          dropType: "drop2",
          presetId: "maj7",
          explorerMode: "acorde",
        };
      }
    } else if (m === 2) {
      block1Title = `Ciclos de Goodrick en ${activeKeyName}`;
      block1Description = `Recorre los ciclos de Goodrick (Cycle 4 y Cycle 2) manteniendo notas comunes en ${activeKeyName}.`;
      block1Target = {
        pillar: "practicar",
        subTab: "voicings",
        toolId: "goodrick",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else if (m === 3) {
      block1Title = `Celdas de Bergonzi (${activeKeyName})`;
      block1Description = `Practica celdas de Bergonzi (1-2-3-5) y permutaciones limpias en ${activeKeyName}.`;
      block1Target = {
        pillar: "practicar",
        subTab: "impro",
        toolId: "celulas",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else if (m === 4) {
      block1Title = "Radar Rítmico y Pulso";
      block1Description =
        "Calibra subdivisión, síncopa y pulso interno con el Radar Rítmico.";
      block1Target = {
        pillar: "practicar",
        subTab: "ritmo",
        toolId: "radar",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else if (m === 5) {
      block1Title = "Tesituras y Conducción Orquestal";
      block1Description =
        "Verifica tesituras reales y enlaces de voces en la sección de Partituras.";
      block1Target = {
        pillar: "componer",
        subTab: "contrapunto",
        toolId: "rango",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else {
      block1Title = `Armonía Brasileña (${activeKeyName})`;
      block1Description = `Trabaja patrones de acompañamiento brasileño y síncopa sobre ${activeKeyName}.`;
      block1Target = {
        pillar: "componer",
        subTab: "generos",
        toolId: "brasil",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    }

    // Block 3: Aplicación Musical (15 min)
    let block3Title = "";
    let block3Description = "";
    let block3Target: NavigationTarget;

    if (isPerc) {
      block3Title = "Dictado Rítmico y Polimetría";
      block3Description =
        "Escucha y transcribe compases, desplazamientos rítmicos y grooves con retroalimentación inmediata.";
      block3Target = {
        pillar: "practicar",
        subTab: "ritmo",
        toolId: "dictado",
        rootKey: activeKeyPc,
        instrument: "percussion",
      };
    } else if (m === 1) {
      if (prof === "piano") {
        block3Title = `Digitación Biomecánica 1–5 (${activeKeyName})`;
        block3Description = `Calcula y practica la digitación 1–5 óptima para ambas manos en ${activeKeyName}.`;
        block3Target = {
          pillar: "practicar",
          subTab: "voicings",
          toolId: "fingering",
          rootKey: activeKeyPc,
          instrument: "piano",
        };
      } else if (prof === "guitar") {
        block3Title = `Diapasón 6 Cuerdas (${activeKeyName})`;
        block3Description = `Conecta posiciones del diapasón, sets de cuerdas y acordes en ${activeKeyName}.`;
        block3Target = {
          pillar: "practicar",
          subTab: "voicings",
          toolId: "diapason",
          rootKey: activeKeyPc,
          instrument: "guitar",
          explorerMode: "escala",
        };
      } else if (prof === "bass") {
        block3Title = `Walking Bass y Groove (${activeKeyName})`;
        block3Description = `Practica conducción de bajo, notas guía y pulso sobre el Backing Track en ${activeKeyName}.`;
        block3Target = {
          pillar: "practicar",
          subTab: "impro",
          toolId: "backing",
          rootKey: activeKeyPc,
          instrument: "bass",
        };
      } else {
        block3Title = `Gimnasio de Acordes y Arpegios (${activeKeyName})`;
        block3Description = `Consolida reconocimiento visual y auditivo de arpegios y especies en ${activeKeyName}.`;
        block3Target = {
          pillar: "practicar",
          subTab: "voicings",
          toolId: "flashcards",
          rootKey: activeKeyPc,
          instrument: prof,
        };
      }
    } else if (m === 2) {
      block3Title = `Escala 6ª Disminuida y Armonía Moderna (${activeKeyName})`;
      block3Description = `Aplica la escala de 6ª disminuida de Barry Harris y enlaces por semitono en ${activeKeyName}.`;
      block3Target = {
        pillar: "componer",
        subTab: "rearm",
        toolId: "moderna",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else if (m === 3) {
      block3Title = `Improvisación sobre Backing Track (${activeKeyName})`;
      block3Description = `Improvisa sobre el Backing Track real usando notas guía (3ª y 7ª) en ${activeKeyName}.`;
      block3Target = {
        pillar: "practicar",
        subTab: "impro",
        toolId: "backing",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else if (m === 4) {
      block3Title = "Estación de Transcripción A–B";
      block3Description =
        "Transcribe una frase corta con loops A–B y velocidad variable en la Estación de Transcripción.";
      block3Target = {
        pillar: "practicar",
        subTab: "oido",
        toolId: "transcribir",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else if (m === 5) {
      block3Title = `Rearmonización Antes / Después (${activeKeyName})`;
      block3Description = `Compara rearmonizaciones Antes/Después (SubV7, Backdoor, Disminuidos) en ${activeKeyName}.`;
      block3Target = {
        pillar: "componer",
        subTab: "rearm",
        toolId: "rearm",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else {
      block3Title = "Laboratorio de Maestros Brasileños";
      block3Description =
        "Explora poliacordes de Hermeto, baixarias de Guinga y polimetría 6/8 vs 3/4.";
      block3Target = {
        pillar: "componer",
        subTab: "generos",
        toolId: "maestros",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    }

    // Block 4: Oído / Ritmo / Repaso (10 min)
    let block4Title = "";
    let block4Description = "";
    let block4Target: NavigationTarget;

    if (isPerc) {
      block4Title = "Constructor de Grooves y Acentos";
      block4Description =
        "Arma patrones por compás, acentos y subdivisión para consolidar tu pulso interno.";
      block4Target = {
        pillar: "practicar",
        subTab: "ritmo",
        toolId: "rasgueo",
        rootKey: activeKeyPc,
        instrument: "percussion",
      };
    } else if (state.level === "avanzado" || m >= 4) {
      block4Title = "Repaso Espaciado (FSRS)";
      block4Description =
        "Consolida tarjetas pendientes en todas las tonalidades con repetición espaciada.";
      block4Target = {
        pillar: "practicar",
        subTab: "oido",
        toolId: "fsrs",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    } else {
      block4Title = `Oído Funcional en ${activeKeyName}`;
      block4Description = `Entrena el oído relativo reconociendo grados y funciones armónicas dentro de ${activeKeyName}.`;
      block4Target = {
        pillar: "practicar",
        subTab: "oido",
        toolId: "funcional",
        rootKey: activeKeyPc,
        instrument: prof,
      };
    }

    return [
      {
        index: 0,
        duration: "10 min",
        tag: "Bloque 1 · Técnica y Mapeo",
        title: block1Title,
        description: block1Description,
        isReading: false,
        target: block1Target,
      },
      {
        index: 1,
        duration: "10 min",
        tag: "Bloque 2 · Concepto y Lectura",
        title: readingSec ? readingSec.titulo : "Lectura teórica recomendada",
        description: readingSec
          ? `${readingSec.resumen} (Autor: ${readingSec.autor}).`
          : "Lectura guiada de fundamentos teóricos para la etapa actual.",
        isReading: true,
        target: {
          pillar: "aprender",
          sectionId: readingId,
          rootKey: activeKeyPc,
          instrument: prof,
        } satisfies NavigationTarget,
      },
      {
        index: 2,
        duration: "15 min",
        tag: "Bloque 3 · Aplicación Musical",
        title: block3Title,
        description: block3Description,
        isReading: false,
        target: block3Target,
      },
      {
        index: 3,
        duration: "10 min",
        tag: isPerc
          ? "Bloque 4 · Grooves y Pulso"
          : "Bloque 4 · Oído y Repaso Inteligente",
        title: block4Title,
        description: block4Description,
        isReading: false,
        target: block4Target,
      },
    ];
  }, [state.month, state.level, activeInstrumentChoice, activeKeyPc, activeKeyName]);

  const completedCount = state.checkedBlocks.filter(Boolean).length;

  const toggleBlock = (idx: number) => {
    setState((prev) => {
      const next = [...prev.checkedBlocks] as [boolean, boolean, boolean, boolean];
      next[idx] = !next[idx];
      return { ...prev, checkedBlocks: next };
    });
  };

  const handleCompleteDayAndAdvance = () => {
    const nextDay = ((state.dayCycleIndex + 1) % 4) as 0 | 1 | 2 | 3;
    const nextKeys = DAY_KEY_GROUPS[nextDay].keys;
    setActiveKeyPc(nextKeys[0].pc);
    setState((prev) => ({
      ...prev,
      dayCycleIndex: nextDay,
      completedDays: prev.completedDays + 1,
      checkedBlocks: [false, false, false, false],
      yesterdayNote: prev.todayNote.trim() ? prev.todayNote : prev.yesterdayNote,
      todayNote: "",
    }));
    setSecondsLeft(45 * 60);
    setTimerRunning(false);
    onLogMinutes?.(45);
  };

  const topRec = studyQueue[0] ?? null;
  const secondaryRecs = studyQueue.slice(1, 4);
  const instDisplay =
    activeInstrumentChoice === "percussion"
      ? "Percusión"
      : instLabelFromProfile(activeInstrumentChoice);

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-10 space-y-6 overflow-x-hidden">
      {/* Navegación rápida v2.0 dentro de Mi Mapa */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-surface border border-line rounded-2xl"
        role="tablist"
        aria-label="Vistas de Mi Mapa de Estudio"
      >
        {(
          [
            { id: "paths8" as const, label: "8 Caminos de Estudio", icon: BookOpen },
            { id: "branching" as const, label: "Camino Ramificado", icon: Route },
            { id: "tree" as const, label: "Árbol de Conceptos (DAG / Radial)", icon: GitBranch },
            { id: "concept" as const, label: "Concepto Compartido", icon: Layers },
            { id: "mecanica" as const, label: "Mecánica → Impro → Tocar", icon: Compass },
          ]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = roadmapV2View === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setRoadmapV2View(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? "bg-accent text-white shadow-xs"
                  : "text-muted hover:text-ink hover:bg-subtle"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {roadmapV2View === "branching" && (
        <Suspense fallback={<ViewLoadingFallback label="Cargando camino ramificado..." compact />}>
          <StudyPathView
            onOpenConcept={(cid) => {
              setFocusedConceptId(cid);
              setRoadmapV2View("concept");
            }}
            onPracticeMechanical={(cid, exId, k) => {
              setFocusedConceptId(cid);
              setMechanicalTarget({ conceptId: cid, exerciseId: exId, key: k });
              setRoadmapV2View("mecanica");
            }}
          />
        </Suspense>
      )}

      {roadmapV2View === "tree" && (
        <Suspense fallback={<ViewLoadingFallback label="Cargando árbol de conceptos..." compact />}>
          <ConceptTreeView
            initialConceptId={focusedConceptId}
            progress={effectiveProgress}
            onOpenConcept={(cid) => {
              setFocusedConceptId(cid);
              setRoadmapV2View("concept");
            }}
          />
        </Suspense>
      )}

      {roadmapV2View === "concept" && (
        <Suspense fallback={<ViewLoadingFallback label="Cargando concepto compartido..." compact />}>
          <ConceptView
            conceptId={focusedConceptId}
            onSelectConcept={(cid) => setFocusedConceptId(cid)}
            onBack={() => setRoadmapV2View("tree")}
            onOpenInTree={(cid) => {
              setFocusedConceptId(cid);
              setRoadmapV2View("tree");
            }}
            onOpenSection={onReadTheory}
            onPracticeMechanical={(cid, exId, k) => {
              setFocusedConceptId(cid);
              setMechanicalTarget({ conceptId: cid, exerciseId: exId, key: k });
              setRoadmapV2View("mecanica");
            }}
          />
        </Suspense>
      )}

      {roadmapV2View === "mecanica" && (
        <Suspense fallback={<ViewLoadingFallback label="Cargando Modo Mecánica..." compact />}>
          <MechanicalPracticeView
            initialConceptId={mechanicalTarget?.conceptId ?? focusedConceptId}
            initialExerciseId={mechanicalTarget?.exerciseId}
            initialKey={mechanicalTarget?.key ?? "F"}
            onBack={() => setRoadmapV2View("concept")}
            onOpenConcept={(cid) => {
              setFocusedConceptId(cid);
              setRoadmapV2View("concept");
            }}
            onLogMinutes={onLogMinutes}
          />
        </Suspense>
      )}

      {roadmapV2View === "paths8" && (
        <>
      {/* 0. Vista principal limpia: Los 8 Caminos + Planificador Diario de Jerry Coker */}
      <StudyPathsHub
        activeKeyPc={activeKeyPc}
        onChangeKeyPc={setActiveKeyPc}
        onOpenRoutines={onOpenRoutines}
        onOpenLibrary={onOpenLibrary}
        onReadTheory={onReadTheory}
        requestedTopic={requestedStudyTopic}
        onActiveTopicChange={onActiveStudyTopicChange}
      />

      {/* Acceso discreto al Mapa Visual, recomendación diaria y plan clásico de 45 min */}
      <div className="border-t border-line pt-6 space-y-6">
        <button
          type="button"
          onClick={() => setShowClassicOverview((v) => !v)}
          aria-expanded={showClassicOverview}
          className="w-full bg-surface border border-line rounded-xl px-5 py-4 flex items-center justify-between gap-4 text-left hover:border-accent/50 transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-ink">
              Mapa de Rutas, sugerencia inteligente y plan clásico (45 min)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Conserva tu recomendación automática del día, el árbol de habilidades y la bitácora clásica.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent shrink-0">
            <span>{showClassicOverview ? "Ocultar" : "Mostrar"}</span>
            {showClassicOverview ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {showClassicOverview && (
          <div className="space-y-8">
      {/* 1. Hero de Acción Inmediata ("Arrancar de una") */}
      <section
        aria-label="Inicio rápido de estudio"
        className="bg-surface border border-line rounded-xl p-6 sm:p-8 md:p-10"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl min-w-0">
            <p className="text-xs font-medium text-muted">
              <span>{instDisplay}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>
                Tono sugerido:{" "}
                <strong className="text-ink font-semibold">
                  {topRec?.suggestedKeyName ?? activeKeyName}
                </strong>{" "}
                (ciclo de cuartas)
              </span>
              {topRec && (
                <>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{topRec.durationLabel}</span>
                </>
              )}
            </p>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink tracking-tight leading-tight text-balance">
              {topRec ? topRec.title : `Práctica guiada en ${activeKeyName}`}
            </h1>

            <p className="text-sm sm:text-base text-muted leading-relaxed">
              {topRec
                ? topRec.reason
                : "Retoma tu ruta diaria con tu instrumento y tonalidad activos en un solo clic."}
            </p>

            {/* Quick instrument switch line */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              {ROADMAP_INSTRUMENT_BUTTONS.map((opt) => {
                const active = activeInstrumentChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setInstrumentProfile(opt.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-accent-soft text-accent font-semibold"
                        : "text-muted hover:text-ink hover:bg-subtle"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (topRec) {
                  handleLaunchRecommendation(topRec);
                } else {
                  navigateToTool(missions[0].target);
                }
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Empezar a estudiar ahora</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex items-center justify-center lg:justify-end gap-4 text-xs text-muted">
              <button
                type="button"
                onClick={() => setShowFullDailyPlan((v) => !v)}
                className="hover:text-ink underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
              >
                {showFullDailyPlan ? "Ocultar plan 45 min" : "Plan diario 45 min"}
              </button>
              {onOpenRoutines && (
                <button
                  type="button"
                  onClick={onOpenRoutines}
                  className="hover:text-ink underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Rutinas y 12 tonos
                </button>
              )}
            </div>
          </div>
        </div>

        {state.yesterdayNote.trim() && (
          <div className="mt-6 pt-4 border-t border-line flex items-start gap-2.5 text-xs text-muted">
            <StickyNote className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <span className="font-semibold text-ink">Nota de tu última sesión:</span>{" "}
              {state.yesterdayNote}
            </p>
          </div>
        )}
      </section>

      {/* 2. Mapa Visual Interactivo de Rutas (4 ramas) */}
      <SkillTreeMapPanel
        onNavigateTab={(tab) => {
          if (onNavigateFromSkillMap) onNavigateFromSkillMap(tab);
        }}
        onReadTheory={onReadTheory ? (secId) => onReadTheory(secId) : undefined}
        onPracticeNode={onPracticeSkillNode}
        compact
      />

      {/* 3. Otras sugerencias priorizadas hoy (compacto, sin saturar) */}
      {secondaryRecs.length > 0 && (
        <section aria-label="Otras sugerencias para hoy" className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-ink">
            También sugerido para hoy
          </h2>
          <div className="divide-y divide-line border border-line rounded-xl bg-surface overflow-hidden">
            {secondaryRecs.map((rec) => (
              <div
                key={rec.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs text-muted">
                    <span className="font-semibold text-accent">{rec.badge}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Tono {rec.suggestedKeyName}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{rec.durationLabel}</span>
                  </p>
                  <p className="text-sm font-semibold text-ink leading-snug break-words">
                    {rec.title}
                  </p>
                  <p className="text-xs text-muted leading-relaxed break-words">
                    {rec.reason}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleLaunchRecommendation(rec)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-line bg-canvas text-ink hover:border-accent/60 hover:text-accent text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                >
                  <span>Iniciar</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Plan diario de 45 minutos (desplegable para mantener la pantalla inicial limpia) */}
      <section className="space-y-4">
        <button
          type="button"
          onClick={() => setShowFullDailyPlan((v) => !v)}
          aria-expanded={showFullDailyPlan}
          className="w-full bg-surface border border-line rounded-xl px-5 py-4 flex items-center justify-between gap-4 text-left hover:border-accent/50 transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-ink">
              Plan diario guiado en 45 minutos
            </h2>
            <p className="text-xs text-muted mt-0.5 tabular-nums">
              {currentDayGroup.dayLabel} ({currentDayGroup.keys.map((k) => k.name).join(" – ")}) · {completedCount}/4 bloques · Etapa {state.month}/6
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent shrink-0">
            <span>{showFullDailyPlan ? "Ocultar" : "Abrir"}</span>
            {showFullDailyPlan ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {showFullDailyPlan && (
          <div className="space-y-6 pt-1">
            {/* Session Timer + Level & Month */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 min-w-0 bg-surface border border-line rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-ink">
                      Temporizador y nivel
                    </h3>
                    <p className="text-xs text-muted">
                      {MASTER_MONTHS.find((m) => m.month === state.month)?.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xl font-bold text-ink tabular-nums flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-accent" aria-hidden="true" />
                      {formatTimer(secondsLeft)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimerRunning((v) => !v)}
                      className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer inline-flex items-center gap-1"
                    >
                      {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {timerRunning ? "Pausar" : "Iniciar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setSecondsLeft(45 * 60);
                      }}
                      aria-label="Reiniciar temporizador"
                      className="p-1.5 rounded-lg border border-line text-muted hover:text-ink cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs font-medium text-ink">Nivel actual</div>
                    <div className="flex p-1 bg-subtle rounded-lg">
                      {(["inicial", "intermedio", "avanzado"] as StudyLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setState((prev) => ({ ...prev, level: lvl }))}
                          className={`flex-1 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                            state.level === lvl
                              ? "bg-surface text-accent shadow-xs"
                              : "text-muted hover:text-ink"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs font-medium text-ink">Etapa del Plan Maestro</div>
                    <select
                      value={state.month}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          month: Number(e.target.value) as MasterPlanMonth,
                        }))
                      }
                      aria-label="Etapa del Plan Maestro"
                      className="w-full px-3 py-2 rounded-lg bg-canvas border border-line text-xs font-semibold text-ink"
                    >
                      {MASTER_MONTHS.map((m) => (
                        <option key={m.month} value={m.month}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 min-w-0 bg-surface border border-line rounded-xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">Tonalidades del día</span>
                    <span className="text-muted tabular-nums">
                      {currentDayGroup.dayLabel} · {state.completedDays} días hechos
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {currentDayGroup.keys.map((k) => {
                      const isActive = activeKeyPc === k.pc;
                      return (
                        <button
                          key={k.pc}
                          type="button"
                          onClick={() => setActiveKeyPc(k.pc)}
                          className={`py-2.5 rounded-lg border text-center cursor-pointer transition-colors ${
                            isActive
                              ? "bg-accent text-white border-accent"
                              : "bg-canvas border-line text-ink hover:border-accent"
                          }`}
                        >
                          <div className="font-display text-lg font-semibold">{k.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCompleteDayAndAdvance}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-accent text-accent hover:bg-accent hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <CalendarCheck2 className="w-4 h-4 shrink-0" />
                  Completar día y rotar tonalidades
                </button>
              </div>
            </div>

      {/* 4-Block Guided Session */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-ink">
            Sesión en 4 bloques · 45 min
          </h3>
          <span className="text-xs text-muted">
            Tonalidad activa: <strong className="text-ink">{activeKeyName}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {missions.map((mission) => {
            const done = state.checkedBlocks[mission.index];
            return (
              <article
                key={mission.index}
                className={`min-w-0 bg-surface border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  done ? "border-emerald-500/45 bg-emerald-50/35" : "border-line"
                }`}
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-accent">
                      {mission.tag} · {mission.duration}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleBlock(mission.index)}
                      aria-pressed={done}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer shrink-0 ${
                        done
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-subtle/60 border-line text-muted hover:text-ink"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {done ? "Completado" : "Marcar"}
                    </button>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-ink leading-snug break-words">
                    {mission.title}
                  </h3>
                  <p className="text-xs text-muted leading-relaxed break-words">
                    {mission.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-line/70 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-muted flex items-center gap-1">
                    {mission.isReading && <BookOpen className="w-3.5 h-3.5 shrink-0" />}
                    {mission.isReading
                      ? "Lectura recomendada"
                      : `Precarga ${activeKeyName} · ${activeInstrumentChoice === "percussion" ? "Percusión" : instLabelFromProfile(activeInstrumentChoice)}`}
                  </span>

                  <button
                    type="button"
                    onClick={() => navigateToTool(mission.target)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white hover:bg-accent-hover text-xs font-semibold cursor-pointer transition-colors shrink-0"
                  >
                    Ir a practicar ahora
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Mini Closing Logbook */}
      <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-ink">
            Mini bitácora de cierre
          </h3>
          <span className="text-xs text-muted">
            Guardado automático · Se mostrará mañana arriba en tu inicio
          </span>
        </div>
        <textarea
          value={state.todayNote}
          onChange={(e) =>
            setState((prev) => ({ ...prev, todayNote: e.target.value }))
          }
          rows={3}
          placeholder="¿Qué te costó hoy? Ej: 'En B♭ me trabé en el enlace Drop 2 del ciclo 4; mañana repasar a 80 BPM'."
          className="w-full rounded-xl bg-canvas border border-line p-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </div>
          </div>
        )}
      </section>
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
}

function instLabelFromProfile(profile: InstrumentProfile): string {
  switch (profile) {
    case "piano":
      return "Piano";
    case "guitar":
      return "Guitarra";
    case "bass":
      return "Bajo";
    case "melodic":
      return "Melódico";
    case "percussion":
      return "Percusión";
    default:
      return "Teoría";
  }
}
