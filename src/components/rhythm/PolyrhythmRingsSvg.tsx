import { useMemo } from "react";

export interface RingLayerConfig {
  id: string;
  label: string;
  color: string; // hex or css color
  steps: boolean[];
  activeIndex: number; // -1 when stopped
  pulseAccentFirst?: boolean;
}

interface PolyrhythmRingsSvgProps {
  layers: RingLayerConfig[];
  phase: number; // 0..1 continuous cycle angle
  playing: boolean;
  centerTitle?: string;
  centerSubtitle?: string;
}

function polar(cx: number, cy: number, r: number, phase: number) {
  const angle = phase * Math.PI * 2 - Math.PI / 2;
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle)
  };
}

export function PolyrhythmRingsSvg({
  layers,
  phase,
  playing,
  centerTitle,
  centerSubtitle
}: PolyrhythmRingsSvgProps) {
  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 136;
  const minR = 56;

  const radii = useMemo(() => {
    if (layers.length <= 1) return [outerR - 12];
    const step = (outerR - minR) / (layers.length - 1);
    return layers.map((_, i) => outerR - i * step);
  }, [layers]);

  // Identify angular coincidences between outer & inner active steps
  const coincidenceAngles = useMemo(() => {
    if (layers.length < 2) return [] as number[];
    const a = layers[0];
    const b = layers[1];
    const nA = Math.max(1, a.steps.length);
    const nB = Math.max(1, b.steps.length);
    const angles: number[] = [];
    for (let i = 0; i < nA; i++) {
      if (!a.steps[i]) continue;
      const pA = i / nA;
      for (let j = 0; j < nB; j++) {
        if (!b.steps[j]) continue;
        const pB = j / nB;
        if (Math.abs(pA - pB) < 0.002) {
          angles.push(pA);
        }
      }
    }
    return angles;
  }, [layers]);

  const needleEnd = polar(cx, cy, outerR + 14, phase);

  return (
    <div className="flex flex-col items-center gap-3">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[340px] h-auto select-none"
        role="img"
        aria-label="Visualización circular de anillos polirrítmicos"
      >
        {/* Subtle radial guides */}
        {[0, 0.25, 0.5, 0.75].map((p) => {
          const pt = polar(cx, cy, outerR + 6, p);
          return (
            <line
              key={p}
              x1={cx}
              y1={cy}
              x2={pt.x}
              y2={pt.y}
              stroke="currentColor"
              strokeOpacity={0.08}
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          );
        })}

        {/* Coincidence spokes */}
        {coincidenceAngles.map((p, idx) => {
          const innerPt = polar(cx, cy, radii[radii.length - 1], p);
          const outerPt = polar(cx, cy, radii[0], p);
          return (
            <line
              key={`coinc-${idx}`}
              x1={innerPt.x}
              y1={innerPt.y}
              x2={outerPt.x}
              y2={outerPt.y}
              stroke="currentColor"
              strokeOpacity={0.22}
              strokeWidth={2}
            />
          );
        })}

        {/* Concentric rings and rhythmic nodes */}
        {layers.map((layer, lIdx) => {
          const r = radii[lIdx];
          const n = Math.max(1, layer.steps.length);
          const polyPoints = layer.steps
            .map((on, i) => (on ? polar(cx, cy, r, i / n) : null))
            .filter((pt): pt is { x: number; y: number } => pt !== null);

          return (
            <g key={layer.id}>
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={layer.color}
                strokeOpacity={0.28}
                strokeWidth={2}
              />

              {/* Geometric polygon linking active hits */}
              {polyPoints.length >= 2 && (
                <polygon
                  points={polyPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ")}
                  fill={layer.color}
                  fillOpacity={0.06}
                  stroke={layer.color}
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                />
              )}

              {/* Step nodes */}
              {layer.steps.map((on, i) => {
                const pt = polar(cx, cy, r, i / n);
                const isActive = playing && layer.activeIndex === i;
                const isDownbeat = i === 0 && layer.pulseAccentFirst !== false;
                const nodeR = isActive
                  ? on
                    ? 10.5
                    : 6.5
                  : on
                  ? isDownbeat
                    ? 8
                    : 6.2
                  : 3;

                return (
                  <g key={`${layer.id}-${i}`}>
                    {isActive && on && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={16}
                        fill={layer.color}
                        fillOpacity={0.25}
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={nodeR}
                      fill={on ? layer.color : "var(--color-canvas, #f8fafc)"}
                      stroke={on ? (isActive ? "#0f172a" : layer.color) : "currentColor"}
                      strokeOpacity={on ? 1 : 0.25}
                      strokeWidth={isActive ? 2.2 : 1.2}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Continuous angular sweep needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleEnd.x}
          y2={needleEnd.y}
          stroke={playing ? "#e11d48" : "currentColor"}
          strokeOpacity={playing ? 0.9 : 0.25}
          strokeWidth={playing ? 2.5 : 1.4}
          strokeLinecap="round"
        />
        <circle
          cx={needleEnd.x}
          cy={needleEnd.y}
          r={playing ? 4.5 : 2.5}
          fill={playing ? "#e11d48" : "currentColor"}
          fillOpacity={playing ? 1 : 0.3}
        />

        {/* Center badge */}
        <circle
          cx={cx}
          cy={cy}
          r={34}
          fill="var(--color-surface, #ffffff)"
          stroke="currentColor"
          strokeOpacity={0.14}
          strokeWidth={1.5}
        />
        {centerTitle && (
          <text
            x={cx}
            y={centerSubtitle ? cy - 2 : cy + 4}
            textAnchor="middle"
            fontSize={12}
            fontWeight={700}
            fill="currentColor"
            className="font-mono"
          >
            {centerTitle}
          </text>
        )}
        {centerSubtitle && (
          <text
            x={cx}
            y={cy + 13}
            textAnchor="middle"
            fontSize={9}
            fill="currentColor"
            opacity={0.6}
          >
            {centerSubtitle}
          </text>
        )}
      </svg>

      {/* Compact legend */}
      <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium text-muted">
        {layers.map((layer) => (
          <span key={layer.id} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: layer.color }}
            />
            <span>
              {layer.label} ({layer.steps.length})
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
