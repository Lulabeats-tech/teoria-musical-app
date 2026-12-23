import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Layers,
  Play,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import {
  SOLI_PRESETS,
  harmonizeSoliMelody,
  type SoliStyle,
} from "../lib/soliArrangerEngine";
import {
  ORCHESTRAL_RANGES,
  validateMidisForInstrument,
  type InstrumentRangeSpec,
} from "../lib/InstrumentRangeValidator";
import { playChord, playPianoNote } from "../lib/audio";
import { ScoreEngineWrapper } from "./ScoreEngineWrapper";
import type { ScoreDurationCode, ScoreTimemapEvent } from "../lib/musicXmlCodec";
import {
  GLOBAL_TRANSPOSITION_OPTIONS,
  useInstrument,
} from "../context/InstrumentContext";

type DynamicLevel = "pp" | "mp" | "mf" | "f" | "ff";
type SectionTemplateId =
  | "sax_section"
  | "big_band_brass"
  | "string_quartet"
  | "woodwind_brass_mix";

interface VoiceAssignment {
  instrumentId: string;
  dynamic: DynamicLevel;
}

const SECTION_TEMPLATES: Array<{
  id: SectionTemplateId;
  label: string;
  description: string;
  slots: VoiceAssignment[];
}> = [
  {
    id: "sax_section",
    label: "Sección de Saxos (Big Band)",
    description: "2 Altos, 2 Tenores y apoyo grave (Nestico / Ellington).",
    slots: [
      { instrumentId: "alto_sax", dynamic: "mf" },
      { instrumentId: "alto_sax", dynamic: "mf" },
      { instrumentId: "tenor_sax", dynamic: "mf" },
      { instrumentId: "tenor_sax", dynamic: "mf" },
      { instrumentId: "trombone", dynamic: "mf" },
    ],
  },
  {
    id: "big_band_brass",
    label: "Metales Big Band",
    description: "Trompetas, Corno y Trombones en bloque sólido.",
    slots: [
      { instrumentId: "trumpet", dynamic: "f" },
      { instrumentId: "trumpet", dynamic: "f" },
      { instrumentId: "french_horn", dynamic: "mf" },
      { instrumentId: "trombone", dynamic: "f" },
      { instrumentId: "trombone", dynamic: "f" },
    ],
  },
  {
    id: "string_quartet",
    label: "Sección de Cuerdas",
    description: "Violines y Violonchelos con equilibrio camerístico.",
    slots: [
      { instrumentId: "violin", dynamic: "mf" },
      { instrumentId: "violin", dynamic: "mf" },
      { instrumentId: "violin", dynamic: "mp" },
      { instrumentId: "cello", dynamic: "mf" },
      { instrumentId: "cello", dynamic: "mf" },
    ],
  },
  {
    id: "woodwind_brass_mix",
    label: "Mixta Madera / Metal",
    description: "Flauta y Clarinete junto a Trompeta fuerte (test de balance).",
    slots: [
      { instrumentId: "flute", dynamic: "mp" },
      { instrumentId: "clarinet", dynamic: "mp" },
      { instrumentId: "trumpet", dynamic: "f" },
      { instrumentId: "trombone", dynamic: "mf" },
      { instrumentId: "cello", dynamic: "mp" },
    ],
  },
];

const SOLI_STYLES: Array<{ id: SoliStyle; label: string; hint: string }> = [
  { id: "closed_4", label: "Cerrado (4 voces)", hint: "Bloque compacto dentro de la octava" },
  { id: "drop2_4", label: "Drop 2 (4 voces)", hint: "2ª voz desde arriba baja una octava" },
  { id: "drop24_4", label: "Drop 2&4 (4 voces)", hint: "Apertura amplia tipo metales/saxos" },
  { id: "double_lead_5", label: "Double Lead (5 voces)", hint: "Melodía doblada a la 8ª inferior" },
];

const DYNAMICS: DynamicLevel[] = ["pp", "mp", "mf", "f", "ff"];

function beatsToCode(beats: number): ScoreDurationCode {
  if (beats >= 3.5) return "w";
  if (beats >= 1.75) return "h";
  if (beats >= 0.85) return "q";
  return "8";
}

