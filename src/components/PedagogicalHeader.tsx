interface PedagogicalHeaderProps {
  title: string;
  goal: string;
  steps: string[];
}

export function PedagogicalHeader({ title, goal, steps }: PedagogicalHeaderProps) {
  return (
    <div className="bg-subtle/75 border border-line rounded-xl px-4 py-3.5 mb-5">
      <div className="flex flex-col lg:flex-row lg:items-baseline lg:justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="font-display text-base font-semibold text-ink">
            {title}
          </h3>
          <p className="text-xs text-muted leading-relaxed">
            {goal}
          </p>
        </div>
      </div>
      {steps.length > 0 && (
        <ol className="mt-2.5 pt-2.5 border-t border-line/80 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-ink/85">
          {steps.slice(0, 3).map((step, i) => (
            <li key={i} className="leading-snug">
              <span className="font-mono text-[11px] font-semibold text-accent mr-1.5">
                {i + 1}.
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
