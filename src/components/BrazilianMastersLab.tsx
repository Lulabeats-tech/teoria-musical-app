import { useEffect, useMemo, useRef, useState } from "react";
import { Disc3, Guitar, Play, Sparkles, Square, Volume2 } from "lucide-react";
import {
  generateBaixariaLines,
  type BaixariaTechnique,
} from "../lib/brazilianCounterpointBass";
import {
  HERMETO_POLYCHORD_PRESETS,
  analyzeHermetoPolychord,
  type LowerStructureType,
  type UpperTriadType,
} from "../lib/hermetoPolychordLab";
import {
  BRAZILIAN_GROOVES,
  playBrazilianGrooveTick,
  type BrazilianGrooveId,
} from "../lib/brazilianGrooveEngine";
import {
  NOTE_NAMES,
  STOP_ALL_AUDIO_EVENT,
  playBassNote,
  playChord,
  playPianoNote,
} from "../lib/audio";

type MastersSubTab = "baixaria" | "hermeto" | "groove";

const BAIXARIA_TECHNIQUES: Array<{ id: BaixariaTechnique; label: string }> = [
  { id: "arpegio_choro", label: "Arpegio Choro (7 cuerdas)" },
  { id: "bordadura_cromatica", label: "Bordadura Cromática" },
  { id: "pedal_guinga", label: "Pedal al Aire (Guinga)" },
  { id: "escala_descendente", label: "Escala Descendente" },
];

const OPEN_PEDALS = [
  { midi: 40, label: "6ª al aire (E2)" },
  { midi: 45, label: "5ª al aire (A2)" },
  { midi: 50, label: "4ª al aire (D3)" },
  { midi: 55, label: "3ª al aire (G3)" },
];

const UPPER_TYPES: Array<{ id: UpperTriadType; label: string }> = [
  { id: "maj", label: "Mayor" },
  { id: "min", label: "Menor" },
  { id: "aug", label: "Aumentada" },
  { id: "quartal", label: "Cuartal" },
];

const LOWER_TYPES: Array<{ id: LowerStructureType; label: string }> = [
  { id: "maj7", label: "maj7" },
  { id: "7", label: "7" },
  { id: "m7", label: "m7" },
  { id: "m7b5", label: "m7b5" },
  { id: "maj", label: "Mayor" },
  { id: "min", label: "Menor" },
];

