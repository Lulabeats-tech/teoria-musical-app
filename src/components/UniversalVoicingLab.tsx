import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Layers, Volume2 } from "lucide-react";
import { NOTE_NAMES, playChord, playPianoNote } from "../lib/audio";
import { Piano88 } from "./Piano88";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";
import { useInstrument } from "../context/InstrumentContext";
import { usePractice } from "../context/PracticeContext";
import {
  CHORD_TEMPLATES,
  type ChordSize,
  type UniversalDropType,
  generateUniversalInversions,
  getAllowedDropsForSize
} from "../lib/voicingEngine";
import { type GuitarVoicingShape, solveGuitarShapesForVoicing } from "../lib/guitarVoicingSolver";
import { splitVoicingForPiano } from "../lib/pianoVoicingSplitter";
import {
  BASS_TUNINGS,
  type BassChordShape,
  type BassConfigId,
  solveBassChordShapes
} from "../lib/bassChordAdapter";

type InstrumentTab = "piano" | "guitar" | "bass";

function degreeColor(deg: string): string {
  if (deg === "1") return "#6366f1";
  if (deg.includes("3") || deg.includes("10")) return "#10b981";
  if (deg.includes("7")) return "#f59e0b";
  return "#0ea5e9";
}

function GuitarNeckSvg({ shape }: { shape: GuitarVoicingShape }) {
  const startFret = shape.minFret <= 1 ? 1 : shape.minFret;
  const fretsToShow = Math.max(4, shape.span + 1);
  const w = 132;
  const h = 94;
  const padL = 22;
  const padT = 16;
  const colW = (w - padL - 10) / 5;
  const rowH = (h - padT - 12) / fretsToShow;
  const byString = new Map(shape.frets.map((f) => [f.stringIdx, f]));

  return (
    <div className="rounded-lg border border-line bg-surface p-2 text-center">
      <div className="text-[10px] font-mono text-muted mb-0.5">
        Set {shape.stringSetLabel} · tr. {shape.minFret} (ap. {shape.span})
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[140px] mx-auto">
        {startFret > 1 && (
          <text x={3} y={padT + rowH * 0.7} fontSize={9} fill="currentColor" opacity={0.7}>
            {startFret}
          </text>
        )}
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
                <text x={x} y={padT - 5} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.4}>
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
                    r={5.6}
                    fill={degreeColor(note.degree)}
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

function BassNeckSvg({ shape, config }: { shape: BassChordShape; config: BassConfigId }) {
  const tuning = BASS_TUNINGS[config];
  const n = tuning.names.length;
  const startFret = shape.minFret <= 1 ? 1 : shape.minFret;
  const fretsToShow = Math.max(4, shape.span + 1);
  const w = 138;
  const h = 104;
  const padL = 22;
  const padT = 18;
  const colW = (w - padL - 12) / Math.max(1, n - 1);
  const rowH = (h - padT - 18) / fretsToShow;
  const byString = new Map(shape.frets.map((f) => [f.stringIdx, f]));

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[150px] mx-auto">
      {startFret > 1 && (
        <text x={2} y={padT + rowH * 0.7} fontSize={9} fill="currentColor" opacity={0.7}>
          {startFret}
        </text>
      )}
      {Array.from({ length: fretsToShow + 1 }, (_, r) => (
        <line
          key={r}
          x1={padL}
          y1={padT + r * rowH}
          x2={padL + (n - 1) * colW}
          y2={padT + r * rowH}
          stroke="currentColor"
          strokeOpacity={0.25}
          strokeWidth={1}
        />
      ))}
      {tuning.names.map((sName, s) => {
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
              strokeOpacity={note ? 0.7 : 0.2}
              strokeWidth={1.1 + (n - s) * 0.18}
            />
            <text x={x} y={h - 4} textAnchor="middle" fontSize={8} fontFamily="monospace" fill="currentColor" opacity={0.65}>
              {sName}
            </text>
            {note && (
              <g>
                <circle
                  cx={x}
                  cy={padT + (note.fret - startFret + 0.5) * rowH}
                  r={5.8}
                  fill={degreeColor(note.degree)}
                />
                <text
                  x={x}
                  y={padT + (note.fret - startFret + 0.5) * rowH + 2.5}
                  textAnchor="middle"
                  fontSize={6.2}
                  fontWeight="bold"
                  fill="#ffffff"
                >
                  {note.degree.replace(" (10ª)", "")}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function mapProfileToVoicingTab(profile: string): InstrumentTab {
  if (profile === "guitar") return "guitar";
  if (profile === "bass") return "bass";
  return "piano";
}

export function UniversalVoicingLab() {
  const { activeKeyPc, setActiveKeyPc, instrumentProfile } = useInstrument();
  const { navigationTarget } = usePractice();
  const lastAppliedNonceRef = useRef<number | null>(null);

  const [size, setSize] = useState<ChordSize>(4);
  const [rootPc, setRootPcState] = useState<number>(activeKeyPc);
  const [templateId, setTemplateId] = useState<string>("maj7");
  const [dropType, setDropType] = useState<UniversalDropType>("drop2");
  const [instrument, setInstrument] = useState<InstrumentTab>(() =>
    mapProfileToVoicingTab(instrumentProfile)
  );
  const [selectedInv, setSelectedInv] = useState<number>(0);
  const [pianoOctave, setPianoOctave] = useState<number>(4);
  const [bassConfig, setBassConfig] = useState<BassConfigId>("bass4");
  const [bassMinFret, setBassMinFret] = useState<number>(7);

  useEffect(() => {
    setRootPcState(activeKeyPc);
  }, [activeKeyPc]);

  useEffect(() => {
    if (instrumentProfile === "piano" || instrumentProfile === "guitar" || instrumentProfile === "bass") {
      setInstrument(instrumentProfile);
    }
  }, [instrumentProfile]);

  useEffect(() => {
    if (!navigationTarget) return;
    const nonce = navigationTarget.nonce ?? 0;
    if (lastAppliedNonceRef.current === nonce) return;
    if (navigationTarget.toolId === "universal") {
      lastAppliedNonceRef.current = nonce;
      if (typeof navigationTarget.rootKey === "number") {
        setRootPcState(navigationTarget.rootKey);
      }
      if (navigationTarget.instrument === "guitar" || navigationTarget.instrument === "bass" || navigationTarget.instrument === "piano") {
        setInstrument(navigationTarget.instrument);
      }
      if (navigationTarget.dropType) {
        setDropType(navigationTarget.dropType as UniversalDropType);
      }
      if (navigationTarget.presetId) {
        const match = CHORD_TEMPLATES.find((t) => t.id === navigationTarget.presetId);
        if (match) {
          setSize(match.size);
          setTemplateId(match.id);
        }
      }
    }
  }, [navigationTarget]);

  const setRootPc = (nextPc: number) => {
    setRootPcState(nextPc);
    setActiveKeyPc(nextPc);
  };

  const templatesForSize = useMemo(
    () => CHORD_TEMPLATES.filter((t) => t.size === size),
    [size]
  );

  const activeTemplate = useMemo(
    () => templatesForSize.find((t) => t.id === templateId) ?? templatesForSize[0],
    [templatesForSize, templateId]
  );

  const allowedDrops = useMemo(() => getAllowedDropsForSize(size), [size]);

  const effectiveDrop: UniversalDropType = useMemo(() => {
    return allowedDrops.some((d) => d.id === dropType) ? dropType : allowedDrops[0].id;
  }, [allowedDrops, dropType]);

  const inversions = useMemo(
    () => generateUniversalInversions(rootPc, activeTemplate, effectiveDrop, pianoOctave),
    [rootPc, activeTemplate, effectiveDrop, pianoOctave]
  );

  const safeInvIdx = Math.min(selectedInv, inversions.length - 1);
  const activeInversion = inversions[safeInvIdx];
  const pianoSplit = useMemo(
    () => splitVoicingForPiano(activeInversion.midis),
    [activeInversion.midis]
  );

  const bassShapes = useMemo(
    () => solveBassChordShapes(rootPc, activeTemplate, bassConfig, bassMinFret),
    [rootPc, activeTemplate, bassConfig, bassMinFret]
  );

  const scoreEvents = useMemo(
    () =>
      inversions.map((inv) => ({
        midis: inv.midis,
        duration: "h" as const,
        label: `${inv.inversionLabel.split(" ")[0]} (${inv.degreeOrder.join("-")})`
      })),
    [inversions]
  );

  const handleSizeSwitch = (nextSize: ChordSize) => {
    setSize(nextSize);
    const firstTpl = CHORD_TEMPLATES.find((t) => t.size === nextSize);
    if (firstTpl) setTemplateId(firstTpl.id);
    setDropType(nextSize === 3 ? "spread" : "drop2");
    setSelectedInv(0);
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Layers className="h-4 w-4 text-accent" />
            Laboratorio Universal de Voicings (Tríadas · Tétradas · Drops)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Inversiones cerradas, abiertas (Spread) y sistema Drop completo adaptado a Piano (MI/MD + Low Interval Limits), Guitarra (sets de cuerdas) y Bajo (4, 5 y 6 cuerdas).
          </p>
        </div>

        {/* Instrument Selector */}
        <div className="inline-flex rounded-xl border border-line bg-subtle p-1 text-xs">
          {(
            [
              { id: "piano" as const, label: "Piano (MI/MD)" },
              { id: "guitar" as const, label: "Guitarra (Sets)" },
              { id: "bass" as const, label: "Bajo (4/5/6c)" }
            ]
          ).map((inst) => (
            <button
              key={inst.id}
              type="button"
              onClick={() => setInstrument(inst.id)}
              className={`rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                instrument === inst.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              {inst.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chord & Drop Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
            {([3, 4] as ChordSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => handleSizeSwitch(sz)}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  size === sz ? "bg-accent text-white" : "text-muted hover:text-ink"
                }`}
              >
                {sz === 3 ? "Tríadas (3)" : "Tétradas (4)"}
              </button>
            ))}
          </div>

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
            value={activeTemplate.id}
            onChange={(e) => setTemplateId(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink"
          >
            {templatesForSize.map((t) => (
              <option key={t.id} value={t.id}>
                {NOTE_NAMES[rootPc]}{t.suffix} — {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {allowedDrops.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDropType(d.id)}
              title={d.desc}
              className={`rounded-lg border px-2.5 py-1.5 font-medium cursor-pointer transition ${
                effectiveDrop === d.id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-canvas text-ink hover:bg-subtle"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Adaptive Notation / TAB for all inversions */}
      <AdaptiveInstrumentScore
        events={scoreEvents}
        concertRootPc={rootPc}
        activeIndex={safeInvIdx}
        instrumentOverride={instrument}
        allowVisualToggle={false}
        title={`Partitura de inversiones · ${NOTE_NAMES[rootPc]}${activeTemplate.suffix} (${effectiveDrop.toUpperCase()})`}
        subtitle="Haz clic en cualquier acorde del pentagrama para escucharlo y seleccionarlo"
        onNoteClick={(idx, midis) => {
          setSelectedInv(idx);
          playChord(midis, 1.35, 0.015);
        }}
      />

      {/* PIANO VIEW */}
      {instrument === "piano" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {inversions.map((inv) => (
                <button
                  key={inv.inversion}
                  type="button"
                  onClick={() => {
                    setSelectedInv(inv.inversion);
                    playChord(inv.midis, 1.35, 0.015);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition ${
                    safeInvIdx === inv.inversion
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-canvas text-ink hover:bg-subtle"
                  }`}
                >
                  {inv.inversionLabel} · [{inv.degreeOrder.join("-")}]
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted">Octava base:</span>
              {[2, 3, 4].map((oct) => (
                <button
                  key={oct}
                  type="button"
                  onClick={() => setPianoOctave(oct)}
                  className={`rounded border px-2 py-0.5 font-mono cursor-pointer ${
                    pianoOctave === oct ? "border-accent bg-accent text-white" : "border-line bg-canvas text-muted"
                  }`}
                >
                  C{oct}
                </button>
              ))}
            </div>
          </div>

          {/* Low Interval Limits warning or clean status */}
          {pianoSplit.warnings.length > 0 ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" />
                  Alerta de Low Interval Limits ({pianoSplit.warnings.length})
                </span>
                <button
                  type="button"
                  onClick={() => setPianoOctave((o) => Math.min(4, o + 1))}
                  className="rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:opacity-90 cursor-pointer"
                >
                  Subir +1 octava
                </button>
              </div>
              {pianoSplit.warnings.map((w, i) => (
                <div key={i} className="text-amber-800/90 dark:text-amber-200/90">{w.message}</div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Claridad acústica óptima (respeta Low Interval Limits).
            </div>
          )}

          {/* Split Summary + Play */}
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-line bg-canvas p-3">
              <div className="text-muted text-[11px]">Mano Izquierda (MI · {pianoSplit.lhSpan} st)</div>
              <div className="font-mono font-bold text-ink mt-1">
                {pianoSplit.leftHand.map((m) => `${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}`).join(" · ")}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3">
              <div className="text-muted text-[11px]">Mano Derecha (MD · {pianoSplit.rhSpan} st)</div>
              <div className="font-mono font-bold text-ink mt-1">
                {pianoSplit.rightHand.map((m) => `${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}`).join(" · ")}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => playChord(activeInversion.midis, 1.5, 0.015)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                Escuchar
              </button>
              <button
                type="button"
                onClick={() => playChord(activeInversion.midis, 1.2, 0.14)}
                className="rounded-lg border border-line bg-subtle px-3 py-2 font-medium text-ink hover:bg-canvas cursor-pointer"
              >
                Arpegiar
              </button>
            </div>
          </div>

          <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
            <Piano88
              hand="both"
              labelMode="note"
              lhMidis={pianoSplit.leftHand}
              rhMidis={pianoSplit.rightHand}
              onKeyClick={(midi) => playPianoNote(midi, 0.8)}
              autoScroll
              showMinimap
            />
          </div>
        </div>
      )}

      {/* GUITAR VIEW */}
      {instrument === "guitar" && (
        <div className="grid gap-4 md:grid-cols-2">
          {inversions.map((inv) => {
            const shapes = solveGuitarShapesForVoicing(inv, size);
            return (
              <div key={inv.inversion} className="rounded-xl border border-line bg-canvas p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-ink">
                      {NOTE_NAMES[rootPc]}{activeTemplate.suffix} · {inv.inversionLabel}
                    </div>
                    <div className="text-[11px] font-mono text-muted">
                      Orden: <strong className="text-accent">{inv.degreeOrder.join(" – ")}</strong> · ({inv.noteNames.join(" ")})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => playChord(inv.midis, 1.35, 0.02)}
                    className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                  >
                    <Volume2 className="h-3 w-3" />
                    Oír
                  </button>
                </div>

                {shapes.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {shapes.map((sh, idx) => (
                      <GuitarNeckSvg key={idx} shape={sh} />
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted italic">
                    Ninguna postura en los sets recomendados cumple apertura ≤ 4–5 trastes para esta inversión exacta. Prueba otro Drop.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* BASS VIEW */}
      {instrument === "bass" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(["bass4", "bass5", "bass6"] as BassConfigId[]).map((cfg) => (
                <button
                  key={cfg}
                  type="button"
                  onClick={() => setBassConfig(cfg)}
                  className={`rounded-lg border px-2.5 py-1.5 font-medium cursor-pointer ${
                    bassConfig === cfg ? "border-accent bg-accent text-white" : "border-line bg-canvas text-ink hover:bg-subtle"
                  }`}
                >
                  {BASS_TUNINGS[cfg].label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-muted">
              <span>Traste mínimo (evitar barro): <strong className="font-mono text-ink">{bassMinFret}</strong></span>
              <input
                type="range"
                min={0}
                max={12}
                value={bassMinFret}
                onChange={(e) => setBassMinFret(Number(e.target.value))}
                className="w-24 accent-emerald-500 cursor-pointer"
              />
            </label>
          </div>

          {bassShapes.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {bassShapes.map((shape) => (
                <div key={shape.id} className="rounded-xl border border-line bg-canvas p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-ink">{shape.label}</div>
                      <div className="text-[10px] font-mono text-muted">
                        Trastes {shape.minFret}–{shape.maxFret} ·{" "}
                        <span className={shape.clarityStatus === "optima" ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}>
                          {shape.clarityStatus === "optima" ? "Claridad óptima" : "Registro grave"}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => playChord(shape.frets.map((f) => f.midi), 1.4, 0.025)}
                      className="rounded-md bg-accent px-2 py-1 text-[10px] font-semibold text-white cursor-pointer"
                    >
                      Oír
                    </button>
                  </div>
                  <BassNeckSvg shape={shape} config={bassConfig} />
                  <div className="text-[10px] font-mono text-center text-muted">
                    {shape.frets.map((f) => `${f.stringName}:${f.fret}(${f.noteName})`).join("  ")}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted italic">
              No se encontraron posturas desde el traste {bassMinFret} con apertura ≤ 4 trastes. Baja ligeramente el traste mínimo o elige bajo de 5/6 cuerdas.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
