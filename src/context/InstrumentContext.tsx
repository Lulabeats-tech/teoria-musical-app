import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeftRight } from "lucide-react";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../lib/storage";
import { pcToCanonicalKey } from "../lib/noteNames";
import { writeStudySession } from "../lib/sessionState";
import { stopAllAudio } from "../lib/audio";

export type InstrumentFocus = "piano" | "guitar" | "bass" | "melodic" | "theory";
export type InstrumentProfile = InstrumentFocus | "percussion" | "voice";
export type TranspositionKey = "C" | "Bb" | "Eb" | "F";
export type TranspositionPresetId = "C" | "Bb_std" | "Bb_tenor" | "Eb" | "F";
export type ScoreClef = "treble" | "bass";

export interface TranspositionPresetMeta {
  id: TranspositionPresetId;
  key: TranspositionKey;
  label: string;
  shortLabel: string;
  instruments: string;
  semitonesUp: number;
}

export const GLOBAL_TRANSPOSITION_OPTIONS: TranspositionPresetMeta[] = [
  {
    id: "C",
    key: "C",
    label: "Do (Concert Pitch)",
    shortLabel: "Do (0)",
    instruments: "Flauta, Violín, Voz, Piano, Guitarra, Bajo",
    semitonesUp: 0
  },
  {
    id: "Bb_std",
    key: "Bb",
    label: "Si♭ (B♭)",
    shortLabel: "Si♭ (+2)",
    instruments: "Trompeta, Clarinete, Saxo Soprano",
    semitonesUp: 2
  },
  {
    id: "Bb_tenor",
    key: "Bb",
    label: "Si♭ Tenor (B♭ +8ª)",
    shortLabel: "Tenor (+14)",
    instruments: "Saxo Tenor",
    semitonesUp: 14
  },
  {
    id: "Eb",
    key: "Eb",
    label: "Mi♭ (E♭)",
    shortLabel: "Mi♭ (+9)",
    instruments: "Saxo Alto, Saxo Barítono",
    semitonesUp: 9
  },
  {
    id: "F",
    key: "F",
    label: "Fa (F)",
    shortLabel: "Fa (+7)",
    instruments: "Corno Francés, Corno Inglés",
    semitonesUp: 7
  }
];

export interface InstrumentFocusMeta {
  id: InstrumentFocus;
  label: string;
  shortLabel: string;
  physicsTag: string;
  summary: string;
}

export const INSTRUMENT_FOCUS_OPTIONS: InstrumentFocusMeta[] = [
  {
    id: "piano",
    label: "Piano",
    shortLabel: "Piano",
    physicsTag: "88 teclas · LH/RH · Drops · Rootless A/B · Moody",
    summary:
      "Drop 2 y Drop 3 repartidos entre LH y RH, shell (3ª–7ª), voicings A/B sin fundamental, Paleta de Moody sobre el bajo y digitaciones a 1 y 2 manos (paralelo, contrario, 3ªs/6ªs/10ªs)."
  },
  {
    id: "guitar",
    label: "Guitarra",
    shortLabel: "Guitarra",
    physicsTag: "6 cuerdas · Sets 1-2-3 a 4-5-6 · Sistema V · CAGED/Horiz./Diag.",
    summary:
      "Drops y tríadas por grupos reales de cuerdas (1-2-3, 2-3-4, 3-4-5, 4-5-6 y saltos), Sistema V de Ted Greene e itinerarios verticales, horizontales, por sets y diagonales."
  },
  {
    id: "bass",
    label: "Bajo",
    shortLabel: "Bajo",
    physicsTag: "4/5 cuerdas · 10ªs · Shell agudo · Walking · 1-2-4 / 1-2-3-4",
    summary:
      "Armonía limpia en registro grave mediante intervalos abiertos (10ªs), shell medio-agudo, conducción Fundamental + 3ª/7ª, walking bass y digitación eléctrica vs Simandl (1-2-4)."
  },
  {
    id: "melodic",
    label: "Melódicos (Vientos / Cuerdas)",
    shortLabel: "Melódicos",
    physicsTag: "Lineal · Notas guía 3ª→7ª · Bergonzi/Harris/Lefkowitz · Do/Si♭/Mi♭/Fa",
    summary:
      "Armonía lineal en arpegios desplegados, permutaciones de acorde, conducción horizontal 3ª → 7ª, celdas Bergonzi, fórmulas Barry Harris, Lefkowitz-Brown y transposición en Do, Si♭, Mi♭ y Fa."
  },
  {
    id: "theory",
    label: "Teoría General",
    shortLabel: "Teoría General",
    physicsTag: "Armonía funcional · Oído · Ritmo · Contrapunto · Orquestación",
    summary:
      "Fundamentos universales independientes del instrumento: análisis funcional, contrapunto, entrenamiento auditivo, rítmica comparada, composición y orquestación."
  }
];