export function BrazilianMastersLab() {
  const [subTab, setSubTab] = useState<MastersSubTab>("baixaria");

  // Baixaria / Guinga state
  const [progInput, setProgInput] = useState(
    "Am7 | D7 | Gmaj7 | Cmaj7 | F#m7b5 | B7 | Em"
  );
  const [technique, setTechnique] = useState<BaixariaTechnique>("pedal_guinga");
  const [pedalMidi, setPedalMidi] = useState<number>(45);
  const [baixariaPlaying, setBaixariaPlaying] = useState(false);
  const [activeBaixariaBar, setActiveBaixariaBar] = useState<number | null>(null);

  // Hermeto Polychord state
  const [upperRoot, setUpperRoot] = useState<number>(2);
  const [upperType, setUpperType] = useState<UpperTriadType>("maj");
  const [lowerRoot, setLowerRoot] = useState<number>(0);
  const [lowerType, setLowerType] = useState<LowerStructureType>("maj7");

  // Gismonti Polymetric Groove state
  const [grooveId, setGrooveId] = useState<BrazilianGrooveId>("polymeter_6_8_3_4");
  const [grooveBpm, setGrooveBpm] = useState<number>(116);
  const [groovePlaying, setGroovePlaying] = useState(false);
  const [activeGrooveStep, setActiveGrooveStep] = useState<number | null>(null);

  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);

  const stopAll = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setBaixariaPlaying(false);
    setActiveBaixariaBar(null);
    setGroovePlaying(false);
    setActiveGrooveStep(null);
  };

  useEffect(() => {
    const onStop = () => stopAll();
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      stopAll();
    };
  }, []);

  const baixariaBars = useMemo(
    () => generateBaixariaLines(progInput, technique, pedalMidi),
    [progInput, technique, pedalMidi]
  );

  const polychord = useMemo(
    () => analyzeHermetoPolychord(upperRoot, upperType, lowerRoot, lowerType),
    [upperRoot, upperType, lowerRoot, lowerType]
  );

  const groove = useMemo(
    () =>
      BRAZILIAN_GROOVES.find((g) => g.id === grooveId) ?? BRAZILIAN_GROOVES[0],
    [grooveId]
  );

  const playBaixariaDemo = () => {
    if (baixariaPlaying) {
      stopAll();
      return;
    }
    stopAll();
    setBaixariaPlaying(true);

    let elapsed = 0;
    baixariaBars.forEach((bar) => {
      const tChord = window.setTimeout(() => {
        setActiveBaixariaBar(bar.barIndex);
        playChord(bar.chordVoicingMidis, 0.9, 0.015);
      }, elapsed);
      timersRef.current.push(tChord);

      bar.events.forEach((ev, idx) => {
        const tNote = window.setTimeout(() => {
          playBassNote(ev.midi, 0.34, 0, ev.isPedal ? 0.17 : 0.27);
        }, elapsed + idx * 240);
        timersRef.current.push(tNote);
      });

      elapsed += bar.events.length * 240;
    });

    const tEnd = window.setTimeout(() => stopAll(), elapsed + 140);
    timersRef.current.push(tEnd);
  };

  const toggleGroove = () => {
    if (groovePlaying) {
      stopAll();
      return;
    }
    stopAll();
    setGroovePlaying(true);

    const stepMs = (60 / grooveBpm / (groove.totalSteps === 12 ? 3 : 4)) * 1000;
    let step = 0;

    const tick = (s: number) => {
      setActiveGrooveStep(s);
      playBrazilianGrooveTick(groove, s);
    };

    tick(0);
    intervalRef.current = window.setInterval(() => {
      step = (step + 1) % groove.totalSteps;
      tick(step);
    }, stepMs);
  };

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-accent">
            Lenguaje Brasileño Avanzado · Hermeto, Guinga y Gismonti
          </div>
          <h3 className="font-display text-xl font-bold text-ink mt-1">
            Baixarias, Poliacordes Universales y Polimetría
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-xl">
          {(
            [
              { id: "baixaria" as const, label: "Baixarias & Pedal (Guinga)" },
              { id: "hermeto" as const, label: "Poliacordes (Hermeto)" },
              { id: "groove" as const, label: "Polimetría (Gismonti)" },
            ]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                stopAll();
                setSubTab(item.id);
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                subTab === item.id
                  ? "bg-surface text-accent shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: BAIXARIAS & GUINGA PEDAL */}
      {subTab === "baixaria" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <Guitar className="w-4 h-4 text-accent shrink-0" />
              <input
                type="text"
                value={progInput}
                onChange={(e) => setProgInput(e.target.value)}
                aria-label="Progresión para baixarias"
                className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-subtle/60 border border-border text-xs font-mono text-ink"
              />
            </div>

            <button
              type="button"
              onClick={playBaixariaDemo}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                baixariaPlaying
                  ? "bg-rose-500 text-white"
                  : "bg-accent text-white hover:bg-accent/90"
              }`}
            >
              {baixariaPlaying ? (
                <Square className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {baixariaPlaying ? "Detener Baixaria" : "Escuchar Baixaria"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {BAIXARIA_TECHNIQUES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTechnique(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    technique === t.id
                      ? "bg-accent/10 border-accent text-accent"
                      : "bg-subtle/40 border-border text-ink hover:border-accent/50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {technique === "pedal_guinga" && (
              <select
                value={pedalMidi}
                onChange={(e) => setPedalMidi(Number(e.target.value))}
                aria-label="Nota pedal al aire"
                className="px-3 py-1.5 rounded-lg bg-subtle border border-border text-xs font-medium text-ink"
              >
                {OPEN_PEDALS.map((p) => (
                  <option key={p.midi} value={p.midi}>
                    {p.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {baixariaBars.map((bar) => {
              const isActive = activeBaixariaBar === bar.barIndex;
              return (
                <div
                  key={bar.barIndex}
                  className={`rounded-xl p-3.5 border space-y-2.5 transition-all ${
                    isActive
                      ? "bg-accent/10 border-accent ring-2 ring-accent/30"
                      : "bg-subtle/40 border-border"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold text-ink">
                      {bar.chordSymbol}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playChord(bar.chordVoicingMidis, 0.9, 0.015);
                        bar.events.forEach((ev, i) => {
                          window.setTimeout(() => {
                            playBassNote(ev.midi, 0.32, 0, ev.isPedal ? 0.17 : 0.26);
                          }, i * 220);
                        });
                      }}
                      className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                    >
                      Oír
                    </button>
                  </div>

                  <div className="text-[11px] text-muted font-mono">
                    Acorde sup: {bar.chordNoteNames.join(" ")}
                  </div>

                  <div className="grid grid-cols-4 gap-1 pt-1">
                    {bar.events.map((ev) => (
                      <div
                        key={ev.stepIndex}
                        className={`p-1.5 rounded-lg border text-center ${
                          ev.isPedal
                            ? "bg-amber-500/10 border-amber-500/30"
                            : "bg-surface border-border"
                        }`}
                      >
                        <div className="font-mono text-xs font-bold text-ink">
                          {ev.noteName}
                        </div>
                        <div className="text-[9px] text-muted truncate">
                          {ev.tag}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-[11px] text-muted leading-snug">
                    {bar.summary}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: HERMETO PASCOAL POLYCHORDS */}
      {subTab === "hermeto" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {HERMETO_POLYCHORD_PRESETS.map((p) => (
              <button
                key={p.title}
                type="button"
                onClick={() => {
                  setUpperRoot(p.upperRoot);
                  setUpperType(p.upperType);
                  setLowerRoot(p.lowerRoot);
                  setLowerType(p.lowerType);
                }}
                className="px-3 py-1.5 rounded-lg bg-subtle/60 border border-border text-xs font-medium text-ink hover:border-accent cursor-pointer"
              >
                {p.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 bg-subtle/40 border border-border rounded-xl p-4 space-y-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Capa Superior (Mano Derecha / Vientos)
                </div>
                <div className="flex flex-wrap gap-1 mb-2">
                  {NOTE_NAMES.map((n, pc) => (
                    <button
                      key={pc}
                      type="button"
                      onClick={() => setUpperRoot(pc)}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                        upperRoot === pc
                          ? "bg-accent text-white"
                          : "bg-surface text-muted hover:text-ink"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {UPPER_TYPES.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setUpperType(u.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                        upperType === u.id
                          ? "bg-accent/10 border-accent text-accent"
                          : "bg-surface border-border text-ink"
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Capa Inferior (Mano Izquierda / Base)
                </div>
                <div className="flex flex-wrap gap-1 mb-2">
                  {NOTE_NAMES.map((n, pc) => (
                    <button
                      key={pc}
                      type="button"
                      onClick={() => setLowerRoot(pc)}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                        lowerRoot === pc
                          ? "bg-accent text-white"
                          : "bg-surface text-muted hover:text-ink"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {LOWER_TYPES.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setLowerType(l.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                        lowerType === l.id
                          ? "bg-accent/10 border-accent text-accent"
                          : "bg-surface border-border text-ink"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-subtle/40 border border-border rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-2xl font-bold text-ink">
                    {polychord.symbol}
                  </div>
                  <div className="text-xs text-muted mt-0.5">
                    Tensiones resultantes:{" "}
                    <span className="font-semibold text-accent">
                      {polychord.tensions.join(" · ")}
                    </span>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    Roce cromático (2ªm): {polychord.minorSecondCount}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => playChord(polychord.lowerMidis, 1.0, 0.015)}
                    className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-xs font-medium text-ink hover:border-accent cursor-pointer"
                  >
                    Base
                  </button>
                  <button
                    type="button"
                    onClick={() => playChord(polychord.upperMidis, 1.0, 0.015)}
                    className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-xs font-medium text-ink hover:border-accent cursor-pointer"
                  >
                    Superior
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playChord(
                        [...polychord.lowerMidis, ...polychord.upperMidis],
                        1.4,
                        0.02
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Poliacorde
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-surface border border-border">
                  <div className="text-[10px] text-muted font-sans">Superior</div>
                  <div className="font-bold text-accent mt-0.5">
                    {polychord.upperNames.join(" · ")}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-surface border border-border">
                  <div className="text-[10px] text-muted font-sans">Inferior</div>
                  <div className="font-bold text-ink mt-0.5">
                    {polychord.lowerNames.join(" · ")}
                  </div>
                </div>
              </div>

              <p className="text-xs text-muted">{polychord.hermetoComment}</p>

              <div className="space-y-2 border-t border-border pt-3">
                <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  Escalas Sintéticas / Modales Compatibles
                </div>
                {polychord.compatibleScales.map((sc, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      sc.midis.forEach((m, noteIdx) => {
                        playPianoNote(m, 0.25, noteIdx * 0.11, 0.15);
                      });
                    }}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg bg-surface border border-border hover:border-accent text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-ink">{sc.name}</div>
                      <div className="text-[11px] font-mono text-muted">
                        {sc.notes.join(" · ")}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-accent">
                      {sc.coveragePct}% afinidad
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GISMONDI POLYMETRIC SEQUENCER */}
      {subTab === "groove" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex flex-wrap gap-1.5">
              {BRAZILIAN_GROOVES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    stopAll();
                    setGrooveId(g.id);
                    setGrooveBpm(g.bpm);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    grooveId === g.id
                      ? "bg-accent text-white border-accent"
                      : "bg-subtle/50 border-border text-ink hover:border-accent"
                  }`}
                >
                  {g.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-muted">
                <Disc3 className="w-4 h-4 text-accent" />
                <span>{grooveBpm} BPM</span>
                <input
                  type="range"
                  min={72}
                  max={165}
                  value={grooveBpm}
                  onChange={(e) => setGrooveBpm(Number(e.target.value))}
                  className="w-24 accent-indigo-500"
                />
              </div>

              <button
                type="button"
                onClick={toggleGroove}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  groovePlaying
                    ? "bg-rose-500 text-white"
                    : "bg-accent text-white hover:bg-accent/90"
                }`}
              >
                {groovePlaying ? (
                  <Square className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {groovePlaying ? "Detener Groove" : "Iniciar Groove"}
              </button>
            </div>
          </div>

          <div className="text-xs text-muted">
            <span className="font-semibold text-ink">{groove.reference}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{groove.meterLabel}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{groove.description}</span>
          </div>

          {/* Polymetric Step Matrix */}
          <div
            className="grid gap-1.5 overflow-x-auto"
            style={{
              gridTemplateColumns: `repeat(${groove.totalSteps}, minmax(34px, 1fr))`,
            }}
          >
            {groove.cells.map((cell) => {
              const isCurr = activeGrooveStep === cell.step;
              return (
                <div
                  key={cell.step}
                  className={`rounded-lg p-2 border text-center space-y-1.5 transition-all ${
                    isCurr
                      ? "bg-accent/15 border-accent ring-2 ring-accent/30"
                      : "bg-subtle/40 border-border"
                  }`}
                >
                  <div className="text-[10px] font-mono text-muted">
                    {cell.step + 1}
                  </div>
                  <div
                    className={`h-2.5 rounded-xs ${
                      cell.kick ? "bg-emerald-500" : "bg-transparent"
                    }`}
                    title="Bombo / Zabumba (6/8)"
                  />
                  <div
                    className={`h-2.5 rounded-xs ${
                      cell.rim ? "bg-amber-500" : "bg-transparent"
                    }`}
                    title="Aro / Caixa (3/4)"
                  />
                  <div
                    className={`h-2 rounded-xs ${
                      cell.cowbell ? "bg-accent" : "bg-transparent"
                    }`}
                    title="Agogô / Clave"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
              Bombo / Zabumba (Pulso 6/8 o 3+3+2)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
              Aro / Caixa (Acento cruzado 3/4)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-accent inline-block" />
              Agogô / Clave / Gonguê
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
