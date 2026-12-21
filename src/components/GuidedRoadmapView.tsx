import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Check,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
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
import { SECTION_BY_ID } from "../lib/data";
import { loadProgress, type StudyProgress } from "../lib/storage";

export type StudyLevel = "inicial" | "intermedio" | "avanzado";
export type MasterPlanMonth = 1 | 2 | 3 | 4 | 5 | 6;

interface GuidedRoadmapViewProps {
  progress?: StudyProgress;
  onLogMinutes?: (minutes: number) => void;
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

export function GuidedRoadmapView({ progress, onLogMinutes }: GuidedRoadmapViewProps) {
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

  return (
    <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-8 space-y-8 overflow-x-hidden">
      {/* Calm Study Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-line pb-6">
        <div className="min-w-0">
          <p className="text-xs font-medium text-accent uppercase tracking-wider">
            Mi Ruta de Estudio · Cuaderno Diario
          </p>
          <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold text-ink tracking-tight leading-tight mt-1">
            Plan diario guiado en 45 minutos
          </h1>
          <p className="text-sm text-muted mt-1.5 max-w-2xl">
            Un paso a la vez: elige tu instrumento, etapa y practica las 3 tonalidades del día sin perderte entre herramientas.
          </p>
        </div>

        {/* Integrated 45-min Session Timer */}
        <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-4 shrink-0 self-start lg:self-auto">
          <div>
            <div className="text-[11px] text-muted flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-accent" />
              Sesión 45 min ({completedCount}/4 bloques)
            </div>
            <div className="font-mono text-2xl font-bold text-ink tabular-nums">
              {formatTimer(secondsLeft)}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              aria-label={timerRunning ? "Pausar temporizador" : "Iniciar temporizador"}
              className="px-3 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer inline-flex items-center gap-1.5"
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
              className="p-2 rounded-lg border border-line text-muted hover:text-ink cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Yesterday's Reflection Banner if present */}
      {state.yesterdayNote.trim() && (
        <div className="bg-subtle/75 border border-line rounded-xl px-4 py-3 flex items-start gap-3">
          <StickyNote className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <div className="text-xs text-ink leading-relaxed">
            <span className="font-semibold">Nota de tu última sesión:</span>{" "}
            <span className="text-muted">{state.yesterdayNote}</span>
          </div>
        </div>
      )}

      {/* Intelligent Daily Queue: "Qué estudiar ahora" */}
      {studyQueue.length > 0 && (
        <section
          aria-label="Qué estudiar ahora"
          className="bg-surface border border-line rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
                Qué estudiar ahora
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Cola personalizada según tus repasos FSRS, celdas rítmicas a reforzar, prerrequisitos desbloqueados y rutina activa.
              </p>
            </div>
            <span className="text-[11px] font-medium text-muted tabular-nums">
              {studyQueue.length} sugerencias priorizadas
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {studyQueue.map((rec) => {
              const badgeTone =
                rec.kind === "fsrs_due"
                  ? "text-amber-800 bg-amber-50 border-amber-200"
                  : rec.kind === "weak_rhythm"
                  ? "text-rose-800 bg-rose-50 border-rose-200"
                  : rec.kind === "next_unlocked"
                  ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                  : "text-accent bg-accent-soft border-accent/25";

              return (
                <article
                  key={rec.id}
                  className="bg-canvas border border-line rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${badgeTone}`}
                      >
                        {rec.badge}
                      </span>
                      <span className="text-[11px] text-muted tabular-nums">
                        {rec.durationLabel} · Tono {rec.suggestedKeyName}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink leading-snug break-words">
                      {rec.title}
                    </h3>
                    <p className="text-xs text-muted leading-relaxed break-words">
                      {rec.reason}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-line/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted truncate">
                      {rec.targetPillar === "aprender"
                        ? "Abrir lectura en Aprender"
                        : rec.targetPillar === "ruta"
                        ? "Continuar en Rutina"
                        : `Abrir en Cabina (${rec.suggestedKeyName})`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLaunchRecommendation(rec)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white hover:bg-accent-hover text-xs font-semibold cursor-pointer transition-colors shrink-0"
                    >
                      Iniciar
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 3-Click Profile Onboarding + 4-Day Key Rotation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 min-w-0 bg-surface border border-line rounded-xl p-5 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              1. Tu perfil de estudio (3 clics)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Todas las misiones de hoy y las herramientas de práctica se adaptan automáticamente.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-ink">Instrumento principal</div>
            <div className="flex flex-wrap gap-1.5">
              {ROADMAP_INSTRUMENT_BUTTONS.map((opt) => {
                const active = activeInstrumentChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setInstrumentProfile(opt.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? "bg-accent text-white border-accent"
                        : "bg-subtle/60 border-line text-ink hover:border-accent/60"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 min-w-0">
              <div className="text-xs font-semibold text-ink">Nivel actual</div>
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

            <div className="space-y-2 min-w-0">
              <div className="text-xs font-semibold text-ink">
                Etapa del Plan Maestro (6 Meses)
              </div>
              <select
                value={state.month}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    month: Number(e.target.value) as MasterPlanMonth,
                  }))
                }
                aria-label="Etapa del Plan Maestro"
                className="w-full px-3 py-2 rounded-lg bg-subtle/70 border border-line text-xs font-semibold text-ink"
              >
                {MASTER_MONTHS.map((m) => (
                  <option key={m.month} value={m.month}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="text-xs text-muted border-t border-line pt-3">
            <span className="font-semibold text-ink">Enfoque de este mes:</span>{" "}
            {MASTER_MONTHS.find((m) => m.month === state.month)?.subtitle}
          </p>
        </div>

        {/* 4-Day Circle of Fourths Key Rotation */}
        <div className="lg:col-span-5 min-w-0 bg-surface border border-line rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">
                2. Tonalidades del día
              </h2>
              <span className="text-xs text-muted tabular-nums">
                {currentDayGroup.dayLabel} · {state.completedDays} días completados
              </span>
            </div>
            <p className="text-xs text-muted">
              Ciclo de 4 días en círculo de cuartas. Haz clic en una de las 3 tonalidades para fijarla en toda la aplicación:
            </p>

            <div className="grid grid-cols-3 gap-2 pt-1">
              {currentDayGroup.keys.map((k) => {
                const isActive = activeKeyPc === k.pc;
                return (
                  <button
                    key={k.pc}
                    type="button"
                    onClick={() => setActiveKeyPc(k.pc)}
                    className={`py-3 rounded-xl border text-center cursor-pointer transition-all ${
                      isActive
                        ? "bg-accent text-white border-accent shadow-xs"
                        : "bg-subtle/60 border-line text-ink hover:border-accent"
                    }`}
                  >
                    <div className="font-display text-xl font-bold">{k.name}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        isActive ? "text-white/85" : "text-muted"
                      }`}
                    >
                      {isActive ? "Tonalidad activa" : "Seleccionar"}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="text-[11px] text-muted pt-1">
              Rotación completa: Día 1 (C-F-B♭) · Día 2 (E♭-A♭-D♭) · Día 3 (G♭-B-E) · Día 4 (A-D-G)
            </div>
          </div>

          <button
            type="button"
            onClick={handleCompleteDayAndAdvance}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-accent text-accent hover:bg-accent hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <CalendarCheck2 className="w-4 h-4 shrink-0" />
            Marcar día completado y pasar al siguiente grupo
          </button>
        </div>
      </section>

      {/* 4-Block Guided Session */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-ink">
            3. Sesión diaria guiada (4 bloques · 45 min)
          </h2>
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
      <section className="bg-surface border border-line rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-ink">
            4. Mini bitácora de cierre
          </h2>
          <span className="text-xs text-muted">
            Guardado automático · Se mostrará mañana al abrir tu ruta
          </span>
        </div>
        <textarea
          value={state.todayNote}
          onChange={(e) =>
            setState((prev) => ({ ...prev, todayNote: e.target.value }))
          }
          rows={3}
          placeholder="¿Qué te costó hoy? Ej: 'En B♭ me trabé en el enlace Drop 2 del ciclo 4; mañana repasar a 80 BPM'."
          className="w-full rounded-xl bg-subtle/60 border border-line p-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </section>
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
