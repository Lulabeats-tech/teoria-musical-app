interface ViewLoadingFallbackProps {
  label?: string;
  compact?: boolean;
}

export function ViewLoadingFallback({
  label = "Cargando módulo...",
  compact = false,
}: ViewLoadingFallbackProps) {
  if (compact) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-center gap-2.5 py-10 px-4 text-xs text-muted bg-surface/60 border border-line rounded-xl"
      >
        <span
          className="w-3.5 h-3.5 rounded-full border-2 border-accent/30 border-t-accent animate-spin shrink-0"
          aria-hidden="true"
        />
        <span>{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="max-w-[1240px] mx-auto px-5 md:px-8 py-12"
    >
      <div className="bg-surface border border-line rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center">
        <span
          className="w-6 h-6 rounded-full border-2 border-accent/30 border-t-accent animate-spin"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-xs text-muted">
          Preparando contenidos y recursos musicales bajo demanda.
        </p>
      </div>
    </div>
  );
}
