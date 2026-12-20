// src/components/FretboardVisualizer.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  generateFretboardPattern,
  TUNINGS,
  type FretNote,
  type InstrumentPreset,
  type FingeringSystem,
} from '../lib/fretboardEngine';
import * as audioEngine from '../lib/audio';

type LabelMode = 'fingers' | 'notes' | 'degrees' | 'intervals' | 'empty';
type MovementPattern = 'up_down' | 'thirds' | 'groups_3' | 'groups_4' | 'triads';

export interface ScaleEntry {
  id: string;
  name: string;
  intervals: number[];
}

export interface FretboardVisualizerProps {
  rootPitchClass?: number;
  scaleIntervals?: number[];
  scaleName?: string;
  scaleCatalog?: ScaleEntry[];
  instrument?: InstrumentPreset;
  system?: FingeringSystem;
  labelMode?: LabelMode;
  bpm?: number;
  onPlayNote?: (midi: number, durationSec?: number) => void;
  onScaleDetected?: (scale: ScaleEntry | null, rootPitchClass: number) => void;
  leftHanded?: boolean;
  className?: string;
  maxFrets?: number;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const DEFAULT_CATALOG: ScaleEntry[] = [
  { id: 'major',         name: 'Mayor (Jónica)',     intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'minor_nat',     name: 'Menor Natural',      intervals: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'dorian',        name: 'Dórica',             intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'phrygian',      name: 'Frigia',             intervals: [0, 1, 3, 5, 7, 8, 10] },
  { id: 'lydian',        name: 'Lidia',              intervals: [0, 2, 4, 6, 7, 9, 11] },
  { id: 'mixolydian',    name: 'Mixolidia',          intervals: [0, 2, 4, 5, 7, 9, 10] },
  { id: 'locrian',       name: 'Locria',             intervals: [0, 1, 3, 5, 6, 8, 10] },
  { id: 'harmonic_minor', name: 'Menor Armónica',    intervals: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'melodic_minor', name: 'Menor Melódica',     intervals: [0, 2, 3, 5, 7, 9, 11] },
  { id: 'pent_major',    name: 'Pentatónica Mayor',  intervals: [0, 2, 4, 7, 9] },
  { id: 'pent_minor',    name: 'Pentatónica Menor',  intervals: [0, 3, 5, 7, 10] },
  { id: 'blues',         name: 'Blues',              intervals: [0, 3, 5, 6, 7, 10] },
];

const FRET_SPACING = 38;
const STRING_SPACING = 26;
const LABEL_WIDTH = 44;
const TOP_PADDING = 22;
const BOTTOM_PADDING = 28;
const NOTE_RADIUS = 11;

function resolvePlayFn(
  onPlayNote?: (midi: number, durationSec?: number) => void
): ((midi: number, durationSec?: number) => void) | null {
  if (onPlayNote) return onPlayNote;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const engine = audioEngine as any;
  const names = ['playNote', 'playMidiNote', 'playMidi', 'playTone', 'triggerNote', 'playFrequency'];
  for (const name of names) {
    if (typeof engine?.[name] === 'function') {
      return (midi: number, dur?: number) => engine[name](midi, dur);
    }
  }
  return null;
}

function reorderForPattern(notes: FretNote[], pattern: MovementPattern): FretNote[] {
  const n = notes.length;
  if (n === 0) return [];
  switch (pattern) {
    case 'up_down': {
      const down = [...notes].reverse();
      if (down.length > 1 && notes[n - 1].sequenceOrder === down[0].sequenceOrder) down.shift();
      return [...notes, ...down];
    }
    case 'thirds': {
      const out: FretNote[] = [];
      const push = (note: FretNote | undefined) => {
        if (!note) return;
        if (out.length && out[out.length - 1].sequenceOrder === note.sequenceOrder) return;
        out.push(note);
      };
      for (let i = 0; i < n; i++) {
        push(notes[i + 2]);
        push(notes[i + 1]);
      }
      return out;
    }
    case 'groups_3': {
      const out: FretNote[] = [];
      for (let i = 0; i + 2 < n; i++) out.push(notes[i], notes[i + 1], notes[i + 2]);
      return out;
    }
    case 'groups_4': {
      const out: FretNote[] = [];
      for (let i = 0; i + 3 < n; i++) out.push(notes[i], notes[i + 1], notes[i + 2], notes[i + 3]);
      return out;
    }
    case 'triads': {
      const out: FretNote[] = [];
      for (let i = 0; i + 4 < n; i++) out.push(notes[i], notes[i + 2], notes[i + 4]);
      return out;
    }
  }
}

export default function FretboardVisualizer({
  rootPitchClass = 0,
  scaleIntervals = [0, 2, 4, 5, 7, 9, 11],
  scaleName,
  scaleCatalog = DEFAULT_CATALOG,
  instrument: instrumentProp = 'guitar_6',
  system: systemProp = 'all_neck',
  labelMode: labelModeProp = 'fingers',
  bpm: bpmProp = 80,
  onPlayNote,
  onScaleDetected,
  leftHanded = false,
  className = '',
  maxFrets = 24,
}: FretboardVisualizerProps) {
  const [instrument, setInstrument] = useState<InstrumentPreset>(instrumentProp);
  const [system, setSystem] = useState<FingeringSystem>(systemProp);
  const [labelMode, setLabelMode] = useState<LabelMode>(labelModeProp);
  const [bpm, setBpm] = useState(bpmProp);
  const [movement, setMovement] = useState<MovementPattern>('up_down');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeMidi, setActiveMidi] = useState<number | null>(null);
  const [droneOn, setDroneOn] = useState(false);
  const [detectMode, setDetectMode] = useState(false);
  const [selectedFrets, setSelectedFrets] = useState<Array<{ stringIndex: number; fret: number }>>([]);
  const [detectedScales, setDetectedScales] = useState<Array<{ scale: ScaleEntry; root: number; label: string }>>([]);
  const [activeChordDegrees, setActiveChordDegrees] = useState<number[]>([]);