export interface InstrumentProfileOption {
  id: InstrumentProfile;
  label: string;
  shortLabel: string;
}

export const INSTRUMENT_PROFILE_OPTIONS: InstrumentProfileOption[] = [
  { id: "piano", label: "Piano y Teclados", shortLabel: "Piano" },
  { id: "guitar", label: "Guitarra 6/7 Cuerdas", shortLabel: "Guitarra" },
  { id: "bass", label: "Bajo 4/5 y Contrabajo", shortLabel: "Bajo" },
  { id: "melodic", label: "Vientos (Maderas / Metales)", shortLabel: "Vientos" },
  { id: "percussion", label: "Batería, Baqueta, Percusiones y Congas", shortLabel: "Batería / Perc." },
  { id: "voice", label: "Voz (Canto)", shortLabel: "Voz" },
  { id: "theory", label: "Teoría General", shortLabel: "Teoría General" },
];

export function getActiveInstrumentLabel(
  instrumentProfile: InstrumentProfile,
  transpositionMeta?: TranspositionPresetMeta
): string {
  if (instrumentProfile === "piano") return "Piano";
  if (instrumentProfile === "guitar") return "Guitarra";
  if (instrumentProfile === "bass") return "Bajo";
  if (instrumentProfile === "percussion") return "Batería / Percusión";
  if (instrumentProfile === "voice") return "Voz";
  if (instrumentProfile === "theory") return "Teoría General";
  if (instrumentProfile === "melodic") {
    if (transpositionMeta?.id === "Eb") return "Saxo Alto (Mi♭)";
    if (transpositionMeta?.id === "Bb_tenor") return "Saxo Tenor (Si♭)";
    if (transpositionMeta?.id === "Bb_std") return "Trompeta / Si♭";
    if (transpositionMeta?.id === "F") return "Corno (Fa)";
    return "Vientos (Do)";
  }
  return "Piano";
}

const STORAGE_KEY = STORAGE_KEYS.INSTRUMENT_FOCUS;
const PERCUSSION_STORAGE_KEY = STORAGE_KEYS.INSTRUMENT_PERCUSSION;
const VOICE_STORAGE_KEY = "cuaderno_instrument_voice_v1";
const TRANSP_STORAGE_KEY = STORAGE_KEYS.TRANSPOSITION_PRESET;
const CLEF_STORAGE_KEY = STORAGE_KEYS.SCORE_CLEF;
const ACTIVE_KEY_STORAGE = STORAGE_KEYS.ACTIVE_KEY_PC;
const DAILY_KEYS_STORAGE = STORAGE_KEYS.DAILY_KEYS;

