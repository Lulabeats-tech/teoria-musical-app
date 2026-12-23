import { useEffect, useMemo, useRef, useState } from "react";
import { Music, Play, Square, Volume2 } from "lucide-react";
import {
  BRAZILIAN_PROGRESSIONS,
  transposeBrazilianProgression,
} from "../lib/brazilianHarmonyEngine";
import {
  NOTE_NAMES,
  STOP_ALL_AUDIO_EVENT,
  playBassNote,
  playChord,
  playPianoNote,
} from "../lib/audio";

export function BrazilianHarmonyLab() {
  const [presetId, setPresetId] = useState<string>(BRAZILIAN_PROGRESSIONS[0].id);
  const [keyPc, setKeyPc] = useState<number>(BRAZILIAN_PROGRESSIONS[0].defaultKeyPc);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeChordIdx, setActiveChordIdx] = useState<number | null>(null);
  const [activeLevadaStep, setActiveLevadaStep] = useState<number | null>(null);

  const timerRef = useRef<number | null>(null);

  const preset = useMemo(
    () =>
      BRAZILIAN_PROGRESSIONS.find((p) => p.id === presetId) ??
      BRAZILIAN_PROGRESSIONS[0],
    [presetId]
  );

  const steps = useMemo(
    () => transposeBrazilianProgression(preset, keyPc),
    [preset, keyPc]
  );

  const stopPlayback = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setActiveChordIdx(null);
    setActiveLevadaStep(null);
  };

  useEffect(() => {
    const onStop = () => stopPlayback();
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      stopPlayback();
    };
  }, []);

  const handleSelectPreset = (id: string) => {
    stopPlayback();
    setPresetId(id);
    const found = BRAZILIAN_PROGRESSIONS.find((p) => p.id === id);
    if (found) setKeyPc(found.defaultKeyPc);
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    setIsPlaying(true);

    const sixteenthMs = (60 / preset.bpm / 4) * 1000;
    let tick = 0;
    const totalBarSteps = 16;
    const totalLoopTicks = steps.length * totalBarSteps;

    const triggerTick = (currentTick: number) => {
      const barIdx = Math.floor(currentTick / totalBarSteps) % steps.length;
      const stepInBar = currentTick % totalBarSteps;
      const stepData = steps[barIdx];
      const levadaCell = preset.levada[stepInBar];

      setActiveChordIdx(barIdx);
      setActiveLevadaStep(stepInBar);

      if (levadaCell.bassHit) {
        playBassNote(stepData.bassMidi, 0.36, 0, 0.25);
      }
      if (levadaCell.chordHit) {
        const gain = levadaCell.accent ? 0.16 : 0.11;
        stepData.voicingMidis.forEach((m) =>
          playPianoNote(m, 0.24, 0, gain)
        );
      }
    };

    triggerTick(0);
    timerRef.current = window.setInterval(() => {
      tick = (tick + 1) % totalLoopTicks;
      triggerTick(tick);
    }, sixteenthMs);
  };

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-accent flex items-center gap-1.5">
            <Music className="w-4 h-4" />
            Armonía y Ritmo Brasileño · Chediak y Almada
          </div>
          <h3 className="font-display text-xl font-bold text-ink mt-1">
            Laboratorio de Bossa Nova, Choro y Samba / MPB
          </h3>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Explora líneas cromáticas de bajo, acordes híbridos invertidos, forma
            rondó A–B–C del Choro y levadas sincopadas en las 12 tonalidades.
          </p>
        </div>

        <button
          type="button"
          onClick={togglePlay}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
            isPlaying
              ? "bg-rose-500 text-white hover:bg-rose-600"
              : "bg-accent text-white hover:bg-accent/90"
          }`}
        >
          {isPlaying ? (
            <Square className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5" />
          )}
          {isPlaying ? "Detener Levada" : "Reproducir con Levada"}
        </button>
      </div>

      {/* Preset Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {BRAZILIAN_PROGRESSIONS.map((item) => {
          const active = item.id === preset.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPreset(item.id)}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? "bg-accent/8 border-accent"
                  : "bg-subtle/40 border-border hover:border-accent/50"
              }`}
            >
              <div className="text-xs font-bold text-ink">{item.title}</div>
              <div className="text-[11px] text-muted mt-1">
                {item.reference} · {item.bpm} BPM
              </div>
              <div className="text-[11px] text-accent font-medium mt-1">
                {item.formLabel}
              </div>
            </button>
          );
        })}
      </div>

      {/* 12-Key Transposer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
        <div className="text-xs text-muted">
          <span className="font-semibold text-ink">Tonalidad:</span>{" "}
          {NOTE_NAMES[keyPc]}
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span>{preset.summary}</span>
        </div>

        <div className="flex flex-wrap gap-1">
          {NOTE_NAMES.map((name, pc) => (
            <button
              key={pc}
              type="button"
              onClick={() => setKeyPc(pc)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                keyPc === pc
                  ? "bg-accent text-white"
                  : "bg-subtle text-muted hover:text-ink"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {/* Harmonic Progression Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {steps.map((step) => {
          const isActive = activeChordIdx === step.index;
          return (
            <button
              key={step.index}
              type="button"
              onClick={() => {
                setActiveChordIdx(step.index);
                playBassNote(step.bassMidi, 0.7, 0, 0.25);
                playChord(step.voicingMidis, 0.85, 0.015);
              }}
              className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer space-y-2 ${
                isActive
                  ? "bg-accent/10 border-accent ring-2 ring-accent/30"
                  : "bg-subtle/40 border-border hover:border-accent/60"
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] text-muted">
                <span>
                  {step.section ? `Sección ${step.section}` : `Compás ${step.index + 1}`}
                </span>
                <Volume2 className="w-3.5 h-3.5 text-muted" />
              </div>

              <div>
                <div className="font-display text-lg font-bold text-ink">
                  {step.symbol}
                </div>
                <div className="text-[11px] font-semibold text-accent">
                  {step.functionTag}
                </div>
              </div>

              <div className="text-[11px] text-muted leading-snug border-t border-border/70 pt-2 space-y-1">
                <div>
                  <span className="font-semibold text-ink">Bajo:</span>{" "}
                  <span className="font-mono">{step.bassNoteName}</span> —{" "}
                  {step.bassMotionNote}
                </div>
                <div>
                  <span className="font-semibold text-ink">Voicing:</span>{" "}
                  <span className="font-mono">{step.voicingNames.join(" ")}</span>
                </div>
                <div className="text-[10px] text-muted">{step.protoChord}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 16th-Note Levada Pattern Matrix */}
      <div className="space-y-2.5 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-ink">
            Patrón de Acompañamiento (Violão / Piano): {preset.levadaName}
          </span>
          <span className="text-muted">16 semicorcheas por compás · {preset.bpm} BPM</span>
        </div>

        <div className="grid grid-cols-16 gap-1 overflow-x-auto">
          {preset.levada.map((cell) => {
            const isBeatStart = cell.step % 4 === 0;
            const isCurrent = activeLevadaStep === cell.step;
            return (
              <div
                key={cell.step}
                className={`rounded-lg p-1.5 border text-center transition-colors min-w-[32px] ${
                  isCurrent
                    ? "bg-accent/15 border-accent"
                    : isBeatStart
                    ? "bg-subtle border-border"
                    : "bg-subtle/30 border-border/60"
                }`}
              >
                <div className="text-[10px] font-mono text-muted">
                  {isBeatStart ? Math.floor(cell.step / 4) + 1 : "·"}
                </div>
                <div
                  className={`mt-1 h-2.5 rounded-sm ${
                    cell.chordHit
                      ? cell.accent
                        ? "bg-accent"
                        : "bg-accent/55"
                      : "bg-transparent"
                  }`}
                  title={cell.chordHit ? "Acorde" : "Silencio acorde"}
                />
                <div
                  className={`mt-1 h-2 rounded-sm ${
                    cell.bassHit ? "bg-emerald-500" : "bg-transparent"
                  }`}
                  title={cell.bassHit ? "Pulgar / Bajo" : ""}
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-accent inline-block" />
            Ataque de acorde (dedos / mano derecha)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2 rounded-xs bg-emerald-500 inline-block" />
            Bajo / Baixaria (pulgar)
          </span>
        </div>
      </div>
    </div>
  );
}
