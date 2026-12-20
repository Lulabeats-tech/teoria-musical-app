import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Play,
  RefreshCw,
  Sparkles,
  Upload
} from "lucide-react";
import {
  NIVEL_LABELS,
  PILAR_LABELS,
  PILAR_ORDER,
  type Nivel,
  type Pilar,
  type RutaEstudio
} from "../data/navMap";
import {
  ALL_SECTIONS,
  BERGONZI_CHAPTER_IDS,
  BIBLIOGRAPHY,
  GLOSSARY_LIST,
  RUTAS_ESTUDIO,
  SECTION_BY_ID,
  inferPracticePreset,
  type PracticeConfig
} from "../lib/data";
import {
  exportProgressJSON,
  parseImportedProgress,
  todayISO,
  triggerDownloadJSON,
  type StudyProgress
} from "../lib/storage";

interface HomeRoutesViewProps {
  progress: StudyProgress;
  completedIds: Set<string>;
  lastSectionId: string | null;
  onImportProgress: (next: StudyProgress) => void;
  onOpenSection: (id: string, routeContext?: RutaEstudio) => void;
  onExplorePilar: (pilar: Pilar) => void;
  onGoExplore: () => void;
  onGoPractice: (config?: PracticeConfig) => void;
}

export function HomeRoutesView({
  progress,
  completedIds,
  lastSectionId,
  onImportProgress,
  onOpenSection,
  onExplorePilar,
  onGoExplore,
  onGoPractice
}: HomeRoutesViewProps) {
  const [routeLevelFilter, setRouteLevelFilter] = useState<Nivel | 0>(0);
  const [expandedRoutes, setExpandedRoutes] = useState<Record<string, boolean>>({});
  const [routineOffset, setRoutineOffset] = useState(0);
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = exportProgressJSON(progress);
    triggerDownloadJSON(`teoria-musical-progreso-${todayISO()}.json`, json);
    setBackupMessage({ ok: true, text: "Backup .json descargado correctamente." });
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedProgress(String(reader.result ?? ""));
      if (!parsed) {
        setBackupMessage({ ok: false, text: "El archivo no es un backup válido de Teoría Musical." });
        return;
      }
      onImportProgress(parsed);
      setBackupMessage({ ok: true, text: "Progreso y apuntes importados correctamente." });
    };
    reader.readAsText(file);
  };

  const totalSections = ALL_SECTIONS.length;
  const completedCount = ALL_SECTIONS.filter((s) => completedIds.has(s.id)).length;
  const completedPct = totalSections > 0 ? Math.round((completedCount / totalSections) * 100) : 0;
  const practiceCount = ALL_SECTIONS.filter((s) => s.modo === "practica").length;
  const lastSection = lastSectionId ? SECTION_BY_ID[lastSectionId] : null;

  // Daily routine: 1 unread theory/study section + 1 direct interactive practice
  const { routineTopic, routinePracticeConfig } = useMemo(() => {
    const pending = ALL_SECTIONS.filter((s) => !completedIds.has(s.id));
    const pool = pending.length > 0 ? pending : ALL_SECTIONS;
    const today = new Date();
    const daySeed = today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate();
    const topicIdx = (daySeed + routineOffset) % pool.length;
    const pickedTopic = pool[topicIdx];

    const practicePool = pool.filter((s) => s.modo === "practica");
    const pracSection =
      practicePool.length > 0
        ? practicePool[(daySeed + routineOffset * 3 + 7) % practicePool.length]
        : pickedTopic;

    return {
      routineTopic: pickedTopic,
      routinePracticeConfig: inferPracticePreset(pracSection)
    };
  }, [completedIds, routineOffset]);

  // Next suggested step for "Continuar donde dejaste"
  const continueSection = lastSection ?? routineTopic;

  // Volume summary for Bergonzi route
  const bergonziVols = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const id of BERGONZI_CHAPTER_IDS) {
      const s = SECTION_BY_ID[id];
      if (!s || !s.vol) continue;
      const arr = map.get(s.vol) ?? [];
      arr.push(id);
      map.set(s.vol, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedRoutes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pb-20">
      {/* Editorial Hero Split */}
      <section className="pt-10 md:pt-12 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-wide text-accent mb-2.5">
            Biblioteca unificada de teoría e improvisación
          </p>
          <h1 className="font-display text-[clamp(2rem,3.4vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-ink text-balance">
            Estudiá música con claridad, orden y práctica real
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted max-w-[58ch]">
            Las 251 secciones originales más los 111 capítulos completos de Jerry Bergonzi (Vol. 1 al 7) integrados en un solo mapa: {totalSections} secciones, {GLOSSARY_LIST.length} conceptos con definiciones instantáneas y {BIBLIOGRAPHY.length} fuentes bibliográficas.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGoExplore}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explorar las {totalSections} secciones</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onGoPractice()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>Estudio de práctica</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden bg-subtle border border-line min-h-[220px] lg:min-h-[280px]">
          <img
            src="/src/assets/images/hero_music_conservatory_1797691500175.jpg"
            alt="Teclado de piano de cola y partitura anotada bajo luz natural"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
        </div>
      </section>

      {/* Study Dashboard: Continuar donde dejaste + Rutina de hoy */}
      <section aria-label="Panel de estudio" className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-8">
        {/* Continuar donde dejaste */}
        <article className="lg:col-span-6 bg-surface border border-line rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                {lastSection ? "Continuar donde dejaste" : "Punto de partida sugerido"}
              </span>
              <span className="font-mono text-xs text-muted tabular-nums">
                {completedPct}% global
              </span>
            </div>
            <h2 className="font-display text-xl font-semibold text-ink leading-snug">
              {continueSection.titulo}
            </h2>
            <p className="mt-2 text-sm text-muted leading-relaxed line-clamp-2">
              {continueSection.resumen}
            </p>
            <p className="mt-3 text-xs text-muted flex flex-wrap items-center gap-x-2">
              <span>{PILAR_LABELS[continueSection.pilar].label}</span>
              <span aria-hidden="true">·</span>
              <span>Nivel {continueSection.nivel} ({NIVEL_LABELS[continueSection.nivel]})</span>
              <span aria-hidden="true">·</span>
              <span>{continueSection.autor}</span>
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-line flex items-center justify-between gap-3">
            <div className="flex-1 h-1.5 bg-subtle rounded-full overflow-hidden">
              <div
                className="h-full bg-accent transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${completedPct / 100})` }}
              />
            </div>
            <button
              type="button"
              onClick={() => onOpenSection(continueSection.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              <span>{lastSection ? "Retomar lectura" : "Empezar"}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </article>

        {/* Rutina de hoy: 1 tema + 1 práctica */}
        <article className="lg:col-span-6 bg-surface border border-line rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                Rutina de hoy (15 min)
              </span>
              <button
                type="button"
                onClick={() => setRoutineOffset((n) => n + 1)}
                className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent cursor-pointer transition-colors"
                title="Cambiar sugerencia del día"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span>Otra idea</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
              <button
                type="button"
                onClick={() => onOpenSection(routineTopic.id)}
                className="p-3.5 rounded-lg bg-canvas border border-line hover:border-accent/40 text-left transition-colors cursor-pointer group"
              >
                <p className="text-[11px] font-semibold text-muted">1. Lectura clave</p>
                <p className="mt-1 text-sm font-semibold text-ink group-hover:text-accent leading-snug line-clamp-2">
                  {routineTopic.titulo}
                </p>
                <p className="mt-1.5 text-xs text-muted">
                  Nivel {routineTopic.nivel} · {routineTopic.autor}
                </p>
              </button>

              <button
                type="button"
                onClick={() => onGoPractice(routinePracticeConfig)}
                className="p-3.5 rounded-lg bg-accent-soft/60 border border-accent/20 hover:border-accent/50 text-left transition-colors cursor-pointer group"
              >
                <p className="text-[11px] font-semibold text-accent">2. Práctica activa</p>
                <p className="mt-1 text-sm font-semibold text-ink leading-snug line-clamp-2">
                  {routinePracticeConfig.label ?? "Entrenamiento en 12 tonalidades"}
                </p>
                <p className="mt-1.5 text-xs text-accent inline-flex items-center gap-1 font-medium">
                  <Play className="w-3 h-3" aria-hidden="true" />
                  <span>Abrir en Estudio</span>
                </p>
              </button>
            </div>
          </div>

          <p className="mt-4 pt-3 border-t border-line text-xs text-muted">
            Consejo: leé la idea principal, resaltá las fórmulas y practicá el tema con metrónomo o bordón durante 5 minutos.
          </p>
        </article>
      </section>

      {/* Quiet 4-column unboxed summary strip */}
      <section
        aria-label="Resumen de la biblioteca"
        className="py-6 border-y border-line grid grid-cols-2 md:grid-cols-4 gap-6"
      >
        <div>
          <p className="font-mono text-2xl font-medium text-ink tabular-nums">{totalSections}</p>
          <p className="mt-1 text-xs md:text-sm text-muted">
            Secciones ({practiceCount} prácticas · {BERGONZI_CHAPTER_IDS.length} Bergonzi)
          </p>
        </div>
        <div>
          <p className="font-mono text-2xl font-medium text-ink tabular-nums">{GLOSSARY_LIST.length}</p>
          <p className="mt-1 text-xs md:text-sm text-muted">Conceptos con popovers en vivo</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-medium text-ink tabular-nums">{BIBLIOGRAPHY.length}</p>
          <p className="mt-1 text-xs md:text-sm text-muted">Fuentes en la bibliografía</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-medium text-accent tabular-nums">
            {completedCount} / {totalSections}
          </p>
          <p className="mt-1 text-xs md:text-sm text-muted">Temas dominados ({completedPct}%)</p>
        </div>
      </section>

      {/* Backup controls bar */}
      <div className="pt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Tu progreso, rutinas y apuntes se guardan automáticamente en este navegador. Podés descargar una copia o restaurarla en otro dispositivo.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Exportar backup (.json)</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Importar backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              handleImportFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </div>
      {backupMessage && (
        <p
          role="status"
          className={`mt-2 text-xs font-medium px-3 py-2 rounded-lg border ${
            backupMessage.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {backupMessage.text}
        </p>
      )}

      {/* 6 Guided Study Routes */}
      <section className="pt-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-ink">
              Las 6 rutas de estudio guiadas
            </h2>
            <p className="mt-1.5 text-sm md:text-[15px] text-muted">
              Ordenadas pedagógicamente de Nivel 1 a Nivel 3, con progreso real guardado en tu navegador.
            </p>
          </div>

          {/* Filter steps preview by level */}
          <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg self-start overflow-x-auto no-scrollbar">
            {([0, 1, 2, 3] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setRouteLevelFilter(lv)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                  routeLevelFilter === lv
                    ? "bg-surface text-accent font-semibold shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                {lv === 0 ? "Todos los niveles" : `Nivel ${lv}`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {RUTAS_ESTUDIO.map((ruta, idx) => {
            const visibleSteps =
              routeLevelFilter === 0
                ? ruta.pasos
                : ruta.pasos.filter((id) => SECTION_BY_ID[id]?.nivel === routeLevelFilter);

            const doneSteps = ruta.pasos.filter((id) => completedIds.has(id)).length;
            const totalRouteSteps = ruta.pasos.length;
            const pct = totalRouteSteps > 0 ? Math.round((doneSteps / totalRouteSteps) * 100) : 0;
            const nextStepId =
              visibleSteps.find((id) => !completedIds.has(id)) ??
              ruta.pasos.find((id) => !completedIds.has(id)) ??
              visibleSteps[0] ??
              ruta.pasos[0];

            const isExpanded = Boolean(expandedRoutes[ruta.id]);
            const isBergonziRoute = ruta.id === "ruta_bergonzi_completa";
            const previewSteps = isExpanded ? visibleSteps : visibleSteps.slice(0, 6);
            const hasMore = visibleSteps.length > 6;

            return (
              <article
                key={ruta.id}
                className="bg-surface border border-line rounded-xl p-6 flex flex-col justify-between transition-colors hover:border-ink/25"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted mb-2.5">
                    <span className="font-mono tabular-nums">
                      0{idx + 1} · {ruta.enfoque}
                    </span>
                    <span className="font-mono font-medium text-accent tabular-nums">
                      {pct}%
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-semibold text-ink leading-snug">
                    {ruta.titulo}
                  </h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">
                    {ruta.descripcion}
                  </p>

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div
                      className="h-2 w-full bg-subtle rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progreso de ${ruta.titulo}`}
                    >
                      <div
                        className="h-full bg-accent transition-transform duration-300 origin-left"
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted tabular-nums flex justify-between">
                      <span>{doneSteps} / {totalRouteSteps} dominados</span>
                      {routeLevelFilter !== 0 && (
                        <span>{visibleSteps.length} en Nivel {routeLevelFilter}</span>
                      )}
                    </p>
                  </div>

                  {/* Bergonzi Volume Jump Matrix */}
                  {isBergonziRoute && (
                    <div className="mt-4 pt-3 border-t border-line">
                      <p className="text-[11px] font-semibold text-muted mb-2">
                        Saltar directo a un volumen:
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {bergonziVols.map(([vol, ids]) => {
                          const vDone = ids.filter((id) => completedIds.has(id)).length;
                          return (
                            <button
                              key={vol}
                              type="button"
                              onClick={() => onOpenSection(ids[0], ruta)}
                              className="px-2 py-1.5 rounded-md bg-canvas border border-line hover:border-accent/40 text-left cursor-pointer transition-colors"
                              title={`Abrir Volumen ${vol} (${ids.length} capítulos)`}
                            >
                              <span className="block font-mono text-[11px] font-semibold text-ink">
                                Vol. {vol}
                              </span>
                              <span className="block font-mono text-[10px] text-muted tabular-nums">
                                {vDone}/{ids.length}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Ordered steps list */}
                  <ol className="mt-4 divide-y divide-line">
                    {previewSteps.map((stepId, sIdx) => {
                      const sec = SECTION_BY_ID[stepId];
                      if (!sec) return null;
                      const isDone = completedIds.has(stepId);
                      return (
                        <li key={stepId} className="flex items-center gap-2 py-2">
                          <button
                            type="button"
                            onClick={() => onOpenSection(stepId, ruta)}
                            className="min-w-0 flex-1 flex items-start gap-2.5 text-left group cursor-pointer"
                          >
                            <span className="mt-0.5 font-mono text-xs tabular-nums shrink-0 text-muted group-hover:text-accent">
                              {isDone ? (
                                <Check className="w-3.5 h-3.5 text-accent" aria-label="Dominada" />
                              ) : (
                                `${sIdx + 1}.`
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={`block text-[13px] truncate group-hover:text-accent transition-colors ${
                                  isDone ? "text-muted line-through decoration-line" : "text-ink font-medium"
                                }`}
                              >
                                {sec.titulo.replace(/^Bergonzi Vol\. \d+ · /, "")}
                              </span>
                              <span className="block text-[11px] text-muted mt-0.5">
                                N{sec.nivel} ({NIVEL_LABELS[sec.nivel]}) · {sec.modo === "practica" ? "Práctica" : "Lectura"}
                              </span>
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onGoPractice({
                                ...inferPracticePreset(sec),
                                viewMode: "ambos"
                              })
                            }
                            title={`Practicar "${sec.titulo.replace(/^Bergonzi Vol\. \d+ · /, "")}" en Piano + Diapasón`}
                            aria-label={`Practicar ${sec.titulo}`}
                            className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white transition-colors cursor-pointer"
                          >
                            <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                            <span>Practicar</span>
                          </button>
                        </li>
                      );
                    })}
                    {visibleSteps.length === 0 && (
                      <li className="py-4 text-xs text-muted italic">
                        Esta ruta no tiene capítulos en el Nivel {routeLevelFilter}.
                      </li>
                    )}
                  </ol>

                  {hasMore && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(ruta.id)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mostrar menos</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Ver los {visibleSteps.length} pasos de la ruta</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => nextStepId && onOpenSection(nextStepId, ruta)}
                  disabled={!nextStepId}
                  className="mt-5 inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {doneSteps === totalRouteSteps
                      ? "Repasar ruta completa"
                      : doneSteps > 0
                      ? "Continuar siguiente paso"
                      : "Iniciar ruta"}
                  </span>
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* 6 Pillars Index */}
      <section className="pt-14">
        <div className="mb-6">
          <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-ink">
            Los seis pilares del currículo
          </h2>
          <p className="mt-1.5 text-sm md:text-[15px] text-muted">
            Elegí un área de trabajo para filtrar las {totalSections} secciones de básico a avanzado.
          </p>
        </div>

        <div className="border-t border-line divide-y divide-line">
          {PILAR_ORDER.map((pilar, idx) => {
            const group = ALL_SECTIONS.filter((s) => s.pilar === pilar);
            const done = group.filter((s) => completedIds.has(s.id)).length;
            const pract = group.filter((s) => s.modo === "practica").length;
            const meta = PILAR_LABELS[pilar];

            return (
              <button
                key={pilar}
                type="button"
                onClick={() => onExplorePilar(pilar)}
                className="w-full py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left group hover:bg-surface/80 px-3 -mx-3 rounded-lg transition-colors cursor-pointer"
              >
                <div className="flex items-baseline gap-4 min-w-0">
                  <span className="font-mono text-xs text-muted tabular-nums shrink-0">
                    0{idx + 1}.
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-ink group-hover:text-accent transition-colors">
                      {meta.label}
                    </h3>
                    <p className="text-sm text-muted mt-0.5">{meta.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted tabular-nums shrink-0 pl-8 sm:pl-0">
                  <span>{group.length} secciones</span>
                  <span aria-hidden="true">·</span>
                  <span>{pract} prácticas</span>
                  <span aria-hidden="true">·</span>
                  <span className={done > 0 ? "text-accent font-medium" : ""}>
                    {done} dominadas
                  </span>
                  <ArrowRight
                    className="w-4 h-4 text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