interface InstrumentContextValue {
  focus: InstrumentFocus;
  setFocus: (next: InstrumentFocus) => void;
  instrumentProfile: InstrumentProfile;
  setInstrumentProfile: (next: InstrumentProfile) => void;
  meta: InstrumentFocusMeta;
  transpositionPreset: TranspositionPresetId;
  transpositionKey: TranspositionKey;
  transpositionMeta: TranspositionPresetMeta;
  setTranspositionPreset: (next: TranspositionPresetId) => void;
  setTranspositionKey: (key: TranspositionKey) => void;
  clef: ScoreClef;
  setClef: (next: ScoreClef) => void;
  activeKeyPc: number;
  setActiveKeyPc: (pc: number) => void;
  dailyKeys: number[];
  setDailyKeys: (keys: number[]) => void;
}

const InstrumentContext = createContext<InstrumentContextValue | undefined>(undefined);

function isValidPresetId(v: string | null): v is TranspositionPresetId {
  return v === "C" || v === "Bb_std" || v === "Bb_tenor" || v === "Eb" || v === "F";
}

function readInitialFocus(): InstrumentFocus {
  if (typeof window === "undefined") return "piano";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (
      saved === "piano" ||
      saved === "guitar" ||
      saved === "bass" ||
      saved === "melodic" ||
      saved === "theory"
    ) {
      return saved;
    }
  } catch {
    // Ignore storage read failure
  }
  return "piano";
}

