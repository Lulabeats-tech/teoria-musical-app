import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Keyboard,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Square,
  Trash2,
  TrendingUp,
  Usb,
  Volume2,
  XCircle
} from "lucide-react";
import {
  CHORD_PRESETS,
  CIRCLE_OF_FOURTHS,
  EAR_CADENCES,
  EAR_CHORDS,
  EAR_INTERVALS,
  NOTE_NAMES,
  NOTE_NAMES_ES,
  PROGRESSION_PRESETS,
  SCALE_PRESETS,
  playChord,
  playGrooveChordSegment,
  playMetronomeClick,
  playPianoNote,
  playTimedSequence,
  startDrone,
  stopDrone,
  updateDroneVolume,
  type GrooveStyle,
  type ProgressionPreset
} from "../lib/audio";
import type { PracticeConfig } from "../lib/data";
import type { CustomCell, CustomProgression, EarStats } from "../lib/storage";
import {
  FretboardVisualizer,
  type FretInstrument,
  type LabelMode
} from "./FretboardVisualizer";
import { MELODIC_CELL_PRESETS, MelodicCellPlayer } from "./MelodicCellPlayer";

interface PracticeStudioProps {
  earStats: EarStats;
  onUpdateEarStats: (next: EarStats) => void;
  initialConfig?: PracticeConfig | null;
  onConsumeConfig?: () => void;
  customCells: CustomCell[];
  onAddCustomCell: (cell: CustomCell) => void;
  onDeleteCustomCell: (id: string) => void;
  customProgressions: CustomProgression[];
  onAddCustomProgression: (prog: CustomProgression) => void;
  onDeleteCustomProgression: (id: string) => void;
  onLogMinutes: (minutes: number) => void;
}

type StudioTab = "oido" | "piano" | "celulas" | "ritmo" | "progresiones";
type EarCategory = "intervalos" | "acordes" | "cadencias";
type EarLevel = "basico" | "completo";
type ViewMode = "piano" | "diapason" | "ambos";

interface Question {
  answerId: string;
  answerLabel: string;
  rootMidi: number;
  intervals: number[];
  cadenceSteps?: number[][];
}

const WHITE_KEYS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_KEY_OFFSET: Record<number, number> = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 };
const INTERVAL_LABELS = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];

// PC keyboard piano map (C4..E5)
const KEYBOARD_MIDI_MAP: Record<string, number> = {
  a: 60,
  w: 61,
  s: 62,
  e: 63,
  d: 64,
  f: 65,
  t: 66,
  g: 67,
  y: 68,
  h: 69,
  u: 70,
  j: 71,
  k: 72,
  o: 73,
  l: 74,
  p: 75,
  ";": 76
};

const GROOVE_OPTIONS: Array<{ id: GrooveStyle; label: string; desc: string }> = [
  { id: "swing", label: "Swing + Walking", desc: "Bajo caminando + ride + comping sincopado" },
  { id: "tango", label: "Tango (3-3-2)", desc: "Acentos staccato 3-3-2 + marcato de bajo" },
  { id: "bossa", label: "Bossa Nova", desc: "Patrón de bajo raíz/5ª + clave armónica" },
  { id: "pad", label: "Acorde largo (Pad)", desc: "Acordes sostenidos suaves con pulso" }
];

