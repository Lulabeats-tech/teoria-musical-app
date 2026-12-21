import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mic, MicOff, Piano, CheckCircle2, RotateCcw, Radio } from "lucide-react";
import { NOTE_NAMES, playPianoNote } from "../lib/audio";
import {
  MonophonicCellEvaluator,
  detectPitchYIN,
  type DetectedPitch
} from "../lib/pitchDetector";
import { analyzeLiveMidis } from "../lib/liveChordAnalyzer";
import { Piano88 } from "./Piano88";

interface CellChallenge {
  id: string;
  label: string;
  intervals: number[]; // relative to rootPc
}

const CELL_CHALLENGES: CellChallenge[] = [
  { id: "berg_1235", label: "Bergonzi 1–2–3–5 (Mayor)", intervals: [0, 2, 4, 7] },
  { id: "arp_maj7", label: "Arpegio Maj7 (1–3–5–7)", intervals: [0, 4, 7, 11] },
  { id: "arp_m7", label: "Arpegio m7 (1–♭3–5–♭7)", intervals: [0, 3, 7, 10] },
  { id: "dorian_4", label: "Celda Dórica (1–2–♭3–4)", intervals: [0, 2, 3, 5] },
  { id: "dom_b9", label: "Dominante ♭9 (3–5–♭7–♭9)", intervals: [4, 7, 10, 1] }
];

interface LiveInputAnalyzerPanelProps {
  rootPc: number;
}

