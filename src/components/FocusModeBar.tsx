import { ArrowLeft, BookOpen, CheckCircle2, Music2 } from "lucide-react";

export type FocusStep = 1 | 2 | 3;

interface FocusModeBarProps {
  activeStep: FocusStep;
  contextTitle?: string;
  backLabel?: string;
  onBackToMap: () => void;
  onGoStep1Theory?: () => void;
  onGoStep2Practice?: () => void;
  onGoStep3Record?: () => void;
  step3Label?: string;
  step3Done?: boolean;
}

export function FocusModeBar({
  activeStep,
  contextTitle,
  backLabel = "Volver al Mapa",
  onBackToMap,
  onGoStep1Theory,
  onGoStep2Practice,
  onGoStep3Record,
  step3Label = "Marcar avance",
  step3Done = false,
}: FocusModeBarProps) {
  const stepClass = (step: FocusStep, clickable: boolean) => {
    const isActive = activeStep === step;
    const base =
      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0";
    if (isActive) {
      return `${base} bg-accent text-white`;
    }
    if (clickable) {
      return `${base} text-ink bg-subtle hover:bg-line cursor-pointer`;
    }
    return `${base} text-muted bg-canvas cursor-default`;
  };

  return (
    <div
      role="navigation"
      aria-label="Guía de estudio en 3 pasos"
      className="sticky top-12 z-30 bg-surface border-b border-line print:hidden"
    >
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-canvas border border-line hover:border-accent/60 hover:text-accent rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[320px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{backLabel}</span>
          </button>

          {contextTitle && (
            <span className="hidden xl:inline text-xs text-muted truncate max-w-[260px]">
              {contextTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5 sm:pb-0">
          <button
            type="button"
            onClick={onGoStep1Theory}
            disabled={!onGoStep1Theory}
            className={stepClass(1, Boolean(onGoStep1Theory))}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Paso 1: Entender</span>
          </button>

          <span className="text-muted/60 text-xs select-none" aria-hidden="true">
            ↔
          </span>

          <button
            type="button"
            onClick={onGoStep2Practice}
            disabled={!onGoStep2Practice}
            className={stepClass(2, Boolean(onGoStep2Practice))}
          >
            <Music2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Paso 2: Practicar</span>
          </button>

          <span className="text-muted/60 text-xs select-none" aria-hidden="true">
            ↔
          </span>

          <button
            type="button"
            onClick={onGoStep3Record}
            disabled={!onGoStep3Record}
            className={
              step3Done
                ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 bg-emerald-600 text-white cursor-pointer"
                : stepClass(3, Boolean(onGoStep3Record))
            }
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{step3Done ? "Avance registrado" : `Paso 3: ${step3Label}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
