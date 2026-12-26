import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Lock,
  Play,
  RotateCcw,
  Search,
  Square,
  Star,
  Unlock,
  Volume2
} from "lucide-react";
import { useRhythmArchive, type RhythmArchivePayload } from "../../lib/lazyDataLoader";
import { ViewLoadingFallback } from "../ViewLoadingFallback";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../../lib/storage";
import {
  cancelSpeech,
  getAudioCurrentTime,
  playPercClave,
  playPercKick,
  playPercRim,
  playShaker,
  speakSpanish,
  STOP_ALL_AUDIO_EVENT
} from "../../lib/audio";
import {
  AUTO_UNLOCK_ACCURACY_PCT,
  getWeakItems,
  loadAdaptiveWeights,
  recordAdaptiveAttempt,
  type AdaptiveWeightsMap
} from "../../lib/adaptiveRhythmWeights";
import { useWebMidi } from "../../hooks/useWebMidi";

type Posture = "parado" | "sentado";
type RowId = "md" | "mi" | "pd" | "pi";

interface RoutineMaterial {
  id: string;
  title: string;
  src: string;
  description: string;
  sourcesList?: string[];
  explBullets?: string[];
}

interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
  source: string;
}

interface StudyStep {
  id: string;
  t: string;
  idea: string;
  prac: string[];
  listo: string;
  libro: string;
}

interface StudyStage {
  id: string;
  n: number;
  t: string;
  sub: string;
  pasos: StudyStep[];
}

interface BodyProgressState {
  doneByDate: Record<string, string[]>;
  masteredIds: string[];
  manualUnlockedStages: string[];
  posture: Posture;
  selectedMaterialId: string;
}

