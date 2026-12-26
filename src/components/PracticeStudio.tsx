// src/components/PracticeStudio.tsx

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BookOpen, X } from "lucide-react";
import {
  CHORD_PRESETS,
  NOTE_NAMES,
  SCALE_PRESETS,
  stopAllAudio,
} from "../lib/audio";
import type { PracticeConfig as LegacyPracticeConfig } from "../lib/data";
import type {
  CustomCell,
  CustomProgression,
  EarStats,
} from "../lib/storage";
import { usePractice, type PracticeConfig } from "../context/PracticeContext";
import { useInstrument } from "../context/InstrumentContext";
import type { PatternType } from "../lib/pianoEngine";
import type {
  BassFingeringStyle,
  BassHarmonyPreset,
  FingeringSystem,
  GuitarStringSet,
  GuitarVoicingFamily,
  InstrumentPreset,
} from "../lib/fretboardEngine";
import type { HandDisplay } from "./Piano88";
import type { MelodicApproach, MelodicTransposition } from "./MelodicCellPlayer";
import { AudioSelfRecorder } from "./AudioSelfRecorder";
import { PedagogicalHeader } from "./PedagogicalHeader";
import { ViewLoadingFallback } from "./ViewLoadingFallback";
import { ErrorBoundary } from "./ErrorBoundary";
import type {
  PianoScaleApproach,
  PianoVoicingMode,
  VoicingToolId,
} from "./practice/PracticeVoicingsTab";
import type { ImproToolId, MelodicViewMode } from "./practice/PracticeImproTab";
import type { RitmoViewMode } from "./practice/PracticeRhythmTab";
import type {
  EarCategory,
  EarLevel,
  OidoToolId,
} from "./practice/PracticeEarTab";

const WorkbookPrintPanel = lazy(() =>
  import("./WorkbookPrintPanel").then((m) => ({ default: m.WorkbookPrintPanel }))
);
const PracticeAtrilMode = lazy(() =>
  import("./practice/PracticeAtrilMode").then((m) => ({ default: m.PracticeAtrilMode }))
);
const PracticeVoicingsTab = lazy(() =>
  import("./practice/PracticeVoicingsTab").then((m) => ({ default: m.PracticeVoicingsTab }))
);
const PracticeImproTab = lazy(() =>
  import("./practice/PracticeImproTab").then((m) => ({ default: m.PracticeImproTab }))
);
const PracticeRhythmTab = lazy(() =>
  import("./practice/PracticeRhythmTab").then((m) => ({ default: m.PracticeRhythmTab }))
);
const PracticeEarTab = lazy(() =>
  import("./practice/PracticeEarTab").then((m) => ({ default: m.PracticeEarTab }))
);

export type PracticarGroup = "voicings" | "impro" | "ritmo" | "oido" | "cuaderno";

interface PracticeStudioProps {
  earStats: EarStats;
  onUpdateEarStats: (next: EarStats) => void;
  initialConfig?: LegacyPracticeConfig | null;
  onConsumeConfig?: () => void;
  onReturnToSection?: (sectionId: string) => void;
  customCells?: CustomCell[];
  onAddCustomCell?: (cell: CustomCell) => void;
  onDeleteCustomCell?: (id: string) => void;
  customProgressions?: CustomProgression[];
  onAddCustomProgression?: (prog: CustomProgression) => void;
  onDeleteCustomProgression?: (id: string) => void;
  onLogMinutes?: (minutes: number) => void;
  externalFocus?: {
    group: PracticarGroup;
    tool?: string;
    nonce: number;
  } | null;
}

interface TopicBannerState {
  sourceTitle: string;
  practiceGuide?: string;
  sourceSectionId?: string;
  focusInstrument?: string;
}

const VALID_RITMO_MODES: ReadonlySet<string> = new Set([
  "radar",
  "subdivisiones",
  "desplaza",
  "claves",
  "bombometro",
  "rasgueo",
  "dictado",
  "corporal",
]);

