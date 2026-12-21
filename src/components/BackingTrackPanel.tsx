import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, Music, Disc3 } from "lucide-react";
import {
  AudioPrecisionScheduler,
  NOTE_NAMES,
  playAcousticBassNote,
  playChord,
  playHiHatChick,
  playRideCymbal
} from "../lib/audio";
import { buildJazzTrioPlan } from "../lib/walkingBassGenerator";
import { useInstrument } from "../context/InstrumentContext";
import { transposeChordSymbol } from "../lib/chordProParser";

type CompStyle = "charleston" | "half" | "offbeat";

const TRIO_PRESETS = [
  { id: "ii_v_i", label: "II–V–I Mayor", baseRootPc: 0, value: "Dm9 G13b9 Cmaj9 A7alt" },
  { id: "minor_ii_v", label: "iiø–V7♭9–i Menor", baseRootPc: 0, value: "Dm7b5 G7b9 Cm9 F7" },
  { id: "rhythm_a", label: "Rhythm Changes (A)", baseRootPc: 10, value: "Bbmaj7 Gm7 Cm7 F7" },
  { id: "blue_bossa", label: "Blue Bossa (8 comp.)", baseRootPc: 0, value: "Cm9 Cm9 Fm9 Fm9 Dm7b5 G7b9 Cm9 Cm9" },
  { id: "tango", label: "Tango porteño", baseRootPc: 9, value: "Am Dm9 E7b9 Am" }
];

function transposeProgressionString(prog: string, semitones: number): string {
  const delta = ((semitones % 12) + 12) % 12;
  if (delta === 0) return prog;
  return prog
    .trim()
    .split(/\s+/)
    .map((tok) => transposeChordSymbol(tok, delta))
    .join(" ");
}

