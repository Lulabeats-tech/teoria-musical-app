// src/components/FretboardVisualizer.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ARTICULATION_MODES,
  generateBassHarmonyPattern,
  generateCampanellaPattern,
  generateDoubleStops,
  generateFretboardPattern,
  generateGuitarDropShape,
  generatePedalMelodyPattern,
  getArticulationMarks,
  POSITION_ZONES,
  TUNINGS,
  type ArticulationMode,
  type BassFingeringStyle,
  type BassHarmonyPreset,
  type DoubleStopInterval,
  type FingeringSystem,
  type FretNote,
  type GuitarStringSet,
  type GuitarVoicingFamily,
  type InstrumentPreset,
  type PolyphonicMode,
  type PositionZone,
} from '../lib/fretboardEngine';
import { pcToCanonicalKey } from '../lib/noteNames';
import * as audioEngine from '../lib/audio';

type LabelMode = 'fingers' | 'notes' | 'degrees' | 'intervals' | 'articulation' | 'empty';
type MovementPattern = 'up_down' | 'thirds' | 'groups_3' | 'groups_4' | 'triads';
type GuitarScaleApproach = 'vertical' | 'horizontal' | 'string_sets' | 'diagonal';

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
  chordMode?: boolean;
  chordIntervals?: number[];
  voicingFamily?: GuitarVoicingFamily;
  stringSet?: GuitarStringSet;
  bassStyle?: BassFingeringStyle;
  bassHarmonyPreset?: BassHarmonyPreset;
  onPlayNote?: (midi: number, durationSec?: number) => void;
  onScaleDetected?: (scale: ScaleEntry | null, rootPitchClass: number) => void;
  onOpenConnections?: () => void;
  leftHanded?: boolean;
  className?: string;
  maxFrets?: number;
  /** External currently-playing concert MIDI notes (highlighted live during score playback) */
  activeMidis?: number[];
}

const DEFAULT_CATALOG: ScaleEntry[] = [
  { id: 'major',          name: 'Mayor (Jónica)',     intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'minor_nat',      name: 'Menor Natural',      intervals: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'dorian',         name: 'Dórica',             intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'phrygian',       name: 'Frigia',             intervals: [0, 1, 3, 5, 7, 8, 10] },
  { id: 'lydian',         name: 'Lidia',              intervals: [0, 2, 4, 6, 7, 9, 11] },
  { id: 'mixolydian',     name: 'Mixolidia',          intervals: [0, 2, 4, 5, 7, 9, 10] },
  { id: 'locrian',        name: 'Locria',             intervals: [0, 1, 3, 5, 6, 8, 10] },
  { id: 'harmonic_minor', name: 'Menor Armónica',     intervals: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'melodic_minor',  name: 'Menor Melódica',     intervals: [0, 2, 3, 5, 7, 9, 11] },
  { id: 'pent_major',     name: 'Pentatónica Mayor',  intervals: [0, 2, 4, 7, 9] },
  { id: 'pent_minor',     name: 'Pentatónica Menor',  intervals: [0, 3, 5, 7, 10] },
  { id: 'blues',          name: 'Blues',              intervals: [0, 3, 5, 6, 7, 10] },
];

const FRET_SPACING = 38;
const STRING_SPACING = 26;
const LABEL_WIDTH = 44;
const TOP_PADDING = 22;
const BOTTOM_PADDING = 28;
const NOTE_RADIUS = 11;
const LS_KEY = 'cm_fretboard_prefs_v2';

interface StoredFretboardPrefs {
  instrument?: InstrumentPreset;
  system?: FingeringSystem;
  labelMode?: LabelMode;
  positionZone?: PositionZone;
  articulation?: ArticulationMode;
  diagonalPattern?: '3nps' | '2_1_2';
  polyphonicMode?: PolyphonicMode;
  doubleStopInterval?: DoubleStopInterval;
}

