import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Compass,
  Download,
  Flame,
  HelpCircle,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X
} from "lucide-react";
import {
  DAILY_KEY_GROUPS,
  INTEGRAL_8_LAYERS,
  QUICK_SESSION_20,
  ROUTINE_MATERIALS,
  ROUTINE_TRACKS,
  STUDY_METHODOLOGIES,
  type RoutineMaterial,
  type RoutineTrack
} from "../data/routines";
import { CIRCLE_OF_FOURTHS, NOTE_NAMES } from "../lib/audio";
import { GLOSSARY_RICH_MAP, type PracticeConfig } from "../lib/data";
import {
  addDaysISO,
  applyLevel7Snapshot,
  exportProgressJSON,
  LEVEL7_SEED_LEVEL,
  LEVEL7_SEED_MATERIAL_ID,
  parseImportedProgress,
  todayISO,
  triggerDownloadJSON,
  type RoutineModeTab,
  type RoutineState,
  type StudyProgress
} from "../lib/storage";

interface RoutineViewProps {
  progress: StudyProgress;
  onUpdateRoutine: (updater: (prev: RoutineState) => RoutineState) => void;
  onImportProgress: (next: StudyProgress) => void;
  onOpenPractice: (config: PracticeConfig) => void;
  onOpenConcept: (conceptId: string) => void;
  onOpenSection: (sectionId: string) => void;
  onToggleKeyMastery: (materialId: string, pc: number) => void;
  onLogMinutes: (minutes: number) => void;
}