export function LiveInputAnalyzerPanel({ rootPc }: LiveInputAnalyzerPanelProps) {
  // Microphone YIN pitch state
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [detectedPitch, setDetectedPitch] = useState<DetectedPitch | null>(null);

  // Web MIDI + Virtual clickable piano state
  const [midiStatus, setMidiStatus] = useState<"idle" | "connected" | "unavailable">("idle");
  const [midiDeviceCount, setMidiDeviceCount] = useState(0);
  const [activeMidiNotes, setActiveMidiNotes] = useState<number[]>([]);
  const [virtualSelected, setVirtualSelected] = useState<number[]>([52, 60, 62, 66, 71]); // Cmaj9#11/E demo!

  // Cell evaluation state
  const [challengeId, setChallengeId] = useState<string>(CELL_CHALLENGES[0].id);
  const [evalCursor, setEvalCursor] = useState<number>(0);
  const [completedCount, setCompletedCount] = useState<number>(0);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastStablePcRef = useRef<number | null>(null);
  const stableStreakRef = useRef<number>(0);
  const sustainDownRef = useRef<boolean>(false);
  const heldNotesRef = useRef<Set<number>>(new Set());
  const sustainedNotesRef = useRef<Set<number>>(new Set());

  const challenge = CELL_CHALLENGES.find((c) => c.id === challengeId) ?? CELL_CHALLENGES[0];
  const targetPcs = useMemo(
    () => challenge.intervals.map((semi) => (rootPc + semi) % 12),
    [challenge, rootPc]
  );

  const evaluatorRef = useRef<MonophonicCellEvaluator>(new MonophonicCellEvaluator(targetPcs));
  useEffect(() => {
    evaluatorRef.current.setTarget(targetPcs);
    setEvalCursor(0);
  }, [targetPcs]);

  const feedNoteForEvaluation = useCallback((pc: number) => {
    const res = evaluatorRef.current.feedPitchClass(pc);
    setEvalCursor(evaluatorRef.current.getCursor());
    if (res.completed) {
      setCompletedCount((c) => c + 1);
    }
  }, []);

  // Combined live notes for chord detection (hardware MIDI wins when pressed, else virtual piano)
  const effectiveNotes = activeMidiNotes.length > 0 ? activeMidiNotes : virtualSelected;
  const harmony = useMemo(() => analyzeLiveMidis(effectiveNotes), [effectiveNotes]);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    micCtxRef.current?.close().catch(() => {});
    micCtxRef.current = null;
    analyserRef.current = null;
    setMicActive(false);
    setDetectedPitch(null);
    lastStablePcRef.current = null;
    stableStreakRef.current = 0;
  }, []);

  useEffect(() => {
    return () => stopMic();
  }, [stopMic]);

  const startMic = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      micStreamRef.current = stream;
      micCtxRef.current = ctx;
      analyserRef.current = analyser;
      setMicActive(true);

      const timeBuf = new Float32Array(analyser.fftSize);
      let lastFedPc: number | null = null;

      const loop = () => {
        if (!analyserRef.current || !micCtxRef.current) return;
        analyserRef.current.getFloatTimeDomainData(timeBuf);
        const pitch = detectPitchYIN(timeBuf, micCtxRef.current.sampleRate);
        setDetectedPitch(pitch);

        if (pitch && pitch.clarity > 0.72) {
          if (lastStablePcRef.current === pitch.pc) {
            stableStreakRef.current += 1;
            if (stableStreakRef.current === 3 && lastFedPc !== pitch.pc) {
              lastFedPc = pitch.pc;
              feedNoteForEvaluation(pitch.pc);
            }
          } else {
            lastStablePcRef.current = pitch.pc;
            stableStreakRef.current = 1;
          }
        } else {
          stableStreakRef.current = 0;
          lastStablePcRef.current = null;
          lastFedPc = null;
        }

        rafRef.current = window.requestAnimationFrame(loop);
      };
      rafRef.current = window.requestAnimationFrame(loop);
    } catch {
      setMicError("No se pudo acceder al micrófono. Verifica los permisos del navegador o usa el teclado MIDI/virtual.");
    }
  };

  // Connect Web MIDI API on demand
  const handleConnectMidi = async () => {
    const nav = navigator as Navigator & {
      requestMIDIAccess?: () => Promise<{
        inputs: Map<string, { onmidimessage: ((e: { data: Uint8Array | null }) => void) | null }>;
      }>;
    };
    if (!nav.requestMIDIAccess) {
      setMidiStatus("unavailable");
      return;
    }
    try {
      const access = await nav.requestMIDIAccess();
      let count = 0;
      const syncNotes = () => {
        const union = new Set<number>([...heldNotesRef.current, ...sustainedNotesRef.current]);
        setActiveMidiNotes(Array.from(union).sort((a, b) => a - b));
      };

      access.inputs.forEach((input) => {
        count += 1;
        input.onmidimessage = (msg) => {
          if (!msg.data || msg.data.length < 3) return;
          const status = msg.data[0];
          const data1 = msg.data[1];
          const data2 = msg.data[2];
          const cmd = status & 0xf0;

          if (cmd === 0x90 && data2 > 0) {
            heldNotesRef.current.add(data1);
            playPianoNote(data1, 0.9, 0, Math.min(0.26, (data2 / 127) * 0.28));
            feedNoteForEvaluation(((data1 % 12) + 12) % 12);
            syncNotes();
          } else if (cmd === 0x80 || (cmd === 0x90 && data2 === 0)) {
            heldNotesRef.current.delete(data1);
            if (sustainDownRef.current) {
              sustainedNotesRef.current.add(data1);
            }
            syncNotes();
          } else if (cmd === 0xb0 && data1 === 64) {
            sustainDownRef.current = data2 >= 64;
            if (!sustainDownRef.current) {
              sustainedNotesRef.current.clear();
              syncNotes();
            }
          }
        };
      });

      setMidiDeviceCount(count);
      setMidiStatus(count > 0 ? "connected" : "unavailable");
    } catch {
      setMidiStatus("unavailable");
    }
  };

  const handleToggleVirtualKey = (midi: number) => {
    playPianoNote(midi, 0.8);
    feedNoteForEvaluation(((midi % 12) + 12) % 12);
    setVirtualSelected((prev) =>
      prev.includes(midi) ? prev.filter((m) => m !== midi) : [...prev, midi].sort((a, b) => a - b)
    );
  };

  const centsClamped = detectedPitch ? Math.max(-50, Math.min(50, detectedPitch.cents)) : 0;
  const tunerPct = ((centsClamped + 50) / 100) * 100;

  return (
    <div className="space-y-6">
      {/* Header & Input Connections */}
      <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Analizador en Vivo (Micrófono YIN + Web MIDI)
            </h2>
            <p className="text-xs text-muted mt-1 max-w-2xl">
              Conecta tu teclado MIDI, activa el micrófono para afinar/validar celdas con voz, bajo, guitarra o vientos, o pulsa las teclas virtuales abajo para detectar acordes e inversiones en tiempo real.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={micActive ? stopMic : startMic}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                micActive
                  ? "bg-red-600 hover:bg-red-700 text-white"
                  : "bg-accent hover:bg-accent/90 text-white"
              }`}
            >
              {micActive ? (
                <>
                  <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Detener Micrófono</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Activar Micrófono</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleConnectMidi}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                midiStatus === "connected"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-canvas text-ink border-line hover:border-accent/50"
              }`}
            >
              <Piano className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {midiStatus === "connected"
                  ? `MIDI activo (${midiDeviceCount})`
                  : midiStatus === "unavailable"
                  ? "Sin teclado MIDI"
                  : "Conectar Web MIDI"}
              </span>
            </button>
          </div>
        </div>

        {micError && (
          <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
            {micError}
          </p>
        )}

        {/* Two live readouts: Tuner (Mic) + Chord Detector (MIDI/Virtual) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Live Chord Analyzer Card */}
          <div className="lg:col-span-7 bg-canvas border border-line rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Analizador Armónico en Vivo</span>
              </span>
              <button
                type="button"
                onClick={() => setVirtualSelected([])}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-ink cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Limpiar teclas</span>
              </button>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <p className="font-display text-4xl font-bold text-ink tracking-tight">
                {harmony.primary ? harmony.primary.symbol : effectiveNotes.length === 1 ? NOTE_NAMES[effectiveNotes[0] % 12] : "—"}
              </p>
              {harmony.primary && (
                <span className="text-xs font-semibold text-accent">
                  {harmony.primary.qualityLabel}
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-xs">
              <p className="font-mono text-muted">
                Notas: {harmony.noteNames.length > 0 ? harmony.noteNames.join(" · ") : "Pulsa al menos 2 notas"}
                {harmony.bassNote !== "—" ? ` · Bajo: ${harmony.bassNote}` : ""}
              </p>
              {harmony.primary && harmony.primary.compatibleScales.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-ink">Escalas compatibles:</span>
                  {harmony.primary.compatibleScales.map((sc) => (
                    <span
                      key={sc}
                      className="text-[11px] font-semibold px-2 py-0.5 rounded bg-accent-soft text-accent"
                    >
                      {sc}
                    </span>
                  ))}
                </div>
              )}
              {harmony.alternatives.length > 0 && (
                <p className="text-[11px] text-muted">
                  Lecturas alternativas: {harmony.alternatives.map((a) => a.symbol).join(" · ")}
                </p>
              )}
            </div>
          </div>

          {/* Live Mic Tuner (YIN) Card */}
          <div className="lg:col-span-5 bg-canvas border border-line rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
              <span>Afinador YIN (Micrófono)</span>
              <span className="font-mono text-ink">
                {detectedPitch ? `${detectedPitch.freq} Hz` : "En espera"}
              </span>
            </div>

            <div className="flex items-baseline justify-center gap-2">
              <span className="font-display text-4xl font-bold text-ink">
                {detectedPitch ? detectedPitch.noteName : "—"}
              </span>
              {detectedPitch && (
                <span
                  className={`font-mono text-xs font-bold ${
                    Math.abs(detectedPitch.cents) <= 8
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {detectedPitch.cents > 0 ? `+${detectedPitch.cents}` : detectedPitch.cents} cents
                </span>
              )}
            </div>

            <div className="space-y-1">
              <div className="relative h-4 rounded-full bg-surface border border-line overflow-hidden">
                <div className="absolute top-0 bottom-0 left-[44%] right-[44%] bg-emerald-100" />
                <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-emerald-700" />
                {detectedPitch && (
                  <div
                    className={`absolute top-0.5 bottom-0.5 w-2.5 -translate-x-1/2 rounded-full transition-all ${
                      Math.abs(detectedPitch.cents) <= 8 ? "bg-emerald-600" : "bg-accent"
                    }`}
                    style={{ left: `${tunerPct}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between text-[10px] font-mono text-muted">
                <span>−50¢</span>
                <span>0¢</span>
                <span>+50¢</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Melodic Cell Validator */}
      <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Validador de Celda en Tiempo Real (Tono: {NOTE_NAMES[rootPc]})
            </h3>
            <p className="text-[11px] text-muted">
              Toca las notas en orden usando micrófono, teclado MIDI o el piano virtual abajo.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Celda objetivo"
              value={challengeId}
              onChange={(e) => setChallengeId(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink cursor-pointer"
            >
              {CELL_CHALLENGES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{completedCount}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {targetPcs.map((pc, idx) => {
            const done = idx < evalCursor;
            const current = idx === evalCursor;
            return (
              <div
                key={`${pc}-${idx}`}
                className={`px-4 py-2 rounded-lg font-mono text-sm font-bold border transition-all ${
                  done
                    ? "bg-emerald-600 text-white border-emerald-700"
                    : current
                    ? "bg-accent text-white border-accent ring-2 ring-accent/30"
                    : "bg-canvas text-muted border-line"
                }`}
              >
                {NOTE_NAMES[pc]}
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Virtual Keyboard (mirrors hardware MIDI or lets you click chords) */}
      <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
        <Piano88
          hand="both"
          labelMode="note"
          lhMidis={effectiveNotes.filter((m) => m < 60)}
          rhMidis={effectiveNotes.filter((m) => m >= 60)}
          onKeyClick={handleToggleVirtualKey}
          autoScroll
          showMinimap
        />
      </div>
    </div>
  );
}