function readInitialPercussion(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PERCUSSION_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function readInitialVoice(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(VOICE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function readInitialTransposition(): TranspositionPresetId {
  if (typeof window === "undefined") return "C";
  try {
    const saved = window.localStorage.getItem(TRANSP_STORAGE_KEY);
    if (isValidPresetId(saved)) return saved;
  } catch {
    // Ignore storage read failure
  }
  return "C";
}

function readInitialClef(): ScoreClef {
  if (typeof window === "undefined") return "treble";
  try {
    const saved = window.localStorage.getItem(CLEF_STORAGE_KEY);
    if (saved === "treble" || saved === "bass") return saved;
  } catch {
    // Ignore storage read failure
  }
  return "treble";
}

function readInitialActiveKey(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(ACTIVE_KEY_STORAGE);
    const parsed = raw !== null ? Number(raw) : 0;
    if (Number.isInteger(parsed) && parsed >= 0 && parsed < 12) return parsed;
  } catch {
    // ignore
  }
  return 0;
}

function readInitialDailyKeys(): number[] {
  if (typeof window === "undefined") return [0, 5, 10];
  try {
    const raw = window.localStorage.getItem(DAILY_KEYS_STORAGE);
    if (raw) {
      const arr = JSON.parse(raw) as unknown;
      if (Array.isArray(arr) && arr.length === 3) {
        return arr.map((n) => ((Number(n) % 12) + 12) % 12);
      }
    }
  } catch {
    // ignore
  }
  return [0, 5, 10];
}

export function InstrumentProvider({ children }: { children: ReactNode }) {
  const [focus, setFocusState] = useState<InstrumentFocus>(readInitialFocus);
  const [isPercussion, setIsPercussionState] = useState<boolean>(readInitialPercussion);
  const [isVoice, setIsVoiceState] = useState<boolean>(readInitialVoice);
  const [transpositionPreset, setTranspositionPresetState] =
    useState<TranspositionPresetId>(readInitialTransposition);
  const [clef, setClefState] = useState<ScoreClef>(readInitialClef);
  const [activeKeyPc, setActiveKeyPcState] = useState<number>(readInitialActiveKey);
  const [dailyKeys, setDailyKeysState] = useState<number[]>(readInitialDailyKeys);

  const setFocus = useCallback((next: InstrumentFocus) => {
    setFocusState(next);
    setIsPercussionState(false);
    setIsVoiceState(false);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
        window.localStorage.setItem(PERCUSSION_STORAGE_KEY, "0");
        window.localStorage.setItem(VOICE_STORAGE_KEY, "0");
      } catch {
        // Ignore storage write failure
      }
    }
  }, []);

  const instrumentProfile: InstrumentProfile = isPercussion
    ? "percussion"
    : isVoice
    ? "voice"
    : focus;

  const setInstrumentProfile = useCallback(
    (next: InstrumentProfile) => {
      stopAllAudio();
      if (next === "percussion") {
        setIsPercussionState(true);
        setIsVoiceState(false);
        setFocusState("theory");
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(PERCUSSION_STORAGE_KEY, "1");
            window.localStorage.setItem(VOICE_STORAGE_KEY, "0");
            window.localStorage.setItem(STORAGE_KEY, "theory");
          } catch {
            // Ignore storage write failure
          }
        }
      } else if (next === "voice") {
        setIsVoiceState(true);
        setIsPercussionState(false);
        setFocusState("melodic");
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(VOICE_STORAGE_KEY, "1");
            window.localStorage.setItem(PERCUSSION_STORAGE_KEY, "0");
            window.localStorage.setItem(STORAGE_KEY, "melodic");
          } catch {
            // Ignore storage write failure
          }
        }
      } else {
        setFocus(next);
      }
    },
    [setFocus]
  );

  const setTranspositionPreset = useCallback((next: TranspositionPresetId) => {
    setTranspositionPresetState(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(TRANSP_STORAGE_KEY, next);
      } catch {
        // Ignore storage write failure
      }
    }
  }, []);

  const setTranspositionKey = useCallback(
    (key: TranspositionKey) => {
      if (key === "Bb") {
        setTranspositionPreset(transpositionPreset === "Bb_tenor" ? "Bb_tenor" : "Bb_std");
      } else {
        setTranspositionPreset(key);
      }
    },
    [setTranspositionPreset, transpositionPreset]
  );

  const setClef = useCallback((next: ScoreClef) => {
    setClefState(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(CLEF_STORAGE_KEY, next);
      } catch {
        // Ignore storage write failure
      }
    }
  }, []);

  const setActiveKeyPc = useCallback((pc: number) => {
    const safe = Number.isFinite(pc) ? Math.trunc(pc) : 0;
    const normalized = ((safe % 12) + 12) % 12;
    setActiveKeyPcState(normalized);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(ACTIVE_KEY_STORAGE, String(normalized));
      } catch {
        // Ignore storage write failure
      }
      writeStudySession({ rootKey: pcToCanonicalKey(normalized) });
    }
  }, []);

  const setDailyKeys = useCallback((keys: number[]) => {
    const cleaned = keys.map((k) => {
      const safe = Number.isFinite(k) ? Math.trunc(k) : 0;
      return ((safe % 12) + 12) % 12;
    });
    setDailyKeysState(cleaned);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(DAILY_KEYS_STORAGE, JSON.stringify(cleaned));
      } catch {
        // Ignore storage write failure
      }
    }
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        if (
          e.newValue === "piano" ||
          e.newValue === "guitar" ||
          e.newValue === "bass" ||
          e.newValue === "melodic" ||
          e.newValue === "theory"
        ) {
          setFocusState(e.newValue);
        }
      } else if (e.key === PERCUSSION_STORAGE_KEY) {
        setIsPercussionState(e.newValue === "1");
      } else if (e.key === TRANSP_STORAGE_KEY && isValidPresetId(e.newValue)) {
        setTranspositionPresetState(e.newValue);
      } else if (e.key === CLEF_STORAGE_KEY && (e.newValue === "treble" || e.newValue === "bass")) {
        setClefState(e.newValue);
      } else if (e.key === ACTIVE_KEY_STORAGE && e.newValue !== null) {
        const parsed = Number(e.newValue);
        if (Number.isInteger(parsed) && parsed >= 0 && parsed < 12) {
          setActiveKeyPcState(parsed);
        }
      }
    };
    const onBackupRestored = () => {
      setFocusState(readInitialFocus());
      setIsPercussionState(readInitialPercussion());
      setTranspositionPresetState(readInitialTransposition());
      setClefState(readInitialClef());
      setActiveKeyPcState(readInitialActiveKey());
      setDailyKeysState(readInitialDailyKeys());
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onBackupRestored);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onBackupRestored);
    };
  }, []);

  const meta = useMemo(
    () => INSTRUMENT_FOCUS_OPTIONS.find((o) => o.id === focus) ?? INSTRUMENT_FOCUS_OPTIONS[0],
    [focus]
  );

  const transpositionMeta = useMemo(
    () =>
      GLOBAL_TRANSPOSITION_OPTIONS.find((o) => o.id === transpositionPreset) ??
      GLOBAL_TRANSPOSITION_OPTIONS[0],
    [transpositionPreset]
  );

  const value = useMemo<InstrumentContextValue>(
    () => ({
      focus,
      setFocus,
      instrumentProfile,
      setInstrumentProfile,
      meta,
      transpositionPreset,
      transpositionKey: transpositionMeta.key,
      transpositionMeta,
      setTranspositionPreset,
      setTranspositionKey,
      clef,
      setClef,
      activeKeyPc,
      setActiveKeyPc,
      dailyKeys,
      setDailyKeys
    }),
    [
      focus,
      setFocus,
      instrumentProfile,
      setInstrumentProfile,
      meta,
      transpositionPreset,
      transpositionMeta,
      setTranspositionPreset,
      setTranspositionKey,
      clef,
      setClef,
      activeKeyPc,
      setActiveKeyPc,
      dailyKeys,
      setDailyKeys
    ]
  );

  return <InstrumentContext.Provider value={value}>{children}</InstrumentContext.Provider>;
}

