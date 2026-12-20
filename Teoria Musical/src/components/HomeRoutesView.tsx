import { ArrowRight, Check, BookOpen, Compass } from "lucide-react";
import {
  PILAR_LABELS,
  PILAR_ORDER,
  RUTAS_ESTUDIO,
  NIVEL_LABELS,
  type Pilar,
  type RutaEstudio
} from "../data/navMap";
import { ALL_SECTIONS, BIBLIOGRAPHY, GLOSSARY_LIST, SECTION_BY_ID } from "../lib/data";

interface HomeRoutesViewProps {
  completedIds: Set<string>;
  lastSectionId: string | null;
  onOpenSection: (id: string, routeContext?: RutaEstudio) => void;
  onExplorePilar: (pilar: Pilar) => void;
  onGoExplore: () => void;
  onGoPractice: () => void;
}

export function HomeRoutesView({
  completedIds,
  lastSectionId,
  onOpenSection,
  onExplorePilar,
  onGoExplore,
  onGoPractice
}: HomeRoutesViewProps) {
  const totalSections = ALL_SECTIONS.length;
  const completedCount = ALL_SECTIONS.filter((s) => completedIds.has(s.id)).length;
  const practiceCount = ALL_SECTIONS.filter((s) => s.modo === "practica").length;
  const lastSection = lastSectionId ? SECTION_BY_ID[lastSectionId] : null;

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pb-20">
      {/* Editorial Hero Split */}
      <section className="pt-10 md:pt-14 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-medium tracking-wide text-accent mb-3">
            Biblioteca de estudio musical
          </p>
          <h1 className="font-display text-[clamp(2.1rem,3.6vw,3.3rem)] font-semibold leading-[1.08] tracking-tight text-ink text-balance">
            Toda tu teoría musical, ordenada por objetivo y dificultad
          </h1>
          <p className="mt-5 text-[15px] md:text-base leading-relaxed text-muted max-w-[54ch]">
            Las 251 secciones originales reunidas en un solo lugar: filtradas por pilar, instrumento, nivel y estilo, con los 176 conceptos del glosario, la bibliografía completa y práctica auditiva interactiva.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGoExplore}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explorar las 251 secciones</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onGoPractice}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Oído y piano</span>
            </button>
          </div>
          {lastSection && (
            <div className="mt-6 pt-5 border-t border-line flex items-center gap-2 text-sm text-muted">
              <BookOpen className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              <span className="shrink-0">Continuar leyendo:</span>
              <button
                type="button"
                onClick={() => onOpenSection(lastSection.id)}
                className="font-semibold text-ink hover:text-accent underline decoration-line underline-offset-4 hover:decoration-accent truncate cursor-pointer transition-colors"
              >
                {lastSection.titulo}
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 relative rounded-xl overflow-hidden bg-subtle border border-line min-h-[260px] lg:min-h-[360px]">
          <img
            src="/src/assets/images/hero_music_conservatory_1797691500175.jpg"
            alt="Teclado de piano de cola y partitura anotada bajo luz natural"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center lg:h-full"
          />
        </div>
      </section>

      {/* Quiet 4-column unboxed summary strip */}
      <section
        aria-label="Resumen de la biblioteca"
        className="py-7 border-y border-line grid grid-cols-2 md:grid-cols-4 gap-6"
      >
        <div>
          <p className="font-mono text-2xl font-medium text-ink tabular-nums">{totalSections}</p>
          <p className="mt-1 text-sm text-muted">Secciones completas ({practiceCount} prácticas)</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-medium text-ink tabular-nums">{GLOSSARY_LIST.length}</p>
          <p className="mt-1 text-sm text-muted">Conceptos cruzados en el glosario</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-medium text-ink tabular-nums">{BIBLIOGRAPHY.length}</p>
          <p className="mt-1 text-sm text-muted">Fuentes en la bibliografía</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-medium text-accent tabular-nums">
            {completedCount} / {totalSections}
          </p>
          <p className="mt-1 text-sm text-muted">Progreso guardado localmente</p>
        </div>
      </section>

      {/* 6 Guided Study Routes */}
      <section className="pt-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-ink">
              Rutas de estudio guiadas
            </h2>
            <p className="mt-1.5 text-sm md:text-[15px] text-muted">
              Seis recorridos progresivos en orden de dificultad para avanzar sin perderse en el índice plano.
            </p>
          </div>
          <p className="text-xs text-muted tabular-nums whitespace-nowrap shrink-0">
            6 rutas · 36 lecciones clave
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {RUTAS_ESTUDIO.map((ruta, idx) => {
            const doneSteps = ruta.pasos.filter((id) => completedIds.has(id)).length;
            const pct = Math.round((doneSteps / ruta.pasos.length) * 100);
            const nextStepId = ruta.pasos.find((id) => !completedIds.has(id)) ?? ruta.pasos[0];

            return (
              <article
                key={ruta.id}
                className="bg-surface border border-line rounded-xl p-6 flex flex-col justify-between transition-colors hover:border-ink/25"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted mb-3">
                    <span className="font-mono tabular-nums">0{idx + 1}. Ruta guiada</span>
                    <span className="tabular-nums">
                      {doneSteps} / {ruta.pasos.length} pasos
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-ink leading-snug">
                    {ruta.titulo}
                  </h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">
                    {ruta.descripcion}
                  </p>

                  {/* Progress bar */}
                  <div
                    className="mt-4 h-1.5 w-full bg-subtle rounded-full overflow-hidden"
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

                  {/* Ordered steps list */}
                  <ol className="mt-5 divide-y divide-line">
                    {ruta.pasos.map((stepId, sIdx) => {
                      const sec = SECTION_BY_ID[stepId];
                      if (!sec) return null;
                      const isDone = completedIds.has(stepId);
                      return (
                        <li key={stepId}>
                          <button
                            type="button"
                            onClick={() => onOpenSection(stepId, ruta)}
                            className="w-full py-2.5 flex items-start gap-2.5 text-left group cursor-pointer"
                          >
                            <span className="mt-0.5 font-mono text-xs tabular-nums shrink-0 text-muted group-hover:text-accent">
                              {isDone ? (
                                <Check className="w-3.5 h-3.5 text-accent" aria-label="Estudiada" />
                              ) : (
                                `${sIdx + 1}.`
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={`block text-sm truncate group-hover:text-accent transition-colors ${
                                  isDone ? "text-muted" : "text-ink font-medium"
                                }`}
                              >
                                {sec.titulo}
                              </span>
                              <span className="block text-xs text-muted mt-0.5">
                                {NIVEL_LABELS[sec.nivel]} · {sec.modo === "practica" ? "Práctica" : "Lectura"}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenSection(nextStepId, ruta)}
                  className="mt-5 inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{doneSteps === ruta.pasos.length ? "Repasar ruta" : "Iniciar o continuar ruta"}</span>
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* 6 Pillars Index */}
      <section className="pt-16">
        <div className="mb-8">
          <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-ink">
            Los seis pilares del currículo
          </h2>
          <p className="mt-1.5 text-sm md:text-[15px] text-muted">
            Elegí un área de trabajo para ver todas sus secciones ordenadas de básico a avanzado.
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
                className="w-full py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left group hover:bg-surface/80 px-3 -mx-3 rounded-lg transition-colors cursor-pointer"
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
                    {done} vistas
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