function readStoredPrefs(): StoredFretboardPrefs {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredFretboardPrefs;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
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

function inferApproachFromSystem(sys: FingeringSystem): GuitarScaleApproach {
  if (sys === 'horiz_1' || sys === 'horiz_2') return 'horizontal';
  if (sys.startsWith('set_')) return 'string_sets';
  if (sys === 'diag_tl_br' || sys === 'diag_tr_bl') return 'diagonal';
  return 'vertical';
}

export default function FretboardVisualizer({
  rootPitchClass = 0,
  scaleIntervals = [0, 2, 4, 5, 7, 9, 11],
  scaleName,
  scaleCatalog = DEFAULT_CATALOG,
  instrument: instrumentProp,
  system: systemProp,
  labelMode: labelModeProp,
  bpm: bpmProp = 84,
  chordMode = false,
  chordIntervals = [0, 4, 7, 11],
  voicingFamily: voicingFamilyProp = 'drop2',
  stringSet: stringSetProp = '1-2-3-4',
  bassStyle: bassStyleProp = 'upright_simandl',
  bassHarmonyPreset: bassHarmonyProp = 'tenths',
  onPlayNote,
  onScaleDetected,
  onOpenConnections,
  leftHanded = false,
  className = '',
  maxFrets = 24,
  activeMidis,
}: FretboardVisualizerProps) {
  const stored = useMemo(() => readStoredPrefs(), []);

  const [instrument, setInstrument] = useState<InstrumentPreset>(
    instrumentProp ?? (stored.instrument && stored.instrument in TUNINGS ? stored.instrument : 'guitar_6')
  );
  const [system, setSystem] = useState<FingeringSystem>(systemProp ?? stored.system ?? 'pos_1');
  const [labelMode, setLabelMode] = useState<LabelMode>(labelModeProp ?? stored.labelMode ?? 'fingers');
  const [positionZone, setPositionZone] = useState<PositionZone>(stored.positionZone ?? 'open');
  const [singleStringNum, setSingleStringNum] = useState<number>(2);
  const [stringPairKey, setStringPairKey] = useState<string>('3-2');
  const [diagonalPattern, setDiagonalPattern] = useState<'3nps' | '2_1_2'>(stored.diagonalPattern ?? '3nps');
  const [articulation, setArticulation] = useState<ArticulationMode>(stored.articulation ?? 'alt_pick');
  const [polyphonicMode, setPolyphonicMode] = useState<PolyphonicMode>(stored.polyphonicMode ?? 'single');
  const [doubleStopInterval, setDoubleStopInterval] = useState<DoubleStopInterval>(stored.doubleStopInterval ?? '3rds');
  const [bpm, setBpm] = useState(bpmProp);
  const [movement, setMovement] = useState<MovementPattern>('up_down');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeMidi, setActiveMidi] = useState<number | null>(null);
  const [droneOn, setDroneOn] = useState(false);
  const [detectMode, setDetectMode] = useState(false);
  const [selectedFrets, setSelectedFrets] = useState<Array<{ stringIndex: number; fret: number }>>([]);
  const [detectedScales, setDetectedScales] = useState<Array<{ scale: ScaleEntry; root: number; label: string }>>([]);
  const [activeChordDegrees, setActiveChordDegrees] = useState<number[]>([]);

  // Instrument-specific physical controls
  const [guitarChordOverlay, setGuitarChordOverlay] = useState<boolean>(chordMode);
  const [voicingFamily, setVoicingFamily] = useState<GuitarVoicingFamily>(voicingFamilyProp);
  const [stringSet, setStringSet] = useState<GuitarStringSet>(stringSetProp);
  const [inversion, setInversion] = useState<number>(0);
  const [chordQuality, setChordQuality] = useState<string>('maj7');

  const CHORD_QUALITY_OPTIONS = [
    { id: 'maj7', label: 'Maj7', intervals: [0, 4, 7, 11] },
    { id: 'm7', label: 'm7', intervals: [0, 3, 7, 10] },
    { id: 'dom7', label: '7 (Dominante)', intervals: [0, 4, 7, 10] },
    { id: 'm7b5', label: 'm7♭5', intervals: [0, 3, 6, 10] },
    { id: 'dim7', label: 'dim7', intervals: [0, 3, 6, 9] },
    { id: 'maj9', label: 'Maj9 (sin 5ª)', intervals: [0, 4, 10, 14] },
  ];

  const effectiveChordIntervals = useMemo(() => {
    const found = CHORD_QUALITY_OPTIONS.find((c) => c.id === chordQuality);
    return found ? found.intervals : (chordIntervals.length >= 3 ? chordIntervals : [0, 4, 7, 11]);
  }, [chordQuality, chordIntervals]);

  const [bassStyle, setBassStyle] = useState<BassFingeringStyle>(bassStyleProp);
  const [bassHarmonyMode, setBassHarmonyMode] = useState<boolean>(chordMode);
  const [bassHarmonyPreset, setBassHarmonyPreset] = useState<BassHarmonyPreset>(bassHarmonyProp);

  // Sync explicit external props when Cabina preloads a topic
  useEffect(() => { if (instrumentProp) setInstrument(instrumentProp); }, [instrumentProp]);
  useEffect(() => { if (systemProp) setSystem(systemProp); }, [systemProp]);
  useEffect(() => { setBpm(bpmProp); }, [bpmProp]);
  useEffect(() => { setGuitarChordOverlay(chordMode); setBassHarmonyMode(chordMode); }, [chordMode]);
  useEffect(() => { setVoicingFamily(voicingFamilyProp); }, [voicingFamilyProp]);
  useEffect(() => { setStringSet(stringSetProp); }, [stringSetProp]);
  useEffect(() => { setBassStyle(bassStyleProp); }, [bassStyleProp]);
  useEffect(() => { setBassHarmonyPreset(bassHarmonyProp); }, [bassHarmonyProp]);

  // Persist user preferences defensively
  useEffect(() => {
    try {
      window.localStorage.setItem(
        LS_KEY,
        JSON.stringify({
          instrument,
          system,
          labelMode,
          positionZone,
          articulation,
          diagonalPattern,
          polyphonicMode,
          doubleStopInterval,
        })
      );
    } catch {
      // ignore quota/private-mode errors
    }
  }, [instrument, system, labelMode, positionZone, articulation, diagonalPattern, polyphonicMode, doubleStopInterval]);

  const schedulerRef = useRef<audioEngine.AudioPrecisionScheduler | null>(null);

  const tuning = TUNINGS[instrument];
  const openMidis = tuning.openMidis;
  const numStrings = openMidis.length;
  const isBass = tuning.isBass;

  const stringPair = useMemo<[number, number]>(() => {
    const parts = stringPairKey.split('-').map((n) => parseInt(n, 10));
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      return [
        Math.max(1, Math.min(numStrings, parts[0])),
        Math.max(1, Math.min(numStrings, parts[1])),
      ];
    }
    return isBass ? [2, 1] : [3, 2];
  }, [stringPairKey, numStrings, isBass]);

  const availablePairs = useMemo(() => {
    const pairs: string[] = [];
    for (let s = numStrings; s >= 2; s--) {
      pairs.push(`${s}-${s - 1}`);
    }
    return pairs;
  }, [numStrings]);

  const scaleApproach = inferApproachFromSystem(system);

  const guitarDropNotes = useMemo(() => {
    if (isBass || !guitarChordOverlay) return [];
    return generateGuitarDropShape(rootPitchClass, effectiveChordIntervals, instrument, voicingFamily, stringSet, inversion);
  }, [isBass, guitarChordOverlay, effectiveChordIntervals, rootPitchClass, instrument, voicingFamily, stringSet, inversion]);

  const bassHarmonyNotes = useMemo(() => {
    if (!isBass || !bassHarmonyMode) return [];
    const intervals = chordIntervals.length >= 3 ? chordIntervals : scaleIntervals;
    return generateBassHarmonyPattern(rootPitchClass, intervals, instrument, bassHarmonyPreset, bassStyle);
  }, [isBass, bassHarmonyMode, chordIntervals, scaleIntervals, rootPitchClass, instrument, bassHarmonyPreset, bassStyle]);

  const scaleNotes = useMemo(() => {
    if (polyphonicMode === 'double_stops') {
      return generateDoubleStops(rootPitchClass, scaleIntervals, instrument, doubleStopInterval, positionZone, articulation);
    }
    if (polyphonicMode === 'campanella') {
      return generateCampanellaPattern(rootPitchClass, scaleIntervals, instrument, positionZone);
    }
    if (polyphonicMode === 'pedal_melody') {
      return generatePedalMelodyPattern(rootPitchClass, scaleIntervals, instrument);
    }
    return generateFretboardPattern(rootPitchClass, scaleIntervals, instrument, system, maxFrets, bassStyle, {
      positionZone,
      singleStringNum,
      stringPair,
      diagonalPattern,
      articulation,
    });
  }, [
    polyphonicMode,
    doubleStopInterval,
    rootPitchClass,
    scaleIntervals,
    instrument,
    system,
    maxFrets,
    bassStyle,
    positionZone,
    singleStringNum,
    stringPair,
    diagonalPattern,
    articulation,
  ]);

  const notes = useMemo(() => {
    if (!isBass && guitarChordOverlay && guitarDropNotes.length > 0) return guitarDropNotes;
    if (isBass && bassHarmonyMode && bassHarmonyNotes.length > 0) return bassHarmonyNotes;
    return scaleNotes;
  }, [isBass, guitarChordOverlay, guitarDropNotes, bassHarmonyMode, bassHarmonyNotes, scaleNotes]);

  const articulationSummary = useMemo(
    () => getArticulationMarks(notes.slice(0, 8), articulation).join(' · '),
    [notes, articulation]
  );

  const playSingleOrPair = useCallback(
    (midi: number, durationSec = 0.55, pairedMidi?: number, scheduledTime?: number) => {
      if (isBass) {
        audioEngine.playBassNote(midi, durationSec, 0, 0.26, scheduledTime);
        if (pairedMidi !== undefined) {
          audioEngine.playBassNote(pairedMidi, durationSec, 0, 0.22, scheduledTime);
        }
      } else if (onPlayNote && scheduledTime === undefined && pairedMidi === undefined) {
        try {
          onPlayNote(midi, durationSec);
        } catch {
          audioEngine.playGuitarNote(midi, durationSec, 0, 0.22, scheduledTime);
        }
      } else {
        audioEngine.playGuitarNote(midi, durationSec, 0, 0.22, scheduledTime);
        if (pairedMidi !== undefined) {
          audioEngine.playGuitarNote(pairedMidi, durationSec * 1.15, 0, 0.18, scheduledTime);
        }
      }
    },
    [isBass, onPlayNote]
  );

  const playNote = useCallback(
    (midi: number, durationSec = 0.5, pairedMidi?: number) => {
      playSingleOrPair(midi, durationSec, pairedMidi);
      setActiveMidi(midi);
      audioEngine.registerAudioTimeout(() => {
        setActiveMidi((cur) => (cur === midi ? null : cur));
      }, Math.round(durationSec * 1000));
    },
    [playSingleOrPair]
  );

  const handlePlayIiVI = useCallback(() => {
    const iiNotes = generateGuitarDropShape((rootPitchClass + 2) % 12, [0, 3, 7, 10], instrument, voicingFamily, stringSet, inversion);
    const vNotes = generateGuitarDropShape((rootPitchClass + 7) % 12, [0, 4, 7, 10], instrument, voicingFamily, stringSet, inversion);
    const iNotes = generateGuitarDropShape(rootPitchClass, effectiveChordIntervals, instrument, voicingFamily, stringSet, inversion);

    const playSet = (list: FretNote[], delayMs: number) => {
      audioEngine.registerAudioTimeout(() => {
        list.forEach((n, idx) => audioEngine.playGuitarNote(n.midi, 0.85, idx * 0.025, 0.16));
        if (list[0]) {
          setActiveMidi(list[0].midi);
          audioEngine.registerAudioTimeout(() => setActiveMidi(null), 700);
        }
      }, delayMs);
    };
    playSet(iiNotes, 0);
    playSet(vNotes, 900);
    playSet(iNotes, 1800);
  }, [rootPitchClass, instrument, voicingFamily, stringSet, inversion, effectiveChordIntervals]);

  const playActiveShape = useCallback(
    (arpeggiate = false) => {
      const target = notes.slice().sort((a, b) => a.midi - b.midi);
      if (target.length === 0) return;
      target.forEach((n, i) => {
        const offset = i * (arpeggiate ? 0.18 : 0.028);
        if (isBass) {
          audioEngine.playBassNote(n.midi, arpeggiate ? 0.65 : 1.15, offset, 0.24);
        } else {
          audioEngine.playGuitarNote(n.midi, arpeggiate ? 0.72 : 1.25, offset, 0.18);
        }
      });
    },
    [notes, isBass]
  );

  const stopPlayback = useCallback(() => {
    if (schedulerRef.current) {
      schedulerRef.current.stop();
      schedulerRef.current = null;
    }
    setIsPlaying(false);
    setActiveMidi(null);
  }, []);

  const startPlayback = useCallback(() => {
    stopPlayback();
    const sequence = reorderForPattern(notes, movement);
    if (sequence.length === 0) return;

    const sched = new audioEngine.AudioPrecisionScheduler({
      bpm,
      swingFactor: 0.5,
      metroSound: 'silent',
      bpmLadder: false,
      subdivisionsPerBeat: 1,
      onStep: ({ stepIndex, audioTime }) => {
        const note = sequence[stepIndex];
        if (!note) return;
        setActiveMidi(note.midi);
        const dur = note.letRing ? 1.45 : Math.min(0.65, (60 / bpm) * 0.9);
        playSingleOrPair(note.midi, dur, note.pairedMidi, audioTime);
      },
    });
    schedulerRef.current = sched;
    setIsPlaying(true);
    sched.start(sequence.length, 0);
  }, [notes, movement, bpm, playSingleOrPair, stopPlayback]);

  // Global STOP_ALL_AUDIO_EVENT cleanup + shared audio.ts Drone (no raw AudioContext leak!)
  useEffect(() => {
    const onStop = () => {
      stopPlayback();
      setDroneOn(false);
      audioEngine.stopDrone();
    };
    window.addEventListener(audioEngine.STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(audioEngine.STOP_ALL_AUDIO_EVENT, onStop);
      stopPlayback();
      audioEngine.stopDrone();
    };
  }, [stopPlayback]);

  useEffect(() => {
    if (droneOn) {
      audioEngine.startDrone(rootPitchClass, true, 0.11);
    } else {
      audioEngine.stopDrone();
    }
  }, [droneOn, rootPitchClass]);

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
          matches.push({ scale, root, label: `${pcToCanonicalKey(root)} ${scale.name}` });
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
        name: `${pcToCanonicalKey(rootPc)}${q}`,
        degrees: [i, deg2, deg3],
      });
    }
    return out;
  }, [rootPitchClass, scaleIntervals]);

  const playChordDegree = (chord: { degrees: number[] }) => {
    chord.degrees.forEach((degIdx, i) => {
      const iv = scaleIntervals[degIdx];
      const midi = (isBass ? 36 : 48) + ((rootPitchClass + iv) % 12);
      playSingleOrPair(midi, 0.85, undefined, undefined);
      if (i === 0) setActiveMidi(midi);
    });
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
  const stringY = (s: number) => TOP_PADDING + (leftHanded ? numStrings - 1 - s : s) * STRING_SPACING;
  const fretX = (f: number) => LABEL_WIDTH + f * FRET_SPACING;
  const noteCenterX = (f: number) => fretX(f) - (f === 0 ? 0 : FRET_SPACING / 2);

  const labelFor = (note: FretNote): string => {
    if (labelMode === 'articulation') return note.articulation ?? 'Π';
    if (note.roleTag && labelMode === 'intervals') return note.roleTag;
    switch (labelMode) {
      case 'fingers': return note.finger > 0 ? String(note.finger) : '0';
      case 'notes': return note.noteName;
      case 'degrees': return String(note.degree);
      case 'intervals': return note.intervalLabel;
      case 'empty': return '';
    }
  };

  const fretMarkers = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24].filter((f) => f <= maxFrets);

  return (
    <div className={`flex flex-col gap-3.5 ${className}`}>
      {/* Instrument & Primary Controls */}
      <div className="flex flex-wrap gap-3 items-end justify-between">
        <div className="flex flex-wrap gap-3 items-end">
          <label className="flex flex-col text-xs font-medium text-muted">
            Instrumento / Afinación
            <select
              value={instrument}
              onChange={(e) => {
                const nextInst = e.target.value as InstrumentPreset;
                setInstrument(nextInst);
                if (nextInst === 'bass_4' || nextInst === 'bass_5') {
                  setSystem('bass_low_pos');
                  setSingleStringNum(1);
                  setStringPairKey('2-1');
                } else {
                  if (system.startsWith('bass_')) setSystem('pos_1');
                  setSingleStringNum(2);
                  setStringPairKey('3-2');
                }
              }}
              className="mt-1 px-2.5 py-1.5 text-sm rounded-lg bg-surface text-ink border border-line focus:border-accent focus:outline-none"
            >
              <option value="guitar_6">Guitarra 6 cuerdas (EADGBE)</option>
              <option value="guitar_7">Guitarra 7 cuerdas (BEADGBE)</option>
              <option value="drop_d">Guitarra Drop D (DADGBE)</option>
              <option value="bass_4">Bajo 4 cuerdas (EADG)</option>
              <option value="bass_5">Bajo 5 cuerdas (BEADG)</option>
            </select>
          </label>

          {!isBass ? (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg border border-line">
              <button
                type="button"
                onClick={() => setGuitarChordOverlay(false)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  !guitarChordOverlay ? 'bg-surface text-accent shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                Geometría y Escalas
              </button>
              <button
                type="button"
                onClick={() => setGuitarChordOverlay(true)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  guitarChordOverlay ? 'bg-amber-500 text-white shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                Drops, Tríadas y Sistema V
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg border border-line">
              <button
                type="button"
                onClick={() => setBassHarmonyMode(false)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  !bassHarmonyMode ? 'bg-surface text-accent shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                Escalas y Posiciones
              </button>
              <button
                type="button"
                onClick={() => setBassHarmonyMode(true)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  bassHarmonyMode ? 'bg-amber-500 text-white shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                Armonía en Registro Grave
              </button>
            </div>
          )}

          <label className="flex flex-col text-xs font-medium text-muted">
            Etiquetas
            <select
              value={labelMode}
              onChange={(e) => setLabelMode(e.target.value as LabelMode)}
              className="mt-1 px-2.5 py-1.5 text-sm rounded-lg bg-surface text-ink border border-line focus:border-accent focus:outline-none"
            >
              <option value="fingers">Dedos (1–4)</option>
              <option value="notes">Notas (C, Eb, G)</option>
              <option value="degrees">Grados (1, 3, 5)</option>
              <option value="intervals">Intervalos / Roles</option>
              <option value="articulation">Articulación (Π/V · p-i-m-a)</option>
              <option value="empty">Memoria (vacío)</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setDetectMode((v) => !v)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
              detectMode
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-surface text-ink border-line hover:border-accent/50'
            }`}
          >
            {detectMode ? 'Detectar: ON' : 'Modo Detectar'}
          </button>
        </div>

        {onOpenConnections && (
          <button
            type="button"
            onClick={onOpenConnections}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-accent-soft text-accent border border-accent/25 hover:bg-accent/15 cursor-pointer whitespace-nowrap transition-colors"
          >
            Ver en Piano / Bajo / Melódicos
          </button>
        )}
      </div>

      {/* Geometry, Position Zone, Polyphonic & Articulation Selector (Scale Mode) */}
      {!guitarChordOverlay && !bassHarmonyMode && (
        <div className="flex flex-col gap-2.5 p-3 rounded-xl bg-subtle/70 border border-line text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-muted mr-1">Geometría:</span>
            {([
              { id: 'pos_1' as FingeringSystem, label: 'Vertical (Box)' },
              { id: 'horiz_1' as FingeringSystem, label: 'Horizontal 1 cda.' },
              { id: 'horiz_2' as FingeringSystem, label: 'Horizontal 2 cdas.' },
              { id: 'diag_tl_br' as FingeringSystem, label: 'Diagonal ↘' },
              { id: 'diag_tr_bl' as FingeringSystem, label: 'Diagonal Inv. ↙' },
              { id: 'set_skip' as FingeringSystem, label: 'Saltos de cuerda' },
              { id: 'all_neck' as FingeringSystem, label: 'Todo el mástil' },
            ]).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setPolyphonicMode('single');
                  setSystem(g.id);
                }}
                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer whitespace-nowrap transition ${
                  polyphonicMode === 'single' && system === g.id
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface text-ink border-line hover:border-accent/50'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Position zone selector */}
            <label className="inline-flex items-center gap-1.5 text-muted font-medium">
              <span>Zona:</span>
              <select
                value={positionZone}
                onChange={(e) => setPositionZone(e.target.value as PositionZone)}
                className="px-2 py-1 rounded-lg bg-surface text-ink border border-line font-medium"
              >
                {POSITION_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>{z.label}</option>
                ))}
              </select>
            </label>

            {system === 'horiz_1' && polyphonicMode === 'single' && (
              <label className="inline-flex items-center gap-1.5 text-muted font-medium">
                <span>Cuerda:</span>
                <select
                  value={singleStringNum}
                  onChange={(e) => setSingleStringNum(Number(e.target.value))}
                  className="px-2 py-1 rounded-lg bg-surface text-ink border border-line font-mono"
                >
                  {Array.from({ length: numStrings }, (_, i) => i + 1).map((sn) => (
                    <option key={sn} value={sn}>{sn}ª ({pcToCanonicalKey(openMidis[numStrings - sn] % 12)})</option>
                  ))}
                </select>
              </label>
            )}

            {system === 'horiz_2' && polyphonicMode === 'single' && (
              <label className="inline-flex items-center gap-1.5 text-muted font-medium">
                <span>Par:</span>
                <select
                  value={stringPairKey}
                  onChange={(e) => setStringPairKey(e.target.value)}
                  className="px-2 py-1 rounded-lg bg-surface text-ink border border-line font-mono"
                >
                  {availablePairs.map((pair) => (
                    <option key={pair} value={pair}>Cuerdas {pair}</option>
                  ))}
                </select>
              </label>
            )}

            {scaleApproach === 'diagonal' && system === 'diag_tl_br' && polyphonicMode === 'single' && (
              <div className="inline-flex items-center gap-1">
                {([
                  { id: '3nps' as const, label: '3 notas/cda' },
                  { id: '2_1_2' as const, label: '2-1-2' },
                ]).map((dp) => (
                  <button
                    key={dp.id}
                    type="button"
                    onClick={() => setDiagonalPattern(dp.id)}
                    className={`px-2 py-1 rounded-md border font-semibold cursor-pointer ${
                      diagonalPattern === dp.id
                        ? 'bg-accent text-white border-accent'
                        : 'bg-surface text-muted border-line'
                    }`}
                  >
                    {dp.label}
                  </button>
                ))}
              </div>
            )}

            {/* Polyphonic modes */}
            <label className="inline-flex items-center gap-1.5 text-muted font-medium">
              <span>Modo:</span>
              <select
                value={polyphonicMode}
                onChange={(e) => setPolyphonicMode(e.target.value as PolyphonicMode)}
                className="px-2 py-1 rounded-lg bg-surface text-ink border border-line font-medium"
              >
                <option value="single">Monofónico</option>
                <option value="double_stops">Double Stops (Dobles cuerdas)</option>
                <option value="campanella">Campanella (let ring)</option>
                <option value="pedal_melody">Bajo Pedal + Melodía</option>
              </select>
            </label>

            {polyphonicMode === 'double_stops' && (
              <div className="inline-flex items-center gap-1">
                {(['3rds', '6ths', '10ths'] as DoubleStopInterval[]).map((iv) => (
                  <button
                    key={iv}
                    type="button"
                    onClick={() => setDoubleStopInterval(iv)}
                    className={`px-2 py-1 rounded-md border font-semibold cursor-pointer ${
                      doubleStopInterval === iv
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-surface text-muted border-line'
                    }`}
                  >
                    {iv === '3rds' ? '3ªs' : iv === '6ths' ? '6ªs' : '10ªs'}
                  </button>
                ))}
              </div>
            )}

            {/* Articulation selector */}
            <label className="inline-flex items-center gap-1.5 text-muted font-medium">
              <span>Articulación:</span>
              <select
                value={articulation}
                onChange={(e) => setArticulation(e.target.value as ArticulationMode)}
                className="px-2 py-1 rounded-lg bg-surface text-ink border border-line font-medium"
              >
                {ARTICULATION_MODES.map((am) => (
                  <option key={am.id} value={am.id}>{am.label} ({am.badge})</option>
                ))}
              </select>
            </label>
          </div>

          {articulationSummary && (
            <div className="text-[11px] font-mono text-muted">
              Patrón derecha sugerido: <strong className="text-ink">{articulationSummary}</strong>
            </div>
          )}
        </div>
      )}

      {/* Guitar Voicings Bar */}
      {!isBass && guitarChordOverlay && (
        <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-subtle/70 border border-line">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: 'triads' as GuitarVoicingFamily, label: 'Tríadas' },
              { id: 'drop2' as GuitarVoicingFamily, label: 'Drop 2' },
              { id: 'drop3' as GuitarVoicingFamily, label: 'Drop 3' },
              { id: 'drop24' as GuitarVoicingFamily, label: 'Drop 2+4' },
              { id: 'system_v' as GuitarVoicingFamily, label: 'Sistema V' },
            ].map((fam) => (
              <button
                key={fam.id}
                type="button"
                onClick={() => setVoicingFamily(fam.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap transition-colors ${
                  voicingFamily === fam.id
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-surface text-muted border-line hover:text-ink'
                }`}
              >
                {fam.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Calidad de acorde"
            value={chordQuality}
            onChange={(e) => setChordQuality(e.target.value)}
            className="px-2.5 py-1 text-xs rounded-lg bg-surface text-ink font-semibold border border-line"
          >
            {CHORD_QUALITY_OPTIONS.map((cq) => (
              <option key={cq.id} value={cq.id}>Acorde: {cq.label}</option>
            ))}
          </select>

          <select
            aria-label="Set de cuerdas"
            value={stringSet}
            onChange={(e) => setStringSet(e.target.value as GuitarStringSet)}
            className="px-2.5 py-1 text-xs rounded-lg bg-surface text-ink border border-line"
          >
            <option value="1-2-3">Cuerdas 1-2-3</option>
            <option value="2-3-4">Cuerdas 2-3-4</option>
            <option value="3-4-5">Cuerdas 3-4-5</option>
            <option value="4-5-6">Cuerdas 4-5-6</option>
            <option value="1-2-3-4">Set 1-2-3-4</option>
            <option value="2-3-4-5">Set 2-3-4-5</option>
            <option value="3-4-5-6">Set 3-4-5-6</option>
            {numStrings >= 7 && <option value="4-5-6-7">Set 4-5-6-7 (7ª cda)</option>}
            <option value="skip">Saltos de cuerda</option>
          </select>

          <div className="flex items-center gap-1">
            {[0, 1, 2, 3].map((inv) => (
              <button
                key={inv}
                type="button"
                onClick={() => setInversion(inv)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                  inversion === inv
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface text-muted border-line hover:text-ink'
                }`}
              >
                {inv === 0 ? 'Fund.' : `${inv}ª inv`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => playActiveShape(false)}
            className="px-3 py-1 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
          >
            Sonar acorde
          </button>
          <button
            type="button"
            onClick={() => playActiveShape(true)}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-surface text-ink border border-line hover:border-accent/50 cursor-pointer"
          >
            Arpegiar
          </button>
          <button
            type="button"
            onClick={handlePlayIiVI}
            className="px-3 py-1 text-xs font-semibold rounded-lg bg-accent text-white hover:bg-accent-hover cursor-pointer"
          >
            Enlazar II–V–I
          </button>
        </div>
      )}

      {/* Bass Controls */}
      {isBass && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-subtle/70 border border-line">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted font-medium mr-1">Digitación:</span>
            <button
              type="button"
              onClick={() => setBassStyle('upright_simandl')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                bassStyle === 'upright_simandl' ? 'bg-accent text-white border-accent' : 'bg-surface text-muted border-line'
              }`}
            >
              Contrabajo Simandl (1-2-4)
            </button>
            <button
              type="button"
              onClick={() => setBassStyle('electric_1fpf')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                bassStyle === 'electric_1fpf' ? 'bg-accent text-white border-accent' : 'bg-surface text-muted border-line'
              }`}
            >
              Eléctrico (1-2-3-4)
            </button>
          </div>

          {!bassHarmonyMode ? (
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: 'bass_low_pos' as FingeringSystem, label: 'Posición grave (0–5)' },
                { id: 'horiz_2' as FingeringSystem, label: 'Horizontal' },
                { id: 'bass_octaves' as FingeringSystem, label: 'Conexión octavas' },
                { id: 'all_neck' as FingeringSystem, label: 'Mástil completo' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSystem(s.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                    system === s.id ? 'bg-accent text-white border-accent' : 'bg-surface text-muted border-line'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'tenths' as BassHarmonyPreset, label: '10ªs abiertas' },
                { id: 'shell_high' as BassHarmonyPreset, label: 'Shell medio-agudo' },
                { id: 'guide_tones' as BassHarmonyPreset, label: 'Fund + 3ª/7ª guía' },
                { id: 'walking' as BassHarmonyPreset, label: 'Walking Bass' },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBassHarmonyPreset(preset.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                    bassHarmonyPreset === preset.id ? 'bg-amber-500 text-white border-amber-500' : 'bg-surface text-muted border-line'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => playActiveShape(bassHarmonyPreset === 'walking')}
                className="px-3 py-1 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
              >
                Sonar
              </button>
            </div>
          )}
        </div>
      )}

      {/* Playback Controls */}
      <div className="flex flex-wrap gap-3 items-end">
        <label className="flex flex-col text-xs font-medium text-muted">
          Patrón
          <select
            value={movement}
            onChange={(e) => setMovement(e.target.value as MovementPattern)}
            className="mt-1 px-2.5 py-1.5 text-sm rounded-lg bg-surface text-ink border border-line"
          >
            <option value="up_down">Subiendo y bajando</option>
            <option value="thirds">Terceras</option>
            <option value="groups_3">Grupos de 3</option>
            <option value="groups_4">Grupos de 4</option>
            <option value="triads">Tríadas (arpegios)</option>
          </select>
        </label>

        <label className="flex flex-col text-xs font-medium text-muted tabular-nums">
          BPM: {bpm}
          <input
            type="range"
            min={40}
            max={240}
            value={bpm}
            onChange={(e) => {
              const next = Number(e.target.value);
              setBpm(next);
              schedulerRef.current?.setBpm(next);
            }}
            className="mt-1.5 w-32 accent-accent"
          />
        </label>

        <button
          type="button"
          onClick={() => (isPlaying ? stopPlayback() : startPlayback())}
          className={`px-4 py-1.5 text-sm font-semibold rounded-lg cursor-pointer transition-colors ${
            isPlaying ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-accent text-white hover:bg-accent-hover'
          }`}
        >
          {isPlaying ? 'Detener' : 'Reproducir'}
        </button>

        <button
          type="button"
          onClick={() => setDroneOn((v) => !v)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
            droneOn
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-surface text-ink border-line hover:border-accent/50'
          }`}
        >
          {droneOn ? 'Bordón: ON' : 'Bordón (Tónica + 5ª)'}
        </button>
      </div>

      {/* SVG Neck */}
      <div className="w-full max-w-full overflow-x-auto bg-[#1E242B] rounded-xl border border-line p-3">
        <svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="select-none">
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

          {[0, 3, 5, 7, 9, 12, 15, 17, 19, 21].filter((f) => f <= maxFrets).map((f) => (
            <g key={`fnum-${f}`}>
              <text x={noteCenterX(f)} y={14} textAnchor="middle" fontSize="10" fontWeight={700} fill="#94a3b8">{f}</text>
              <text x={noteCenterX(f)} y={svgHeight - 4} textAnchor="middle" fontSize="10" fontWeight={700} fill="#94a3b8">{f}</text>
            </g>
          ))}

          {fretMarkers.map((f) => {
            const cx = noteCenterX(f);
            if (f === 12 || f === 24) {
              return (
                <g key={`dot-${f}`}>
                  <circle cx={cx} cy={stringY(0) + STRING_SPACING * 0.75} r={3} fill="#334155" />
                  <circle cx={cx} cy={stringY(numStrings - 1) - STRING_SPACING * 0.75} r={3} fill="#334155" />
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
              strokeWidth={1 + (numStrings - s) * 0.16}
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
              {pcToCanonicalKey(midi % 12)}
            </text>
          ))}

          {notes.map((note, i) => {
            const cx = noteCenterX(note.fret);
            const cy = stringY(note.stringIndex);
            const active =
              activeMidi === note.midi ||
              (Array.isArray(activeMidis) &&
                activeMidis.length > 0 &&
                (activeMidis.includes(note.midi) ||
                  activeMidis.some((m) => ((m % 12) + 12) % 12 === ((note.midi % 12) + 12) % 12)));
            const inChord = highlightedChordMidis.has(note.midi);
            const bg = active
              ? '#facc15'
              : inChord
              ? '#22d3ee'
              : note.isRoot
              ? '#f97316'
              : note.roleTag === '3ª' || note.roleTag === '7ª' || note.roleTag === '10ª' || note.letRing
              ? '#10b981'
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
                  stroke={note.isRoot ? '#fed7aa' : 'rgba(255,255,255,0.2)'}
                  strokeWidth={note.isRoot ? 1.5 : 1}
                  onClick={() => playNote(note.midi, note.letRing ? 1.35 : 0.65, note.pairedMidi)}
                  style={{ cursor: 'pointer' }}
                />
                {label && (
                  <text
                    x={cx}
                    y={cy + 3.5}
                    textAnchor="middle"
                    fontSize={label.length > 2 ? '7.5' : '9'}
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
                const isSelected = selectedFrets.some((sel) => sel.stringIndex === s && sel.fret === f);
                const hasNote = notes.some((n) => n.stringIndex === s && n.fret === f);
                return (
                  <circle
                    key={`detect-${s}-${f}`}
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 13 : 9}
                    fill={isSelected ? '#ef4444' : hasNote ? 'rgba(99,102,241,0.35)' : 'transparent'}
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

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted px-3.5 py-2.5 bg-subtle/70 rounded-xl border border-line">
        <span className="font-semibold text-ink">Leyenda:</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#f97316]" />Tónica</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#10b981]" />3ª / 7ª / Ring</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#6366f1]" />Grados</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#22d3ee]" />Acorde</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#facc15]" />Sonando</span>
      </div>

      {detectMode && (
        <div className="flex flex-col gap-2 bg-subtle/70 rounded-xl border border-line p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted">
              Notas seleccionadas: <strong className="text-ink">{selectedFrets.length}</strong>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={runDetection}
                disabled={selectedFrets.length < 3}
                className="px-3 py-1 text-xs font-semibold rounded-lg bg-accent text-white disabled:opacity-40 cursor-pointer"
              >
                Detectar escalas
              </button>
              <button
                type="button"
                onClick={() => { setSelectedFrets([]); setDetectedScales([]); }}
                className="px-3 py-1 text-xs font-semibold rounded-lg bg-surface text-ink border border-line cursor-pointer"
              >
                Limpiar
              </button>
            </div>
          </div>
          {detectedScales.length > 0 && (
            <div className="flex flex-wrap gap-2 text-xs font-medium text-emerald-700">
              {detectedScales.map((match, i) => (
                <span key={`${match.scale.id}-${match.root}-${i}`}>
                  {match.label}{i < detectedScales.length - 1 ? ' ·' : ''}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {diatonicChords.length > 0 && !guitarChordOverlay && !bassHarmonyMode && (
        <div className="flex flex-col gap-2 bg-subtle/70 rounded-xl border border-line p-3.5">
          <span className="text-xs font-medium text-muted">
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
                  onClick={() => playChordDegree(chord)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                    active ? 'bg-accent text-white border-accent' : 'bg-surface text-ink border-line hover:border-accent/50'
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