export function RoutineView({
  progress,
  onUpdateRoutine,
  onImportProgress,
  onOpenPractice,
  onOpenConcept,
  onOpenSection,
  onToggleKeyMastery,
  onLogMinutes
}: RoutineViewProps) {
  const rs = progress.routineState;
  const [selectedTrack, setSelectedTrack] = useState<RoutineTrack>("escalas");
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [importMessage, setImportMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const keyGroup = DAILY_KEY_GROUPS[rs.cycleDay % DAILY_KEY_GROUPS.length];
  const primaryKeyPc = keyGroup.pcs[0];
  const today = todayISO();

  const isActive = (mat: RoutineMaterial): boolean => {
    if (Object.prototype.hasOwnProperty.call(rs.activeMaterials, mat.id)) {
      return Boolean(rs.activeMaterials[mat.id]);
    }
    return mat.defaultActive;
  };

  const getLevel = (mat: RoutineMaterial): number => {
    const lv = rs.materialLevels[mat.id] ?? 1;
    return Math.min(mat.levels.length, Math.max(1, lv));
  };

  const getDays = (matId: string): number => rs.materialDays[matId] ?? 0;

  const isDoneToday = (itemId: string): boolean =>
    rs.completedTodayDate === today && rs.completedTodayIds.includes(itemId);

  const touchStreak = (prev: RoutineState): { streakDays: number; lastPracticeDate: string } => {
    if (prev.lastPracticeDate === today) {
      return { streakDays: Math.max(1, prev.streakDays), lastPracticeDate: today };
    }
    const yesterday = addDaysISO(-1);
    if (prev.lastPracticeDate === yesterday) {
      return { streakDays: prev.streakDays + 1, lastPracticeDate: today };
    }
    return { streakDays: 1, lastPracticeDate: today };
  };

  const toggleDoneToday = (itemId: string, countAsMaterial?: boolean) => {
    onUpdateRoutine((prev) => {
      const sameDay = prev.completedTodayDate === today;
      const baseList = sameDay ? prev.completedTodayIds : [];
      const already = baseList.includes(itemId);
      const nextList = already ? baseList.filter((x) => x !== itemId) : [...baseList, itemId];
      const nextDays = { ...prev.materialDays };
      if (countAsMaterial) {
        const cur = nextDays[itemId] ?? 0;
        nextDays[itemId] = already ? Math.max(0, cur - 1) : cur + 1;
      }
      const streakMeta = !already ? touchStreak(prev) : { streakDays: prev.streakDays, lastPracticeDate: prev.lastPracticeDate };
      return {
        ...prev,
        ...streakMeta,
        completedTodayDate: today,
        completedTodayIds: nextList,
        materialDays: nextDays
      };
    });
  };

  const stepLevel = (mat: RoutineMaterial, delta: 1 | -1) => {
    onUpdateRoutine((prev) => {
      const cur = prev.materialLevels[mat.id] ?? 1;
      const next = Math.min(mat.levels.length, Math.max(1, cur + delta));
      return {
        ...prev,
        materialLevels: { ...prev.materialLevels, [mat.id]: next }
      };
    });
  };

  const toggleActiveMaterial = (mat: RoutineMaterial) => {
    const cur = isActive(mat);
    onUpdateRoutine((prev) => ({
      ...prev,
      activeMaterials: { ...prev.activeMaterials, [mat.id]: !cur }
    }));
  };

  const advanceCycleDay = (delta = 1) => {
    onUpdateRoutine((prev) => ({
      ...prev,
      cycleDay: (prev.cycleDay + delta + 4) % 4
    }));
  };

  const SRS_INTERVALS = [0, 1, 3, 7, 14, 30];

  const handleSpacedAnswer = (matId: string, remembered: boolean) => {
    onUpdateRoutine((prev) => {
      const cur = prev.spacedReview[matId] ?? { box: 1, nextDate: today };
      const nextBox = remembered ? Math.min(5, cur.box + 1) : 1;
      const nextDate = addDaysISO(SRS_INTERVALS[nextBox] ?? 30);
      const streakMeta = touchStreak(prev);
      return {
        ...prev,
        ...streakMeta,
        spacedReview: {
          ...prev.spacedReview,
          [matId]: { box: nextBox, nextDate, lastResult: remembered ? "ok" : "fail" }
        }
      };
    });
  };

  const handleRestoreLevel7 = () => {
    onUpdateRoutine((prev) => applyLevel7Snapshot(prev));
    setImportMessage({
      ok: true,
      text: `Escala mayor configurada en Nivel ${LEVEL7_SEED_LEVEL} (6 días registrados).`
    });
    setTimeout(() => setImportMessage(null), 4000);
  };

  const updateWeeklyGoal = (field: "weeklyGoalMinutes" | "weeklyGoalDays", value: number) => {
    onUpdateRoutine((prev) => {
      if (field === "weeklyGoalMinutes") {
        return { ...prev, weeklyGoalMinutes: Math.max(20, Math.min(1200, Math.round(value))) };
      }
      return { ...prev, weeklyGoalDays: Math.max(1, Math.min(7, Math.round(value))) };
    });
  };

  const handleExport = () => {
    const payload = exportProgressJSON(progress);
    triggerDownloadJSON(`teoria_musical_backup_${today}.json`, payload);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const parsed = parseImportedProgress(text);
      if (!parsed) {
        setImportMessage({ ok: false, text: "El archivo no es un backup JSON válido." });
      } else {
        onImportProgress(parsed);
        setImportMessage({ ok: true, text: "Progreso, rutinas y apuntes restaurados correctamente." });
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
      setTimeout(() => setImportMessage(null), 4000);
    };
    reader.readAsText(file);
  };

  const activeTrackMaterials = useMemo(
    () => ROUTINE_MATERIALS.filter((m) => m.track === selectedTrack && isActive(m)),
    [selectedTrack, rs.activeMaterials]
  );

  // Spaced repetition queue: active materials due today or never reviewed
  const spacedQueue = useMemo(() => {
    return ROUTINE_MATERIALS.filter((m) => isActive(m))
      .filter((m) => {
        const entry = rs.spacedReview[m.id];
        if (!entry) return true;
        return entry.nextDate <= today;
      })
      .sort((a, b) => {
        const da = rs.spacedReview[a.id]?.nextDate ?? "";
        const db = rs.spacedReview[b.id]?.nextDate ?? "";
        return da.localeCompare(db);
      })
      .slice(0, 8);
  }, [rs.activeMaterials, rs.spacedReview, today]);

  const spacedStats = useMemo(() => {
    const boxes = [0, 0, 0, 0, 0];
    let due = 0;
    let overdue = 0;
    for (const m of ROUTINE_MATERIALS) {
      if (!isActive(m)) continue;
      const entry = rs.spacedReview[m.id];
      const b = Math.min(5, Math.max(1, entry?.box ?? 1));
      boxes[b - 1] += 1;
      if (!entry || entry.nextDate <= today) {
        due += 1;
        if (entry && entry.nextDate < today) overdue += 1;
      }
    }
    return { boxes, due, overdue };
  }, [rs.activeMaterials, rs.spacedReview, today]);

  const integralDoneCount = INTEGRAL_8_LAYERS.filter((l) => isDoneToday(l.id)).length;
  const integralTotalMinutes = INTEGRAL_8_LAYERS.reduce(
    (sum, l) => sum + (rs.integralShortMode ? l.minutosShort : l.minutosFull),
    0
  );
  const quickDoneCount = QUICK_SESSION_20.filter((q) => isDoneToday(q.id)).length;

  const setModeTab = (tab: RoutineModeTab) => {
    onUpdateRoutine((prev) => ({ ...prev, activeTab: tab }));
  };

  // Last 7 days practiced minutes for weekly chart
  const weeklyBars = useMemo(() => {
    const dayLabels = ["D", "L", "M", "X", "J", "V", "S"];
    const bars = [];
    for (let i = -6; i <= 0; i++) {
      const iso = addDaysISO(i);
      const d = new Date(`${iso}T12:00:00`);
      const mins = progress.weeklyMinutes?.[iso] ?? 0;
      bars.push({ iso, label: dayLabels[d.getDay()], mins, isToday: i === 0 });
    }
    return bars;
  }, [progress.weeklyMinutes]);

  const weeklyTotalMins = weeklyBars.reduce((sum, b) => sum + b.mins, 0);
  const weeklyActiveDays = weeklyBars.filter((b) => b.mins > 0).length;
  const goalMins = rs.weeklyGoalMinutes || 150;
  const goalDays = rs.weeklyGoalDays || 5;
  const minsGoalPct = Math.min(100, Math.round((weeklyTotalMins / goalMins) * 100));
  const daysGoalPct = Math.min(100, Math.round((weeklyActiveDays / goalDays) * 100));
  const maxBarMins = Math.max(30, Math.ceil(goalMins / goalDays), ...weeklyBars.map((b) => b.mins));
  const currentMajorScaleLevel = rs.materialLevels[LEVEL7_SEED_MATERIAL_ID] ?? 1;

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-8 pb-20 space-y-8">
      {/* Header & Daily 3-key rotation */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-line">
        <div>
          <p className="text-xs font-semibold tracking-wide text-accent mb-2">
            Hoy · Práctica diaria guiada
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink">
            Tu rutina de hoy
          </h1>
          <p className="mt-2 text-sm md:text-[15px] text-muted max-w-[60ch]">
            Practicá con progresión real por niveles, criterio de tempo y 3 tonalidades por día siguiendo el ciclo de cuartas (cubrís las 12 cada 4 jornadas).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Guía: Cómo dividir tu estudio</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface border border-line hover:border-ink/30 rounded-lg cursor-pointer"
            title="Descargar backup completo (.json)"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar .json</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface border border-line hover:border-ink/30 rounded-lg cursor-pointer"
            title="Restaurar backup (.json)"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Importar</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </section>

      {importMessage && (
        <div
          className={`px-4 py-3 rounded-lg text-sm border ${
            importMessage.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {importMessage.text}
        </div>
      )}

      {/* Key Rotation & Streak Strip */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 bg-surface border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] text-accent">
              DÍA {rs.cycleDay + 1} DE 4 · CICLO DE CUARTAS
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
              Tonalidades de hoy: {keyGroup.label}
            </h2>
            <p className="mt-1 text-xs text-muted">
              Trabajá solo estas 3 tonalidades hoy. Al completar tu día, rotás al siguiente trío.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => advanceCycleDay(-1)}
              aria-label="Tonalidades anteriores"
              className="p-2 rounded-lg border border-line bg-canvas hover:border-ink/30 text-ink cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => advanceCycleDay(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
            >
              <span>Siguiente trío</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="md:col-span-4 bg-surface border border-line rounded-xl p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted">Racha diaria</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-ink tabular-nums">
              {rs.streakDays} {rs.streakDays === 1 ? "día" : "días"}
            </p>
            <p className="mt-1 text-xs text-muted tabular-nums">
              {rs.completedTodayIds.length} bloques hechos hoy
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-accent-soft flex items-center justify-center text-accent shrink-0">
            <Flame className="w-6 h-6" aria-hidden="true" />
          </div>
        </div>

        {/* 7-day Practiced Minutes & Editable Weekly Goals */}
        <div className="md:col-span-12 bg-surface border border-line rounded-xl p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-accent-soft flex items-center justify-center text-accent shrink-0">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">
                    Meta semanal:{" "}
                    <span className="font-mono text-accent">{weeklyTotalMins} / {goalMins} min</span>
                    <span className="text-muted font-normal"> · </span>
                    <span className="font-mono text-ink">{weeklyActiveDays}/{goalDays} días activos</span>
                    <span className="text-muted font-normal"> · Racha {rs.streakDays}d</span>
                  </p>
                  <span className="font-mono text-[11px] font-semibold text-accent">
                    {minsGoalPct}% minutos · {daysGoalPct}% días
                  </span>
                </div>

                {/* Progress Bars */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="h-2 w-full bg-subtle rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent transition-all duration-300"
                        style={{ width: `${minsGoalPct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted">
                      <span>Objetivo minutos/sem</span>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateWeeklyGoal("weeklyGoalMinutes", goalMins - 30)}
                          className="w-5 h-5 rounded border border-line bg-canvas hover:border-ink/30 text-ink font-mono leading-none cursor-pointer"
                          aria-label="Restar 30 minutos a la meta semanal"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={20}
                          max={1200}
                          step={10}
                          value={goalMins}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val)) updateWeeklyGoal("weeklyGoalMinutes", val);
                          }}
                          aria-label="Minutos objetivo por semana"
                          className="w-14 text-center font-mono text-[11px] text-ink bg-canvas border border-line rounded px-1 py-0.5"
                        />
                        <button
                          type="button"
                          onClick={() => updateWeeklyGoal("weeklyGoalMinutes", goalMins + 30)}
                          className="w-5 h-5 rounded border border-line bg-canvas hover:border-ink/30 text-ink font-mono leading-none cursor-pointer"
                          aria-label="Sumar 30 minutos a la meta semanal"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="h-2 w-full bg-subtle rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${daysGoalPct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted">
                      <span>Objetivo días/sem</span>
                      <div className="inline-flex items-center gap-1">
                        {[3, 4, 5, 6, 7].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => updateWeeklyGoal("weeklyGoalDays", d)}
                            className={`px-1.5 py-0.5 rounded font-mono text-[10px] border cursor-pointer transition-colors ${
                              goalDays === d
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-canvas text-muted border-line hover:text-ink"
                            }`}
                          >
                            {d}d
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {[10, 20, 30].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onLogMinutes(m)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md cursor-pointer transition-colors"
                      >
                        +{m} min hoy
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleRestoreLevel7}
                    className="text-[11px] font-medium text-muted hover:text-accent underline underline-offset-2 cursor-pointer"
                    title="Sincroniza Escala mayor con tu progreso guardado (Nivel 7)"
                  >
                    {currentMajorScaleLevel >= LEVEL7_SEED_LEVEL
                      ? `Escala mayor: Nivel ${currentMajorScaleLevel} ✓`
                      : `Cargar Escala mayor Nivel ${LEVEL7_SEED_LEVEL}`}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-end gap-2.5 h-20 shrink-0 self-center lg:self-end" aria-label="Gráfico de minutos practicados los últimos 7 días">
              {weeklyBars.map((bar) => {
                const hPct = Math.max(bar.mins > 0 ? 14 : 6, Math.round((bar.mins / maxBarMins) * 100));
                return (
                  <div key={bar.iso} className="flex flex-col items-center gap-1 w-8">
                    <span className="font-mono text-[9px] text-muted tabular-nums">
                      {bar.mins > 0 ? bar.mins : ""}
                    </span>
                    <div className="w-full h-11 flex items-end justify-center">
                      <div
                        title={`${bar.iso}: ${bar.mins} min`}
                        style={{ height: `${hPct}%` }}
                        className={`w-5 rounded-t-md transition-all ${
                          bar.mins > 0
                            ? bar.isToday
                              ? "bg-accent"
                              : "bg-accent/55"
                            : "bg-subtle"
                        }`}
                      />
                    </div>
                    <span
                      className={`font-mono text-[10px] ${
                        bar.isToday ? "text-accent font-bold" : "text-muted"
                      }`}
                    >
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Session Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg overflow-x-auto no-scrollbar">
          {(
            [
              { id: "plan", label: "Plan por pestañas (6 recorridos)" },
              { id: "integral", label: `Rutina integral (${rs.integralShortMode ? "35" : "70"} min)` },
              { id: "rapida", label: "Sesión rápida (20 min) + Repaso" }
            ] as Array<{ id: RoutineModeTab; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeTab(m.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                rs.activeTab === m.id
                  ? "bg-surface text-accent shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {rs.activeTab === "plan" && (
          <button
            type="button"
            onClick={() => setShowCatalogModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg cursor-pointer self-start"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Activar / desactivar materiales</span>
          </button>
        )}

        {rs.activeTab === "integral" && (
          <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg self-start">
            <button
              type="button"
              onClick={() => onUpdateRoutine((prev) => ({ ...prev, integralShortMode: false }))}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                !rs.integralShortMode ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              Completa (70 min)
            </button>
            <button
              type="button"
              onClick={() => onUpdateRoutine((prev) => ({ ...prev, integralShortMode: true }))}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                rs.integralShortMode ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              Corta (35 min)
            </button>
          </div>
        )}
      </div>

      {/* MODE 1: PLAN POR PESTAÑAS (6 RECORRIDOS) */}
      {rs.activeTab === "plan" && (
        <section className="space-y-6">
          {/* 6 track pills */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {ROUTINE_TRACKS.map((tr) => {
              const items = ROUTINE_MATERIALS.filter((m) => m.track === tr.id && isActive(m));
              const done = items.filter((m) => isDoneToday(m.id)).length;
              const isSel = selectedTrack === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setSelectedTrack(tr.id)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    isSel
                      ? "bg-accent text-white border-accent"
                      : "bg-surface text-ink border-line hover:border-ink/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold">{tr.label}</span>
                    <span className={`font-mono text-[11px] tabular-nums ${isSel ? "text-white/80" : "text-muted"}`}>
                      {done}/{items.length}
                    </span>
                  </div>
                  <p className={`mt-1 text-[11px] leading-snug line-clamp-1 ${isSel ? "text-white/75" : "text-muted"}`}>
                    {tr.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {activeTrackMaterials.length === 0 ? (
            <div className="bg-surface border border-line rounded-xl p-10 text-center">
              <p className="font-display text-lg text-ink">No hay materiales activos en este recorrido</p>
              <button
                type="button"
                onClick={() => setShowCatalogModal(true)}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
              >
                Elegir materiales del catálogo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {activeTrackMaterials.map((mat) => {
                const lvNum = getLevel(mat);
                const lvInfo = mat.levels[lvNum - 1];
                const done = isDoneToday(mat.id);
                const days = getDays(mat.id);
                const pct = Math.round((lvNum / mat.levels.length) * 100);

                return (
                  <article
                    key={mat.id}
                    className={`bg-surface border rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors ${
                      done ? "border-emerald-300" : "border-line"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-accent font-medium">
                          {mat.categoria} · Nivel {lvNum} de {mat.levels.length}
                        </span>
                        <span className="text-muted tabular-nums">
                          {days} {days === 1 ? "día practicado" : "días practicados"}
                        </span>
                      </div>

                      <h3 className="mt-1.5 font-display text-xl font-semibold text-ink leading-snug">
                        {mat.titulo}
                      </h3>
                      <p className="mt-1 text-sm text-muted">{mat.descripcion}</p>

                      {/* Level box */}
                      <div className="mt-4 p-3.5 rounded-lg bg-canvas border border-line">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-ink">{lvInfo.label}</p>
                          <span className="font-mono text-xs font-semibold text-accent shrink-0">
                            {lvInfo.bpm} BPM
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          Criterio: {lvInfo.criterion}
                        </p>
                        <div className="mt-2.5 h-1.5 w-full bg-subtle rounded-full overflow-hidden">
                          <div
                            className="h-full bg-accent transition-transform duration-300 origin-left"
                            style={{ transform: `scaleX(${pct / 100})` }}
                          />
                        </div>
                      </div>

                      {/* Connected concepts */}
                      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-accent" aria-hidden="true" />
                          Conecta con:
                        </span>
                        {mat.conceptIds.map((cid) => {
                          const c = GLOSSARY_RICH_MAP[cid];
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => onOpenConcept(cid)}
                              className="text-accent hover:underline font-medium cursor-pointer"
                            >
                              #{c ? c.label : cid}
                            </button>
                          );
                        })}
                        {mat.sectionId && (
                          <button
                            type="button"
                            onClick={() => onOpenSection(mat.sectionId!)}
                            className="text-ink/80 hover:text-accent underline decoration-line underline-offset-2 cursor-pointer"
                          >
                            Ver teoría
                          </button>
                        )}
                      </div>

                      {/* 12-Key Mastery Heatmap */}
                      {(() => {
                        const mastered = progress.keyMastery?.[mat.id] ?? [];
                        const firstPendingPc = CIRCLE_OF_FOURTHS.find((pc) => !mastered.includes(pc));
                        return (
                          <div className="mt-4 pt-3 border-t border-line/70 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-ink">
                                Mapa de 12 tonalidades ({mastered.length}/12)
                              </span>
                              {typeof firstPendingPc === "number" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPractice({
                                      ...(lvInfo.practiceOverride ?? mat.practiceBase),
                                      rootPc: firstPendingPc,
                                      bpm: lvInfo.bpm,
                                      label: `${mat.titulo} — ${lvInfo.label} · ${NOTE_NAMES[firstPendingPc]}`
                                    })
                                  }
                                  className="text-accent hover:underline font-medium cursor-pointer"
                                >
                                  Practicar {NOTE_NAMES[firstPendingPc]} ▸
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
                              {CIRCLE_OF_FOURTHS.map((pc) => {
                                const isDoneKey = mastered.includes(pc);
                                return (
                                  <button
                                    key={pc}
                                    type="button"
                                    onClick={() => onToggleKeyMastery(mat.id, pc)}
                                    title={
                                      isDoneKey
                                        ? `${NOTE_NAMES[pc]} dominada (clic para desmarcar)`
                                        : `Marcar ${NOTE_NAMES[pc]} como dominada`
                                    }
                                    className={`py-1 rounded text-[10px] font-mono font-semibold border cursor-pointer transition-colors ${
                                      isDoneKey
                                        ? "bg-emerald-600 border-emerald-700 text-white"
                                        : "bg-canvas border-line text-muted hover:border-accent/50 hover:text-ink"
                                    }`}
                                  >
                                    {NOTE_NAMES[pc]}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Action buttons */}
                    <div className="pt-4 border-t border-line flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleDoneToday(mat.id, true)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          done
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-accent text-white hover:bg-accent-hover"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{done ? "Hecho hoy" : "Marcar hecho hoy"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenPractice({
                            ...(lvInfo.practiceOverride ?? mat.practiceBase),
                            rootPc: primaryKeyPc,
                            bpm: lvInfo.bpm,
                            label: `${mat.titulo} — ${lvInfo.label} · ${NOTE_NAMES[primaryKeyPc]} (${lvInfo.bpm} BPM)`
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Abrir ▸</span>
                      </button>

                      <div className="ml-auto flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => stepLevel(mat, -1)}
                          disabled={lvNum <= 1}
                          className="px-2.5 py-2 text-[11px] font-medium text-muted hover:text-ink border border-line rounded-lg cursor-pointer disabled:opacity-35"
                          title="Volver un nivel"
                        >
                          ← Volver
                        </button>
                        <button
                          type="button"
                          onClick={() => stepLevel(mat, 1)}
                          disabled={lvNum >= mat.levels.length}
                          className="px-2.5 py-2 text-[11px] font-semibold text-ink hover:text-accent border border-line hover:border-accent/40 rounded-lg cursor-pointer disabled:opacity-35"
                          title="Avanzar al siguiente nivel"
                        >
                          Ya lo domino →
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* MODE 2: RUTINA INTEGRAL 8 CAPAS */}
      {rs.activeTab === "integral" && (
        <section className="space-y-5">
          <div className="bg-surface border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                8 capas sobre el mismo material ({integralTotalMinutes} min)
              </h2>
              <p className="text-sm text-muted mt-0.5">
                De lo general (sonido y bordón) a lo específico (cromatismo, rearmonización, progresión y oído) en {keyGroup.label}.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-sm font-semibold text-accent tabular-nums">
                {integralDoneCount} / {INTEGRAL_8_LAYERS.length}
              </span>
              <div className="w-28 h-2 bg-subtle rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${integralDoneCount / INTEGRAL_8_LAYERS.length})` }}
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {INTEGRAL_8_LAYERS.map((layer) => {
              const done = isDoneToday(layer.id);
              const mins = rs.integralShortMode ? layer.minutosShort : layer.minutosFull;
              return (
                <article
                  key={layer.id}
                  className={`bg-surface border rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    done ? "border-emerald-300 bg-emerald-50/20" : "border-line"
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleDoneToday(layer.id)}
                      aria-label={`Marcar capa ${layer.step} como hecha`}
                      className={`mt-0.5 w-8 h-8 rounded-lg border flex items-center justify-center font-mono text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                        done
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-canvas text-ink border-line hover:border-accent"
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : layer.step}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="font-display text-lg font-semibold text-ink">
                          {layer.step}. {layer.titulo}
                        </h3>
                        <span className="font-mono text-xs text-muted">{mins} min</span>
                      </div>
                      <p className="mt-1 text-sm text-muted leading-relaxed">{layer.descripcion}</p>
                      <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1 text-xs text-muted">
                        {layer.conceptIds.map((cid) => (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => onOpenConcept(cid)}
                            className="text-accent hover:underline cursor-pointer"
                          >
                            #{GLOSSARY_RICH_MAP[cid]?.label ?? cid}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenPractice({
                        ...layer.practiceBase,
                        rootPc: primaryKeyPc,
                        bpm: 96,
                        label: `Capa ${layer.step}: ${layer.titulo} (${NOTE_NAMES[primaryKeyPc]})`
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Abrir ▸</span>
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* MODE 3: SESIÓN RÁPIDA 20 MIN + REPASO ESPACIADO */}
      {rs.activeTab === "rapida" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Sesión rápida (20 min)
              </h2>
              <span className="font-mono text-xs text-accent tabular-nums">
                {quickDoneCount} / {QUICK_SESSION_20.length} listos
              </span>
            </div>

            <div className="space-y-3">
              {QUICK_SESSION_20.map((block) => {
                const done = isDoneToday(block.id);
                return (
                  <div
                    key={block.id}
                    className={`bg-surface border rounded-xl p-5 flex items-center justify-between gap-4 ${
                      done ? "border-emerald-300" : "border-line"
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleDoneToday(block.id)}
                        className={`mt-0.5 w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                          done
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-canvas border-line text-muted hover:border-accent"
                        }`}
                        aria-label={`Marcar ${block.titulo}`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">
                          {block.titulo}{" "}
                          <span className="font-mono text-xs font-normal text-muted">
                            · {block.minutos} min
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-muted leading-relaxed">{block.accion}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenPractice({
                          ...block.practiceBase,
                          rootPc: primaryKeyPc,
                          bpm: 96,
                          label: `${block.titulo} (${NOTE_NAMES[primaryKeyPc]})`
                        })
                      }
                      className="px-3.5 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer shrink-0 transition-colors"
                    >
                      Abrir ▸
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="lg:col-span-5 bg-surface border border-line rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  Repaso espaciado (5 cajas)
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Intervalos: 1d → 3d → 7d → 14d → 30d.{" "}
                  <span className="font-mono text-ink">
                    {spacedStats.due} pendientes
                    {spacedStats.overdue > 0 ? ` (${spacedStats.overdue} atrasados)` : ""}
                  </span>
                </p>
              </div>
              <RotateCcw className="w-4 h-4 text-muted shrink-0 mt-1" aria-hidden="true" />
            </div>

            {/* 5-box Leitner distribution */}
            <div className="grid grid-cols-5 gap-1.5" aria-label="Distribución de cajas de repaso espaciado">
              {[
                { b: 1, label: "1d" },
                { b: 2, label: "3d" },
                { b: 3, label: "7d" },
                { b: 4, label: "14d" },
                { b: 5, label: "30d" }
              ].map(({ b, label }) => (
                <div
                  key={b}
                  className="px-2 py-1.5 rounded-lg bg-canvas border border-line text-center"
                >
                  <p className="font-mono text-[10px] text-muted">C{b} · {label}</p>
                  <p className="font-mono text-sm font-semibold text-ink tabular-nums">
                    {spacedStats.boxes[b - 1]}
                  </p>
                </div>
              ))}
            </div>

            {spacedQueue.length === 0 ? (
              <p className="py-6 text-sm text-muted">
                ¡Al día! No tenés repasos vencidos para hoy.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {spacedQueue.map((mat) => {
                  const lvNum = getLevel(mat);
                  const entry = rs.spacedReview[mat.id];
                  const box = Math.min(5, Math.max(1, entry?.box ?? 1));
                  const isOverdue = Boolean(entry && entry.nextDate < today);
                  const nextOnOk = SRS_INTERVALS[Math.min(5, box + 1)] ?? 30;
                  return (
                    <li key={mat.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-ink">{mat.titulo}</p>
                          {isOverdue && (
                            <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                              Atrasado
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted mt-0.5">
                          Nivel {lvNum} · Caja {box}/5 · {mat.levels[lvNum - 1].label}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSpacedAnswer(mat.id, true)}
                          className="flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                        >
                          Me acordaba ✓ (+{nextOnOk}d)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSpacedAnswer(mat.id, false)}
                          className="flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg bg-canvas text-ink border border-line hover:bg-subtle cursor-pointer"
                        >
                          No me acordaba (C1)
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      )}

      {/* MODAL: ACTIVAR / DESACTIVAR MATERIALES */}
      {showCatalogModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowCatalogModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Catálogo de materiales de rutina"
        >
          <div
            className="w-full max-w-2xl bg-surface border border-line rounded-xl shadow-2xl max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  Catálogo de materiales
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Activá o desactivá los bloques que querés ver en tus 6 pestañas diarias.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCatalogModal(false)}
                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
                aria-label="Cerrar catálogo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-2.5">
              {ROUTINE_MATERIALS.map((mat) => {
                const on = isActive(mat);
                return (
                  <label
                    key={mat.id}
                    className={`flex items-start justify-between gap-4 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                      on ? "bg-accent-soft/50 border-accent/30" : "bg-canvas border-line"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {mat.titulo}{" "}
                        <span className="font-mono text-[11px] font-normal text-muted">
                          · {mat.track}
                        </span>
                      </p>
                      <p className="text-xs text-muted mt-0.5">{mat.descripcion}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggleActiveMaterial(mat)}
                      className="mt-1 accent-[#1E3A8A] w-4 h-4 shrink-0"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: GUÍA INTERACTIVA "CÓMO DIVIDIR TU ESTUDIO" */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowGuideModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Guía: Cómo dividir tu estudio"
        >
          <div
            className="w-full max-w-3xl bg-surface border border-line rounded-xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div>
                <p className="font-mono text-[11px] text-accent">GUÍA PEDAGÓGICA</p>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Cómo dividir tu estudio
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
                aria-label="Cerrar guía"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
              {STUDY_METHODOLOGIES.map((meth) => (
                <article
                  key={meth.id}
                  className="bg-canvas border border-line rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-accent">
                      {meth.duracion}
                    </span>
                    <h3 className="mt-1 font-display text-lg font-semibold text-ink leading-snug">
                      {meth.titulo}
                    </h3>
                    <p className="mt-2 text-xs text-ink/85 leading-relaxed">{meth.resumen}</p>
                    <p className="mt-2 text-xs text-muted">
                      <strong className="text-ink">Cuándo usarla:</strong> {meth.cuandoUsar}
                    </p>
                    <ol className="mt-3 space-y-1 text-xs text-muted list-decimal list-inside">
                      {meth.pasos.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ol>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onUpdateRoutine((prev) => ({
                        ...prev,
                        activeTab: meth.activateTab,
                        integralShortMode:
                          typeof meth.shortMode === "boolean" ? meth.shortMode : prev.integralShortMode
                      }));
                      setShowGuideModal(false);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Activar este modo ahora</span>
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