  const playbackRef = useRef<{ stop: () => void } | null>(null);
  const droneRef = useRef<{ stop: () => void } | null>(null);
  const playFn = useMemo(() => resolvePlayFn(onPlayNote), [onPlayNote]);

  const tuning = TUNINGS[instrument];
  const openMidis = tuning.openMidis;
  const numStrings = openMidis.length;

  const notes = useMemo(
    () => generateFretboardPattern(rootPitchClass, scaleIntervals, instrument, system, maxFrets),
    [rootPitchClass, scaleIntervals, instrument, system, maxFrets]
  );

  const playNote = useCallback(
    (midi: number, durationSec = 0.45) => {
      if (playFn) {
        try {
          playFn(midi, durationSec);
        } catch { /* noop */ }
      }
      setActiveMidi(midi);
      window.setTimeout(() => {
        setActiveMidi((cur) => (cur === midi ? null : cur));
      }, durationSec * 1000);
    },
    [playFn]
  );

  const stopPlayback = useCallback(() => {
    if (playbackRef.current) {
      playbackRef.current.stop();
      playbackRef.current = null;
    }
    setIsPlaying(false);
    setActiveMidi(null);
  }, []);

  const startPlayback = useCallback(() => {
    stopPlayback();
    const sequence = reorderForPattern(notes, movement);
    if (sequence.length === 0) return;

    const stepMs = (60 / bpm) * 1000;
    let cancelled = false;
    let timerId: number | null = null;
    let index = 0;

    const tick = () => {
      if (cancelled) return;
      if (index >= sequence.length) {
        setIsPlaying(false);
        setActiveMidi(null);
        playbackRef.current = null;
        return;
      }
      const note = sequence[index++];
      playNote(note.midi, Math.min(0.5, (stepMs / 1000) * 0.85));
      timerId = window.setTimeout(tick, stepMs);
    };

    playbackRef.current = {
      stop: () => {
        cancelled = true;
        if (timerId !== null) window.clearTimeout(timerId);
      },
    };
    setIsPlaying(true);
    tick();
  }, [notes, movement, bpm, playNote, stopPlayback]);