export function BackingTrackPanel() {
  const { activeKeyPc, instrumentProfile } = useInstrument();

  const [selectedPresetId, setSelectedPresetId] = useState<string>("ii_v_i");
  const [input, setInput] = useState(() =>
    transposeProgressionString(TRIO_PRESETS[0].value, activeKeyPc - TRIO_PRESETS[0].baseRootPc)
  );
  const [bpm, setBpm] = useState(118);
  const [swing, setSwing] = useState(0.64);
  const [compStyle, setCompStyle] = useState<CompStyle>("charleston");
  const [bassOn, setBassOn] = useState(true);
  const [pianoOn, setPianoOn] = useState(true);
  const [drumsOn, setDrumsOn] = useState(true);

  const [playing, setPlaying] = useState(false);
  const [activeBarIdx, setActiveBarIdx] = useState(-1);
  const [activeBeatInBar, setActiveBeatInBar] = useState(-1);

  const plan = useMemo(() => buildJazzTrioPlan(input), [input]);
  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const refs = useRef({ plan, bpm, swing, compStyle, bassOn, pianoOn, drumsOn });
  refs.current = { plan, bpm, swing, compStyle, bassOn, pianoOn, drumsOn };

  const stop = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    setPlaying(false);
    setActiveBarIdx(-1);
    setActiveBeatInBar(-1);
  }, []);

  useEffect(() => {
    return () => stop();
  }, [stop]);

  useEffect(() => {
    const preset = TRIO_PRESETS.find((p) => p.id === selectedPresetId);
    if (!preset) return;
    setInput(transposeProgressionString(preset.value, activeKeyPc - preset.baseRootPc));
  }, [activeKeyPc, selectedPresetId]);

  useEffect(() => {
    if (instrumentProfile === "bass") {
      setBassOn(false);
      setPianoOn(true);
      setDrumsOn(true);
    } else if (instrumentProfile === "percussion") {
      setDrumsOn(false);
      setBassOn(true);
      setPianoOn(true);
    } else {
      setBassOn(true);
      setPianoOn(true);
      setDrumsOn(true);
    }
  }, [instrumentProfile]);

  useEffect(() => {
    const preset = TRIO_PRESETS.find((p) => p.id === selectedPresetId);
    if (!preset) return;
    setInput(transposeProgressionString(preset.value, activeKeyPc - preset.baseRootPc));
  }, [activeKeyPc, selectedPresetId]);

  useEffect(() => {
    if (instrumentProfile === "bass") {
      setBassOn(false);
      setPianoOn(true);
      setDrumsOn(true);
    } else if (instrumentProfile === "percussion") {
      setDrumsOn(false);
      setBassOn(true);
      setPianoOn(true);
    } else {
      setBassOn(true);
      setPianoOn(true);
      setDrumsOn(true);
    }
  }, [instrumentProfile]);

  useEffect(() => {
    if (schedulerRef.current) {
      schedulerRef.current.setBpm(bpm);
      schedulerRef.current.setSwingFactor(swing);
    }
  }, [bpm, swing]);

  const handleToggle = () => {
    if (playing) {
      stop();
      return;
    }
    if (plan.length === 0) return;

    const totalSubSteps = plan.length * 8; // 4 beats * 2 eighth subdivisions per bar
    const sched = new AudioPrecisionScheduler({
      bpm,
      swingFactor: swing,
      metroSound: "silent",
      bpmLadder: false,
      subdivisionsPerBeat: 2,
      beatsPerBar: 4,
      onStep: ({ stepIndex, audioTime, isOffBeat }) => {
        const s = refs.current;
        const barIdx = Math.floor(stepIndex / 8) % Math.max(1, s.plan.length);
        const beatInBar = Math.floor((stepIndex % 8) / 2);
        const bar = s.plan[barIdx];
        if (!bar) return;

        if (!isOffBeat) {
          setActiveBarIdx(barIdx);
          setActiveBeatInBar(beatInBar);
        }

        const secPerBeat = 60 / Math.max(40, s.bpm);

        // 1. Drums (Swing Ride + Hi-Hat pedal on 2 & 4)
        if (s.drumsOn) {
          if (!isOffBeat) {
            const is24 = beatInBar === 1 || beatInBar === 3;
            playRideCymbal(audioTime, is24, is24 ? 0.14 : 0.085);
            if (is24) playHiHatChick(0.085, audioTime);
          } else if (beatInBar === 1 || beatInBar === 3) {
            playRideCymbal(audioTime, false, 0.07);
          }
        }

        // 2. Upright Walking Bass (every quarter note)
        if (s.bassOn && !isOffBeat) {
          const bassMidi = bar.bassLine[beatInBar] ?? bar.bassLine[0];
          playAcousticBassNote(bassMidi, secPerBeat * 0.92, beatInBar === 0 ? 0.34 : 0.27, audioTime);
        }

        // 3. Smooth Viterbi Piano Comping
        if (s.pianoOn) {
          let trigger = false;
          let dur = secPerBeat * 1.4;
          if (s.compStyle === "charleston") {
            if ((!isOffBeat && beatInBar === 0) || (isOffBeat && beatInBar === 1)) {
              trigger = true;
              dur = secPerBeat * 1.35;
            }
          } else if (s.compStyle === "half") {
            if (!isOffBeat && (beatInBar === 0 || beatInBar === 2)) {
              trigger = true;
              dur = secPerBeat * 1.8;
            }
          } else if (isOffBeat && (beatInBar === 0 || beatInBar === 2)) {
            trigger = true;
            dur = secPerBeat * 1.2;
          }

          if (trigger) {
            playChord(bar.compingVoicing, dur, 0.012);
          }
        }
      }
    });

    schedulerRef.current = sched;
    setPlaying(true);
    sched.start(totalSubSteps, 0);
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
        <div>
          <h3 className="font-display text-xl md:text-2xl font-semibold text-ink inline-flex items-center gap-2">
            <Disc3 className={`w-5 h-5 text-accent ${playing ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>Backing Track Dinámico (Trío de Jazz)</span>
          </h3>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Ingresa cualquier progresión y escucha al instante un contrabajo caminando (con aproximación cromática en el tiempo 4), comping de piano en enlaces óptimos y batería swing.
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg text-white cursor-pointer transition-colors shrink-0 ${
            playing ? "bg-red-600 hover:bg-red-700" : "bg-accent hover:bg-accent/90"
          }`}
        >
          {playing ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Detener Trío</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Tocar Backing Track</span>
            </>
          )}
        </button>
      </div>

      {/* Progression Input & Presets */}
      <div className="space-y-2.5">
        <input
          type="text"
          value={input}
          onChange={(e) => {
            stop();
            setInput(e.target.value);
          }}
          aria-label="Progresión para el backing track"
          placeholder="Ej: Dm9 G13b9 Cmaj9 A7alt"
          className="w-full px-3.5 py-2 text-sm font-mono bg-canvas border border-line rounded-lg text-ink"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          {TRIO_PRESETS.map((p) => {
            const active = selectedPresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  stop();
                  setSelectedPresetId(p.id);
                  setInput(transposeProgressionString(p.value, activeKeyPc - p.baseRootPc));
                }}
                className={`px-2.5 py-1 text-[11px] font-semibold border rounded-md cursor-pointer ${
                  active
                    ? "bg-accent text-white border-accent"
                    : "bg-canvas border-line text-muted hover:text-ink hover:border-accent/40"
                }`}
              >
                {p.label} ({NOTE_NAMES[activeKeyPc]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls: BPM, Swing, Mixer & Comping Style */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-canvas border border-line rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-ink">Tempo</span>
              <span className="font-mono font-bold text-accent">{bpm} BPM</span>
            </div>
            <input
              type="range"
              aria-label="Tempo del trío"
              min={55}
              max={200}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full accent-blue-800 cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-ink">Swing Feel</span>
              <span className="font-mono font-bold text-amber-700">{Math.round(swing * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="Swing del trío"
              min={0.5}
              max={0.67}
              step={0.01}
              value={swing}
              onChange={(e) => setSwing(Number(e.target.value))}
              className="w-full accent-amber-700 cursor-pointer"
            />
          </div>
        </div>

        <div className="lg:col-span-6 bg-canvas border border-line rounded-xl p-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { label: "Bajo Walking", on: bassOn, toggle: () => setBassOn((v) => !v) },
                { label: "Piano Comp", on: pianoOn, toggle: () => setPianoOn((v) => !v) },
                { label: "Batería Swing", on: drumsOn, toggle: () => setDrumsOn((v) => !v) }
              ]
            ).map((inst) => (
              <button
                key={inst.label}
                type="button"
                onClick={inst.toggle}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                  inst.on
                    ? "bg-accent text-white border-accent"
                    : "bg-surface text-muted border-line"
                }`}
              >
                {inst.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Estilo de comping"
            value={compStyle}
            onChange={(e) => setCompStyle(e.target.value as CompStyle)}
            className="px-2.5 py-1.5 text-[11px] font-semibold bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <option value="charleston">Comp: Charleston (1 & 2y)</option>
            <option value="half">Comp: Blancas (1 & 3)</option>
            <option value="offbeat">Comp: Contratiempos</option>
          </select>
        </div>
      </div>

      {/* Live Bar Grid showing Chord + Generated Walking Bass Notes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {plan.map((bar, bIdx) => {
          const isCur = playing && bIdx === activeBarIdx;
          return (
            <div
              key={`${bar.chord.symbol}-${bIdx}`}
              className={`p-3.5 rounded-xl border transition-all space-y-2 ${
                isCur
                  ? "bg-accent-soft border-accent ring-1 ring-accent"
                  : "bg-canvas border-line"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-base font-bold text-ink">{bar.chord.symbol}</span>
                <span className="text-[10px] font-mono text-muted">C.{bIdx + 1}</span>
              </div>
              <div className="flex items-center gap-1">
                {bar.bassLine.map((m, beatIdx) => {
                  const activeBeat = isCur && beatIdx === activeBeatInBar;
                  return (
                    <span
                      key={beatIdx}
                      className={`flex-1 text-center font-mono text-[10px] font-bold py-1 rounded ${
                        activeBeat
                          ? "bg-accent text-white"
                          : "bg-surface text-ink border border-line/70"
                      }`}
                    >
                      {NOTE_NAMES[m % 12]}
                    </span>
                  );
                })}
              </div>
              <p className="text-[10px] font-mono text-muted inline-flex items-center gap-1">
                <Music className="w-3 h-3" aria-hidden="true" />
                <span>Comp: {bar.compingVoicing.map((m) => NOTE_NAMES[m % 12]).join("-")}</span>
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