export function useInstrument(): InstrumentContextValue {
  const ctx = useContext(InstrumentContext);
  if (!ctx) {
    throw new Error("useInstrument() debe usarse dentro de <InstrumentProvider>");
  }
  return ctx;
}

interface InstrumentFocusBarProps {
  onOpenCrossInstrument?: () => void;
  compact?: boolean;
  className?: string;
}

export function InstrumentFocusBar({
  onOpenCrossInstrument,
  compact = false,
  className = ""
}: InstrumentFocusBarProps) {
  const {
    instrumentProfile,
    setInstrumentProfile,
    meta,
    transpositionPreset,
    setTranspositionPreset,
    clef,
    setClef
  } = useInstrument();

  return (
    <div
      className={`bg-surface border border-line rounded-xl px-3.5 py-2.5 flex flex-col gap-2 ${className}`}
      role="region"
      aria-label="Selector de instrumento"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg"
          role="group"
          aria-label="Instrumento activo"
        >
          {INSTRUMENT_PROFILE_OPTIONS.map((opt) => {
            const active = instrumentProfile === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setInstrumentProfile(opt.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-surface text-accent shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {onOpenCrossInstrument && (
          <button
            type="button"
            onClick={onOpenCrossInstrument}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Ver enfoque en otros instrumentos / Teoría base</span>
          </button>
        )}
      </div>

      {(instrumentProfile === "melodic" || instrumentProfile === "bass") && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-line/70">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted">Transpositor:</span>
            <div className="flex flex-wrap items-center gap-1 p-0.5 bg-subtle rounded-md">
              {GLOBAL_TRANSPOSITION_OPTIONS.map((t) => {
                const active = transpositionPreset === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.instruments}
                    onClick={() => setTranspositionPreset(t.id)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {t.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted">Clave:</span>
            <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-md">
              {(["treble", "bass"] as ScoreClef[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setClef(c)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors whitespace-nowrap ${
                    clef === c
                      ? "bg-surface text-accent shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {c === "treble" ? "𝄞 Sol" : "𝄢 Fa"}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {!compact && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted px-0.5">
          <p className="leading-snug">{meta.summary}</p>
          <span className="font-mono text-[11px] text-ink/75 shrink-0">{meta.physicsTag}</span>
        </div>
      )}
    </div>
  );
}