  const startDrone = useCallback(() => {
    if (droneRef.current) droneRef.current.stop();
    if (typeof window === 'undefined') return;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();

    const rootMidi = 48 + rootPitchClass;
    const rootHz = 440 * Math.pow(2, (rootMidi - 69) / 12);
    const fifthHz = rootHz * Math.pow(2, 7 / 12);

    const make = (hz: number, vol: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = hz;
      gain.gain.value = vol;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      return { osc };
    };

    const r = make(rootHz, 0.06);
    const f = make(fifthHz, 0.04);

    droneRef.current = {
      stop: () => {
        try {
          r.osc.stop();
          f.osc.stop();
          ctx.close();
        } catch { /* noop */ }
      },
    };
  }, [rootPitchClass]);

  const stopDrone = useCallback(() => {
    if (droneRef.current) {
      droneRef.current.stop();
      droneRef.current = null;
    }
  }, []);

  useEffect(() => () => { stopPlayback(); stopDrone(); }, [stopPlayback, stopDrone]);
  useEffect(() => { if (droneOn) startDrone(); else stopDrone(); }, [droneOn, startDrone, stopDrone]);

  const runDetection = useCallback(() => {
    if (selectedFrets.length < 3) { setDetectedScales([]); return; }
    const selectedPcs = new Set(
      selectedFrets.map(({ stringIndex, fret }) => (openMidis[stringIndex] + fret) % 12)
    );
    const matches: Array<{ scale: ScaleEntry; root: number; label: string }> = [];
    for (const scale of scaleCatalog) {
      for (let root = 0; root < 12; root++) {
        const scalePcs = new Set(scale.intervals.map((iv) => (root + iv) % 12));
        const contains = [...selectedPcs].every((pc) => scalePcs.has(pc));
        if (contains) {
          matches.push({ scale, root, label: `${NOTE_NAMES[root]} ${scale.name}` });
        }
      }
    }
    setDetectedScales(matches.slice(0, 12));
    if (onScaleDetected) {
      if (matches.length > 0) onScaleDetected(matches[0].scale, matches[0].root);
      else onScaleDetected(null, rootPitchClass);
    }
  }, [selectedFrets, openMidis, scaleCatalog, onScaleDetected, rootPitchClass]);

  const toggleFretSelection = (stringIndex: number, fret: number) => {
    setSelectedFrets((prev) => {
      const exists = prev.findIndex((s) => s.stringIndex === stringIndex && s.fret === fret);
      if (exists >= 0) return prev.filter((_, i) => i !== exists);
      return [...prev, { stringIndex, fret }];
    });
  };

  const diatonicChords = useMemo(() => {
    const n = scaleIntervals.length;
    if (n < 5) return [];
    const out: Array<{ degree: number; name: string; degrees: number[] }> = [];
    for (let i = 0; i < n; i++) {
      const deg2 = (i + 2) % n;
      const deg3 = (i + 4) % n;
      const rootPc = (rootPitchClass + scaleIntervals[i]) % 12;
      const thirdIv = (scaleIntervals[deg2] - scaleIntervals[i] + 12) % 12;
      const fifthIv = (scaleIntervals[deg3] - scaleIntervals[i] + 12) % 12;
      let q = '';
      if (thirdIv === 4 && fifthIv === 7) q = '';
      else if (thirdIv === 3 && fifthIv === 7) q = 'm';
      else if (thirdIv === 3 && fifthIv === 6) q = 'dim';
      else if (thirdIv === 4 && fifthIv === 8) q = 'aug';
      else q = '?';
      out.push({
        degree: i + 1,
        name: `${NOTE_NAMES[rootPc]}${q}`,
        degrees: [i, deg2, deg3],
      });
    }
    return out;
  }, [rootPitchClass, scaleIntervals]);

  const playChord = (chord: { degrees: number[] }) => {
    for (const degIdx of chord.degrees) {
      const iv = scaleIntervals[degIdx];
      const midi = 48 + ((rootPitchClass + iv) % 12);
      playNote(midi, 0.8);
    }
    setActiveChordDegrees(chord.degrees.map((d) => d + 1));
  };

