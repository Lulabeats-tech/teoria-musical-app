import { useEffect, useMemo, useState } from "react";
import { Layers, Volume2 } from "lucide-react";
import { NOTE_NAMES, playChord, playGuitarNote } from "../lib/audio";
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

const LS_KEY = "cm_drop_voicing_prefs_v1";

function readStoredPrefs(): { qualityId: string; dropType: DropType; showFingers: boolean } {
  if (typeof window === "undefined") {
    return { qualityId: "maj7", dropType: "drop2", showFingers: false };
  }
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return { qualityId: "maj7", dropType: "drop2", showFingers: false };
    const parsed = JSON.parse(raw) as Partial<{ qualityId: string; dropType: DropType; showFingers: boolean }>;
    const validQuality = SEVENTH_QUALITIES.some((q) => q.id === parsed.qualityId)
      ? (parsed.qualityId as string)
      : "maj7";
    const validDrop: DropType =
      parsed.dropType === "closed" ||
      parsed.dropType === "drop2" ||
      parsed.dropType === "drop3" ||
      parsed.dropType === "drop24"
        ? parsed.dropType
        : "drop2";
    return { qualityId: validQuality, dropType: validDrop, showFingers: Boolean(parsed.showFingers) };
  } catch {
    return { qualityId: "maj7", dropType: "drop2", showFingers: false };
  }
}

/**
 * Vector SVGuitar-grade chord diagram with crisp base fret label, nut vs fretlines,
 * O/X markers, scaled string thickness, and centered degree/finger badges.
 */
function MiniGuitarDiagram({
  shape,
  showFingers
}: {
  shape: GuitarVoicingShape;
  showFingers: boolean;
}) {
  const startFret = shape.minFret <= 1 ? 1 : shape.minFret;
  const fretsToShow = Math.max(4, shape.span + 1);
  const w = 166;
  const h = 128;
  const padL = 34;
  const padR = 14;
  const padT = 22;
  const padB = 12;
  const colW = (w - padL - padR) / 5;
  const rowH = (h - padT - padB) / fretsToShow;

  const byString = new Map(shape.frets.map((f) => [f.stringIdx, f]));
  const frettedSorted = [...shape.frets]
    .filter((f) => f.fret > 0)
    .sort((a, b) => a.fret - b.fret || a.stringIdx - b.stringIdx);

  const fingerByString = new Map<number, number>();
  frettedSorted.forEach((f) => {
    const offset = f.fret - startFret;
    const estFinger = Math.max(1, Math.min(4, offset + 1));
    fingerByString.set(f.stringIdx, estFinger);
  });

  const playShape = () => {
    const sorted = [...shape.frets].sort((a, b) => a.stringIdx - b.stringIdx);
    const baseOpen = [40, 45, 50, 55, 59, 64];
    sorted.forEach((f, idx) => {
      const midi = (baseOpen[f.stringIdx] ?? 40) + f.fret;
      playGuitarNote(midi, 1.1, idx * 0.035, 0.16);
    });
  };

  return (
    <button
      type="button"
      onClick={playShape}
      className="group rounded-xl border border-line bg-surface p-2 text-center hover:border-accent/60 hover:shadow-xs transition cursor-pointer"
      title={`Tocar acorde en cuerdas ${shape.stringSet}`}
    >
      <div className="flex items-center justify-between text-[10px] font-mono text-muted px-1 mb-1">
        <span>Cdas. {shape.stringSet}</span>
        <span className="text-accent font-semibold">tr. {shape.minFret}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[164px] mx-auto overflow-visible">
        {/* Base fret badge on left when above nut */}
        {startFret > 1 && (
          <g>
            <rect
              x={3}
              y={padT + rowH * 0.15}
              width={24}
              height={Math.max(16, rowH * 0.7)}
              rx={4}
              fill="currentColor"
              fillOpacity={0.08}
            />
            <text
              x={15}
              y={padT + rowH * 0.5 + 3.5}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              fill="currentColor"
            >
              {startFret}fr
            </text>
          </g>
        )}

        {/* Fretlines / Nut */}
        {Array.from({ length: fretsToShow + 1 }, (_, r) => {
          const isNut = r === 0 && startFret === 1;
          return (
            <line
              key={r}
              x1={padL}
              y1={padT + r * rowH}
              x2={padL + 5 * colW}
              y2={padT + r * rowH}
              stroke="currentColor"
              strokeOpacity={isNut ? 0.92 : 0.24}
              strokeWidth={isNut ? 4 : 1.15}
              strokeLinecap="round"
            />
          );
        })}

        {/* Strings with realistic thickness scaling (low E thick -> high E thin) */}
        {Array.from({ length: 6 }, (_, s) => {
          const x = padL + s * colW;
          const note = byString.get(s);
          const thickness = 2.0 - s * 0.22;
          return (
            <g key={s}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + fretsToShow * rowH}
                stroke="currentColor"
                strokeOpacity={note ? 0.78 : 0.22}
                strokeWidth={thickness}
              />
              {/* Muted X */}
              {!note && (
                <text
                  x={x}
                  y={padT - 7}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={700}
                  fill="currentColor"
                  opacity={0.45}
                >
                  ×
                </text>
              )}
              {/* Open O */}
              {note && note.fret === 0 && (
                <circle
                  cx={x}
                  cy={padT - 10}
                  r={4.2}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.85}
                  strokeWidth={1.6}
                />
              )}
              {/* Fretted dot */}
              {note && note.fret > 0 && (
                <g>
                  <circle
                    cx={x}
                    cy={padT + (note.fret - startFret + 0.5) * rowH}
                    r={7.8}
                    fill={
                      note.degree === "1"
                        ? "#e11d48"
                        : note.degree.includes("3")
                        ? "#059669"
                        : note.degree.includes("7")
                        ? "#0284c7"
                        : "#4f46e5"
                    }
                    stroke="#ffffff"
                    strokeWidth={1.2}
                  />
                  <text
                    x={x}
                    y={padT + (note.fret - startFret + 0.5) * rowH + 3.2}
                    textAnchor="middle"
                    fontSize={8.5}
                    fontWeight={800}
                    fill="#ffffff"
                  >
                    {showFingers ? fingerByString.get(s) ?? 1 : note.degree}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </button>
  );
}

export function DropVoicingLab() {
  const { activeKeyPc, setActiveKeyPc } = useInstrument();
  const initialPrefs = useMemo(() => readStoredPrefs(), []);
  const [rootPc, setRootPcState] = useState<number>(activeKeyPc);
  const [qualityId, setQualityId] = useState<string>(initialPrefs.qualityId);
  const [dropType, setDropType] = useState<DropType>(initialPrefs.dropType);
  const [showFingers, setShowFingers] = useState<boolean>(initialPrefs.showFingers);

  useEffect(() => {
    setRootPcState(activeKeyPc);
  }, [activeKeyPc]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LS_KEY,
        JSON.stringify({ qualityId, dropType, showFingers })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [qualityId, dropType, showFingers]);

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
            Genera las 4 inversiones desde posición cerrada con diagramas vectoriales precisos. Pulsa cualquier diagrama para escuchar su timbre de guitarra.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowFingers((v) => !v)}
          className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
            showFingers
              ? "border-accent bg-accent/10 text-accent"
              : "border-line bg-canvas text-ink hover:bg-subtle"
          }`}
        >
          Diagramas: {showFingers ? "Dedos (1–4)" : "Grados (1-3-5-7)"}
        </button>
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {inv.guitarShapes.map((shape, si) => (
                  <MiniGuitarDiagram key={si} shape={shape} showFingers={showFingers} />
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