const ROW_IDS: RowId[] = ["md", "mi", "pd", "pi"];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function stripHtml(raw: string): string {
  return raw.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

function loadProgress(materialMap: Map<string, RoutineMaterial>): BodyProgressState {
  const fallback: BodyProgressState = {
    doneByDate: {},
    masteredIds: [],
    manualUnlockedStages: [],
    posture: "parado",
    selectedMaterialId: "pul"
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BODY_RHYTHM_PROGRESS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<BodyProgressState>;
    return {
      doneByDate:
        parsed.doneByDate && typeof parsed.doneByDate === "object"
          ? parsed.doneByDate
          : {},
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
      manualUnlockedStages: Array.isArray(parsed.manualUnlockedStages)
        ? parsed.manualUnlockedStages
        : [],
      posture: parsed.posture === "sentado" ? "sentado" : "parado",
      selectedMaterialId:
        typeof parsed.selectedMaterialId === "string" &&
        materialMap.has(parsed.selectedMaterialId)
          ? parsed.selectedMaterialId
          : "pul"
    };
  } catch {
    return fallback;
  }
}

function patternStringToBool(pat: string | undefined, steps: number): boolean[] {
  const out = Array<boolean>(steps).fill(false);
  if (!pat) return out;
  for (let i = 0; i < steps; i++) {
    out[i] = pat[i % pat.length] === "x";
  }
  return out;
}

function defaultGridForMaterial(matId: string, steps: number): Record<RowId, boolean[]> {
  if (matId === "cla") {
    return {
      md: patternStringToBool("x..x..x...x.x...", steps),
      mi: patternStringToBool("....x.......x...", steps),
      pd: patternStringToBool("x...x...x...x...", steps),
      pi: patternStringToBool("..x...x...x...x.", steps)
    };
  }
  if (matId === "gra" || matId === "tra") {
    return {
      md: patternStringToBool("x.....x.....x...", steps),
      mi: patternStringToBool(".xxxx.xxxxx.xxxx", steps),
      pd: patternStringToBool("x...x...x...x...", steps),
      pi: patternStringToBool("........x.......", steps)
    };
  }
  if (matId === "dis") {
    return {
      md: patternStringToBool("..x...x...x...x.", steps),
      mi: patternStringToBool("x...x...x...x...", steps),
      pd: patternStringToBool("x.......x.......", steps),
      pi: patternStringToBool("....x.......x...", steps)
    };
  }
  if (matId === "fol") {
    return {
      md: patternStringToBool("x..x..x.x..x..x.", steps),
      mi: patternStringToBool("..x..x....x..x..", steps),
      pd: patternStringToBool("x.....x.x.....x.", steps),
      pi: patternStringToBool("....x.......x...", steps)
    };
  }
  return {
    md: patternStringToBool("x...x...x...x...", steps),
    mi: patternStringToBool("....x.......x...", steps),
    pd: patternStringToBool("x.......x.x.....", steps),
    pi: patternStringToBool("x.x.x.x.x.x.x.x.", steps)
  };
}

function presetToGrid(preset: Record<string, string>, steps: number): Record<RowId, boolean[]> {
  return {
    md: patternStringToBool(preset.palmas || preset.pecho, steps),
    mi: patternStringToBool(preset.muslo || preset.pecho, steps),
    pd: patternStringToBool(preset.pie, steps),
    pi: patternStringToBool(preset.voz || preset.muslo, steps)
  };
}

export interface RhythmLabBpmProps {
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
}

export function BodyPercussionRoutineLab({ initialBpm, onBpmChange }: RhythmLabBpmProps = {}) {
  const { data: rhythmArchive } = useRhythmArchive();
  if (!rhythmArchive) {
    return <ViewLoadingFallback label="Cargando rutina corporal y archivo rítmico..." compact />;
  }
  return (
    <BodyPercussionRoutineLabInner
      rhythmArchive={rhythmArchive}
      initialBpm={initialBpm}
      onBpmChange={onBpmChange}
    />
  );
}

function BodyPercussionRoutineLabInner({
  rhythmArchive,
  initialBpm,
  onBpmChange,
}: {
  rhythmArchive: RhythmArchivePayload;
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
}) {
  const STAGES = rhythmArchive.rutinaRitmica.stages;
  const MATERIALS: RoutineMaterial[] = rhythmArchive.rutinaRitmica.materials;
  const BODY_PERCUSSION = rhythmArchive.rutinaRitmica.bodyPercussion;
  const GLOSSARY: GlossaryEntry[] = rhythmArchive.rutinaRitmica.glossary;
  const STUDY_GUIDE: StudyStage[] = rhythmArchive.rutinaRitmica.studyGuide;
  const BODY_PRESETS = rhythmArchive.laboratorioRitmico.bodyPresets;
  const MATERIAL_MAP = useMemo(
    () => new Map<string, RoutineMaterial>(MATERIALS.map((m) => [m.id, m])),
    [MATERIALS]
  );

  const [progress, setProgress] = useState<BodyProgressState>(() => loadProgress(MATERIAL_MAP));
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [steps, setSteps] = useState<8 | 16>(16);
  const [bpm, setBpm] = useState<number>(() =>
    typeof initialBpm === "number" && Number.isFinite(initialBpm)
      ? Math.max(40, Math.min(140, Math.round(initialBpm)))
      : 84
  );

  useEffect(() => {
    if (typeof initialBpm === "number" && Number.isFinite(initialBpm)) {
      setBpm(Math.max(40, Math.min(140, Math.round(initialBpm))));
    }
  }, [initialBpm]);
  const [voiceCue, setVoiceCue] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(-1);
  const [grid, setGrid] = useState<Record<RowId, boolean[]>>(() =>
    defaultGridForMaterial(loadProgress(MATERIAL_MAP).selectedMaterialId, 16)
  );
  const [subTab, setSubTab] = useState<"grilla" | "guia" | "glosario">("grilla");
  const [glossaryQuery, setGlossaryQuery] = useState<string>("");
  const [adaptiveWeights, setAdaptiveWeights] = useState<AdaptiveWeightsMap>(loadAdaptiveWeights);
  const [sessionHits, setSessionHits] = useState<number>(0);
  const [sessionAttempts, setSessionAttempts] = useState<number>(0);
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);

  // Plug & play Web MIDI input: pads trigger body percussion voices
  const midi = useWebMidi({
    enabled: true,
    onNoteOn: ({ note }) => {
      const n = note % 4;
      if (note === 36 || n === 0) playPercKick(true, 0.34);
      else if (note === 38 || n === 1) playPercRim(true, 0.24);
      else if (note === 75 || n === 2) playPercClave(true, 0.26);
      else playShaker(true, 0.16);
    }
  });

  const timerRef = useRef<number | null>(null);
  const visualTimersRef = useRef<number[]>([]);
  const nextTimeRef = useRef<number>(0);
  const stepRef = useRef<number>(0);
  const gridRef = useRef(grid);
  const bpmRef = useRef(bpm);
  const stepsRef = useRef(steps);
  const voiceRef = useRef(voiceCue);

  gridRef.current = grid;
  bpmRef.current = bpm;
  stepsRef.current = steps;
  voiceRef.current = voiceCue;

  const today = todayIso();
  const doneToday = progress.doneByDate[today] || [];

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.BODY_RHYTHM_PROGRESS,
        JSON.stringify(progress)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    const onRestore = () => setProgress(loadProgress(MATERIAL_MAP));
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () =>
      window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, [MATERIAL_MAP]);

  const isStageUnlocked = useCallback(
    (idx: number): boolean => {
      if (idx === 0) return true;
      const stageName = STAGES[idx]?.[0];
      if (stageName && progress.manualUnlockedStages.includes(stageName)) {
        return true;
      }
      if (idx === 1) {
        const baseIds = STAGES[0]?.[2] || [];
        const masteredBase = baseIds.filter((id) =>
          progress.masteredIds.includes(id)
        ).length;
        return masteredBase >= 2;
      }
      if (idx === 2) {
        const midIds = STAGES[1]?.[2] || [];
        const masteredMid = midIds.filter((id) =>
          progress.masteredIds.includes(id)
        ).length;
        return masteredMid >= 4;
      }
      return true;
    },
    [progress.manualUnlockedStages, progress.masteredIds]
  );

  const selectedMat =
    MATERIAL_MAP.get(progress.selectedMaterialId) || MATERIALS[0];

  const stopPlayback = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    for (const id of visualTimersRef.current) window.clearTimeout(id);
    visualTimersRef.current = [];
    setIsPlaying(false);
    setCurrentStep(-1);
    cancelSpeech();
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
      stopPlayback();
    };
  }, [stopPlayback]);

  const scheduleStep = useCallback((stepIdx: number, audioTime: number) => {
    const g = gridRef.current;
    const isBeatStart = stepIdx % 4 === 0;
    if (g.md[stepIdx]) playPercClave(isBeatStart, isBeatStart ? 0.28 : 0.2, audioTime);
    if (g.mi[stepIdx]) playPercRim(isBeatStart, 0.22, audioTime);
    if (g.pd[stepIdx]) playPercKick(isBeatStart, isBeatStart ? 0.34 : 0.26, audioTime);
    if (g.pi[stepIdx]) playShaker(isBeatStart, 0.14, audioTime);
    if (voiceRef.current && stepIdx % 4 === 0) {
      const beatNum = Math.floor(stepIdx / 4) + 1;
      speakSpanish(String(beatNum), 1.25);
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    const now = getAudioCurrentTime() ?? 0;
    nextTimeRef.current = now + 0.05;
    stepRef.current = 0;
    setIsPlaying(true);

    const tick = () => {
      const currNow = getAudioCurrentTime();
      if (currNow === null) {
        stopPlayback();
        return;
      }
      const stepSec = 60 / bpmRef.current / 4; // 16th-note grid
      while (nextTimeRef.current < currNow + 0.12) {
        const idx = stepRef.current;
        scheduleStep(idx, nextTimeRef.current);
        const delayMs = Math.max(0, (nextTimeRef.current - currNow) * 1000);
        const tid = window.setTimeout(() => setCurrentStep(idx), delayMs);
        visualTimersRef.current.push(tid);
        if (visualTimersRef.current.length > 32) {
          visualTimersRef.current = visualTimersRef.current.slice(-16);
        }
        nextTimeRef.current += stepSec;
        stepRef.current = (stepRef.current + 1) % stepsRef.current;
      }
      timerRef.current = window.setTimeout(tick, 25);
    };
    tick();
  }, [isPlaying, scheduleStep, stopPlayback]);

  const toggleCell = (row: RowId, col: number) => {
    setGrid((prev) => {
      const nextRow = [...prev[row]];
      nextRow[col] = !nextRow[col];
      return { ...prev, [row]: nextRow };
    });
  };

  const handleStepsChange = (nextSteps: 8 | 16) => {
    setSteps(nextSteps);
    setGrid((prev) => {
      const next = { ...prev };
      for (const r of ROW_IDS) {
        const arr = prev[r];
        next[r] =
          nextSteps === 8
            ? arr.slice(0, 8)
            : [...arr, ...arr.slice(0, Math.max(0, 16 - arr.length))];
      }
      return next;
    });
  };

  const handleSelectMaterial = (matId: string) => {
    setProgress((prev) => ({ ...prev, selectedMaterialId: matId }));
    setGrid(defaultGridForMaterial(matId, steps));
  };

  const toggleDoneToday = (matId: string) => {
    setProgress((prev) => {
      const current = prev.doneByDate[today] || [];
      const nextList = current.includes(matId)
        ? current.filter((id) => id !== matId)
        : [...current, matId];
      return {
        ...prev,
        doneByDate: { ...prev.doneByDate, [today]: nextList }
      };
    });
  };

  const toggleMastered = (matId: string) => {
    setProgress((prev) => {
      const nextMastered = prev.masteredIds.includes(matId)
        ? prev.masteredIds.filter((id) => id !== matId)
        : [...prev.masteredIds, matId];
      return { ...prev, masteredIds: nextMastered };
    });
  };

  const unlockStage = (stageName: string) => {
    setProgress((prev) => ({
      ...prev,
      manualUnlockedStages: prev.manualUnlockedStages.includes(stageName)
        ? prev.manualUnlockedStages
        : [...prev.manualUnlockedStages, stageName]
    }));
  };

  const recordMaterialPractice = (mat: RoutineMaterial, isClean: boolean) => {
    setAdaptiveWeights((prev) =>
      recordAdaptiveAttempt(prev, {
        id: mat.id,
        label: mat.title,
        scope: "corporal",
        isCorrect: isClean
      })
    );
    const nextHits = sessionHits + (isClean ? 1 : 0);
    const nextAtt = sessionAttempts + 1;
    setSessionHits(nextHits);
    setSessionAttempts(nextAtt);
    if (nextAtt >= 4) {
      const pct = Math.round((nextHits / nextAtt) * 100);
      if (pct >= AUTO_UNLOCK_ACCURACY_PCT) {
        const nextIdx = activeStageIdx + 1;
        if (nextIdx < STAGES.length && !isStageUnlocked(nextIdx)) {
          const nextName = STAGES[nextIdx][0];
          unlockStage(nextName);
          setUnlockNotice(`¡${pct}% de precisión! Etapa "${nextName}" desbloqueada automáticamente.`);
        } else {
          const nextBpm = Math.min(140, bpm + 5);
          setBpm(nextBpm);
          onBpmChange?.(nextBpm);
          setUnlockNotice(`¡${pct}% de precisión! Velocidad subida a ${nextBpm} BPM.`);
        }
        setSessionHits(0);
        setSessionAttempts(0);
      }
    }
  };

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return GLOSSARY;
    return GLOSSARY.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.definition.toLowerCase().includes(q) ||
        g.source.toLowerCase().includes(q)
    );
  }, [glossaryQuery]);

  const rowLabels = BODY_PERCUSSION[progress.posture];
  const isSelectedDone = doneToday.includes(selectedMat.id);
  const isSelectedMastered = progress.masteredIds.includes(selectedMat.id);
  const activeStage = STAGES[activeStageIdx] || STAGES[0];
  const stageUnlocked = isStageUnlocked(activeStageIdx);

  const stageProgressSummary = useMemo(() => {
    const total = MATERIALS.length;
    const mastered = progress.masteredIds.length;
    const todayCount = doneToday.length;
    return { total, mastered, todayCount };
  }, [doneToday.length, progress.masteredIds.length]);

  return (
    <section className="rounded-xl border border-line bg-surface p-5 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-line pb-4">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-semibold text-ink">
            Percusión Corporal — Rutina Rítmica Progresiva
          </h3>
          <p className="text-xs text-muted max-w-2xl">
            21 materiales en 3 etapas (Base, Intermedio y Avanzado) con grilla interactiva de cuerpo, postura parado/sentado, seguimiento diario y glosario contextual de 43 términos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 bg-subtle rounded-lg text-xs">
            {(["parado", "sentado"] as Posture[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProgress((prev) => ({ ...prev, posture: p }))}
                className={`px-3 py-1 rounded-md font-semibold capitalize cursor-pointer transition ${
                  progress.posture === p
                    ? "bg-surface text-accent shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {midi.inputs.length > 0 && (
            <div className="px-2.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs font-mono text-emerald-700 dark:text-emerald-300">
              MIDI IN ({midi.inputs.length})
            </div>
          )}

          <div className="px-3 py-1.5 rounded-lg border border-line bg-canvas text-xs font-mono text-ink">
            Hoy: <strong>{stageProgressSummary.todayCount}</strong> · Dominados:{" "}
            <strong>
              {stageProgressSummary.mastered}/{stageProgressSummary.total}
            </strong>
            {sessionAttempts > 0 && (
              <>
                {" "}· Sesión: <strong>{Math.round((sessionHits / sessionAttempts) * 100)}%</strong>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Auto-unlock banner (>=85%) */}
      {unlockNotice && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200">
          <span className="font-semibold">{unlockNotice}</span>
          <button type="button" onClick={() => setUnlockNotice(null)} className="text-[11px] underline cursor-pointer">
            Ocultar
          </button>
        </div>
      )}

      {/* Discreet 'Celdas a reforzar' bar */}
      {(() => {
        const weakMats = getWeakItems(adaptiveWeights, "corporal", 4);
        if (weakMats.length === 0) return null;
        return (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/5 px-3 py-2 text-[11px]">
            <span className="font-semibold text-amber-700 dark:text-amber-300 mr-1">
              Celdas a reforzar:
            </span>
            {weakMats.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => handleSelectMaterial(w.id)}
                className="px-2 py-0.5 rounded-md bg-surface border border-amber-500/30 font-mono text-ink hover:border-accent cursor-pointer"
              >
                {w.label} <strong className="text-amber-600">×{w.weight}</strong>
              </button>
            ))}
          </div>
        );
      })()}

      {/* Stage selector with progressive unlock */}
      <div className="grid sm:grid-cols-3 gap-2.5">
        {STAGES.map(([stageName, stageDesc, ids], idx) => {
          const unlocked = isStageUnlocked(idx);
          const masteredInStage = ids.filter((id) =>
            progress.masteredIds.includes(id)
          ).length;
          const isSel = activeStageIdx === idx;
          return (
            <button
              key={stageName}
              type="button"
              onClick={() => setActiveStageIdx(idx)}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                isSel
                  ? "border-accent bg-accent/5"
                  : "border-line bg-canvas hover:border-ink/30"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink flex items-center gap-1.5">
                  {unlocked ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-muted" />
                  )}
                  {stageName}
                </span>
                <span className="font-mono text-[11px] text-muted">
                  {masteredInStage}/{ids.length}
                </span>
              </div>
              <p className="text-[11px] text-muted mt-1 line-clamp-2">
                {stageDesc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Locked notice */}
      {!stageUnlocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-ink">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              {activeStageIdx === 1
                ? "Etapa bloqueada: dominá al menos 2 materiales de Base para desbloquearla automáticamente."
                : "Etapa bloqueada: dominá al menos 4 materiales de Intermedio para desbloquearla automáticamente."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => unlockStage(activeStage[0])}
            className="px-3 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold hover:border-accent cursor-pointer"
          >
            Desbloquear etapa manualmente
          </button>
        </div>
      )}

      {/* 21-material selector for active stage */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {activeStage[2].map((matId) => {
          const m = MATERIAL_MAP.get(matId);
          if (!m) return null;
          const isSel = selectedMat.id === m.id;
          const isDone = doneToday.includes(m.id);
          const isMast = progress.masteredIds.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleSelectMaterial(m.id)}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                isSel
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-canvas text-ink hover:border-ink/30"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold leading-snug">
                  {m.title}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {isDone && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${
                        isSel ? "text-white" : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    />
                  )}
                  {isMast && (
                    <Star
                      className={`w-3.5 h-3.5 fill-current ${
                        isSel ? "text-amber-300" : "text-amber-500"
                      }`}
                    />
                  )}
                </div>
              </div>
              <p
                className={`mt-1 text-[11px] line-clamp-2 ${
                  isSel ? "text-white/80" : "text-muted"
                }`}
              >
                {m.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected material detail + action buttons */}
      <div className="rounded-xl border border-line bg-canvas p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-ink">
              {selectedMat.title}
            </h4>
            <p className="text-[11px] font-mono text-muted">{selectedMat.src}</p>
            <p className="text-xs text-ink/90 leading-relaxed max-w-3xl">
              {selectedMat.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleDoneToday(selectedMat.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                isSelectedDone
                  ? "bg-emerald-600 border-emerald-600 text-white"
                  : "bg-surface border-line text-ink hover:border-emerald-500"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isSelectedDone ? "Hecho hoy" : "Marcar hecho hoy"}
            </button>
            <button
              type="button"
              onClick={() => toggleMastered(selectedMat.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                isSelectedMastered
                  ? "bg-amber-500 border-amber-500 text-slate-950"
                  : "bg-surface border-line text-ink hover:border-amber-500"
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${isSelectedMastered ? "fill-current" : ""}`}
              />
              {isSelectedMastered ? "Ya lo domino" : "Marcar dominado"}
            </button>
            <button
              type="button"
              onClick={() => recordMaterialPractice(selectedMat, false)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
            >
              Reforzar (×2–3)
            </button>
            <button
              type="button"
              onClick={() => recordMaterialPractice(selectedMat, true)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              Salió limpia
            </button>
          </div>
        </div>

        {/* Sub-view tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-line">
          {(
            [
              { id: "grilla", label: "Grilla de Percusión Corporal" },
              { id: "guia", label: `Guía de estudio (${STUDY_GUIDE.length} etapas)` },
              { id: "glosario", label: `Glosario rítmico (${GLOSSARY.length})` }
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                subTab === t.id
                  ? "bg-accent text-white"
                  : "bg-subtle text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-view 1: Interactive Body Percussion Grid */}
      {subTab === "grilla" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold cursor-pointer transition ${
                  isPlaying
                    ? "bg-rose-600 text-white hover:bg-rose-700"
                    : "bg-accent text-white hover:opacity-90"
                }`}
              >
                {isPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                {isPlaying ? "Detener" : "Reproducir"}
              </button>

              <button
                type="button"
                onClick={() =>
                  setGrid(defaultGridForMaterial(selectedMat.id, steps))
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface text-ink hover:bg-subtle cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Patrón sugerido
              </button>

              <label className="inline-flex items-center gap-1.5 text-muted cursor-pointer ml-1">
                <input
                  type="checkbox"
                  checked={voiceCue}
                  onChange={(e) => setVoiceCue(e.target.checked)}
                  className="accent-indigo-500"
                />
                <Volume2 className="w-3.5 h-3.5" />
                Voz 1-2-3-4
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center p-0.5 bg-subtle rounded-lg">
                {([8, 16] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStepsChange(st)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer ${
                      steps === st
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {st} pasos
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-2 text-muted">
                <span className="font-mono text-ink w-[58px]">{bpm} BPM</span>
                <input
                  type="range"
                  min={48}
                  max={140}
                  value={bpm}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setBpm(next);
                    onBpmChange?.(next);
                  }}
                  className="w-24 accent-indigo-500 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Preset strip */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-muted font-semibold mr-1">Presets:</span>
            {BODY_PRESETS.map(([label, presetObj]) => (
              <button
                key={label}
                type="button"
                onClick={() => setGrid(presetToGrid(presetObj, steps))}
                className="px-2.5 py-1 rounded-lg border border-line bg-canvas text-ink hover:border-accent cursor-pointer transition"
              >
                {label}
              </button>
            ))}
          </div>

          {/* Clickable 4-row grid */}
          <div className="overflow-x-auto rounded-xl border border-line bg-canvas p-3">
            <div className="min-w-[540px] space-y-2">
              <div className="grid gap-1.5 items-center" style={{ gridTemplateColumns: `200px repeat(${steps}, minmax(0, 1fr))` }}>
                <div className="text-[11px] font-mono text-muted">
                  Postura: <strong className="capitalize text-ink">{progress.posture}</strong>
                </div>
                {Array.from({ length: steps }).map((_, col) => (
                  <div
                    key={col}
                    className={`text-center font-mono text-[10px] ${
                      col % 4 === 0 ? "font-bold text-ink" : "text-muted"
                    } ${currentStep === col ? "text-accent" : ""}`}
                  >
                    {col % 4 === 0 ? Math.floor(col / 4) + 1 : "·"}
                  </div>
                ))}
              </div>

              {ROW_IDS.map((rowId) => {
                const desc = rowLabels[rowId]?.[0] || rowId.toUpperCase();
                return (
                  <div
                    key={rowId}
                    className="grid gap-1.5 items-center"
                    style={{ gridTemplateColumns: `200px repeat(${steps}, minmax(0, 1fr))` }}
                  >
                    <div className="text-xs font-medium text-ink pr-2 truncate" title={desc}>
                      {desc}
                    </div>
                    {Array.from({ length: steps }).map((_, col) => {
                      const active = grid[rowId][col];
                      const isPlayhead = currentStep === col;
                      const isBeatStart = col % 4 === 0;
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => toggleCell(rowId, col)}
                          aria-label={`${desc} paso ${col + 1}`}
                          className={`h-8 rounded-md border transition cursor-pointer ${
                            active
                              ? isPlayhead
                                ? "bg-amber-400 border-amber-500 scale-105"
                                : "bg-accent border-accent"
                              : isPlayhead
                              ? "bg-accent/20 border-accent/60"
                              : isBeatStart
                              ? "bg-surface border-line hover:border-ink/40"
                              : "bg-subtle/70 border-line/60 hover:border-ink/30"
                          }`}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Concise concept bullets */}
          {selectedMat.explBullets && selectedMat.explBullets.length > 0 && (
            <div className="rounded-xl border border-line bg-canvas p-4 space-y-2">
              <h5 className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-accent" />
                Puntos clave de {selectedMat.title}
              </h5>
              <ul className="space-y-1.5 text-xs text-muted list-disc pl-4">
                {selectedMat.explBullets.slice(0, 5).map((b, i) => (
                  <li key={i} className="leading-relaxed">
                    {stripHtml(b)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Sub-view 2: 13-stage study guide */}
      {subTab === "guia" && (
        <div className="grid gap-3 md:grid-cols-2">
          {STUDY_GUIDE.map((st) => (
            <div
              key={st.id}
              className="rounded-xl border border-line bg-canvas p-4 space-y-2"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h5 className="text-sm font-semibold text-ink">
                  {st.n}. {st.t}
                </h5>
                <span className="text-[11px] font-mono text-muted">
                  {st.pasos.length} pasos
                </span>
              </div>
              <p className="text-xs text-muted">{st.sub}</p>
              <div className="space-y-2 pt-1">
                {st.pasos.slice(0, 3).map((paso) => (
                  <div
                    key={paso.id}
                    className="rounded-lg bg-surface border border-line/70 p-2.5 text-xs space-y-1"
                  >
                    <div className="font-semibold text-ink">{paso.t}</div>
                    <p className="text-muted leading-snug">{paso.idea}</p>
                    <div className="text-[10px] font-mono text-accent">
                      {paso.libro}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-view 3: Contextual Glossary */}
      {subTab === "glosario" && (
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Buscar término (gati, clave, amalgama, pulso...)"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-line bg-canvas text-ink focus:outline-none focus:border-accent"
            />
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGlossary.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border border-line bg-canvas p-3 space-y-1"
              >
                <div className="text-xs font-semibold text-ink">{g.term}</div>
                <p className="text-[11px] text-muted leading-relaxed">
                  {g.definition}
                </p>
                <div className="text-[10px] font-mono text-muted/80 pt-0.5">
                  {g.source}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