  const highlightedChordMidis = useMemo(() => {
    if (activeChordDegrees.length === 0) return new Set<number>();
    const pcs = new Set<number>();
    for (const deg of activeChordDegrees) {
      const iv = scaleIntervals[deg - 1];
      if (iv !== undefined) pcs.add((rootPitchClass + iv) % 12);
    }
    const midis = new Set<number>();
    for (const open of openMidis) {
      for (let f = 0; f <= maxFrets; f++) {
        const m = open + f;
        if (pcs.has(m % 12)) midis.add(m);
      }
    }
    return midis;
  }, [activeChordDegrees, rootPitchClass, scaleIntervals, openMidis, maxFrets]);

  const svgWidth = LABEL_WIDTH + maxFrets * FRET_SPACING + 24;
  const svgHeight = TOP_PADDING + numStrings * STRING_SPACING + BOTTOM_PADDING;

  const stringY = (s: number) =>
    TOP_PADDING + (leftHanded ? numStrings - 1 - s : s) * STRING_SPACING;

  const fretX = (f: number) => LABEL_WIDTH + f * FRET_SPACING;
  const noteCenterX = (f: number) => fretX(f) - (f === 0 ? 0 : FRET_SPACING / 2);

  const labelFor = (note: FretNote): string => {
    switch (labelMode) {
      case 'fingers': return note.finger > 0 ? String(note.finger) : '';
      case 'notes': return note.noteName;
      case 'degrees': return String(note.degree);
      case 'intervals': return note.intervalLabel;
      case 'empty': return '';
    }
  };