export function PracticeStudio({
  earStats,
  onUpdateEarStats,
  initialConfig,
  onConsumeConfig,
  onReturnToSection,
  customCells = [],
  onAddCustomCell,
  onDeleteCustomCell,
  customProgressions = [],
  externalFocus,
}: PracticeStudioProps) {
  const {
    activePracticeConfig,
    isAtrilMode,
    closeAtrilMode,
    launchPractice,
    navigationTarget,
    clearNavigationTarget,
  } = usePractice();
  const {
    setFocus,
    instrumentProfile,
    transpositionKey,
    transpositionMeta,
    setTranspositionKey,
    clef,
    activeKeyPc,
    setActiveKeyPc,
  } = useInstrument();

  const [practicarGroup, setPracticarGroup] = useState<PracticarGroup>(() => {
    if (externalFocus && externalFocus.nonce > 0) return externalFocus.group;
    if (initialConfig?.group) return initialConfig.group;
    if (initialConfig?.tab === "celulas" || initialConfig?.tab === "progresiones") return "impro";
    if (initialConfig?.tab === "ritmo") return "ritmo";
    if (initialConfig?.tab === "oido") return "oido";
    if (initialConfig?.tab === "piano" || initialConfig?.tab === "diapason") return "voicings";
    return instrumentProfile === "percussion"
      ? "ritmo"
      : instrumentProfile === "melodic"
      ? "impro"
      : "voicings";
  });
  const [voicingTool, setVoicingTool] = useState<VoicingToolId>(() => {
    if (initialConfig?.voicingTool) return initialConfig.voicingTool;
    if (initialConfig?.tab === "diapason") return "diapason";
    if (initialConfig?.tab === "piano") return "piano88";
    return instrumentProfile === "guitar" || instrumentProfile === "bass" ? "diapason" : "universal";
  });
  const [improTool, setImproTool] = useState<ImproToolId>(() => {
    if (initialConfig?.improTool) return initialConfig.improTool;
    if (initialConfig?.tab === "progresiones") return "progresiones";
    if (initialConfig?.tab === "celulas") return "celulas";
    return instrumentProfile === "bass" ? "backing" : "celulas";
  });
  const [oidoTool, setOidoTool] = useState<OidoToolId>(() => initialConfig?.oidoTool ?? "funcional");
  const [ritmoViewMode, setRitmoViewMode] = useState<RitmoViewMode>(() =>
    initialConfig?.ritmoViewMode ?? (instrumentProfile === "guitar" ? "rasgueo" : "radar")
  );

  const [topicBanner, setTopicBanner] = useState<TopicBannerState | null>(null);
  const [category, setCategory] = useState<EarCategory>("intervalos");
  const [level, setLevel] = useState<EarLevel>("basico");
  const [rootPc, setRootPc] = useState<number>(activeKeyPc);
  const [explorerMode, setExplorerMode] = useState<"acorde" | "escala">("escala");
  const [presetId, setPresetId] = useState<string>("ionian");
  const prevProfileRef = useRef(instrumentProfile);
  const lastNavNonceRef = useRef<number | null>(null);
  const lastExternalNonceRef = useRef<number | null>(null);
  const skipProfileResetRef = useRef<boolean>(false);

  // Shared instrument & playback presets (used across tabs & deep-linking)
  const [pianoOctaves, setPianoOctaves] = useState<1 | 2>(1);
  const [movementPattern, setMovementPattern] = useState<PatternType>("linear_up_down");
  const [pianoHand, setPianoHand] = useState<HandDisplay>("RH");
  const [pianoVoicingMode, setPianoVoicingMode] = useState<PianoVoicingMode>("drop2");
  const [pianoScaleApproach, setPianoScaleApproach] =
    useState<PianoScaleApproach>("two_hands_parallel");

  const [fretInstrument, setFretInstrument] = useState<InstrumentPreset>(() =>
    instrumentProfile === "bass" ? "bass_4" : "guitar_6"
  );
  const [fretSystem, setFretSystem] = useState<FingeringSystem>(() =>
    instrumentProfile === "bass" ? "bass_low_pos" : "pos_1"
  );
  const [fretBpm, setFretBpm] = useState<number>(90);
  const [guitarVoicingFamily, setGuitarVoicingFamily] = useState<GuitarVoicingFamily>("drop2");
  const [guitarStringSet, setGuitarStringSet] = useState<GuitarStringSet>("1-2-3-4");
  const [bassStyle, setBassStyle] = useState<BassFingeringStyle>("electric_1fpf");
  const [bassHarmonyPreset, setBassHarmonyPreset] = useState<BassHarmonyPreset>("tenths");

  const [progressionId, setProgressionId] = useState<string>("ii_v_i_maj");
  const [cellId, setCellId] = useState<string>(() => initialConfig?.cellId ?? "coker_1235");
  const [melodicTransposition, setMelodicTransposition] =
    useState<MelodicTransposition>(transpositionKey);
  const [melodicApproach, setMelodicApproach] = useState<MelodicApproach>(
    () => initialConfig?.melodicApproach ?? "bergonzi"
  );
  const [melodicViewMode, setMelodicViewMode] = useState<MelodicViewMode>(
    () => initialConfig?.melodicViewMode ?? "celulas"
  );

  useEffect(() => {
    setMelodicTransposition(transpositionKey);
  }, [transpositionKey]);

  useEffect(() => {
    setRootPc(activeKeyPc);
  }, [activeKeyPc]);

  useEffect(() => () => stopAllAudio(), []);

  const handleChangeRootPc = useCallback(
    (next: number) => {
      setRootPc(next);
      setActiveKeyPc(next);
    },
    [setActiveKeyPc]
  );

  const handleChangeMelodicTransposition = useCallback(
    (next: MelodicTransposition) => {
      setMelodicTransposition(next);
      setTranspositionKey(next);
    },
    [setTranspositionKey]
  );

  const presetList = explorerMode === "acorde" ? CHORD_PRESETS : SCALE_PRESETS;
  const activePreset = presetList.find((p) => p.id === presetId) ?? presetList[0];

  const handleSwitchMode = useCallback((mode: "acorde" | "escala") => {
    setExplorerMode(mode);
    setPresetId(mode === "acorde" ? CHORD_PRESETS[6]?.id ?? CHORD_PRESETS[2].id : SCALE_PRESETS[1].id);
  }, []);

  const handleOpenInAtril = useCallback(
    (instrument: PracticeConfig["instrument"]) => {
      stopAllAudio();
      launchPractice({
        title: topicBanner?.sourceTitle ?? `${NOTE_NAMES[rootPc]} ${activePreset.label}`,
        sourceTitle: topicBanner?.sourceTitle,
        sourceSectionId: topicBanner?.sourceSectionId,
        practiceGuide: topicBanner?.practiceGuide,
        melodicTransposition,
        rootPitchClass: rootPc,
        scaleIntervals: activePreset.intervals,
        scaleName: activePreset.label,
        instrument,
        octaves: pianoOctaves,
        movementPattern,
        fingeringSystem: fretSystem === "set_4567" ? "set_3456" : fretSystem,
        bpm: fretBpm,
        atrilMode: true,
      });
    },
    [
      launchPractice,
      topicBanner,
      rootPc,
      activePreset,
      melodicTransposition,
      pianoOctaves,
      movementPattern,
      fretSystem,
      fretBpm,
    ]
  );

  // Sync incoming PracticeContext config
  useEffect(() => {
    const cfg = activePracticeConfig;
    if (!cfg) return;
    if (typeof cfg.rootPitchClass === "number") setRootPc(cfg.rootPitchClass);
    if (cfg.octaves) setPianoOctaves(cfg.octaves);
    if (cfg.movementPattern) setMovementPattern(cfg.movementPattern);
    if (cfg.fingeringSystem) setFretSystem(cfg.fingeringSystem);
    if (cfg.bpm) setFretBpm(cfg.bpm);
    if (cfg.melodicTransposition) {
      setMelodicTransposition(cfg.melodicTransposition);
      setTranspositionKey(cfg.melodicTransposition);
    }
    if (cfg.sourceTitle || cfg.sourceSectionId || cfg.practiceGuide) {
      const inst = cfg.instrument;
      setTopicBanner({
        sourceTitle: cfg.sourceTitle ?? cfg.title,
        practiceGuide: cfg.practiceGuide,
        sourceSectionId: cfg.sourceSectionId,
        focusInstrument: cfg.melodicTransposition
          ? "melodic"
          : inst === "guitar_6" || inst === "guitar_7" || inst === "drop_d"
          ? "guitar"
          : inst.startsWith("bass")
          ? "bass"
          : "piano",
      });
    }
    setPracticarGroup("voicings");
    if (cfg.instrument === "piano_88") {
      setVoicingTool("piano88");
    } else {
      setFretInstrument(cfg.instrument);
      setVoicingTool("diapason");
    }
  }, [activePracticeConfig, setTranspositionKey]);

  // Full context preloading when opening PracticeStudio from SectionReader / Concepts / Labs / Routines
  useEffect(() => {
    const cfg = initialConfig;
    if (!cfg) return;
    if (typeof cfg.rootPc === "number") setRootPc(cfg.rootPc);

    const presetIsChord = cfg.presetId ? CHORD_PRESETS.some((c) => c.id === cfg.presetId) : false;
    const mode: "acorde" | "escala" = cfg.explorerMode ?? (presetIsChord ? "acorde" : "escala");
    setExplorerMode(mode);
    setPresetId(cfg.presetId ?? (mode === "acorde" ? "maj7" : "ionian"));

    if (cfg.bpm) setFretBpm(cfg.bpm);
    if (cfg.movementPattern) setMovementPattern(cfg.movementPattern);
    if (cfg.fretInstrument) setFretInstrument(cfg.fretInstrument);
    if (cfg.fretSystem) setFretSystem(cfg.fretSystem);
    if (cfg.guitarVoicingFamily) setGuitarVoicingFamily(cfg.guitarVoicingFamily);
    if (cfg.guitarStringSet) setGuitarStringSet(cfg.guitarStringSet);
    if (cfg.bassStyle) setBassStyle(cfg.bassStyle);
    if (cfg.bassHarmonyPreset) setBassHarmonyPreset(cfg.bassHarmonyPreset);
    if (cfg.pianoVoicingMode) {
      setPianoVoicingMode(cfg.pianoVoicingMode);
      if (cfg.pianoVoicingMode !== "standard") setPianoHand("both");
    }
    if (cfg.pianoScaleApproach) {
      setPianoScaleApproach(cfg.pianoScaleApproach);
      if (cfg.pianoScaleApproach !== "one_hand") setPianoHand("both");
    }
    if (cfg.progressionId) setProgressionId(cfg.progressionId);
    if (cfg.cellId) setCellId(cfg.cellId);
    if (cfg.melodicTransposition) {
      setMelodicTransposition(cfg.melodicTransposition);
      setTranspositionKey(cfg.melodicTransposition);
    }
    if (cfg.melodicApproach) setMelodicApproach(cfg.melodicApproach);
    if (cfg.earCategory) {
      setCategory(cfg.earCategory);
      setOidoTool(cfg.oidoTool ?? "clasico");
    } else if (cfg.oidoTool) {
      setOidoTool(cfg.oidoTool);
    }
    if (cfg.earLevel) setLevel(cfg.earLevel);
    if (cfg.melodicViewMode) setMelodicViewMode(cfg.melodicViewMode);
    if (cfg.ritmoViewMode && VALID_RITMO_MODES.has(cfg.ritmoViewMode)) {
      setRitmoViewMode(cfg.ritmoViewMode);
    }

    // Only switch global instrument focus when explicitly requested (never clobber user's TopBar choice)
    if (!cfg.preserveInstrument && cfg.focusInstrument && cfg.focusInstrument !== instrumentProfile) {
      skipProfileResetRef.current = true;
      setFocus(cfg.focusInstrument);
    }

    const tabMap: Record<string, [PracticarGroup, string?]> = {
      piano: ["voicings", cfg.voicingTool ?? "piano88"],
      diapason: ["voicings", cfg.voicingTool ?? "diapason"],
      voicings: ["voicings", cfg.voicingTool ?? "universal"],
      celulas: ["impro", cfg.improTool ?? "celulas"],
      impro: ["impro", cfg.improTool ?? "celulas"],
      progresiones: ["impro", cfg.improTool ?? "progresiones"],
      ritmo: ["ritmo", cfg.ritmoViewMode],
      oido: ["oido", cfg.oidoTool ?? "clasico"],
    };
    const [nextGroup, nextTool] =
      (cfg.tab && tabMap[cfg.tab]) ||
      (cfg.viewMode === "diapason" ? tabMap.diapason : tabMap.piano);
    setPracticarGroup(nextGroup);
    if (nextGroup === "voicings" && nextTool) setVoicingTool(nextTool as VoicingToolId);
    if (nextGroup === "impro" && nextTool) setImproTool(nextTool as ImproToolId);
    if (nextGroup === "impro" && cfg.tab === "celulas" && !cfg.melodicViewMode) {
      setMelodicViewMode("celulas");
    }
    if (nextGroup === "ritmo" && nextTool && VALID_RITMO_MODES.has(nextTool)) {
      setRitmoViewMode(nextTool as RitmoViewMode);
    }
    if (nextGroup === "oido" && nextTool) setOidoTool(nextTool as OidoToolId);

    setTopicBanner({
      sourceTitle: cfg.sourceTitle ?? cfg.label ?? "Práctica contextual",
      practiceGuide: cfg.practiceGuide,
      sourceSectionId: cfg.sourceSectionId,
      focusInstrument: cfg.focusInstrument,
    });
    onConsumeConfig?.();
  }, [initialConfig, instrumentProfile, onConsumeConfig, setFocus, setTranspositionKey]);

  // Adapt active tool ordering & fret preset when global instrumentProfile changes in TopBar
  useEffect(() => {
    if (prevProfileRef.current === instrumentProfile) return;
    prevProfileRef.current = instrumentProfile;
    stopAllAudio();

    if (instrumentProfile === "guitar") {
      setFretInstrument((p) => (p.startsWith("bass") ? "guitar_6" : p));
      setFretSystem((s) => (s.startsWith("bass_") || s === "all_neck" ? "pos_1" : s));
      setRitmoViewMode("rasgueo");
    } else if (instrumentProfile === "bass") {
      setFretInstrument((p) => (p.startsWith("bass") ? p : "bass_4"));
      setFretSystem((s) => (s.startsWith("bass_") ? s : "bass_low_pos"));
      setRitmoViewMode("radar");
    } else if (instrumentProfile === "percussion") {
      setRitmoViewMode("radar");
    }
    if (skipProfileResetRef.current) {
      skipProfileResetRef.current = false;
      return;
    }
    if (navigationTarget && lastNavNonceRef.current !== (navigationTarget.nonce ?? 0)) return;

    if (instrumentProfile === "guitar" || instrumentProfile === "bass") {
      setPracticarGroup("voicings");
      setVoicingTool("diapason");
    } else if (instrumentProfile === "melodic") {
      setPracticarGroup("impro");
      setImproTool("celulas");
    } else if (instrumentProfile === "percussion") {
      setPracticarGroup("ritmo");
    } else {
      setPracticarGroup("voicings");
      setVoicingTool("universal");
    }
  }, [instrumentProfile, navigationTarget]);

  const applyGroupToolFocus = useCallback((group: PracticarGroup, tool?: string) => {
    setPracticarGroup(group);
    if (group === "voicings") {
      setVoicingTool((tool as VoicingToolId | undefined) ?? "universal");
    } else if (group === "impro") {
      if (tool === "generador" || tool === "frases") {
        setImproTool("celulas");
        setMelodicViewMode("generador");
      } else if (tool === "progresiones" || tool === "backing" || tool === "cancionero") {
        setImproTool(tool);
      } else {
        setImproTool("celulas");
        setMelodicViewMode("celulas");
      }
    } else if (group === "ritmo") {
      if (tool && VALID_RITMO_MODES.has(tool)) {
        setRitmoViewMode(tool as RitmoViewMode);
      }
    } else if (group === "oido" && tool) {
      setOidoTool(tool as OidoToolId);
    }
  }, []);

  // Apply explicit PracticeContext navigationTarget (e.g. from GuidedRoadmapView / SkillTree cards)
  useEffect(() => {
    if (!navigationTarget || navigationTarget.pillar !== "practicar") return;
    const nonce = navigationTarget.nonce ?? 0;
    if (lastNavNonceRef.current === nonce) return;
    lastNavNonceRef.current = nonce;

    stopAllAudio();

    if (typeof navigationTarget.rootKey === "number") setRootPc(navigationTarget.rootKey);
    if (typeof navigationTarget.bpm === "number" && Number.isFinite(navigationTarget.bpm)) {
      setFretBpm(Math.max(30, Math.min(260, Math.round(navigationTarget.bpm))));
    }
    if (navigationTarget.explorerMode) setExplorerMode(navigationTarget.explorerMode);
    if (navigationTarget.presetId) setPresetId(navigationTarget.presetId);
    if (navigationTarget.instrument === "bass") {
      setFretInstrument("bass_4");
      setFretSystem((s) => (s.startsWith("bass_") ? s : "bass_low_pos"));
    } else if (navigationTarget.instrument === "guitar") {
      setFretInstrument("guitar_6");
      setFretSystem((s) => (s.startsWith("bass_") || s === "all_neck" ? "pos_1" : s));
    }

    const sub = (navigationTarget.subTab as PracticarGroup | undefined) ?? "voicings";
    applyGroupToolFocus(sub, navigationTarget.toolId);

    const tid = window.setTimeout(() => clearNavigationTarget(), 60);
    return () => window.clearTimeout(tid);
  }, [navigationTarget, clearNavigationTarget, applyGroupToolFocus]);

  // Sync external pillar / roadmap mission / reading-card focus
  useEffect(() => {
    if (!externalFocus) return;
    // Ignore stale initial placeholder (nonce === 0) when an explicit initialConfig is present
    if (externalFocus.nonce === 0 && initialConfig) return;
    if (lastExternalNonceRef.current === externalFocus.nonce) return;
    lastExternalNonceRef.current = externalFocus.nonce;
    stopAllAudio();
    applyGroupToolFocus(externalFocus.group, externalFocus.tool);
  }, [externalFocus, initialConfig, applyGroupToolFocus]);

  const orderedGroups = useMemo(() => {
    const labels: Record<PracticarGroup, string> = {
      voicings: "Voicings & Instrumento",
      impro: "Improvisación & Repertorio",
      ritmo: "Ritmo & Groove",
      oido: "Oído & Transcripción",
      cuaderno: "Cuaderno PDF",
    };
    const orderMap: Record<string, PracticarGroup[]> = {
      piano: ["voicings", "impro", "oido", "ritmo", "cuaderno"],
      guitar: ["voicings", "impro", "ritmo", "oido", "cuaderno"],
      bass: ["voicings", "impro", "ritmo", "oido", "cuaderno"],
      melodic: ["impro", "oido", "voicings", "ritmo", "cuaderno"],
      percussion: ["ritmo", "oido", "impro", "voicings", "cuaderno"],
      theory: ["voicings", "impro", "oido", "ritmo", "cuaderno"],
    };
    return (orderMap[instrumentProfile] ?? orderMap.piano).map((id) => ({ id, label: labels[id] }));
  }, [instrumentProfile]);

  const focusInstrumentLabel =
    topicBanner?.focusInstrument === "guitar"
      ? "Guitarra"
      : topicBanner?.focusInstrument === "bass"
      ? "Bajo"
      : topicBanner?.focusInstrument === "melodic"
      ? "Melódicos"
      : topicBanner?.focusInstrument === "theory"
      ? "Teoría General"
      : topicBanner?.focusInstrument
      ? "Piano"
      : "";

  if (isAtrilMode && activePracticeConfig) {
    return (
      <Suspense fallback={<ViewLoadingFallback label="Cargando Modo Atril..." />}>
        <PracticeAtrilMode
          config={activePracticeConfig}
          onExit={() => {
            stopAllAudio();
            closeAtrilMode();
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 pt-6 md:pt-8 pb-20">
      {topicBanner && (
        <div className="mb-5 bg-surface border border-accent/35 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="font-mono text-[11px] font-semibold text-accent uppercase tracking-wide flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Tema activo en Cabina{focusInstrumentLabel ? ` · ${focusInstrumentLabel}` : ""}
              </span>
            </p>
            <h2 className="font-display text-lg font-semibold text-ink leading-snug truncate">
              {topicBanner.sourceTitle}
            </h2>
            {topicBanner.practiceGuide && (
              <p className="text-xs text-muted leading-relaxed">{topicBanner.practiceGuide}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {topicBanner.sourceSectionId && onReturnToSection && (
              <button
                type="button"
                onClick={() => {
                  stopAllAudio();
                  onReturnToSection(topicBanner.sourceSectionId!);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Volver a la lectura original</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setTopicBanner(null)}
              aria-label="Cerrar banner de tema activo"
              className="p-1.5 text-muted hover:text-ink rounded-lg hover:bg-subtle cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {activePracticeConfig && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-accent-soft border border-accent/25 rounded-xl">
          <div className="text-sm text-ink">
            Sesión de Atril: <strong className="font-semibold">{activePracticeConfig.title}</strong>
            <span className="ml-2 text-xs text-muted">
              · {activePracticeConfig.instrument} · {NOTE_NAMES[activePracticeConfig.rootPitchClass]}{" "}
              {activePracticeConfig.scaleName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              stopAllAudio();
              launchPractice({ ...activePracticeConfig, atrilMode: true });
            }}
            className="self-start sm:self-auto px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
          >
            Reabrir Modo Atril →
          </button>
        </div>
      )}

      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="min-w-0">
          <p className="text-xs font-medium text-accent uppercase tracking-wider">
            Practicar · Cabina Activa ({NOTE_NAMES[rootPc]})
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-ink mt-1">
            Cabina de estudio instrumental y auditivo
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-xl self-start xl:self-auto">
          {orderedGroups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                if (g.id !== practicarGroup) stopAllAudio();
                setPracticarGroup(g.id);
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                practicarGroup === g.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grabación rápida de autoevaluación local (MediaRecorder) */}
      <div className="mt-5">
        <AudioSelfRecorder contextLabel={topicBanner?.sourceTitle ?? activePreset.label} />
      </div>

      <ErrorBoundary panelTitle="Herramienta de Práctica">
      <Suspense fallback={<ViewLoadingFallback label="Cargando herramienta de práctica..." compact />}>
        {practicarGroup === "voicings" && (
          <PracticeVoicingsTab
            instrumentProfile={instrumentProfile}
            voicingTool={voicingTool}
            onChangeVoicingTool={setVoicingTool}
            rootPc={rootPc}
            onChangeRootPc={handleChangeRootPc}
            explorerMode={explorerMode}
            onSwitchMode={handleSwitchMode}
            presetId={presetId}
            onChangePresetId={setPresetId}
            pianoOctaves={pianoOctaves}
            onChangePianoOctaves={setPianoOctaves}
            movementPattern={movementPattern}
            onChangeMovementPattern={setMovementPattern}
            pianoHand={pianoHand}
            onChangePianoHand={setPianoHand}
            pianoVoicingMode={pianoVoicingMode}
            onChangePianoVoicingMode={setPianoVoicingMode}
            pianoScaleApproach={pianoScaleApproach}
            onChangePianoScaleApproach={setPianoScaleApproach}
            fretInstrument={fretInstrument}
            onChangeFretInstrument={setFretInstrument}
            fretSystem={fretSystem}
            onChangeFretSystem={setFretSystem}
            fretBpm={fretBpm}
            guitarVoicingFamily={guitarVoicingFamily}
            guitarStringSet={guitarStringSet}
            bassStyle={bassStyle}
            bassHarmonyPreset={bassHarmonyPreset}
            onOpenInAtril={handleOpenInAtril}
          />
        )}

        {practicarGroup === "impro" && (
          <PracticeImproTab
            instrumentProfile={instrumentProfile}
            improTool={improTool}
            onChangeImproTool={setImproTool}
            rootPc={rootPc}
            onChangeRootPc={handleChangeRootPc}
            bpm={fretBpm}
            onChangeBpm={setFretBpm}
            progressionId={progressionId}
            onChangeProgressionId={setProgressionId}
            customProgressions={customProgressions}
            cellId={cellId}
            onChangeCellId={setCellId}
            customCells={customCells}
            onAddCustomCell={onAddCustomCell}
            onDeleteCustomCell={onDeleteCustomCell}
            melodicTransposition={melodicTransposition}
            onChangeMelodicTransposition={handleChangeMelodicTransposition}
            melodicApproach={melodicApproach}
            melodicViewMode={melodicViewMode}
            onChangeMelodicViewMode={setMelodicViewMode}
            transpositionLabel={transpositionMeta.label}
            clef={clef}
          />
        )}

        {practicarGroup === "ritmo" && (
          <PracticeRhythmTab
            instrumentProfile={instrumentProfile}
            ritmoViewMode={ritmoViewMode}
            onChangeRitmoViewMode={setRitmoViewMode}
            bpm={fretBpm}
            onChangeBpm={setFretBpm}
          />
        )}

        {practicarGroup === "oido" && (
          <PracticeEarTab
            oidoTool={oidoTool}
            onChangeOidoTool={setOidoTool}
            rootPc={rootPc}
            earStats={earStats}
            onUpdateEarStats={onUpdateEarStats}
            category={category}
            onChangeCategory={setCategory}
            level={level}
            onChangeLevel={setLevel}
          />
        )}

        {practicarGroup === "cuaderno" && (
          <section className="mt-6 space-y-6">
            <PedagogicalHeader
              title="Cuaderno Imprimible de Estudio (PDF)"
              goal="Genera hojas limpias de ejercicios y diagramas en tu tonalidad activa para estudiar fuera de pantalla."
              steps={[
                "Verifica tu tonalidad y tempo antes de generar el cuaderno.",
                "Selecciona los bloques que deseas incluir en la hoja de práctica.",
                "Pulsa Imprimir / Guardar PDF para llevar tu rutina al atril.",
              ]}
            />
            <WorkbookPrintPanel rootPc={rootPc} bpm={fretBpm} />
          </section>
        )}
      </Suspense>
      </ErrorBoundary>
    </div>
  );
}