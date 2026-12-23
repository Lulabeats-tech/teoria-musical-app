import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Minus,
  Pause,
  Play,
  Plus,
  Square,
  Volume2,
} from 'lucide-react';
import { useInstrument } from '../context/InstrumentContext';
import { usePractice } from '../context/PracticeContext';
import { useMetronome } from '../hooks/useMetronome';
import {
  STOP_ALL_AUDIO_EVENT,
  playBomboAro,
  playBomboParche,
  playChord,
  playPercClave,
  playPianoNote,
  playTimedSequence,
  stopAllAudio,
} from '../lib/audio';
import { mapTopicToCabin } from '../lib/topicToCabinMapper';
import {
  KEYS_CHROMATIC,
  keyLabelToPc,
  pcToKeyLabel,
  type Topic,
} from '../types/lab';

export interface PracticeLabProps {
  topic: Topic;
  activeKeyLabel: string;
  onChangeKeyLabel: (label: string) => void;
  onOpenRoutines?: () => void;
  onOpenLibrary?: () => void;
}

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];

function midiToLabel(midi: number): string {
  return `${pcToKeyLabel(midi % 12)}${Math.floor(midi / 12) - 1}`;
}

function getDegreeOffset(scale: number[], degree1Based: number): number {
  const zero = degree1Based - 1;
  const oct = Math.floor(zero / 7);
  const idx = ((zero % 7) + 7) % 7;
  const base = scale[idx] ?? MAJOR_SCALE[idx] ?? 0;
  return base + oct * 12;
}

function useStopOnUnmount() {
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);
}

