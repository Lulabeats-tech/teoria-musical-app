import { useCallback, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { NOTE_NAMES_ES_SHARP } from "../../data/noteNames";
import {
  STOP_ALL_AUDIO_EVENT,
  playChord,
  playPianoNote,
  playTimedSequence
} from "../../lib/audio";
import type { PracticeConfig } from "../../lib/data";
import type { InstrumentFocus } from "../../context/InstrumentContext";
import { VexFlowScore, type VexScoreEvent } from "../VexFlowScore";
import {
  BOOGIE_PATTERNS,
  FLAMENCO_PALOS,
  FOLKLORE_RHYTHMS,
  TANGO_RHYTHMS,
  mod12,
  type FlamencoPalo,
  type RhythmDef
} from "./genreTraditionsData";

export type TraditionsRhythmLabId = "folklore" | "tango" | "flamenco" | "boogie" | "neosoul";

interface TraditionsRhythmViewsProps {
  lab: TraditionsRhythmLabId;
  rootPc: number;
  focus: InstrumentFocus;
  onStartPractice: (config: PracticeConfig) => void;
}

export function TraditionsRhythmViews({
  lab,
  rootPc,
  focus,
  onStartPractice
}: TraditionsRhythmViewsProps) {
  const [activeBeat, setActiveBeat] = useState<number>(-1);
  const beatTimersRef = useRef<number[]>([]);

  const clearBeatTimers = useCallback(() => {
    beatTimersRef.current.forEach((id) => window.clearTimeout(id));
    beatTimersRef.current = [];
    setActiveBeat(-1);
  }, []);

  useEffect(() => {
    clearBeatTimers();
  }, [lab, clearBeatTimers]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, clearBeatTimers);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, clearBeatTimers);
      clearBeatTimers();
    };
  }, [clearBeatTimers]);

  const playRhythmDef = (r: RhythmDef) => {
    const seq = r.events(rootPc);
    playTimedSequence(seq.map((e) => ({ midis: e.midis, offset: e.offset, duration: e.duration })));
  };

  const playFlamencoPalo = (palo: FlamencoPalo) => {
    clearBeatTimers();
    const b = 48 + rootPc;
    const isMajor = palo.id === "alegrias";
    const accentSet = new Set(palo.accents);
    playTimedSequence(
      Array.from({ length: palo.length }, (_, idx) => {
        const beat = idx + 1;
        const chord = isMajor
          ? beat <= 6
            ? [b, b + 4, b + 7]
            : [b + 7, b + 11, b + 14]
          : beat <= 3
          ? [b, b + 3, b + 7]
          : beat <= 6
          ? [b - 2, b + 2, b + 5]
          : beat <= 9
          ? [b - 4, b, b + 3]
          : [b - 5, b - 1, b + 2, b + 5];
        return {
          midis: accentSet.has(beat) ? [chord[0] - 12, ...chord] : chord,
          offset: idx * palo.stepSec,
          duration: accentSet.has(beat) ? palo.stepSec * 0.92 : palo.stepSec * 0.42
        };
      })
    );
    const timers: number[] = [];
    palo.accents.forEach((beat) => {
      timers.push(window.setTimeout(() => setActiveBeat(beat), (beat - 1) * palo.stepSec * 1000));
    });
    timers.push(window.setTimeout(() => setActiveBeat(-1), palo.length * palo.stepSec * 1000 + 200));
    beatTimersRef.current = timers;
  };

  if (lab === "folklore") {
    return (
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {FOLKLORE_RHYTHMS.map((r) => {
          const evs = r.events(rootPc);
          const vexEvs: VexScoreEvent[] = evs.map((e) => ({
            midis: e.midis,
            duration: e.vexDur,
            label: e.label
          }));
          return (
            <div key={r.id} className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono font-semibold text-accent">
                    {r.meter} · {r.accents}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-ink">{r.title}</h2>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => playRhythmDef(r)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover"
                  >
                    <Play className="w-3 h-3" />
                    <span>Oír</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartPractice({
                        tab: focus === "guitar" || focus === "bass" ? "diapason" : "piano",
                        explorerMode: "escala",
                        presetId: r.practicePreset ?? "aeolian",
                        focusInstrument: focus,
                        fretInstrument: focus === "bass" ? "bass_4" : "guitar_6",
                        rootPc,
                        viewMode: focus === "guitar" || focus === "bass" ? "diapason" : "ambos",
                        sourceTitle: `Folklore · ${r.title}`,
                        practiceGuide: `${r.meter} · ${r.accents}. ${r.desc}`,
                        label: `Folklore · ${r.title}`
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer"
                  >
                    Practicar
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted leading-relaxed">{r.desc}</p>
              <VexFlowScore
                events={vexEvs}
                clef="bass"
                timeSignature={r.meter}
                height={128}
                onNoteClick={(_, m) => playChord(m, 0.9)}
              />
            </div>
          );
        })}
      </div>
    );
  }

  if (lab === "tango") {
    return (
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {TANGO_RHYTHMS.map((r) => {
          const evs = r.events(rootPc);
          const vexEvs: VexScoreEvent[] = evs.map((e) => ({
            midis: e.midis,
            duration: e.vexDur,
            label: e.label
          }));
          return (
            <div key={r.id} className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono font-semibold text-accent">
                    {r.meter} · {r.accents}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-ink">{r.title}</h2>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => playRhythmDef(r)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover"
                  >
                    <Play className="w-3 h-3" />
                    <span>Oír</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartPractice({
                        tab: "progresiones",
                        progressionId: "tango_minor",
                        rootPc,
                        bpm: 96,
                        viewMode: "ambos",
                        label: `Tango · ${r.title}`
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer"
                  >
                    Estudio
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted leading-relaxed">{r.desc}</p>
              <VexFlowScore
                events={vexEvs}
                clef="bass"
                timeSignature={r.meter}
                height={128}
                onNoteClick={(_, m) => playChord(m, 0.9)}
              />
            </div>
          );
        })}
      </div>
    );
  }

  if (lab === "flamenco") {
    return (
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {FLAMENCO_PALOS.map((palo) => (
          <div key={palo.id} className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono font-semibold text-accent">
                  Compás de {palo.length} · acentos: {palo.accents.join(" · ")}
                </p>
                <h2 className="font-display text-xl font-semibold text-ink">{palo.title}</h2>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => playFlamencoPalo(palo)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Oír</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onStartPractice({
                      tab: focus === "guitar" || focus === "bass" ? "diapason" : "piano",
                      explorerMode: "escala",
                      presetId: palo.id === "alegrias" ? "ionian" : "phrygdom",
                      focusInstrument: focus,
                      fretInstrument: "guitar_6",
                      fretSystem: "pos_1",
                      rootPc,
                      viewMode: focus === "guitar" ? "diapason" : "ambos",
                      sourceTitle: `Flamenco · ${palo.title}`,
                      practiceGuide: `Compás de ${palo.length} tiempos (acentos: ${palo.accents.join("·")}).`,
                      label: `Flamenco · ${palo.title}`
                    })
                  }
                  className="px-2.5 py-1.5 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer"
                >
                  Escala
                </button>
              </div>
            </div>
            <p className="text-xs text-muted leading-relaxed">{palo.desc}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {Array.from({ length: palo.length }, (_, idx) => {
                const beat = idx + 1;
                const isAcc = palo.accents.includes(beat);
                const isNow = activeBeat === beat;
                return (
                  <span
                    key={beat}
                    className={`w-7 h-7 rounded-md font-mono text-xs flex items-center justify-center border transition-colors ${
                      isNow
                        ? "bg-accent text-white border-accent scale-105"
                        : isAcc
                        ? "bg-accent-soft text-accent border-accent/40 font-bold"
                        : "bg-canvas text-muted border-line"
                    }`}
                  >
                    {beat}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (lab === "boogie") {
    return (
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
        {BOOGIE_PATTERNS.map((b) => {
          const base = 48 + rootPc;
          return (
            <div key={b.id} className="bg-surface border border-line rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-ink">{b.title}</h2>
                <button
                  type="button"
                  onClick={() =>
                    playTimedSequence(
                      b.semis.map((s, idx) => ({
                        midis: idx % 2 === 0 ? [base - 12 + s, base + 16, base + 22] : [base - 12 + s],
                        offset: idx * 0.25,
                        duration: 0.24
                      }))
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Oír</span>
                </button>
              </div>
              <p className="text-xs text-muted leading-relaxed">{b.desc}</p>
              <VexFlowScore
                events={b.semis.map((s) => ({
                  midis: [base - 12 + s],
                  duration: "8",
                  label: NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]
                }))}
                clef="bass"
                timeSignature="4/4"
                beamSize={4}
                height={128}
                onNoteClick={(_, m) => playPianoNote(m[0], 0.5)}
              />
            </div>
          );
        })}
      </div>
    );
  }

  // lab === "neosoul"
  return (
    <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            II–V–I Neo-Soul en {NOTE_NAMES_ES_SHARP[rootPc]} (m9 → 7♭9 → Δ9)
          </h2>
          <p className="text-xs text-muted mt-1">
            Voicings densos con novenas, oncenas y notas de paso cromáticas tipo Robert Glasper y D’Angelo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const b = 48 + rootPc;
            playTimedSequence([
              { midis: [b + 2, b + 9, b + 12, b + 16, b + 19], offset: 0, duration: 0.9 },
              { midis: [b + 7, b + 11, b + 17, b + 20, b + 24], offset: 0.95, duration: 0.9 },
              { midis: [b, b + 7, b + 11, b + 14, b + 16, b + 19], offset: 1.9, duration: 1.4 }
            ]);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Escuchar cadencia</span>
        </button>
      </div>

      <VexFlowScore
        events={[
          { midis: [60 + rootPc, 64 + rootPc, 67 + rootPc, 71 + rootPc], duration: "h", label: "ii9" },
          { midis: [59 + rootPc, 65 + rootPc, 68 + rootPc, 72 + rootPc], duration: "h", label: "V7♭9" },
          { midis: [59 + rootPc, 62 + rootPc, 64 + rootPc, 67 + rootPc], duration: "w", label: "IΔ9" }
        ]}
        clef="treble"
        timeSignature="4/4"
        height={145}
        onNoteClick={(_, m) => playChord(m, 1.3)}
      />
    </div>
  );
}