  const fretMarkers = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24].filter((f) => f <= maxFrets);

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <div className="flex flex-wrap gap-3 items-end">
        <label className="flex flex-col text-xs text-slate-400">
          Instrumento
          <select
            value={instrument}
            onChange={(e) => setInstrument(e.target.value as InstrumentPreset)}
            className="mt-1 px-2 py-1 text-sm rounded bg-slate-800 text-slate-100 border border-slate-700"
          >
            <option value="guitar_6">Guitarra 6 cuerdas</option>
            <option value="guitar_7">Guitarra 7 cuerdas</option>
            <option value="drop_d">Guitarra Drop D</option>
            <option value="bass_4">Bajo 4 cuerdas</option>
            <option value="bass_5">Bajo 5 cuerdas</option>
          </select>
        </label>

        <label className="flex flex-col text-xs text-slate-400">
          Sistema de digitación
          <select
            value={system}
            onChange={(e) => setSystem(e.target.value as FingeringSystem)}
            className="mt-1 px-2 py-1 text-sm rounded bg-slate-800 text-slate-100 border border-slate-700"
          >
            <option value="all_neck">Mástil completo</option>
            <option value="pos_1">Posición 1</option>
            <option value="pos_2">Posición 2</option>
            <option value="pos_3">Posición 3</option>
            <option value="pos_4">Posición 4</option>
            <option value="pos_5">Posición 5</option>
            <option value="pos_6">Posición 6</option>
            <option value="pos_7">Posición 7</option>
            <option value="diag_tl_br">Diagonal ↙ (Izq-Arriba → Der-Abajo)</option>
            <option value="diag_tr_bl">Diagonal ↘ (Der-Arriba → Izq-Abajo)</option>
          </select>
        </label>

        <label className="flex flex-col text-xs text-slate-400">
          Etiquetas
          <select
            value={labelMode}
            onChange={(e) => setLabelMode(e.target.value as LabelMode)}
            className="mt-1 px-2 py-1 text-sm rounded bg-slate-800 text-slate-100 border border-slate-700"
          >
            <option value="fingers">Dedos (1-4)</option>
            <option value="notes">Notas</option>
            <option value="degrees">Grados</option>
            <option value="intervals">Intervalos</option>
            <option value="empty">Memoria (vacío)</option>
          </select>
        </label>

        <button
          type="button"
          onClick={() => setDetectMode((v) => !v)}
          className={`px-3 py-1.5 text-xs font-semibold rounded ${
            detectMode
              ? 'bg-amber-500 text-slate-900'
              : 'bg-slate-800 text-slate-100 border border-slate-700'
          }`}
        >
          {detectMode ? 'Modo Detectar: ON' : 'Modo Detectar'}
        </button>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <label className="flex flex-col text-xs text-slate-400">
          Patrón
          <select
            value={movement}
            onChange={(e) => setMovement(e.target.value as MovementPattern)}
            className="mt-1 px-2 py-1 text-sm rounded bg-slate-800 text-slate-100 border border-slate-700"
          >
            <option value="up_down">Subiendo y bajando</option>
            <option value="thirds">Terceras</option>
            <option value="groups_3">Grupos de 3</option>
            <option value="groups_4">Grupos de 4</option>
            <option value="triads">Tríadas (arpegios)</option>
          </select>
        </label>

        <label className="flex flex-col text-xs text-slate-400">
          BPM: {bpm}
          <input
            type="range"
            min={40}
            max={240}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="mt-1 w-32 accent-indigo-500"
          />
        </label>

        <button
          type="button"
          onClick={() => (isPlaying ? stopPlayback() : startPlayback())}
          className={`px-4 py-1.5 text-sm font-semibold rounded ${
            isPlaying ? 'bg-red-600 text-white' : 'bg-indigo-600 text-white'
          }`}
        >
          {isPlaying ? 'Detener' : 'Reproducir'}
        </button>

        <button
          type="button"
          onClick={() => setDroneOn((v) => !v)}
          className={`px-3 py-1.5 text-xs font-semibold rounded ${
            droneOn
              ? 'bg-emerald-500 text-slate-900'
              : 'bg-slate-800 text-slate-100 border border-slate-700'
          }`}
        >
          {droneOn ? 'Drone: ON' : 'Drone (Tónica + 5ª)'}
        </button>

        {!playFn && (
          <span className="text-[10px] text-amber-400">
            Sin función de audio detectada en audio.ts — pasa `onPlayNote`.
          </span>
        )}
      </div>

      <div className="overflow-x-auto bg-slate-900/60 rounded-lg border border-slate-800 p-2">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="select-none"
        >
          {Array.from({ length: maxFrets + 1 }, (_, f) => (
            <line
              key={`fret-${f}`}
              x1={fretX(f)}
              y1={TOP_PADDING - 6}
              x2={fretX(f)}
              y2={svgHeight - BOTTOM_PADDING + 6}
              stroke={f === 0 ? '#e2e8f0' : '#475569'}
              strokeWidth={f === 0 ? 4 : 1.2}
            />
          ))}

          {Array.from({ length: maxFrets + 1 }, (_, f) => (
            <text
              key={`fnum-${f}`}
              x={noteCenterX(f)}
              y={svgHeight - 6}
              textAnchor="middle"
              fontSize="9"
              fill="#64748b"
            >
              {f}
            </text>
          ))}

          {fretMarkers.map((f) => {
            const cx = noteCenterX(f);
            if (f === 12 || f === 24) {
              return (
                <g key={`dot-${f}`}>
                  <circle cx={cx} cy={stringY(0) + STRING_SPACING * 0.75} r={3} fill="#334155" />
                  <circle
                    cx={cx}
                    cy={stringY(numStrings - 1) - STRING_SPACING * 0.75}
                    r={3}
                    fill="#334155"
                  />
                </g>
              );
            }
            const cy = (stringY(0) + stringY(numStrings - 1)) / 2;
            return <circle key={`dot-${f}`} cx={cx} cy={cy} r={3} fill="#334155" />;
          })}

          {openMidis.map((_, s) => (
            <line
              key={`string-${s}`}
              x1={LABEL_WIDTH}
              y1={stringY(s)}
              x2={fretX(maxFrets)}
              y2={stringY(s)}
              stroke="#94a3b8"
              strokeWidth={1 + (numStrings - s) * 0.15}
            />
          ))}

          {openMidis.map((midi, s) => (
            <text
              key={`slabel-${s}`}
              x={LABEL_WIDTH - 12}
              y={stringY(s) + 3.5}
              textAnchor="end"
              fontSize="11"
              fill="#94a3b8"
              fontWeight={600}
            >
              {NOTE_NAMES[midi % 12]}
            </text>
          ))}

          {notes.map((note, i) => {
            const cx = noteCenterX(note.fret);
            const cy = stringY(note.stringIndex);
            const active = activeMidi === note.midi;
            const inChord = highlightedChordMidis.has(note.midi);
            const bg = active
              ? '#facc15'
              : inChord
              ? '#22d3ee'
              : note.isRoot
              ? '#f97316'
              : '#6366f1';
            const textColor = active || inChord || note.isRoot ? '#0f172a' : '#f1f5f9';
            const label = labelFor(note);
            return (
              <g key={`note-${i}`}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={NOTE_RADIUS}
                  fill={bg}
                  stroke={note.isRoot ? '#fed7aa' : 'rgba(255,255,255,0.15)'}
                  strokeWidth={note.isRoot ? 1.5 : 1}
                  onClick={() => playNote(note.midi, 0.5)}
                  style={{ cursor: 'pointer' }}
                />
                {label && (
                  <text
                    x={cx}
                    y={cy + 3.5}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight={700}
                    fill={textColor}
                    pointerEvents="none"
                  >
                    {label}
                  </text>
                )}
              </g>
            );
          })}

          {detectMode &&
            openMidis.map((_, s) =>
              Array.from({ length: maxFrets + 1 }, (_, f) => {
                const cx = noteCenterX(f);
                const cy = stringY(s);
                const isSelected = selectedFrets.some(
                  (sel) => sel.stringIndex === s && sel.fret === f
                );
                const hasNote = notes.some((n) => n.stringIndex === s && n.fret === f);
                return (
                  <circle
                    key={`detect-${s}-${f}`}
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 13 : 9}
                    fill={
                      isSelected
                        ? '#ef4444'
                        : hasNote
                        ? 'rgba(99,102,241,0.35)'
                        : 'transparent'
                    }
                    stroke={hasNote || isSelected ? '#e2e8f0' : 'transparent'}
                    strokeWidth={1}
                    onClick={() => toggleFretSelection(s, f)}
                    style={{ cursor: 'pointer' }}
                  />
                );
              })
            )}
        </svg>
      </div>

      {detectMode && (
        <div className="flex flex-col gap-2 bg-slate-900/60 rounded-lg border border-slate-800 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Notas seleccionadas: {selectedFrets.length}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={runDetection}
                disabled={selectedFrets.length < 3}
                className="px-3 py-1 text-xs font-semibold rounded bg-indigo-600 text-white disabled:opacity-40"
              >
                Detectar escalas
              </button>
              <button
                type="button"
                onClick={() => { setSelectedFrets([]); setDetectedScales([]); }}
                className="px-3 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-100 border border-slate-700"
              >
                Limpiar
              </button>
            </div>
          </div>
          {detectedScales.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {detectedScales.map((match, i) => (
                <span
                  key={`${match.scale.id}-${match.root}-${i}`}
                  className="px-2 py-0.5 text-xs rounded bg-emerald-900/40 text-emerald-200 border border-emerald-800"
                >
                  {match.label}
                </span>
              ))}
            </div>
          )}
          {detectedScales.length === 0 && selectedFrets.length >= 3 && (
            <span className="text-xs text-slate-500">
              Pulsa "Detectar escalas" para buscar coincidencias en el catálogo.
            </span>
          )}
        </div>
      )}

      {diatonicChords.length > 0 && (
        <div className="flex flex-col gap-2 bg-slate-900/60 rounded-lg border border-slate-800 p-3">
          <span className="text-xs text-slate-400">
            Acordes diatónicos{scaleName ? ` · ${scaleName}` : ''}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {diatonicChords.map((chord) => {
              const active =
                activeChordDegrees.length === chord.degrees.length &&
                chord.degrees.every((d) => activeChordDegrees.includes(d + 1));
              return (
                <button
                  key={`chord-${chord.degree}`}
                  type="button"
                  onClick={() => playChord(chord)}
                  className={`px-3 py-1 text-xs font-semibold rounded border ${
                    active
                      ? 'bg-cyan-500 text-slate-900 border-cyan-400'
                      : 'bg-slate-800 text-slate-100 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {chord.degree}. {chord.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}