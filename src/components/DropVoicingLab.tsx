import { useEffect, useMemo, useState } from "react";
import { Layers, Volume2 } from "lucide-react";
import { NOTE_NAMES, playChord } from "../lib/audio";
import { useInstrument } from "../context/InstrumentContext";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";
import {
  type DropType,
  type GuitarVoicingShape,
  SEVENTH_QUALITIES,
  buildAllDropInversions
} from "../lib/dropVoicingEngine";

const DROP_MODES: Array<{ id: DropType; label: string; desc: string }> = [
  { id: "closed", label: "Posición Cerrada", desc: "4 voces dentro de una octava" },
  { id: "drop2", label: "Drop 2", desc: "Baja 1 octava la 2ª voz desde arriba" },
  { id: "drop3", label: "Drop 3", desc: "Baja 1 octava la 3ª voz desde arriba" },
  { id: "drop24", label: "Drop 2&4", desc: "Baja 1 octava la 2ª y 4ª desde arriba" }
];

function MiniGuitarDiagram({ shape }: { shape: GuitarVoicingShape }) {
  const startFret = shape.minFret <= 1 ? 1 : shape.minFret;
  const fretsToShow = Math.max(4, shape.span + 1);
  const w = 128;
  const h = 92;
  const padL = 22;
  const padT = 16;
  const colW = (w - padL - 10) / 5;
  const rowH = (h - padT - 12) / fretsToShow;

  const byString = new Map(shape.frets.map((f) => [f.stringIdx, f]));

  return (
    <div className="rounded-lg border border-line bg-surface p-1.5 text-center">
      <div className="text-[10px] font-mono text-muted mb-0.5">
        Cuerdas {shape.stringSet} · tr. {shape.minFret}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[136px] mx-auto">
        {startFret > 1 && (
          <text x={3} y={padT + rowH * 0.7} fontSize={9} fill="currentColor" className="text-muted">
            {startFret}
          </text>
        )}
        {/* Frets */}
        {Array.from({ length: fretsToShow + 1 }, (_, r) => (
          <line
            key={r}
            x1={padL}
            y1={padT + r * rowH}
            x2={padL + 5 * colW}
            y2={padT + r * rowH}
            stroke="currentColor"
            strokeOpacity={r === 0 && startFret === 1 ? 0.85 : 0.25}
            strokeWidth={r === 0 && startFret === 1 ? 2.6 : 1}
          />
        ))}
        {/* Strings */}
        {Array.from({ length: 6 }, (_, s) => {
          const x = padL + s * colW;
          const note = byString.get(s);
          return (
            <g key={s}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + fretsToShow * rowH}
                stroke="currentColor"
                strokeOpacity={note ? 0.65 : 0.2}
                strokeWidth={note ? 1.3 : 1}
              />
              {!note && (
                <text x={x} y={padT - 5} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.45}>
                  ×
                </text>
              )}
              {note && note.fret === 0 && (
                <circle cx={x} cy={padT - 6} r={3.2} fill="none" stroke="currentColor" strokeWidth={1.2} />
              )}
              {note && note.fret > 0 && (
                <g>
                  <circle
                    cx={x}
                    cy={padT + (note.fret - startFret + 0.5) * rowH}
                    r={5.2}
                    fill={note.degree === "1" ? "#6366f1" : note.degree.includes("3") ? "#10b981" : "#0ea5e9"}
                  />
                  <text
                    x={x}
                    y={padT + (note.fret - startFret + 0.5) * rowH + 2.6}
                    textAnchor="middle"
                    fontSize={6.5}
                    fontWeight="bold"
                    fill="#ffffff"
                  >
                    {note.degree}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DropVoicingLab() {
  const { activeKeyPc, setActiveKeyPc } = useInstrument();
  const [rootPc, setRootPcState] = useState<number>(activeKeyPc);
  const [qualityId, setQualityId] = useState<string>("maj7");
  const [dropType, setDropType] = useState<DropType>("drop2");

  useEffect(() => {
    setRootPcState(activeKeyPc);
  }, [activeKeyPc]);

  const setRootPc = (nextPc: number) => {
    setRootPcState(nextPc);
    setActiveKeyPc(nextPc);
  };

  const quality = useMemo(
    () => SEVENTH_QUALITIES.find((q) => q.id === qualityId) ?? SEVENTH_QUALITIES[0],
    [qualityId]
  );

  const inversions = useMemo(
    () => buildAllDropInversions(rootPc, quality, dropType),
    [rootPc, quality, dropType]
  );

  const scoreEvents = useMemo(
    () =>
      inversions.map((inv) => ({
        midis: inv.midis,
        duration: "h" as const,
        label: inv.inversionLabel.split(" ")[0],
      })),
    [inversions]
  );

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Layers className="h-4 w-4 text-accent" />
            Motor Matemático de Voicings Drop (Closed → Drop 2 / 3 / 2&4)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Genera las 4 inversiones desde posición cerrada y calcula automáticamente las disposiciones abiertas para piano y los sets de cuerdas tocables en guitarra.
          </p>
        </div>
      </div>

      {/* Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={rootPc}
            onChange={(e) => setRootPc(Number(e.target.value))}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 font-mono text-xs font-semibold text-ink"
          >
            {NOTE_NAMES.map((n, i) => (
              <option key={n} value={i}>{n}</option>
            ))}
          </select>

          <select
            value={qualityId}
            onChange={(e) => setQualityId(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink"
          >
            {SEVENTH_QUALITIES.map((q) => (
              <option key={q.id} value={q.id}>
                {NOTE_NAMES[rootPc]}{q.suffix} — {q.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DROP_MODES.map((dm) => (
            <button
              key={dm.id}
              type="button"
              onClick={() => setDropType(dm.id)}
              title={dm.desc}
              className={`rounded-lg border px-2.5 py-1.5 font-medium cursor-pointer transition ${
                dropType === dm.id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-canvas text-ink hover:bg-subtle"
              }`}
            >
              {dm.label}
            </button>
          ))}
        </div>
      </div>

      <AdaptiveInstrumentScore
        events={scoreEvents}
        concertRootPc={rootPc}
        allowVisualToggle={false}
        title={`${NOTE_NAMES[rootPc]}${quality.suffix} · ${dropType.toUpperCase()} en 4 inversiones`}
        subtitle="Partitura adaptada al instrumento global · Clic para escuchar"
        onNoteClick={(_, midis) => playChord(midis, 1.35, 0.015)}
      />

      {/* 4 Inversion Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {inversions.map((inv) => (
          <div key={inv.inversion} className="rounded-xl border border-line bg-canvas p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-ink">
                  {NOTE_NAMES[rootPc]}{quality.suffix} · {inv.inversionLabel}
                </div>
                <div className="text-[11px] font-mono text-muted mt-0.5">
                  Orden de voces: <strong className="text-accent">{inv.degreeOrder.join(" – ")}</strong>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => playChord(inv.midis, 1.4, 0.015)}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-medium text-white hover:opacity-90 cursor-pointer"
                  title="Escuchar bloque"
                >
                  <Volume2 className="h-3 w-3" />
                  Oír
                </button>
                <button
                  type="button"
                  onClick={() => playChord(inv.midis, 1.1, 0.14)}
                  className="rounded-lg border border-line bg-surface px-2 py-1 text-[11px] text-ink hover:bg-subtle cursor-pointer"
                  title="Escuchar arpegiado de grave a agudo"
                >
                  Arp
                </button>
              </div>
            </div>

            {/* Piano Notes */}
            <div className="flex flex-wrap gap-1.5">
              {inv.noteNames.map((n, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 font-mono text-xs font-semibold text-ink"
                >
                  {n}
                  <span className="text-[10px] font-normal text-accent">({inv.degreeOrder[i]})</span>
                </span>
              ))}
            </div>

            {/* Guitar Shapes */}
            {inv.guitarShapes.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {inv.guitarShapes.map((shape, si) => (
                  <MiniGuitarDiagram key={si} shape={shape} />
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-muted italic">
                Este voicing en posición cerrada es ideal para piano; selecciona Drop 2, Drop 3 o Drop 2&4 para ver digitaciones en guitarra.
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