export function OrchestrationVoicer() {
  const { setTranspositionPreset, setClef } = useInstrument();

  const [presetId, setPresetId] = useState<string>(SOLI_PRESETS[0].id);
  const [style, setStyle] = useState<SoliStyle>("drop2_4");
  const [templateId, setTemplateId] = useState<SectionTemplateId>("sax_section");
  const [slots, setSlots] = useState<VoiceAssignment[]>(
    () => SECTION_TEMPLATES[0].slots
  );
  const [inspectedVoiceIdx, setInspectedVoiceIdx] = useState<number>(0);
  const [activeSliceIdx, setActiveSliceIdx] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const playbackTimersRef = useRef<number[]>([]);

  const preset = useMemo(
    () => SOLI_PRESETS.find((p) => p.id === presetId) ?? SOLI_PRESETS[0],
    [presetId]
  );

  const slices = useMemo(
    () => harmonizeSoliMelody(preset.notes, style),
    [preset, style]
  );

  const voiceCount = style === "double_lead_5" ? 5 : 4;

  const activeSlots = useMemo(
    () => slots.slice(0, voiceCount),
    [slots, voiceCount]
  );

  const specMap = useMemo(() => {
    const map = new Map<string, InstrumentRangeSpec>();
    ORCHESTRAL_RANGES.forEach((r) => map.set(r.id, r));
    return map;
  }, []);

  // Voices are ordered top -> bottom for arranger slots: slot 0 = top (lead), slot k = voices[len - 1 - k]
  const voiceTracks = useMemo(() => {
    return activeSlots.map((slot, slotIdx) => {
      const spec = specMap.get(slot.instrumentId) ?? ORCHESTRAL_RANGES[0];
      const midis = slices.map((s) => {
        const idx = s.voices.length - 1 - slotIdx;
        return s.voices[Math.max(0, Math.min(s.voices.length - 1, idx))];
      });
      const validation = validateMidisForInstrument(midis, spec);
      return {
        slotIdx,
        roleLabel: slotIdx === 0 ? "Voz 1 (Lead)" : `Voz ${slotIdx + 1}`,
        dynamic: slot.dynamic,
        spec,
        midis,
        validation,
      };
    });
  }, [activeSlots, slices, specMap]);

  // Orchestration diagnostics: range errors, voice crossings, dynamic masking
  const diagnostics = useMemo(() => {
    const alerts: Array<{ level: "error" | "warning"; text: string }> = [];

    voiceTracks.forEach((track) => {
      if (track.validation.outOfRangeCount > 0) {
        alerts.push({
          level: "error",
          text: `${track.roleLabel} (${track.spec.name}): ${track.validation.outOfRangeCount} nota(s) fuera de registro absoluto.`,
        });
      } else if (track.validation.extremeCount > 0) {
        alerts.push({
          level: "warning",
          text: `${track.roleLabel} (${track.spec.name}): ${track.validation.extremeCount} nota(s) en registro extremo.`,
        });
      }
    });

    // Check crossing between adjacent assigned slots (slot s should be >= slot s+1)
    let crossingCount = 0;
    for (let s = 0; s < voiceTracks.length - 1; s++) {
      const upper = voiceTracks[s].midis;
      const lower = voiceTracks[s + 1].midis;
      for (let i = 0; i < Math.min(upper.length, lower.length); i++) {
        if (upper[i] < lower[i]) crossingCount++;
      }
    }
    if (crossingCount > 0) {
      alerts.push({
        level: "warning",
        text: `Detectados ${crossingCount} cruce(s) de voces entre líneas adyacentes.`,
      });
    }

    // Dynamic masking: loud brass (f/ff) covering soft woodwinds/strings (pp/mp)
    const loudBrass = voiceTracks.filter(
      (t) => t.spec.family === "metales" && (t.dynamic === "f" || t.dynamic === "ff")
    );
    const softNonBrass = voiceTracks.filter(
      (t) =>
        (t.spec.family === "maderas" || t.spec.family === "cuerdas") &&
        (t.dynamic === "pp" || t.dynamic === "mp")
    );
    if (loudBrass.length > 0 && softNonBrass.length > 0) {
      alerts.push({
        level: "warning",
        text: `Riesgo de enmascaramiento dinámico: ${loudBrass
          .map((b) => `${b.roleLabel} (${b.dynamic})`)
          .join(", ")} puede tapar a ${softNonBrass
          .map((w) => `${w.spec.name.split(" ")[0]} (${w.dynamic})`)
          .join(", ")}.`,
      });
    }

    return alerts;
  }, [voiceTracks]);

  const stopPlayback = () => {
    playbackTimersRef.current.forEach((id) => window.clearTimeout(id));
    playbackTimersRef.current = [];
    setIsPlaying(false);
    setActiveSliceIdx(null);
  };

  useEffect(() => () => stopPlayback(), []);

  const handlePlaySoli = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    setIsPlaying(true);
    let elapsedMs = 0;
    const secPerBeat = 60 / preset.bpm;

    slices.forEach((slice, idx) => {
      const note = preset.notes[idx];
      const durSec = Math.max(0.25, note.durationBeats * secPerBeat);
      const t = window.setTimeout(() => {
        setActiveSliceIdx(idx);
        playChord(slice.voices, durSec * 0.92, 0.012);
      }, elapsedMs);
      playbackTimersRef.current.push(t);
      elapsedMs += durSec * 1000;
    });

    const endTimer = window.setTimeout(() => {
      stopPlayback();
    }, elapsedMs + 150);
    playbackTimersRef.current.push(endTimer);
  };

  const applyTemplate = (id: SectionTemplateId) => {
    setTemplateId(id);
    const tpl = SECTION_TEMPLATES.find((t) => t.id === id);
    if (tpl) setSlots(tpl.slots.map((s) => ({ ...s })));
  };

  const updateSlot = (idx: number, patch: Partial<VoiceAssignment>) => {
    setSlots((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const inspectedTrack =
    voiceTracks[Math.min(inspectedVoiceIdx, Math.max(0, voiceTracks.length - 1))];

  const handleInspectVoice = (idx: number) => {
    setInspectedVoiceIdx(idx);
    const track = voiceTracks[idx];
    if (track) {
      setTranspositionPreset(track.spec.transpositionPresetId);
      setClef(track.spec.clef === "bass" ? "bass" : "treble");
    }
  };

  const inspectedEvents = useMemo<ScoreTimemapEvent[]>(() => {
    if (!inspectedTrack) return [];
    let beatCursor = 0;
    return preset.notes.map((note, idx) => {
      const midi = inspectedTrack.midis[idx] ?? note.midi;
      const barIndex = Math.floor(beatCursor / 4);
      const ev: ScoreTimemapEvent = {
        id: `soli_${inspectedTrack.slotIdx}_${idx}`,
        barIndex,
        beatStart: beatCursor,
        durationCode: beatsToCode(note.durationBeats),
        durationBeats: note.durationBeats,
        isRest: false,
        concertMidis: [midi],
        chordSymbol:
          idx === 0 || preset.notes[idx - 1].chordSymbol !== note.chordSymbol
            ? note.chordSymbol
            : undefined,
      };
      beatCursor += note.durationBeats;
      return ev;
    });
  }, [inspectedTrack, preset.notes]);

  const inspectedTransposeSemitones = useMemo(() => {
    if (!inspectedTrack) return 0;
    return (
      GLOBAL_TRANSPOSITION_OPTIONS.find(
        (o) => o.id === inspectedTrack.spec.transpositionPresetId
      )?.semitonesUp ?? 0
    );
  }, [inspectedTrack]);

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-accent text-xs font-semibold uppercase tracking-wider">
            <Layers className="w-4 h-4" />
            Arreglista de Solis y Orquestación
          </div>
          <h3 className="font-display text-xl font-bold text-ink mt-1">
            Harmonización Mecánica a 4 / 5 Voces y Balance de Sección
          </h3>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Arma bloques cerrados, Drop 2, Drop 2&amp;4 o Double Lead con acordes disminuidos
            de paso automáticos, asigna instrumentos reales y extrae partichelas transpuestas.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePlaySoli}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
            isPlaying
              ? "bg-rose-500 text-white hover:bg-rose-600"
              : "bg-accent text-white hover:bg-accent/90"
          }`}
        >
          {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {isPlaying ? "Detener Soli" : "Escuchar Soli Completo"}
        </button>
      </div>

      {/* Controls Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-subtle/60 border border-border rounded-xl p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            1. Frase Melódica + Cifrado
          </div>
          <div className="flex flex-col gap-1.5">
            {SOLI_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  stopPlayback();
                  setPresetId(p.id);
                }}
                className={`text-left px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  presetId === p.id
                    ? "bg-surface border-accent text-accent shadow-xs"
                    : "bg-surface/60 border-border text-ink hover:border-accent/50"
                }`}
              >
                <div>{p.title}</div>
                <div className="text-[11px] font-normal text-muted mt-0.5">
                  {p.notes.length} notas · {p.bpm} BPM
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-subtle/60 border border-border rounded-xl p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            2. Técnica de Soli (Voicing)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {SOLI_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStyle(st.id)}
                className={`text-left px-2.5 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                  style === st.id
                    ? "bg-surface border-accent text-accent font-semibold shadow-xs"
                    : "bg-surface/60 border-border text-ink hover:border-accent/50"
                }`}
              >
                <div>{st.label}</div>
                <div className="text-[10px] font-normal text-muted leading-tight mt-0.5">
                  {st.hint}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-subtle/60 border border-border rounded-xl p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            3. Plantilla de Sección Orquestal
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {SECTION_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className={`text-left px-2.5 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                  templateId === tpl.id
                    ? "bg-surface border-accent text-accent font-semibold shadow-xs"
                    : "bg-surface/60 border-border text-ink hover:border-accent/50"
                }`}
              >
                <div>{tpl.label}</div>
                <div className="text-[10px] font-normal text-muted leading-tight mt-0.5">
                  {tpl.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Slice-by-Slice Harmonization Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            Partitura Vertical Generada (clic en cualquier bloque para audicionar)
          </span>
          <span className="text-[11px] text-muted">
            Lead arriba · Acordes de paso en ámbar/violeta
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
          {slices.map((slice) => {
            const isActive = activeSliceIdx === slice.index;
            const tagBadge =
              slice.harmonizationTag === "disminuido_paso"
                ? { label: "°7 paso", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" }
                : slice.harmonizationTag === "aproximacion_cromatica"
                ? { label: "Crom.", cls: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30" }
                : { label: "Acorde", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25" };

            return (
              <button
                key={slice.index}
                type="button"
                onClick={() => {
                  setActiveSliceIdx(slice.index);
                  playChord(slice.voices, 1.0, 0.015);
                }}
                className={`text-left rounded-xl p-2.5 border transition-all cursor-pointer ${
                  isActive
                    ? "bg-accent/10 border-accent ring-2 ring-accent/30"
                    : "bg-subtle/50 border-border hover:border-accent/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-ink truncate">
                    {slice.chordSymbol}
                  </span>
                  <Volume2 className="w-3 h-3 text-muted shrink-0" />
                </div>
                <span
                  className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-semibold border ${tagBadge.cls}`}
                >
                  {tagBadge.label}
                </span>
                <div className="mt-2 space-y-0.5 font-mono text-[11px]">
                  {[...slice.voiceNames].reverse().map((name, vIdx) => (
                    <div
                      key={vIdx}
                      className={
                        vIdx === 0
                          ? "font-bold text-accent"
                          : "text-muted"
                      }
                    >
                      {vIdx === 0 ? `★ ${name}` : name}
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Instrument Assignment & Balance Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-2.5">
          <div className="text-xs font-semibold text-ink">
            Asignación de Voces por Instrumento y Dinámica
          </div>
          <div className="space-y-2">
            {voiceTracks.map((track) => {
              const hasErr = track.validation.outOfRangeCount > 0;
              const hasWarn = track.validation.extremeCount > 0;
              const isInspected = inspectedVoiceIdx === track.slotIdx;

              return (
                <div
                  key={track.slotIdx}
                  className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border transition-colors ${
                    isInspected
                      ? "bg-accent/5 border-accent"
                      : "bg-subtle/40 border-border"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-[140px]">
                    <span className="text-xs font-bold text-ink">
                      {track.roleLabel}
                    </span>
                    {hasErr ? (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300">
                        Fuera de rango
                      </span>
                    ) : hasWarn ? (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        Extremo
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        Óptimo
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={track.spec.id}
                      onChange={(e) =>
                        updateSlot(track.slotIdx, { instrumentId: e.target.value })
                      }
                      aria-label={`Instrumento para ${track.roleLabel}`}
                      className="px-2.5 py-1 rounded-lg bg-surface border border-border text-xs text-ink"
                    >
                      {ORCHESTRAL_RANGES.map((inst) => (
                        <option key={inst.id} value={inst.id}>
                          {inst.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={track.dynamic}
                      onChange={(e) =>
                        updateSlot(track.slotIdx, {
                          dynamic: e.target.value as DynamicLevel,
                        })
                      }
                      aria-label={`Dinámica para ${track.roleLabel}`}
                      className="px-2 py-1 rounded-lg bg-surface border border-border text-xs font-mono text-ink"
                    >
                      {DYNAMICS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        track.midis.forEach((m, i) =>
                          playPianoNote(m, 0.35, i * 0.16, 0.18)
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg border border-border bg-surface text-[11px] font-medium text-ink hover:border-accent cursor-pointer"
                    >
                      Oír línea
                    </button>

                    <button
                      type="button"
                      onClick={() => handleInspectVoice(track.slotIdx)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        isInspected
                          ? "bg-accent text-white"
                          : "bg-surface border border-border text-accent hover:bg-accent/10"
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                      Partichela
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-subtle/40 border border-border rounded-xl p-4 space-y-3">
          <div className="text-xs font-semibold text-ink">
            Diagnóstico Acústico y de Orquestación
          </div>
          {diagnostics.length === 0 ? (
            <div className="flex items-start gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg p-3">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                Todas las voces están dentro del registro cómodo, sin cruces ni
                enmascaramiento dinámico entre familias.
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {diagnostics.map((d, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 text-xs rounded-lg p-2.5 border ${
                    d.level === "error"
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
                      : "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{d.text}</span>
                </div>
              ))}
            </div>
          )}

          {inspectedTrack && (
            <div className="text-[11px] text-muted border-t border-border pt-2.5">
              <span className="font-semibold text-ink">
                Consejo idiomático ({inspectedTrack.spec.name}):
              </span>{" "}
              {inspectedTrack.spec.tip}
            </div>
          )}
        </div>
      </div>

      {/* Individual Transposed Partitura */}
      {inspectedTrack && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-ink">
              Extracción de Partichela Transpuesta: {inspectedTrack.roleLabel} —{" "}
              {inspectedTrack.spec.name}
            </div>
            <div className="text-[11px] text-muted">
              Clave:{" "}
              {inspectedTrack.spec.clef === "bass"
                ? "Fa"
                : inspectedTrack.spec.clef === "alto"
                ? "Do en 3ª"
                : "Sol"}{" "}
              · Transposición:{" "}
              {inspectedTransposeSemitones === 0
                ? "Do (0 st)"
                : `+${inspectedTransposeSemitones} st`}
            </div>
          </div>

          <ScoreEngineWrapper
            title={`Partichela · ${inspectedTrack.spec.name}`}
            events={inspectedEvents}
            concertRootPc={0}
            transposeSemitones={inspectedTransposeSemitones}
            clef={inspectedTrack.spec.clef === "bass" ? "bass" : "treble"}
            visualStyle="editorial"
            atrilMode={true}
            activeEventId={
              activeSliceIdx !== null
                ? `soli_${inspectedTrack.slotIdx}_${activeSliceIdx}`
                : null
            }
            loopRange={null}
          />
        </div>
      )}
    </div>
  );
}