const SUFFIX_VOICINGS: Record<string, number[]> = {
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  "7": [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
  m6: [0, 3, 7, 9],
  m: [0, 3, 7],
  "": [0, 4, 7]
};

export function PracticeStudio({
  earStats,
  onUpdateEarStats,
  initialConfig,
  onConsumeConfig,
  customCells,
  onAddCustomCell,
  onDeleteCustomCell,
  customProgressions,
  onAddCustomProgression,
  onDeleteCustomProgression,
  onLogMinutes
}: PracticeStudioProps) {
  const [tab, setTab] = useState<StudioTab>(initialConfig?.tab ?? "piano");
  const [activeContextLabel, setActiveContextLabel] = useState<string | null>(
    initialConfig?.label ?? null
  );
  const [focusMode, setFocusMode] = useState(false);

  // PC Keyboard & Web MIDI input state
  const [pcKeysOn, setPcKeysOn] = useState(true);
  const [midiStatus, setMidiStatus] = useState<"idle" | "connected" | "unsupported" | "denied">("idle");
  const [midiDeviceName, setMidiDeviceName] = useState<string | null>(null);

  // Practice session timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerLoggedFlash, setTimerLoggedFlash] = useState(false);

  // Ear training state
  const [category, setCategory] = useState<EarCategory>("intervalos");
  const [level, setLevel] = useState<EarLevel>("basico");
  const [weakOnly, setWeakOnly] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  // Piano + Fretboard synchronized explorer state
  const [rootPc, setRootPc] = useState<number>(initialConfig?.rootPc ?? 0);
  const [explorerMode, setExplorerMode] = useState<"acorde" | "escala">(
    initialConfig?.explorerMode ?? "escala"
  );
  const [presetId, setPresetId] = useState<string>(initialConfig?.presetId ?? "dorian");
  const [viewMode, setViewMode] = useState<ViewMode>(initialConfig?.viewMode ?? "ambos");
  const [fretInstrument, setFretInstrument] = useState<FretInstrument>("guitarra");
  const [labelMode, setLabelMode] = useState<LabelMode>("notas");
  const [activeMidi, setActiveMidi] = useState<number | null>(null);

  // Melodic cell SVG player
  const [cellId, setCellId] = useState<string>(initialConfig?.cellId ?? "b1_1235");
  const [syncedMidi, setSyncedMidi] = useState<number | null>(null);

  // Metronome + Auto-BPM Ramp + Drone state
  const [bpm, setBpm] = useState<number>(initialConfig?.bpm ?? 100);
  const [timeSig, setTimeSig] = useState<3 | 4 | 5 | 7>(initialConfig?.timeSig ?? 4);
  const [metroOn, setMetroOn] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(-1);
  const [metroRampOn, setMetroRampOn] = useState<boolean>(false);
  const [metroRampStep, setMetroRampStep] = useState<2 | 4>(2);
  const [metroRampBars, setMetroRampBars] = useState<2 | 4>(4);
  const [metroRampCap, setMetroRampCap] = useState<number>(180);

  const [droneOn, setDroneOn] = useState<boolean>(false);
  const [droneFifth, setDroneFifth] = useState<boolean>(true);
  const [droneVol, setDroneVol] = useState<number>(0.14);

  // Progression loop state + groove + custom creator
  const [progId, setProgId] = useState<string>(initialConfig?.progressionId ?? "ii_v_i_maj");
  const [progKeyPc, setProgKeyPc] = useState<number>(initialConfig?.rootPc ?? 0);
  const [progPlaying, setProgPlaying] = useState<boolean>(false);
  const [progStepIdx, setProgStepIdx] = useState<number>(-1);
  const [autoAdvanceKey, setAutoAdvanceKey] = useState<"none" | "half" | "fourths">("none");
  const [grooveStyle, setGrooveStyle] = useState<GrooveStyle>("swing");
  const [showProgCreator, setShowProgCreator] = useState(false);
  const [newProgLabel, setNewProgLabel] = useState("");
  const [newProgInput, setNewProgInput] = useState("Dm7:4, G7:4, Cmaj7:8");
  const [newProgError, setNewProgError] = useState<string | null>(null);

  const metroTimerRef = useRef<number | null>(null);
  const progTimerRef = useRef<number | null>(null);
  const beatRef = useRef<number>(0);
  const barCountRef = useRef<number>(0);
  const bpmRef = useRef<number>(bpm);
  bpmRef.current = bpm;
  const progKeyPcRef = useRef<number>(progKeyPc);
  progKeyPcRef.current = progKeyPc;

  // Apply incoming preset
  useEffect(() => {
    if (!initialConfig) return;
    setTab(initialConfig.tab);
    if (initialConfig.label) setActiveContextLabel(initialConfig.label);
    if (typeof initialConfig.rootPc === "number") {
      setRootPc(initialConfig.rootPc);
      setProgKeyPc(initialConfig.rootPc);
    }
    if (initialConfig.explorerMode) setExplorerMode(initialConfig.explorerMode);
    if (initialConfig.presetId) setPresetId(initialConfig.presetId);
    if (initialConfig.progressionId) setProgId(initialConfig.progressionId);
    if (initialConfig.cellId) setCellId(initialConfig.cellId);
    if (initialConfig.bpm) setBpm(initialConfig.bpm);
    if (initialConfig.timeSig) setTimeSig(initialConfig.timeSig);
    if (initialConfig.viewMode) setViewMode(initialConfig.viewMode);
    if (initialConfig.earCategory) setCategory(initialConfig.earCategory);
    if (initialConfig.earLevel) setLevel(initialConfig.earLevel);
    onConsumeConfig?.();
  }, [initialConfig, onConsumeConfig]);

  // Session timer loop
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Exit focus mode on Escape
  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocusMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusMode]);

  const triggerManualNote = useCallback((midi: number) => {
    setActiveMidi(midi);
    playPianoNote(midi, 0.9);
    window.setTimeout(() => {
      setActiveMidi((curr) => (curr === midi ? null : curr));
    }, 240);
  }, []);

  // PC Keyboard Piano (`A–L`, `W–U`)
  useEffect(() => {
    if (!pcKeysOn) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const midi = KEYBOARD_MIDI_MAP[e.key.toLowerCase()];
      if (typeof midi === "number") {
        e.preventDefault();
        triggerManualNote(midi);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pcKeysOn, triggerManualNote]);

  // Web MIDI API connector
  const handleConnectMidi = async () => {
    const nav = navigator as Navigator & {
      requestMIDIAccess?: () => Promise<{
        inputs: Map<string, { name?: string; onmidimessage: ((e: { data: Uint8Array }) => void) | null }>;
      }>;
    };
    if (!nav.requestMIDIAccess) {
      setMidiStatus("unsupported");
      return;
    }
    try {
      const access = await nav.requestMIDIAccess();
      let foundName: string | null = null;
      access.inputs.forEach((input) => {
        if (!foundName && input.name) foundName = input.name;
        input.onmidimessage = (event) => {
          if (!event.data || event.data.length < 3) return;
          const status = event.data[0];
          const note = event.data[1];
          const velocity = event.data[2];
          const cmd = status & 0xf0;
          if (cmd === 0x90 && velocity > 0) {
            triggerManualNote(note);
          }
        };
      });
      setMidiDeviceName(foundName ?? "Controlador MIDI activo");
      setMidiStatus("connected");
    } catch {
      setMidiStatus("denied");
    }
  };

  // Cleanup audio timers & drone on unmount
  useEffect(() => {
    return () => {
      if (metroTimerRef.current) window.clearTimeout(metroTimerRef.current);
      if (progTimerRef.current) window.clearTimeout(progTimerRef.current);
      stopDrone();
    };
  }, []);

  // Metronome loop with optional Auto-BPM speed ramp
  useEffect(() => {
    if (metroTimerRef.current) {
      window.clearTimeout(metroTimerRef.current);
      metroTimerRef.current = null;
    }
    if (!metroOn) {
      setCurrentBeat(-1);
      barCountRef.current = 0;
      return;
    }
    let cancelled = false;
    beatRef.current = 0;
    barCountRef.current = 0;

    const tick = () => {
      if (cancelled) return;
      const b = beatRef.current % timeSig;
      setCurrentBeat(b);
      playMetronomeClick(b === 0, 0.25);

      if (b === timeSig - 1) {
        barCountRef.current += 1;
        if (metroRampOn && barCountRef.current % metroRampBars === 0 && bpmRef.current < metroRampCap) {
          setBpm((prev) => Math.min(metroRampCap, prev + metroRampStep));
        }
      }
      beatRef.current += 1;
      const intervalMs = Math.max(200, Math.round(60000 / bpmRef.current));
      metroTimerRef.current = window.setTimeout(tick, intervalMs);
    };
    tick();

    return () => {
      cancelled = true;
      if (metroTimerRef.current) {
        window.clearTimeout(metroTimerRef.current);
        metroTimerRef.current = null;
      }
    };
  }, [metroOn, timeSig, metroRampOn, metroRampStep, metroRampBars, metroRampCap]);

  // Drone toggle & updates
  useEffect(() => {
    if (droneOn) {
      startDrone(rootPc, droneFifth, droneVol);
    } else {
      stopDrone();
    }
  }, [droneOn, rootPc, droneFifth]);

  useEffect(() => {
    if (droneOn) updateDroneVolume(droneVol);
  }, [droneVol, droneOn]);

  // Combined built-in + custom progressions
  const allProgressions = useMemo<Array<ProgressionPreset & { isCustom?: boolean }>>(() => {
    return [
      ...PROGRESSION_PRESETS,
      ...customProgressions.map((p) => ({ ...p, isCustom: true }))
    ];
  }, [customProgressions]);

  const activeProg = allProgressions.find((p) => p.id === progId) ?? allProgressions[0];

  // Groove-powered Progression Loop
  useEffect(() => {
    if (progTimerRef.current) {
      window.clearTimeout(progTimerRef.current);
      progTimerRef.current = null;
    }
    if (!progPlaying) {
      setProgStepIdx(-1);
      return;
    }

    let cancelled = false;
    let step = 0;

    const scheduleStep = () => {
      if (cancelled) return;
      const keyPc = progKeyPcRef.current;
      const chord = activeProg.chords[step % activeProg.chords.length];
      const nextChord = activeProg.chords[(step + 1) % activeProg.chords.length];
      setProgStepIdx(step);
      const secPerBeat = 60 / bpmRef.current;
      const durSec = chord.beats * secPerBeat;
      const baseMidi = 60 + keyPc;
      const midis = chord.voicing.map((v) => baseMidi + v);
      const nextRootMidi = 48 + keyPc + nextChord.rootOffset;

      playGrooveChordSegment(grooveStyle, midis, chord.beats, bpmRef.current, nextRootMidi);

      progTimerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        step += 1;
        if (step >= activeProg.chords.length) {
          step = 0;
          if (autoAdvanceKey === "half") {
            const nextKey = (progKeyPcRef.current + 1) % 12;
            progKeyPcRef.current = nextKey;
            setProgKeyPc(nextKey);
          } else if (autoAdvanceKey === "fourths") {
            const idx = CIRCLE_OF_FOURTHS.indexOf(progKeyPcRef.current);
            const nextKey = CIRCLE_OF_FOURTHS[(idx + 1) % 12];
            progKeyPcRef.current = nextKey;
            setProgKeyPc(nextKey);
          }
        }
        scheduleStep();
      }, Math.round(durSec * 1000));
    };

    scheduleStep();

    return () => {
      cancelled = true;
      if (progTimerRef.current) {
        window.clearTimeout(progTimerRef.current);
        progTimerRef.current = null;
      }
    };
  }, [progPlaying, activeProg, grooveStyle, autoAdvanceKey]);

  const handleCreateProgression = () => {
    const label = newProgLabel.trim();
    if (!label) {
      setNewProgError("Escribí un nombre para la progresión.");
      return;
    }
    const tokens = newProgInput.split(",").map((t) => t.trim()).filter(Boolean);
    const noteOffset: Record<string, number> = {
      C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6,
      G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11
    };
    const chords = tokens.map((tok) => {
      const [symPart, beatsPart] = tok.split(":");
      const beats = Math.max(1, Math.min(16, Number(beatsPart) || 4));
      const m = symPart.trim().match(/^([A-G][b#]?)(.*)$/);
      const rootName = m ? m[1] : "C";
      const rawSuffix = m ? m[2].trim() : "maj7";
      const rootOffset = noteOffset[rootName] ?? 0;
      const voicingKey = rawSuffix.replace("♭", "b").replace("ø", "m7b5").replace("Δ", "maj");
      const baseV = SUFFIX_VOICINGS[voicingKey] ?? SUFFIX_VOICINGS[rawSuffix.startsWith("m") ? "m7" : "maj7"];
      return {
        degree: `${rootName}${rawSuffix}`,
        suffix: rawSuffix,
        rootOffset,
        voicing: [-12 + rootOffset, ...baseV.map((v) => v + rootOffset)],
        beats
      };
    });
    if (chords.length < 2) {
      setNewProgError("Ingresá al menos 2 acordes (ej: Dm7:4, G7:4, Cmaj7:8).");
      return;
    }
    const id = `cprog_${Date.now()}`;
    onAddCustomProgression({
      id,
      label,
      desc: "Progresión personalizada (editable en tu backup .json).",
      chords
    });
    setProgId(id);
    setNewProgLabel("");
    setNewProgError(null);
    setShowProgCreator(false);
  };

  // Ear training options & weak-spot analysis
  const options = useMemo(() => {
    if (category === "intervalos") {
      return EAR_INTERVALS.filter((x) => level === "completo" || x.basic);
    }
    if (category === "acordes") {
      return EAR_CHORDS.filter((x) => level === "completo" || x.basic);
    }
    return EAR_CADENCES.filter((x) => level === "completo" || x.basic);
  }, [category, level]);

  const weakSpots = useMemo(() => {
    return options
      .map((opt) => {
        const key = `${category}:${opt.id}`;
        const st = earStats.byId?.[key];
        const total = st?.total ?? 0;
        const ok = st?.ok ?? 0;
        const pct = total > 0 ? Math.round((ok / total) * 100) : null;
        return { opt, key, total, ok, pct };
      })
      .filter((x) => x.total > 0 && x.pct !== null && x.pct < 85)
      .sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0));
  }, [options, earStats.byId, category]);

  const buildQuestion = useCallback((): Question => {
    const weakPool = weakOnly && weakSpots.length > 0 ? weakSpots.map((w) => w.opt) : options;
    const picked = weakPool[Math.floor(Math.random() * weakPool.length)];
    const rootMidi = 53 + Math.floor(Math.random() * 14);
    if (category === "intervalos") {
      const iv = picked as (typeof EAR_INTERVALS)[number];
      return { answerId: iv.id, answerLabel: iv.label, rootMidi, intervals: [0, iv.semitones] };
    }
    if (category === "acordes") {
      const ch = picked as (typeof EAR_CHORDS)[number];
      return { answerId: ch.id, answerLabel: ch.label, rootMidi, intervals: ch.intervals };
    }
    const cd = picked as (typeof EAR_CADENCES)[number];
    return {
      answerId: cd.id,
      answerLabel: cd.label,
      rootMidi: 55 + Math.floor(Math.random() * 9),
      intervals: [],
      cadenceSteps: cd.steps
    };
  }, [category, options, weakOnly, weakSpots]);

  const playQuestionAudio = useCallback((q: Question) => {
    if (q.cadenceSteps) {
      playTimedSequence(
        q.cadenceSteps.map((step, i) => ({
          midis: step.map((semi) => q.rootMidi + semi),
          duration: 0.72,
          offset: i * 0.75
        }))
      );
      return;
    }
    if (q.intervals.length === 2) {
      playPianoNote(q.rootMidi + q.intervals[0], 0.75, 0, 0.24);
      playPianoNote(q.rootMidi + q.intervals[1], 0.85, 0.55, 0.24);
      playPianoNote(q.rootMidi + q.intervals[0], 1.1, 1.3, 0.17);
      playPianoNote(q.rootMidi + q.intervals[1], 1.1, 1.3, 0.17);
      return;
    }
    playChord(
      q.intervals.map((s) => q.rootMidi + s),
      1.35,
      0.08
    );
  }, []);

  useEffect(() => {
    const q = buildQuestion();
    setQuestion(q);
    setSelectedAnswer(null);
  }, [category, level, weakOnly]);

  const handleNext = () => {
    const q = buildQuestion();
    setQuestion(q);
    setSelectedAnswer(null);
    playQuestionAudio(q);
  };

  const handleAnswer = (id: string) => {
    if (!question || selectedAnswer !== null) return;
    setSelectedAnswer(id);
    const isCorrect = id === question.answerId;
    const nextStreak = isCorrect ? earStats.streak + 1 : 0;
    const statKey = `${category}:${question.answerId}`;
    const prevById = earStats.byId ?? {};
    const prevEntry = prevById[statKey] ?? { ok: 0, total: 0 };
    onUpdateEarStats({
      correct: earStats.correct + (isCorrect ? 1 : 0),
      total: earStats.total + 1,
      streak: nextStreak,
      bestStreak: Math.max(earStats.bestStreak, nextStreak),
      byId: {
        ...prevById,
        [statKey]: {
          ok: prevEntry.ok + (isCorrect ? 1 : 0),
          total: prevEntry.total + 1
        }
      }
    });
  };

  // Piano + Fretboard calculations
  const presetList = explorerMode === "acorde" ? CHORD_PRESETS : SCALE_PRESETS;
  const activePreset = presetList.find((p) => p.id === presetId) ?? presetList[0];
  const allCellsForHighlight = [...MELODIC_CELL_PRESETS, ...customCells];
  const activeCell = allCellsForHighlight.find((p) => p.id === cellId) ?? allCellsForHighlight[0];

  const highlightedMidis = useMemo(() => {
    const base = 60 + rootPc;
    if (tab === "celulas") {
      return activeCell.semitones.map((s) => base + s);
    }
    return activePreset.intervals.map((semi) => base + semi);
  }, [tab, rootPc, activePreset, activeCell]);

  const highlightedMidiSet = useMemo(() => new Set(highlightedMidis), [highlightedMidis]);
  const highlightedPcs = useMemo(
    () => new Set(highlightedMidis.map((m) => ((m % 12) + 12) % 12)),
    [highlightedMidis]
  );

  const liveMidi = activeMidi ?? syncedMidi;

  const pianoKeys = useMemo(() => {
    const whites: number[] = [];
    const blacks: Array<{ midi: number; whiteIndex: number }> = [];
    let wCount = 0;
    for (let oct = 0; oct < 2; oct++) {
      for (let pc = 0; pc < 12; pc++) {
        const midi = 60 + oct * 12 + pc;
        if (WHITE_KEYS.includes(pc)) {
          whites.push(midi);
          wCount++;
        } else {
          blacks.push({ midi, whiteIndex: oct * 7 + BLACK_KEY_OFFSET[pc] });
        }
      }
    }
    return { whites, blacks, totalWhites: wCount };
  }, []);

  const handleSwitchMode = (mode: "acorde" | "escala") => {
    setExplorerMode(mode);
    setPresetId(mode === "acorde" ? CHORD_PRESETS[2].id : SCALE_PRESETS[1].id);
  };

  const handleSyncedMidi = useCallback((m: number | null) => {
    setSyncedMidi(m);
  }, []);

  const handleLogTimer = () => {
    const mins = Math.max(1, Math.round(timerSeconds / 60));
    onLogMinutes(mins);
    setTimerRunning(false);
    setTimerSeconds(0);
    setTimerLoggedFlash(true);
    window.setTimeout(() => setTimerLoggedFlash(false), 2400);
  };

  const formattedTimer = `${String(Math.floor(timerSeconds / 60)).padStart(2, "0")}:${String(
    timerSeconds % 60
  ).padStart(2, "0")}`;

  const accuracy = earStats.total > 0 ? Math.round((earStats.correct / earStats.total) * 100) : 0;

  const renderPianoAndFretboard = () => (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
        <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
          {(
            [
              { id: "piano", label: "Solo Piano" },
              { id: "diapason", label: "Solo Diapasón" },
              { id: "ambos", label: "Piano + Diapasón" }
            ] as Array<{ id: ViewMode; label: string }>
          ).map((vm) => (
            <button
              key={vm.id}
              type="button"
              onClick={() => setViewMode(vm.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                viewMode === vm.id
                  ? "bg-surface text-accent shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              {vm.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPcKeysOn((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
              pcKeysOn
                ? "bg-accent-soft text-accent border-accent/25"
                : "bg-surface text-muted border-line"
            }`}
            title="Tocá notas con las teclas A-S-D-F-G-H-J-K-L de tu compu"
          >
            <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Teclas A–L</span>
          </button>

          <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-lg">
            <button
              type="button"
              onClick={() => setLabelMode("notas")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                labelMode === "notas" ? "bg-surface text-ink shadow-xs" : "text-muted"
              }`}
            >
              Notas
            </button>
            <button
              type="button"
              onClick={() => setLabelMode("intervalos")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                labelMode === "intervalos" ? "bg-surface text-accent shadow-xs" : "text-muted"
              }`}
            >
              Intervalos
            </button>
          </div>
        </div>
      </div>

      {(viewMode === "piano" || viewMode === "ambos") && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-muted">
            <span>PIANO INTERACTIVO (2 OCTAVAS · SINCRONIZADO)</span>
            {liveMidi !== null && (
              <span className="text-amber-700 font-semibold">
                Sonando: {NOTE_NAMES[((liveMidi % 12) + 12) % 12]} (MIDI {liveMidi})
              </span>
            )}
          </div>
          <div className="overflow-x-auto pb-2">
            <div className="relative min-w-[680px] h-[186px] select-none flex">
              {pianoKeys.whites.map((midi) => {
                const pc = midi % 12;
                const isRoot =
                  tab === "celulas"
                    ? highlightedMidiSet.has(midi) && pc === rootPc
                    : pc === rootPc && midi === 60 + rootPc;
                const isHighlighted =
                  tab === "celulas" ? highlightedMidiSet.has(midi) : highlightedPcs.has(pc);
                const isLive = liveMidi !== null && liveMidi === midi;
                const intervalText = INTERVAL_LABELS[(pc - rootPc + 12) % 12];
                const label = labelMode === "notas" ? NOTE_NAMES[pc] : intervalText;

                return (
                  <button
                    key={midi}
                    type="button"
                    onClick={() => triggerManualNote(midi)}
                    aria-label={`Nota ${NOTE_NAMES[pc]}`}
                    className={`flex-1 h-full border border-line rounded-b-lg flex flex-col justify-end items-center pb-3 transition-all cursor-pointer ${
                      isLive
                        ? "bg-amber-500 text-white font-bold shadow-inner"
                        : isRoot
                        ? "bg-accent text-white font-semibold"
                        : isHighlighted
                        ? "bg-accent-soft text-accent font-semibold"
                        : "bg-surface text-muted hover:bg-subtle"
                    }`}
                  >
                    <span className="font-mono text-[11px]">
                      {isHighlighted || isRoot || isLive || labelMode === "notas" ? label : ""}
                    </span>
                  </button>
                );
              })}

              {pianoKeys.blacks.map(({ midi, whiteIndex }) => {
                const pc = midi % 12;
                const isRoot =
                  tab === "celulas"
                    ? highlightedMidiSet.has(midi) && pc === rootPc
                    : pc === rootPc && midi === 60 + rootPc;
                const isHighlighted =
                  tab === "celulas" ? highlightedMidiSet.has(midi) : highlightedPcs.has(pc);
                const isLive = liveMidi !== null && liveMidi === midi;
                const leftPct = ((whiteIndex + 0.66) / pianoKeys.totalWhites) * 100;
                const widthPct = (0.68 / pianoKeys.totalWhites) * 100;
                const intervalText = INTERVAL_LABELS[(pc - rootPc + 12) % 12];
                const label = labelMode === "notas" ? NOTE_NAMES[pc] : intervalText;

                return (
                  <button
                    key={midi}
                    type="button"
                    onClick={() => triggerManualNote(midi)}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    aria-label={`Nota ${NOTE_NAMES[pc]}`}
                    className={`absolute top-0 h-[112px] rounded-b-md border border-ink flex flex-col justify-end items-center pb-2 z-10 transition-all cursor-pointer ${
                      isLive
                        ? "bg-amber-500 text-white"
                        : isRoot
                        ? "bg-accent text-white"
                        : isHighlighted
                        ? "bg-accent/85 text-white"
                        : "bg-ink text-white/70 hover:bg-ink/85"
                    }`}
                  >
                    <span className="font-mono text-[10px]">
                      {isHighlighted || isRoot || isLive ? label : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {(viewMode === "diapason" || viewMode === "ambos") && (
        <div className="space-y-2 pt-2">
          <p className="text-[11px] font-mono text-muted">
            DIAPASÓN SINCRONIZADO ({fretInstrument.toUpperCase()})
          </p>
          <FretboardVisualizer
            instrument={fretInstrument}
            onChangeInstrument={setFretInstrument}
            rootPc={rootPc}
            highlightedPcs={highlightedPcs}
            activeMidi={liveMidi}
            onNotePlay={(m) => {
              setActiveMidi(m);
              window.setTimeout(() => setActiveMidi((curr) => (curr === m ? null : curr)), 240);
            }}
            labelMode={labelMode}
            onChangeLabelMode={setLabelMode}
          />
        </div>
      )}
    </div>
  );

  const wrapperClass = focusMode
    ? "fixed inset-0 z-50 bg-canvas overflow-y-auto px-5 md:px-10 py-6"
    : "max-w-[1280px] mx-auto px-5 md:px-8 pt-10 pb-20";

  return (
    <div className={wrapperClass}>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink">
            Estudio de práctica
          </h1>
          <p className="mt-2 text-sm text-muted">
            Piano + Diapasón sincronizados, células Bergonzi sobre progresiones, backing tracks (Swing/Tango/Bossa), oído adaptativo, Web MIDI y timer.
          </p>
          {activeContextLabel && (
            <p className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-accent bg-accent-soft px-3 py-1 rounded-md">
              <span>Configurado desde: {activeContextLabel}</span>
            </p>
          )}
        </div>

        {/* Utility strip: Session Timer + Web MIDI + Focus Fullscreen */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-surface border border-line rounded-lg text-xs">
            <Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span className="font-mono font-semibold text-ink tabular-nums">{formattedTimer}</span>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              aria-label={timerRunning ? "Pausar cronómetro" : "Iniciar cronómetro"}
              className="p-1 text-accent hover:bg-accent-soft rounded cursor-pointer"
            >
              {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            {timerSeconds >= 30 && (
              <button
                type="button"
                onClick={handleLogTimer}
                className="px-2 py-0.5 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded cursor-pointer"
              >
                +Guardar
              </button>
            )}
            {timerLoggedFlash && (
              <span className="text-[11px] font-semibold text-emerald-700">Guardado ✓</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleConnectMidi}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
              midiStatus === "connected"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-surface border-line text-ink hover:border-ink/30"
            }`}
            title="Conectar un teclado o controlador MIDI USB"
          >
            <Usb className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {midiStatus === "connected"
                ? midiDeviceName ?? "MIDI OK"
                : midiStatus === "unsupported"
                ? "MIDI no disp."
                : midiStatus === "denied"
                ? "MIDI denegado"
                : "Conectar MIDI"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg cursor-pointer transition-colors"
            title={focusMode ? "Salir de pantalla completa (Esc)" : "Abrir estudio sin distracciones"}
          >
            {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{focusMode ? "Salir foco" : "Pantalla completa"}</span>
          </button>
        </div>
      </div>

      {/* Mode tabs */}
      <div className="mt-5 flex items-center gap-1 p-1 bg-subtle rounded-lg w-fit overflow-x-auto no-scrollbar max-w-full">
        {(
          [
            { id: "piano", label: "Piano y diapasón" },
            { id: "celulas", label: "Células (SVG)" },
            { id: "progresiones", label: "Backing Tracks · 12 tonos" },
            { id: "oido", label: "Oído adaptativo" },
            { id: "ritmo", label: "Metrónomo y bordón" }
          ] as Array<{ id: StudioTab; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              if (t.id !== "progresiones") setProgPlaying(false);
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              tab === t.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: PIANO + DIAPASÓN */}
      {tab === "piano" && (
        <section className="mt-6 bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-line">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                <button
                  type="button"
                  onClick={() => handleSwitchMode("acorde")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    explorerMode === "acorde" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  Acordes y voicings
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode("escala")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    explorerMode === "escala" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  Escalas y modos
                </button>
              </div>

              <select
                aria-label="Nota raíz"
                value={rootPc}
                onChange={(e) => setRootPc(Number(e.target.value))}
                className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
              >
                {NOTE_NAMES.map((n, idx) => (
                  <option key={n} value={idx}>
                    Raíz: {n} ({NOTE_NAMES_ES[idx]})
                  </option>
                ))}
              </select>

              <select
                aria-label="Tipo"
                value={activePreset.id}
                onChange={(e) => setPresetId(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
              >
                {presetList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {explorerMode === "acorde" && (
                <button
                  type="button"
                  onClick={() => playChord(highlightedMidis, 1.8, 0)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Tocar bloque</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  playChord(
                    highlightedMidis,
                    explorerMode === "acorde" ? 1.5 : 0.75,
                    explorerMode === "acorde" ? 0.1 : 0.24
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{explorerMode === "acorde" ? "Arpegiar" : "Escuchar escala"}</span>
              </button>
              <button
                type="button"
                onClick={() => setRootPc((r) => (r + 5) % 12)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors"
              >
                <span>+4ª ({NOTE_NAMES[(rootPc + 5) % 12]})</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">
                {NOTE_NAMES[rootPc]} {activePreset.label}
              </h2>
              <p className="mt-1 text-sm text-muted">
                Estructura: <span className="font-mono text-ink">{activePreset.desc}</span>
              </p>
            </div>
            <p className="font-mono text-sm text-accent">
              {highlightedMidis.map((m) => NOTE_NAMES[m % 12]).join(" – ")}
            </p>
          </div>

          {renderPianoAndFretboard()}
        </section>
      )}

      {/* TAB: CÉLULAS MELÓDICAS SVG + PROGRESSIONS + CREATOR */}
      {tab === "celulas" && (
        <section className="mt-6 bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-line">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted">Tonalidad base:</span>
              <select
                aria-label="Tonalidad de la célula"
                value={rootPc}
                onChange={(e) => setRootPc(Number(e.target.value))}
                className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
              >
                {NOTE_NAMES.map((n, idx) => (
                  <option key={n} value={idx}>
                    {n} ({NOTE_NAMES_ES[idx]})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setRootPc((r) => (r + 5) % 12)}
                className="px-3 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors"
              >
                +4ª ({NOTE_NAMES[(rootPc + 5) % 12]})
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {CIRCLE_OF_FOURTHS.map((pc) => (
                <button
                  key={pc}
                  type="button"
                  onClick={() => setRootPc(pc)}
                  className={`px-2 py-1 text-[11px] font-mono rounded-md border cursor-pointer ${
                    rootPc === pc
                      ? "bg-accent text-white border-accent font-semibold"
                      : "bg-canvas text-muted border-line hover:text-ink"
                  }`}
                >
                  {NOTE_NAMES[pc]}
                </button>
              ))}
            </div>
          </div>

          <MelodicCellPlayer
            rootPc={rootPc}
            cellId={cellId}
            onChangeCellId={setCellId}
            bpm={bpm}
            onChangeBpm={setBpm}
            onActiveMidiChange={handleSyncedMidi}
            customCells={customCells}
            onAddCustomCell={onAddCustomCell}
            onDeleteCustomCell={onDeleteCustomCell}
          />

          {renderPianoAndFretboard()}
        </section>
      )}

      {/* TAB: BACKING TRACKS / PROGRESSIONS IN 12 KEYS */}
      {tab === "progresiones" && (
        <section className="mt-6 bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-line">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Progresión armónica"
                value={activeProg.id}
                onChange={(e) => setProgId(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
              >
                <optgroup label="Progresiones base">
                  {PROGRESSION_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </optgroup>
                {customProgressions.length > 0 && (
                  <optgroup label="Mis progresiones">
                    {customProgressions.map((p) => (
                      <option key={p.id} value={p.id}>
                        ★ {p.label}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              <select
                aria-label="Avance de tonalidad"
                value={autoAdvanceKey}
                onChange={(e) => setAutoAdvanceKey(e.target.value as "none" | "half" | "fourths")}
                className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
              >
                <option value="none">Fija en {NOTE_NAMES[progKeyPc]}</option>
                <option value="half">Subir ½ tono/vuelta</option>
                <option value="fourths">Avanzar por cuartas</option>
              </select>

              <button
                type="button"
                onClick={() => setShowProgCreator((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nueva progresión</span>
              </button>

              {"isCustom" in activeProg && activeProg.isCustom && (
                <button
                  type="button"
                  onClick={() => {
                    setProgPlaying(false);
                    onDeleteCustomProgression(activeProg.id);
                    setProgId(PROGRESSION_PRESETS[0].id);
                  }}
                  aria-label="Eliminar progresión propia"
                  className="p-2 text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-semibold text-ink tabular-nums">{bpm} BPM</span>
              <input
                type="range"
                min={55}
                max={200}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                aria-label="Tempo de la progresión"
                className="w-24 accent-[#1E3A8A] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setProgPlaying((v) => !v)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  progPlaying
                    ? "bg-ink text-white hover:bg-ink/90"
                    : "bg-accent text-white hover:bg-accent-hover"
                }`}
              >
                {progPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{progPlaying ? "Detener groove" : "Reproducir groove"}</span>
              </button>
            </div>
          </div>

          {/* Groove style picker */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {GROOVE_OPTIONS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGrooveStyle(g.id)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  grooveStyle === g.id
                    ? "bg-accent-soft border-accent/40 text-accent"
                    : "bg-canvas border-line text-ink hover:border-ink/25"
                }`}
              >
                <p className="text-xs font-semibold">{g.label}</p>
                <p className="mt-0.5 text-[11px] text-muted">{g.desc}</p>
              </button>
            ))}
          </div>

          {/* Inline Custom Progression Builder */}
          {showProgCreator && (
            <div className="p-4 bg-accent-soft/50 border border-accent/25 rounded-xl space-y-3">
              <p className="text-xs font-semibold text-accent">
                Crear progresión personalizada (formato: Acorde:tiempos, separado por comas)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newProgLabel}
                  onChange={(e) => setNewProgLabel(e.target.value)}
                  placeholder="Ej: Intro de standard menor"
                  className="px-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
                />
                <input
                  type="text"
                  value={newProgInput}
                  onChange={(e) => setNewProgInput(e.target.value)}
                  placeholder="Dm7:4, G7:4, Cmaj7:8"
                  className="px-3 py-2 text-xs font-mono bg-surface border border-line rounded-lg text-ink"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-muted">
                  Soportados: maj7, m7, 7, m7b5, dim7, m6, m, mayor.
                </p>
                <button
                  type="button"
                  onClick={handleCreateProgression}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                >
                  Guardar progresión
                </button>
              </div>
              {newProgError && <p className="text-xs text-rose-700 font-medium">{newProgError}</p>}
            </div>
          )}

          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {activeProg.label} en {NOTE_NAMES[progKeyPc]} ({NOTE_NAMES_ES[progKeyPc]})
            </h2>
            <p className="mt-1 text-sm text-muted">{activeProg.desc}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeProg.chords.map((ch, i) => {
              const chordRootName = NOTE_NAMES[(progKeyPc + ch.rootOffset) % 12];
              const isActive = progStepIdx === i;
              return (
                <button
                  key={`${i}-${ch.degree}`}
                  type="button"
                  onClick={() => {
                    const base = 60 + progKeyPc;
                    playChord(
                      ch.voicing.map((v) => base + v),
                      1.5,
                      0.02
                    );
                  }}
                  className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                    isActive
                      ? "bg-accent text-white border-accent shadow-md"
                      : "bg-canvas text-ink border-line hover:border-accent/40"
                  }`}
                >
                  <p className={`font-mono text-xs ${isActive ? "text-white/75" : "text-muted"}`}>
                    {ch.degree} · {ch.beats} tiempos
                  </p>
                  <p className="mt-1 font-display text-3xl font-semibold">
                    {chordRootName}
                    {ch.suffix}
                  </p>
                  <p className={`mt-2 text-[11px] ${isActive ? "text-white/80" : "text-muted"}`}>
                    Clic para escuchar acorde
                  </p>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-line">
            <p className="text-xs text-muted mb-2.5">Saltar entre las 12 tonalidades (círculo de cuartas):</p>
            <div className="flex flex-wrap gap-1.5">
              {CIRCLE_OF_FOURTHS.map((pc) => (
                <button
                  key={pc}
                  type="button"
                  onClick={() => setProgKeyPc(pc)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold border cursor-pointer transition-colors ${
                    progKeyPc === pc
                      ? "bg-accent text-white border-accent"
                      : "bg-canvas text-ink border-line hover:border-ink/30"
                  }`}
                >
                  {NOTE_NAMES[pc]}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB: EAR TRAINING ADAPTATIVO */}
      {tab === "oido" && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-8 bg-surface border border-line rounded-xl p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-line">
              <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                {(["intervalos", "acordes", "cadencias"] as EarCategory[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer transition-colors ${
                      category === c ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  {(["basico", "completo"] as EarLevel[]).map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setLevel(lv)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                        level === lv ? "bg-surface text-accent font-semibold shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      {lv === "basico" ? "Básico" : "Completo"}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setWeakOnly((v) => !v)}
                  disabled={weakSpots.length === 0}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer disabled:opacity-40 ${
                    weakOnly
                      ? "bg-amber-50 border-amber-300 text-amber-900"
                      : "bg-surface border-line text-muted hover:text-ink"
                  }`}
                >
                  Puntos débiles ({weakSpots.length})
                </button>
              </div>
            </div>

            <div className="py-8 flex flex-col items-start gap-5">
              <p className="text-sm text-muted">
                {category === "intervalos"
                  ? "Escuchá dos notas (melódicas y armónicas) e identificá el intervalo."
                  : category === "acordes"
                  ? "Escuchá el acorde arpegiado y reconocé su calidad."
                  : "Escuchá la progresión armónica e identificá la cadencia."}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => question && playQuestionAudio(question)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>Escuchar</span>
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-ink bg-surface border border-line hover:border-ink/30 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  <span>Nueva pregunta</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {options.map((opt) => {
                const isPicked = selectedAnswer === opt.id;
                const isCorrect = question?.answerId === opt.id;
                const revealed = selectedAnswer !== null;

                let cls = "bg-surface border-line text-ink hover:border-ink/30";
                if (revealed && isCorrect) {
                  cls = "bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold";
                } else if (revealed && isPicked && !isCorrect) {
                  cls = "bg-rose-50 border-rose-600 text-rose-900";
                } else if (revealed) {
                  cls = "bg-subtle border-line text-muted";
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleAnswer(opt.id)}
                    disabled={revealed}
                    className={`px-3.5 py-3 rounded-lg border text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {revealed && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-label="Correcto" />
                    )}
                    {revealed && isPicked && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-700 shrink-0" aria-label="Incorrecto" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedAnswer !== null && question && (
              <div className="mt-6 pt-5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink">
                  {selectedAnswer === question.answerId
                    ? `Correcto: ${question.answerLabel}.`
                    : `Era ${question.answerLabel}. Volvé a escucharlo para fijar el color.`}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playQuestionAudio(question)}
                    className="px-3.5 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer"
                  >
                    Repetir
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-surface border border-line rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-semibold text-ink tracking-wide">Tu registro auditivo</h2>
                {earStats.total > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateEarStats({ correct: 0, total: 0, streak: 0, bestStreak: 0, byId: {} })
                    }
                    className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reiniciar</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-mono text-2xl font-medium text-ink tabular-nums">
                    {earStats.correct}/{earStats.total}
                  </p>
                  <p className="text-xs text-muted mt-0.5">Aciertos</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-medium text-accent tabular-nums">
                    {accuracy}%
                  </p>
                  <p className="text-xs text-muted mt-0.5">Precisión</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-medium text-ink tabular-nums">
                    {earStats.streak}
                  </p>
                  <p className="text-xs text-muted mt-0.5">Racha actual</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-medium text-ink tabular-nums">
                    {earStats.bestStreak}
                  </p>
                  <p className="text-xs text-muted mt-0.5">Mejor racha</p>
                </div>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-6 space-y-3">
              <h2 className="text-xs font-semibold text-ink tracking-wide">
                Puntos débiles ({category})
              </h2>
              {weakSpots.length === 0 ? (
                <p className="text-xs text-muted leading-relaxed">
                  Respondé algunas preguntas para que detecte automáticamente los intervalos, acordes o cadencias que más te cuestan.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {weakSpots.slice(0, 5).map((w) => (
                    <li key={w.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink">{w.opt.label}</span>
                        <span className="font-mono text-amber-700 tabular-nums">
                          {w.pct}% ({w.ok}/{w.total})
                        </span>
                      </div>
                      <div className="h-1.5 bg-subtle rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500"
                          style={{ width: `${Math.max(6, w.pct ?? 0)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* TAB: METRONOME (WITH AUTO-BPM RAMP) & DRONE */}
      {tab === "ritmo" && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-surface border border-line rounded-xl p-6 md:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="font-mono text-xs text-accent">METRÓNOMO · ENTRENADOR DE VELOCIDAD</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                Pulso, compases y Auto-BPM
              </h2>
              <div className="mt-6 flex items-center gap-3">
                {Array.from({ length: timeSig }).map((_, i) => {
                  const active = currentBeat === i;
                  return (
                    <div
                      key={i}
                      className={`h-12 flex-1 rounded-lg border flex items-center justify-center font-mono text-sm font-semibold transition-all ${
                        active
                          ? i === 0
                            ? "bg-accent text-white border-accent scale-[1.04]"
                            : "bg-accent-soft text-accent border-accent/40 scale-[1.02]"
                          : "bg-canvas text-muted border-line"
                      }`}
                    >
                      {i + 1}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">Tempo</span>
                  <span className="font-mono text-lg font-semibold text-ink tabular-nums">
                    {bpm} BPM
                  </span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={240}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  aria-label="Tempo en BPM"
                  className="w-full accent-[#1E3A8A] cursor-pointer"
                />
              </div>

              <div className="mt-5 flex items-center gap-2">
                <span className="text-xs text-muted mr-2">Compás:</span>
                {([3, 4, 5, 7] as const).map((ts) => (
                  <button
                    key={ts}
                    type="button"
                    onClick={() => setTimeSig(ts)}
                    className={`px-3 py-1.5 font-mono text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                      timeSig === ts
                        ? "bg-accent text-white border-accent"
                        : "bg-canvas text-ink border-line hover:border-ink/30"
                    }`}
                  >
                    {ts}/4
                  </button>
                ))}
              </div>

              {/* Speed ramp panel */}
              <div className="mt-5 p-4 bg-canvas border border-line rounded-xl space-y-2.5 text-xs">
                <label className="inline-flex items-center gap-2 font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={metroRampOn}
                    onChange={(e) => setMetroRampOn(e.target.checked)}
                    className="accent-[#1E3A8A]"
                  />
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Subir velocidad automáticamente</span>
                </label>
                {metroRampOn && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted">
                    <span>Subir</span>
                    <select
                      value={metroRampStep}
                      onChange={(e) => setMetroRampStep(Number(e.target.value) as 2 | 4)}
                      className="px-2 py-1 bg-surface border border-line rounded font-mono text-ink"
                    >
                      <option value={2}>+2 BPM</option>
                      <option value={4}>+4 BPM</option>
                    </select>
                    <span>cada</span>
                    <select
                      value={metroRampBars}
                      onChange={(e) => setMetroRampBars(Number(e.target.value) as 2 | 4)}
                      className="px-2 py-1 bg-surface border border-line rounded font-mono text-ink"
                    >
                      <option value={2}>2 compases</option>
                      <option value={4}>4 compases</option>
                    </select>
                    <span>hasta</span>
                    <input
                      type="number"
                      min={60}
                      max={240}
                      value={metroRampCap}
                      onChange={(e) => setMetroRampCap(Math.max(60, Math.min(240, Number(e.target.value) || 180)))}
                      className="w-16 px-2 py-1 bg-surface border border-line rounded font-mono text-ink"
                    />
                    <span>BPM</span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMetroOn((v) => !v)}
              className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                metroOn
                  ? "bg-ink text-white hover:bg-ink/90"
                  : "bg-accent text-white hover:bg-accent-hover"
              }`}
            >
              {metroOn ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{metroOn ? "Detener metrónomo" : "Iniciar metrónomo"}</span>
            </button>
          </section>

          <section className="bg-surface border border-line rounded-xl p-6 md:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="font-mono text-xs text-accent">BORDÓN (DRONE)</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                Nota pedal en las 12 tonalidades
              </h2>

              <div className="mt-6 grid grid-cols-4 sm:grid-cols-6 gap-2">
                {NOTE_NAMES.map((n, pc) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRootPc(pc)}
                    className={`py-2.5 rounded-lg border font-mono text-xs font-semibold cursor-pointer transition-colors ${
                      rootPc === pc
                        ? "bg-accent text-white border-accent"
                        : "bg-canvas text-ink border-line hover:border-ink/30"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={droneFifth}
                    onChange={(e) => setDroneFifth(e.target.checked)}
                    className="accent-[#1E3A8A]"
                  />
                  <span>Incluir 5ª justa ({NOTE_NAMES[(rootPc + 7) % 12]})</span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">Volumen</span>
                  <input
                    type="range"
                    min={0.04}
                    max={0.3}
                    step={0.01}
                    value={droneVol}
                    onChange={(e) => setDroneVol(Number(e.target.value))}
                    aria-label="Volumen del bordón"
                    className="w-24 accent-[#1E3A8A] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDroneOn((v) => !v)}
              className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                droneOn
                  ? "bg-ink text-white hover:bg-ink/90"
                  : "bg-accent text-white hover:bg-accent-hover"
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>
                {droneOn
                  ? `Detener bordón (${NOTE_NAMES[rootPc]})`
                  : `Activar bordón en ${NOTE_NAMES[rootPc]} (${NOTE_NAMES_ES[rootPc]})`}
              </span>
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