function CabinButton({
  topic,
  activeKeyPc,
  bpm,
}: {
  topic: Topic;
  activeKeyPc: number;
  bpm: number;
}) {
  const { navigateToTool } = usePractice();
  const { instrumentProfile } = useInstrument();

  const handleClick = () => {
    stopAllAudio();
    const mapped = mapTopicToCabin(topic, bpm);
    navigateToTool({
      pillar: mapped.pillar,
      subTab: mapped.subTab,
      toolId: mapped.toolId,
      explorerMode: mapped.explorerMode,
      presetId: mapped.presetId,
      genreLab: mapped.genreLab,
      rootKey: activeKeyPc,
      bpm: mapped.bpm,
      instrument: instrumentProfile,
      returnToStudyTopic: mapped.returnToStudyTopic,
      nonce: Date.now(),
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer shadow-xs whitespace-nowrap"
    >
      <span>🎹 Abrir este ejercicio en la Cabina →</span>
      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
    </button>
  );
}

function MetronomeBar({
  bpm,
  setBpm,
  isRunning,
  toggle,
  currentBeat,
  beatsPerBar,
}: {
  bpm: number;
  setBpm: (next: number) => void;
  isRunning: boolean;
  toggle: () => void;
  currentBeat: number;
  beatsPerBar: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-subtle border border-line">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            isRunning
              ? 'bg-ink text-surface'
              : 'bg-surface text-ink border border-line hover:border-accent/40'
          }`}
        >
          {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isRunning ? 'Detener metrónomo' : 'Metrónomo'}</span>
        </button>

        <div className="inline-flex items-center gap-1 bg-surface border border-line rounded-lg px-1.5 py-1">
          <button
            type="button"
            onClick={() => setBpm(bpm - 4)}
            className="p-1 text-muted hover:text-ink cursor-pointer"
            aria-label="Bajar tempo"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-xs font-semibold text-ink w-14 text-center">
            {bpm} BPM
          </span>
          <button
            type="button"
            onClick={() => setBpm(bpm + 4)}
            className="p-1 text-muted hover:text-ink cursor-pointer"
            aria-label="Subir tempo"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5" aria-label="Indicador de pulsos">
        {Array.from({ length: Math.min(8, beatsPerBar) }).map((_, i) => {
          const active = isRunning && currentBeat % Math.min(8, beatsPerBar) === i;
          return (
            <span
              key={i}
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold transition-colors ${
                active
                  ? i === 0
                    ? 'bg-accent text-white'
                    : 'bg-ink text-surface'
                  : 'bg-surface text-muted border border-line'
              }`}
            >
              {i + 1}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function ScaleRunner({
  topic,
  keyPc,
  bpm,
}: {
  topic: Topic;
  keyPc: number;
  bpm: number;
}) {
  const [direction, setDirection] = useState<'up-down' | 'up' | 'down'>('up-down');
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const timerIdsRef = useRef<number[]>([]);

  const baseMidi = 48 + keyPc;
  const intervals = topic.lab.scaleIntervals ?? MAJOR_SCALE;

  const sequence = useMemo(() => {
    const asc = intervals.map((st) => baseMidi + st);
    if (direction === 'up') return asc;
    if (direction === 'down') return [...asc].reverse();
    return [...asc, ...asc.slice(0, -1).reverse()];
  }, [baseMidi, direction, intervals]);

  const clearTimers = useCallback(() => {
    for (const id of timerIdsRef.current) window.clearTimeout(id);
    timerIdsRef.current = [];
    setActiveIdx(-1);
  }, []);

  const stopSeq = useCallback(() => {
    clearTimers();
    stopAllAudio();
  }, [clearTimers]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, clearTimers);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, clearTimers);
      clearTimers();
    };
  }, [clearTimers]);

  const playScale = () => {
    stopSeq();
    const stepMs = Math.max(120, Math.round((60000 / bpm) * 0.5));
    playTimedSequence(
      sequence.map((midi, i) => ({
        offset: (i * stepMs) / 1000,
        midis: [midi],
        duration: (stepMs / 1000) * 1.15,
      }))
    );
    sequence.forEach((_, i) => {
      const id = window.setTimeout(() => setActiveIdx(i), i * stepMs);
      timerIdsRef.current.push(id);
    });
    const endId = window.setTimeout(() => setActiveIdx(-1), sequence.length * stepMs + 120);
    timerIdsRef.current.push(endId);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(['up-down', 'up', 'down'] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => setDirection(dir)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                direction === dir
                  ? 'bg-accent-soft text-accent border border-accent/30'
                  : 'bg-subtle text-muted hover:text-ink border border-line'
              }`}
            >
              {dir === 'up-down' ? 'Sube y baja' : dir === 'up' ? 'Ascendente' : 'Descendente'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={playScale}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-surface text-xs font-semibold cursor-pointer hover:opacity-90"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Reproducir escala</span>
          </button>
          <button
            type="button"
            onClick={stopSeq}
            className="p-2 rounded-lg border border-line text-muted hover:text-ink cursor-pointer"
            aria-label="Detener"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-subtle/60 border border-line">
        <p className="text-[11px] font-mono uppercase tracking-wide text-muted mb-2.5">
          {topic.lab.scaleLabel ?? 'Escala'} · {pcToKeyLabel(keyPc)}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {sequence.map((midi, i) => (
            <button
              key={`${midi}-${i}`}
              type="button"
              onClick={() => playPianoNote(midi, 0.55)}
              className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-semibold border transition-colors cursor-pointer ${
                activeIdx === i
                  ? 'bg-accent text-white border-accent'
                  : 'bg-surface text-ink border-line hover:border-accent/40'
              }`}
            >
              {midiToLabel(midi)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PatternDrill({
  topic,
  keyPc,
  bpm,
}: {
  topic: Topic;
  keyPc: number;
  bpm: number;
}) {
  const isBrokenIntervals = topic.id === 'mel-broken-intervals';
  const [intervalSpan, setIntervalSpan] = useState<number>(3);
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const timerIdsRef = useRef<number[]>([]);

  const baseMidi = 60 + keyPc;
  const scale = topic.lab.scaleIntervals ?? MAJOR_SCALE;

  const sequence = useMemo(() => {
    if (isBrokenIntervals) {
      const pairs: number[] = [];
      const offset = intervalSpan - 1;
      for (let d = 1; d <= 8; d++) {
        pairs.push(baseMidi + getDegreeOffset(scale, d));
        pairs.push(baseMidi + getDegreeOffset(scale, d + offset));
      }
      return pairs;
    }
    const steps = topic.lab.patternSteps ?? [1, 2, 3, 5];
    if (topic.id === 'mel-slonimsky') {
      return scale.map((st) => baseMidi - 12 + st);
    }
    return steps.map((deg) => baseMidi + getDegreeOffset(scale, deg));
  }, [baseMidi, intervalSpan, isBrokenIntervals, scale, topic.id, topic.lab.patternSteps]);

  const clearTimers = useCallback(() => {
    for (const id of timerIdsRef.current) window.clearTimeout(id);
    timerIdsRef.current = [];
    setActiveIdx(-1);
  }, []);

  const stopSeq = useCallback(() => {
    clearTimers();
    stopAllAudio();
  }, [clearTimers]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, clearTimers);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, clearTimers);
      clearTimers();
    };
  }, [clearTimers]);

  const playPattern = () => {
    stopSeq();
    const stepMs = Math.max(130, Math.round((60000 / bpm) * 0.5));
    playTimedSequence(
      sequence.map((midi, i) => ({
        offset: (i * stepMs) / 1000,
        midis: [midi],
        duration: (stepMs / 1000) * 1.1,
      }))
    );
    sequence.forEach((_, i) => {
      const id = window.setTimeout(() => setActiveIdx(i), i * stepMs);
      timerIdsRef.current.push(id);
    });
    const endId = window.setTimeout(() => setActiveIdx(-1), sequence.length * stepMs + 120);
    timerIdsRef.current.push(endId);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {isBrokenIntervals ? (
          <div className="flex flex-wrap gap-1.5">
            {[2, 3, 4, 5, 6, 7, 8, 10].map((span) => (
              <button
                key={span}
                type="button"
                onClick={() => setIntervalSpan(span)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold cursor-pointer border transition-colors ${
                  intervalSpan === span
                    ? 'bg-accent text-white border-accent'
                    : 'bg-subtle text-muted hover:text-ink border-line'
                }`}
              >
                {span}ª
              </button>
            ))}
          </div>
        ) : (
          <span className="text-xs font-semibold text-ink">
            {topic.lab.patternLabel ?? 'Secuencia melódica'}
          </span>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={playPattern}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-surface text-xs font-semibold cursor-pointer hover:opacity-90"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Escuchar patrón</span>
          </button>
          <button
            type="button"
            onClick={stopSeq}
            className="p-2 rounded-lg border border-line text-muted hover:text-ink cursor-pointer"
            aria-label="Detener"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-4 rounded-xl bg-subtle/60 border border-line">
        {sequence.map((midi, i) => (
          <button
            key={`${midi}-${i}`}
            type="button"
            onClick={() => playPianoNote(midi, 0.55)}
            className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-semibold border cursor-pointer transition-colors ${
              activeIdx === i
                ? 'bg-accent text-white border-accent'
                : 'bg-surface text-ink border-line hover:border-accent/40'
            }`}
          >
            {midiToLabel(midi)}
          </button>
        ))}
      </div>
    </div>
  );
}

function BergonziGroupingsLab({
  topic,
  keyPc,
  bpm,
}: {
  topic: Topic;
  keyPc: number;
  bpm: number;
}) {
  const options = topic.lab.cellOptions ?? ['1-2-3-5', '1-3-2-5', '2-3-5-1', '5-3-2-1'];
  const [selectedCell, setSelectedCell] = useState(options[0]);
  const [chordType, setChordType] = useState<'Maj7' | 'm7' | '7'>('Maj7');

  const scaleByType: Record<'Maj7' | 'm7' | '7', number[]> = {
    Maj7: [0, 2, 4, 5, 7, 9, 11],
    m7: [0, 2, 3, 5, 7, 9, 10],
    '7': [0, 2, 4, 5, 7, 9, 10],
  };

  const chordIntervals: Record<'Maj7' | 'm7' | '7', number[]> = {
    Maj7: [-12, 4, 7, 11],
    m7: [-12, 3, 7, 10],
    '7': [-12, 4, 7, 10],
  };

  const digits = useMemo(
    () =>
      selectedCell
        .split('-')
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n) && n >= 1),
    [selectedCell]
  );

  const cellMidis = useMemo(() => {
    const scale = scaleByType[chordType];
    return digits.map((d) => 60 + keyPc + getDegreeOffset(scale, d));
  }, [chordType, digits, keyPc]);

  const playCell = () => {
    stopAllAudio();
    playChord(
      chordIntervals[chordType].map((st) => 60 + keyPc + st),
      1.8
    );
    const step = Math.max(0.14, (60 / bpm) * 0.5);
    playTimedSequence(
      cellMidis.map((midi, i) => ({
        offset: i * step,
        midis: [midi],
        duration: step * 1.15,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(['Maj7', 'm7', '7'] as const).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setChordType(q)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                chordType === q
                  ? 'bg-ink text-surface border-ink'
                  : 'bg-subtle text-muted hover:text-ink border-line'
              }`}
            >
              {pcToKeyLabel(keyPc)}
              {q}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={playCell}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-surface text-xs font-semibold cursor-pointer hover:opacity-90"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Escuchar célula sobre acorde</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {options.map((cell) => (
          <button
            key={cell}
            type="button"
            onClick={() => setSelectedCell(cell)}
            className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
              selectedCell === cell
                ? 'bg-accent-soft border-accent/40 text-accent'
                : 'bg-surface border-line text-ink hover:border-accent/30'
            }`}
          >
            <div className="font-mono text-sm font-bold">{cell}</div>
            <div className="text-[11px] text-muted mt-0.5">Permutación Bergonzi</div>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 p-3.5 rounded-xl bg-subtle/60 border border-line">
        <span className="text-[11px] font-mono uppercase text-muted mr-1">Notas:</span>
        {cellMidis.map((midi, i) => (
          <button
            key={`${midi}-${i}`}
            type="button"
            onClick={() => playPianoNote(midi, 0.55)}
            className="px-2.5 py-1 rounded-lg bg-surface border border-line font-mono text-xs font-semibold text-ink hover:border-accent/40 cursor-pointer"
          >
            {digits[i]} · {midiToLabel(midi)}
          </button>
        ))}
      </div>
    </div>
  );
}

function BergonziPentatonicLab({ keyPc, bpm }: { keyPc: number; bpm: number }) {
  const overlays = [
    { id: '1', label: 'Desde 1ª (Base)', offset: 0, tensions: '1, 9, 3, 5, 13' },
    { id: '2', label: 'Desde 2ª', offset: 2, tensions: '9, 3, ♯11, 13, 7' },
    { id: '5', label: 'Desde 5ª', offset: 7, tensions: '5, 13, 7, 9, 3' },
    { id: 'b3', label: 'Menor desde ♭3ª', offset: 3, tensions: 'Color alterado / Dorian' },
    { id: 'b7', label: 'Mayor desde ♭7ª', offset: 10, tensions: '♭7, 1, 9, 4, 5' },
  ];
  const [activeId, setActiveId] = useState(overlays[0].id);
  const current = overlays.find((o) => o.id === activeId) ?? overlays[0];

  const isMinorPent = activeId === 'b3';
  const pentIntervals = isMinorPent ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  const notes = pentIntervals.map((st) => 60 + keyPc + current.offset + st);

  const playOverlay = () => {
    stopAllAudio();
    playChord([48 + keyPc, 52 + keyPc, 55 + keyPc, 59 + keyPc], 2.0);
    const step = Math.max(0.15, (60 / bpm) * 0.5);
    playTimedSequence(
      notes.map((midi, i) => ({
        offset: i * step,
        midis: [midi],
        duration: step * 1.2,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {overlays.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setActiveId(o.id)}
            className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
              activeId === o.id
                ? 'bg-accent-soft border-accent/40 text-accent'
                : 'bg-surface border-line text-ink hover:border-accent/30'
            }`}
          >
            <div className="text-xs font-semibold">{o.label}</div>
            <div className="text-[11px] font-mono text-muted mt-0.5">{o.tensions}</div>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-subtle/60 border border-line">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono text-muted mr-1">
            Pentatónica de {pcToKeyLabel(keyPc + current.offset)}:
          </span>
          {notes.map((midi, i) => (
            <button
              key={`${midi}-${i}`}
              type="button"
              onClick={() => playPianoNote(midi, 0.5)}
              className="px-2.5 py-1 rounded-lg bg-surface border border-line font-mono text-xs font-semibold text-ink cursor-pointer"
            >
              {midiToLabel(midi)}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={playOverlay}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-surface text-xs font-semibold cursor-pointer hover:opacity-90"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Escuchar superposición</span>
        </button>
      </div>
    </div>
  );
}

function BergonziBopScaleLab({ keyPc, bpm }: { keyPc: number; bpm: number }) {
  const modes = [
    {
      id: 'dom',
      label: 'Bebop Dominante (8)',
      desc: 'Agrega 7ª mayor entre ♭7 y 1 para alinear 1–3–5–♭7 en tiempo fuerte.',
      intervals: [0, 2, 4, 5, 7, 9, 10, 11, 12],
      passingIndex: 7,
    },
    {
      id: 'maj',
      label: 'Bebop Mayor / 6ª Disminuida',
      desc: 'Escala de Barry Harris: agrega ♭6 entre 5 y 6 (alterna IMaj6 y VIIº7).',
      intervals: [0, 2, 4, 5, 7, 8, 9, 11, 12],
      passingIndex: 5,
    },
  ];
  const [modeId, setModeId] = useState<'dom' | 'maj'>('dom');
  const current = modes.find((m) => m.id === modeId) ?? modes[0];
  const midis = current.intervals.map((st) => 60 + keyPc + st);

  const playLine = () => {
    stopAllAudio();
    const step = Math.max(0.14, (60 / bpm) * 0.5);
    playTimedSequence(
      [...midis, ...midis.slice(0, -1).reverse()].map((midi, i) => ({
        offset: i * step,
        midis: [midi],
        duration: step * 1.1,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeId(m.id as 'dom' | 'maj')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                modeId === m.id
                  ? 'bg-accent-soft border-accent/40 text-accent'
                  : 'bg-subtle text-muted hover:text-ink border-line'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={playLine}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-surface text-xs font-semibold cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Escuchar 8 sonidos</span>
        </button>
      </div>

      <p className="text-xs text-muted">{current.desc}</p>

      <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-subtle/60 border border-line">
        {midis.map((midi, i) => {
          const isPassing = i === current.passingIndex;
          const isStrong = i % 2 === 0;
          return (
            <button
              key={`${midi}-${i}`}
              type="button"
              onClick={() => playPianoNote(midi, 0.5)}
              className={`px-3 py-2 rounded-lg font-mono text-xs font-semibold border cursor-pointer ${
                isPassing
                  ? 'bg-accent text-white border-accent'
                  : isStrong
                    ? 'bg-ink text-surface border-ink'
                    : 'bg-surface text-ink border-line'
              }`}
            >
              <div>{midiToLabel(midi)}</div>
              <div className="text-[10px] opacity-80">
                {isPassing ? 'Cromática' : isStrong ? 'Fuerte' : 'Paso'}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function VoicingDrill({
  topic,
  keyPc,
  bpm,
}: {
  topic: Topic;
  keyPc: number;
  bpm: number;
}) {
  const [arpeggiate, setArpeggiate] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const timerIdsRef = useRef<number[]>([]);
  const chords = topic.lab.chords ?? [
    { symbol: 'Maj7', label: '1-3-5-7', rootOffset: 0, intervals: [0, 4, 7, 11] },
  ];

  const clearTimers = useCallback(() => {
    for (const id of timerIdsRef.current) window.clearTimeout(id);
    timerIdsRef.current = [];
    setActiveIdx(-1);
  }, []);

  const stopSeq = useCallback(() => {
    clearTimers();
    stopAllAudio();
  }, [clearTimers]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, clearTimers);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, clearTimers);
      clearTimers();
    };
  }, [clearTimers]);

  const playOne = (idx: number) => {
    const ch = chords[idx];
    if (!ch) return;
    setActiveIdx(idx);
    const midis = ch.intervals.map((st) => 60 + keyPc + ch.rootOffset + st);
    playChord(midis, 1.8, arpeggiate ? 0.08 : 0);
  };

  const playAll = () => {
    stopSeq();
    const beatMs = Math.max(450, Math.round((60000 / bpm) * 2));
    chords.forEach((ch, idx) => {
      const id = window.setTimeout(() => {
        setActiveIdx(idx);
        const midis = ch.intervals.map((st) => 60 + keyPc + ch.rootOffset + st);
        playChord(midis, (beatMs / 1000) * 1.1, arpeggiate ? 0.08 : 0);
      }, idx * beatMs);
      timerIdsRef.current.push(id);
    });
    const endId = window.setTimeout(() => setActiveIdx(-1), chords.length * beatMs + 100);
    timerIdsRef.current.push(endId);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer">
          <input
            type="checkbox"
            checked={arpeggiate}
            onChange={(e) => setArpeggiate(e.target.checked)}
            className="accent-accent"
          />
          <span>Arpegiar ligeramente</span>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={playAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-surface text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Escuchar secuencia</span>
          </button>
          <button
            type="button"
            onClick={stopSeq}
            className="p-2 rounded-lg border border-line text-muted hover:text-ink cursor-pointer"
            aria-label="Detener"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {chords.map((ch, idx) => {
          const midis = ch.intervals.map((st) => 60 + keyPc + ch.rootOffset + st);
          const rootName = pcToKeyLabel(keyPc + ch.rootOffset);
          return (
            <button
              key={`${ch.symbol}-${idx}`}
              type="button"
              onClick={() => playOne(idx)}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                activeIdx === idx
                  ? 'bg-accent-soft border-accent/50'
                  : 'bg-surface border-line hover:border-accent/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm text-ink">
                  {rootName} · {ch.symbol}
                </span>
                <Volume2 className="w-3.5 h-3.5 text-muted" />
              </div>
              <p className="text-xs font-mono text-accent mt-1">{ch.label}</p>
              <p className="text-[11px] font-mono text-muted mt-1">
                {midis.map((m) => midiToLabel(m)).join(' · ')}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function RhythmLab({ topic, bpm }: { topic: Topic; bpm: number }) {
  const isBombo = topic.id === 'rhy-bombometro';
  const subdivisions = topic.lab.subdivisionSteps ?? [2, 3, 4, 5];
  const labels = topic.lab.subdivisionLabels ?? [];
  const [subIdx, setSubIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);

  const stepsCount = isBombo
    ? 6
    : topic.id === 'rhy-amalgams'
      ? [5, 7, 9][subIdx] ?? 7
      : topic.id === 'rhy-gavin-displacement'
        ? 8
        : subdivisions[subIdx] ?? 4;

  const stopLoop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setActiveStep(-1);
    stepRef.current = 0;
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopLoop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopLoop);
      stopLoop();
    };
  }, [stopLoop]);

  const toggleLoop = () => {
    if (isPlaying) {
      stopLoop();
      return;
    }
    setIsPlaying(true);
    stepRef.current = 0;

    const triggerStep = () => {
      const i = stepRef.current % stepsCount;
      setActiveStep(i);
      if (isBombo) {
        if (i === 0 || i === 3 || i === 5) playBomboParche(i === 3, 0.36);
        else if (i === 2) playBomboAro(true, 0.25);
        else playBomboAro(false, 0.14);
      } else if (topic.id === 'rhy-amalgams') {
        const accents =
          stepsCount === 5 ? [0, 3] : stepsCount === 7 ? [0, 2, 4] : [0, 2, 4, 6];
        if (accents.includes(i)) playPercClave(i === 0, 0.24);
        else playBomboAro(false, 0.12);
      } else if (topic.id === 'rhy-gavin-displacement') {
        if (i % 2 === 1) playPercClave(i === 1, 0.24);
        else playBomboParche(i === 0, 0.16);
      } else {
        if (i === 0) playBomboParche(true, 0.28);
        else playPercClave(false, 0.2);
      }
      stepRef.current = (i + 1) % stepsCount;
    };

    const ms = isBombo
      ? Math.round(60000 / bpm / 2)
      : topic.id === 'rhy-amalgams'
        ? Math.round(60000 / bpm / 2)
        : Math.max(80, Math.round(60000 / bpm / Math.max(1, stepsCount)));

    triggerStep();
    timerRef.current = window.setInterval(triggerStep, ms);
  };

  useEffect(() => {
    if (isPlaying) {
      stopLoop();
    }
    // Reset loop cleanly when user changes subdivision or BPM
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepsCount, bpm]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(labels.length > 0 ? labels : subdivisions.map((s) => `${s} golpes`)).map(
            (lbl, i) => (
              <button
                key={lbl}
                type="button"
                onClick={() => setSubIdx(i)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  subIdx === i
                    ? 'bg-accent-soft border-accent/40 text-accent'
                    : 'bg-subtle text-muted hover:text-ink border-line'
                }`}
              >
                {lbl}
              </button>
            )
          )}
        </div>
        <button
          type="button"
          onClick={toggleLoop}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            isPlaying ? 'bg-accent text-white' : 'bg-ink text-surface'
          }`}
        >
          {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isPlaying ? 'Detener patrón' : 'Reproducir patrón'}</span>
        </button>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-2 p-4 rounded-xl bg-subtle/60 border border-line">
        {Array.from({ length: stepsCount }).map((_, i) => {
          const isAccent = isBombo
            ? i === 0 || i === 3 || i === 5
            : topic.id === 'rhy-amalgams'
              ? (stepsCount === 5 ? [0, 3] : stepsCount === 7 ? [0, 2, 4] : [0, 2, 4, 6]).includes(i)
              : topic.id === 'rhy-gavin-displacement'
                ? i % 2 === 1
                : i === 0;
          const active = activeStep === i;
          return (
            <div
              key={i}
              className={`h-14 rounded-xl border flex flex-col items-center justify-center font-mono text-xs font-bold transition-colors ${
                active
                  ? 'bg-accent text-white border-accent'
                  : isAccent
                    ? 'bg-ink text-surface border-ink'
                    : 'bg-surface text-muted border-line'
              }`}
            >
              <span>{i + 1}</span>
              <span className="text-[10px] opacity-80 font-normal">
                {isBombo ? (isAccent ? 'Parche' : 'Aro') : isAccent ? 'Acento' : '·'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PolyrhythmLab({ topic, bpm }: { topic: Topic; bpm: number }) {
  const presets: Array<[number, number]> = [
    [3, 2],
    [4, 3],
    [5, 4],
    [7, 4],
  ];
  const [ratio, setRatio] = useState<[number, number]>([
    topic.lab.polyA ?? 3,
    topic.lab.polyB ?? 2,
  ]);
  const [muteA, setMuteA] = useState(false);
  const [muteB, setMuteB] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [tick, setTick] = useState(-1);
  const timerRef = useRef<number | null>(null);
  const tickRef = useRef(0);

  const [a, b] = ratio;
  const cycleSteps = a * b;

  const stopLoop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setTick(-1);
    tickRef.current = 0;
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopLoop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopLoop);
      stopLoop();
    };
  }, [stopLoop]);

  useEffect(() => {
    if (isPlaying) stopLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b, bpm]);

  const toggleLoop = () => {
    if (isPlaying) {
      stopLoop();
      return;
    }
    setIsPlaying(true);
    tickRef.current = 0;
    const cycleMs = Math.max(900, Math.round((60000 / bpm) * 2));
    const stepMs = cycleMs / cycleSteps;

    const runStep = () => {
      const i = tickRef.current % cycleSteps;
      setTick(i);
      if (i % b === 0 && !muteA) playPercClave(i === 0, 0.25);
      if (i % a === 0 && !muteB) playBomboParche(i === 0, 0.34);
      tickRef.current = (i + 1) % cycleSteps;
    };

    runStep();
    timerRef.current = window.setInterval(runStep, stepMs);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {presets.map(([pa, pb]) => (
            <button
              key={`${pa}:${pb}`}
              type="button"
              onClick={() => setRatio([pa, pb])}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                a === pa && b === pb
                  ? 'bg-accent text-white border-accent'
                  : 'bg-subtle text-muted hover:text-ink border-line'
              }`}
            >
              {pa}:{pb}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={toggleLoop}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            isPlaying ? 'bg-accent text-white' : 'bg-ink text-surface'
          }`}
        >
          {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isPlaying ? 'Detener' : `Reproducir ${a}:${b}`}</span>
        </button>
      </div>

      <div className="space-y-2.5 p-4 rounded-xl bg-subtle/60 border border-line">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuteA((v) => !v)}
            className={`w-24 text-left text-[11px] font-mono font-semibold cursor-pointer ${
              muteA ? 'text-muted line-through' : 'text-accent'
            }`}
          >
            Voz A ({a})
          </button>
          <div className="flex-1 grid gap-1" style={{ gridTemplateColumns: `repeat(${cycleSteps}, minmax(0, 1fr))` }}>
            {Array.from({ length: cycleSteps }).map((_, i) => {
              const hit = i % b === 0;
              const active = tick === i && hit && !muteA;
              return (
                <div
                  key={i}
                  className={`h-6 rounded-md transition-colors ${
                    active ? 'bg-accent' : hit ? 'bg-accent/35' : 'bg-surface border border-line'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuteB((v) => !v)}
            className={`w-24 text-left text-[11px] font-mono font-semibold cursor-pointer ${
              muteB ? 'text-muted line-through' : 'text-ink'
            }`}
          >
            Voz B ({b})
          </button>
          <div className="flex-1 grid gap-1" style={{ gridTemplateColumns: `repeat(${cycleSteps}, minmax(0, 1fr))` }}>
            {Array.from({ length: cycleSteps }).map((_, i) => {
              const hit = i % a === 0;
              const active = tick === i && hit && !muteB;
              return (
                <div
                  key={i}
                  className={`h-6 rounded-md transition-colors ${
                    active ? 'bg-ink' : hit ? 'bg-ink/35' : 'bg-surface border border-line'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function ColtraneChangesLab({ keyPc, bpm }: { keyPc: number; bpm: number }) {
  const [mode, setMode] = useState<'ii-v-i' | 'tritone' | 'coltrane'>('ii-v-i');
  const [activeBar, setActiveBar] = useState(-1);
  const timerIdsRef = useRef<number[]>([]);

  const bars = useMemo(() => {
    if (mode === 'ii-v-i') {
      return [
        { role: 'IIm7', root: 2, ints: [0, 3, 7, 10], guide: '3ª y 7ª' },
        { role: 'V7', root: 7, ints: [0, 4, 7, 10], guide: '7ª→3ª' },
        { role: 'IMaj7', root: 0, ints: [0, 4, 7, 11], guide: '3ª y 7ª' },
      ];
    }
    if (mode === 'tritone') {
      return [
        { role: 'IIm7', root: 2, ints: [0, 3, 7, 10], guide: '♭3 / ♭7' },
        { role: '♭II7 (Sub)', root: 1, ints: [0, 4, 7, 10], guide: 'Mismo tritono' },
        { role: 'IMaj7', root: 0, ints: [0, 4, 7, 11], guide: 'Resolución' },
      ];
    }
    return [
      { role: 'IMaj7', root: 0, ints: [0, 4, 7, 11], guide: 'Centro 1' },
      { role: '♭VI7', root: 8, ints: [0, 4, 7, 10], guide: '3ª M abajo' },
      { role: '♭VIMaj7', root: 8, ints: [0, 4, 7, 11], guide: 'Centro 2' },
      { role: 'III7', root: 4, ints: [0, 4, 7, 10], guide: '3ª M abajo' },
      { role: 'IIIMaj7', root: 4, ints: [0, 4, 7, 11], guide: 'Centro 3' },
    ];
  }, [mode]);

  const clearTimers = useCallback(() => {
    for (const id of timerIdsRef.current) window.clearTimeout(id);
    timerIdsRef.current = [];
    setActiveBar(-1);
  }, []);

  const stopSeq = useCallback(() => {
    clearTimers();
    stopAllAudio();
  }, [clearTimers]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, clearTimers);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, clearTimers);
      clearTimers();
    };
  }, [clearTimers]);

  const playProg = () => {
    stopSeq();
    const barMs = Math.max(480, Math.round((60000 / bpm) * 2));
    bars.forEach((bar, i) => {
      const id = window.setTimeout(() => {
        setActiveBar(i);
        playChord(
          bar.ints.map((st) => 60 + keyPc + bar.root + st),
          (barMs / 1000) * 1.05
        );
      }, i * barMs);
      timerIdsRef.current.push(id);
    });
    const endId = window.setTimeout(() => setActiveBar(-1), bars.length * barMs + 100);
    timerIdsRef.current.push(endId);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ii-v-i', label: 'II–V–I' },
            { id: 'tritone', label: 'Sustitución Tritonal' },
            { id: 'coltrane', label: 'Ciclo 3ªs Mayores' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id as 'ii-v-i' | 'tritone' | 'coltrane')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                mode === m.id
                  ? 'bg-accent-soft border-accent/40 text-accent'
                  : 'bg-subtle text-muted hover:text-ink border-line'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={playProg}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-surface text-xs font-semibold cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Escuchar enlaces</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {bars.map((bar, i) => {
          const root = pcToKeyLabel(keyPc + bar.root);
          const third = pcToKeyLabel(keyPc + bar.root + bar.ints[1]);
          const seventh = pcToKeyLabel(keyPc + bar.root + bar.ints[3]);
          return (
            <button
              key={`${bar.role}-${i}`}
              type="button"
              onClick={() => {
                setActiveBar(i);
                playChord(
                  bar.ints.map((st) => 60 + keyPc + bar.root + st),
                  1.5
                );
              }}
              className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                activeBar === i
                  ? 'bg-accent-soft border-accent/50'
                  : 'bg-surface border-line hover:border-accent/40'
              }`}
            >
              <div className="font-mono text-[11px] text-muted">{bar.role}</div>
              <div className="font-display font-bold text-base text-ink mt-0.5">{root}</div>
              <div className="text-[11px] font-mono text-accent mt-1">
                3ª {third} · 7ª {seventh}
              </div>
              <div className="text-[10px] text-muted mt-0.5">{bar.guide}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GenericTrainer({ topic }: { topic: Topic }) {
  return (
    <div className="p-4 rounded-xl bg-subtle/60 border border-line space-y-2">
      <div className="text-xs font-semibold text-ink">Guía de práctica activa</div>
      <ul className="space-y-1.5 text-xs text-muted">
        {topic.objectives.map((obj, i) => (
          <li key={i} className="flex items-start gap-2">
            <ArrowUpRight className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
            <span>{obj}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PracticeLab({
  topic,
  activeKeyLabel,
  onChangeKeyLabel,
  onOpenRoutines,
  onOpenLibrary,
}: PracticeLabProps) {
  useStopOnUnmount();

  const metronome = useMetronome(topic.lab.bpmDefault, topic.lab.beatsPerBar ?? 4);
  const activeKeyPc = keyLabelToPc(activeKeyLabel);

  useEffect(() => {
    metronome.stop();
    metronome.setBpm(topic.lab.bpmDefault);
    metronome.setBeatsPerBar(topic.lab.beatsPerBar ?? 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.id]);

  const showKeyPicker = topic.pathId !== 'rhythm';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-wider text-accent">
            Entrenador interactivo
          </p>
          <p className="text-sm text-muted leading-relaxed">{topic.lab.instructions}</p>
        </div>
        <CabinButton
          topic={topic}
          activeKeyPc={activeKeyPc}
          bpm={metronome.bpm}
        />
      </div>

      {showKeyPicker && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono uppercase text-muted mr-1">Tonalidad:</span>
          {KEYS_CHROMATIC.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onChangeKeyLabel(k)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                activeKeyLabel === k
                  ? 'bg-accent text-white border-accent'
                  : 'bg-surface text-muted hover:text-ink border-line'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      )}

      <MetronomeBar
        bpm={metronome.bpm}
        setBpm={metronome.setBpm}
        isRunning={metronome.isRunning}
        toggle={metronome.toggle}
        currentBeat={metronome.currentBeat}
        beatsPerBar={metronome.beatsPerBar}
      />

      <div className="p-4 sm:p-5 rounded-xl bg-surface border border-line">
        {topic.lab.trainer === 'scale_runner' ? (
          <ScaleRunner topic={topic} keyPc={activeKeyPc} bpm={metronome.bpm} />
        ) : topic.lab.trainer === 'pattern_drill' ? (
          <PatternDrill topic={topic} keyPc={activeKeyPc} bpm={metronome.bpm} />
        ) : topic.lab.trainer === 'bergonzi_groupings' ? (
          <BergonziGroupingsLab topic={topic} keyPc={activeKeyPc} bpm={metronome.bpm} />
        ) : topic.lab.trainer === 'bergonzi_pentatonic' ? (
          <BergonziPentatonicLab keyPc={activeKeyPc} bpm={metronome.bpm} />
        ) : topic.lab.trainer === 'bergonzi_bop_scale' ? (
          <BergonziBopScaleLab keyPc={activeKeyPc} bpm={metronome.bpm} />
        ) : topic.lab.trainer === 'voicing_drill' ? (
          <VoicingDrill topic={topic} keyPc={activeKeyPc} bpm={metronome.bpm} />
        ) : topic.lab.trainer === 'rhythm_lab' ? (
          <RhythmLab topic={topic} bpm={metronome.bpm} />
        ) : topic.lab.trainer === 'polyrhythm_lab' ? (
          <PolyrhythmLab topic={topic} bpm={metronome.bpm} />
        ) : topic.lab.trainer === 'coltrane_changes' ? (
          <ColtraneChangesLab keyPc={activeKeyPc} bpm={metronome.bpm} />
        ) : (
          <GenericTrainer topic={topic} />
        )}
      </div>
    </div>
  );
}
