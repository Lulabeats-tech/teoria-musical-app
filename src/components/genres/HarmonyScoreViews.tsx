import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeftRight, CheckCircle2, Play } from "lucide-react";
import { NOTE_NAMES_ES_SHARP } from "../../data/noteNames";
import {
  DROPS_COLUMNS,
  DROPS_FULL_MATRIX,
  DROPS_LH_RH_12,
  TETRAD_V_GROUPS_D4,
  TRIAD_SPACINGS_D3
} from "../../data/auditExtras";
import { playBassNote, playChord, playPianoNote, playTimedSequence, stopAllAudio } from "../../lib/audio";
import type { PracticeConfig } from "../../lib/data";
import type { InstrumentFocus } from "../../context/InstrumentContext";
import FretboardVisualizer from "../FretboardVisualizer";
import { VexFlowScore } from "../VexFlowScore";
import { CHORD_QUALITIES, VOICING_PRESETS, mod12 } from "./genreTraditionsData";

export type HarmonyScoreLabId = "espejo_partitura" | "contrapunto" | "voicings" | "cifrados";

interface HarmonyScoreViewsProps {
  lab: HarmonyScoreLabId;
  rootPc: number;
  focus: InstrumentFocus;
  onStartPractice: (config: PracticeConfig) => void;
}

export function HarmonyScoreViews({
  lab,
  rootPc,
  focus,
  onStartPractice
}: HarmonyScoreViewsProps) {
  const [mirrorPreset, setMirrorPreset] = useState<"escala" | "arpegio" | "motivo">("motivo");
  const [mirrorAxisSemi, setMirrorAxisSemi] = useState<number>(2); // D4 pivot
  const [cptProg, setCptProg] = useState<"251" | "1625">("251");
  const [selectedDropCell, setSelectedDropCell] = useState<string>("0-1");
  const [cifChord, setCifChord] = useState<string>("maj7");
  const [cifMelPc, setCifMelPc] = useState<number>(4);
  const [cifBassPc, setCifBassPc] = useState<number>(0);

  useEffect(() => {
    stopAllAudio();
    return () => {
      stopAllAudio();
    };
  }, [lab]);

  // Mirror score (native VexFlow!)
  const mirrorBaseMidis = useMemo(() => {
    const base = 60 + rootPc;
    if (mirrorPreset === "escala") return [0, 2, 4, 5, 7, 9, 11, 12].map((s) => base + s);
    if (mirrorPreset === "arpegio") return [0, 4, 7, 11, 14, 11, 7, 4].map((s) => base + s);
    return [0, 2, 4, 7, 5, 4, 2, 0].map((s) => base + s);
  }, [rootPc, mirrorPreset]);

  const mirrorInvertedMidis = useMemo(() => {
    const axis = 60 + rootPc + mirrorAxisSemi;
    return mirrorBaseMidis.map((m) => axis - (m - axis));
  }, [mirrorBaseMidis, rootPc, mirrorAxisSemi]);

  // Counterpoint voice-leading solver
  const cptLines = useMemo(() => {
    const chords =
      cptProg === "251"
        ? [
            { name: "ii7", bass: 50 + rootPc, tones: [62, 65, 69, 72].map((m) => m + rootPc) },
            { name: "V7", bass: 55 + rootPc, tones: [62, 65, 67, 71].map((m) => m + rootPc) },
            { name: "IΔ7", bass: 48 + rootPc, tones: [64, 67, 71, 74].map((m) => m + rootPc) },
            { name: "IΔ7", bass: 48 + rootPc, tones: [60, 64, 67, 71].map((m) => m + rootPc) }
          ]
        : [
            { name: "IΔ7", bass: 48 + rootPc, tones: [64, 67, 71, 74].map((m) => m + rootPc) },
            { name: "VI7", bass: 57 + rootPc, tones: [64, 67, 70, 73].map((m) => m + rootPc) },
            { name: "ii7", bass: 50 + rootPc, tones: [62, 65, 69, 72].map((m) => m + rootPc) },
            { name: "V7", bass: 55 + rootPc, tones: [62, 65, 67, 71].map((m) => m + rootPc) }
          ];
    const line: Array<{ name: string; bass: number; top: number; motion: string }> = [];
    let prevTop: number | null = null;
    let prevBass: number | null = null;
    for (const ch of chords) {
      let chosen = ch.tones[0];
      if (prevTop !== null && prevBass !== null) {
        const prevInt = mod12(prevTop - prevBass);
        const candidates = ch.tones
          .filter((t) => {
            const curInt = mod12(t - ch.bass);
            const sameDir = (t - prevTop!) * (ch.bass - prevBass!) > 0;
            if (sameDir && prevInt === curInt && (curInt === 0 || curInt === 7)) return false;
            return true;
          })
          .sort((a, b) => Math.abs(a - prevTop!) - Math.abs(b - prevTop!));
        chosen = candidates[0] ?? ch.tones[0];
      } else {
        chosen = ch.tones[2] ?? ch.tones[0];
      }
      const motion =
        prevTop === null || prevBass === null
          ? "Inicio"
          : chosen === prevTop
          ? "Oblicuo (nota común)"
          : (chosen - prevTop) * (ch.bass - prevBass) < 0
          ? "Contrario (ideal)"
          : "Directo (sin 5ª/8ª paralela)";
      line.push({ name: ch.name, bass: ch.bass, top: chosen, motion });
      prevTop = chosen;
      prevBass = ch.bass;
    }
    return line;
  }, [cptProg, rootPc]);

  // Cipher checker calculation
  const cipherAnalysis = useMemo(() => {
    const def = CHORD_QUALITIES[cifChord] ?? CHORD_QUALITIES.maj7;
    const interval = mod12(cifMelPc - rootPc);
    const bassInterval = mod12(cifBassPc - rootPc);
    const intLabels: Record<number, { name: string; role: string; ok: boolean }> = {
      0: { name: "1 (Fundamental)", role: "Nota del acorde — máxima estabilidad", ok: true },
      1: {
        name: "♭2 / ♭9",
        role: cifChord === "7" ? "Tensión característica en dominante" : "Nota a evitar (disonancia de semitono)",
        ok: cifChord === "7"
      },
      2: { name: "2 / 9", role: "Tensión disponible muy expresiva", ok: true },
      3: {
        name: "♭3 / ♯9",
        role: def.semis.includes(3)
          ? "Tercera menor (define la cualidad)"
          : cifChord === "7"
          ? "♯9 (color blues/alterado)"
          : "Choque con la 3ª mayor",
        ok: def.semis.includes(3) || cifChord === "7"
      },
      4: {
        name: "3ª mayor",
        role: def.semis.includes(4) ? "Tercera mayor (nota guía)" : "Choque con la 3ª menor",
        ok: def.semis.includes(4)
      },
      5: {
        name: "4 / 11",
        role:
          cifChord === "m7" || cifChord === "m7b5"
            ? "11ª disponible"
            : "Nota a evitar sobre Maj7/7 (suspende la 3ª)",
        ok: cifChord === "m7" || cifChord === "m7b5"
      },
      6: {
        name: "♯11 / ♭5",
        role:
          cifChord === "maj7" || cifChord === "7"
            ? "♯11 lidia (tensión luminosa)"
            : def.semis.includes(6)
            ? "5ª disminuida estructural"
            : "Choque con 5ª justa",
        ok: true
      },
      7: { name: "5ª justa", role: "Nota del acorde (estabilidad)", ok: true },
      8: {
        name: "♭6 / ♭13",
        role: cifChord === "7" ? "♭13 típica de dominante alterado" : "Tensión de color menor/armónico",
        ok: cifChord === "7" || cifChord === "min"
      },
      9: { name: "6 / 13", role: "13ª disponible (dulce y abierta)", ok: true },
      10: {
        name: "♭7",
        role: def.semis.includes(10) ? "Séptima menor (nota guía)" : "Cambia la función a dominante",
        ok: def.semis.includes(10)
      },
      11: {
        name: "7ª mayor",
        role: def.semis.includes(11) ? "Séptima mayor (nota guía)" : "Choque semitonal con ♭7/1",
        ok: def.semis.includes(11)
      }
    };
    const info = intLabels[interval];
    const invLabel =
      bassInterval === 0
        ? "Estado fundamental"
        : bassInterval === def.semis[1]
        ? "1ª inversión (3ª en el bajo)"
        : bassInterval === def.semis[2]
        ? "2ª inversión (5ª en el bajo)"
        : bassInterval === def.semis[3]
        ? "3ª inversión (7ª en el bajo)"
        : `Acorde híbrido / slash (${NOTE_NAMES_ES_SHARP[rootPc]}${cifChord === "maj" ? "" : cifChord}/${NOTE_NAMES_ES_SHARP[cifBassPc]})`;
    return {
      info,
      invLabel,
      chordNotes: def.semis.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]),
      chordMidis: [48 + cifBassPc, ...def.semis.map((s) => 60 + mod12(rootPc) + s), 72 + cifMelPc]
    };
  }, [cifChord, cifMelPc, cifBassPc, rootPc]);

  if (lab === "espejo_partitura") {
    return (
      <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5 text-accent" />
              <span>Espejo perfecto de partituras (VexFlow)</span>
            </h2>
            <p className="text-xs text-muted mt-1">
              Reflejá cualquier escala, arpegio o motivo respecto al eje elegido. Escuchá cómo cada intervalo ascendente se convierte en su opuesto descendente.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["motivo", "Motivo"],
                ["escala", "Escala mayor"],
                ["arpegio", "Arpegio Maj9"]
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMirrorPreset(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  mirrorPreset === id ? "bg-accent text-white" : "bg-subtle text-ink"
                }`}
              >
                {lbl}
              </button>
            ))}
            <select
              value={mirrorAxisSemi}
              onChange={(e) => setMirrorAxisSemi(Number(e.target.value))}
              className="px-2.5 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink"
              aria-label="Eje de reflexión"
            >
              <option value={0}>Eje: {NOTE_NAMES_ES_SHARP[rootPc]}</option>
              <option value={2}>Eje: {NOTE_NAMES_ES_SHARP[mod12(rootPc + 2)]}</option>
              <option value={4}>Eje: {NOTE_NAMES_ES_SHARP[mod12(rootPc + 4)]}</option>
              <option value={7}>Eje: {NOTE_NAMES_ES_SHARP[mod12(rootPc + 7)]}</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Melodía original</span>
              <button
                type="button"
                onClick={() =>
                  playTimedSequence(
                    mirrorBaseMidis.map((m, i) => ({ midis: [m], offset: i * 0.28, duration: 0.35 }))
                  )
                }
                className="px-3 py-1 text-xs font-semibold bg-subtle hover:bg-line text-ink rounded-md cursor-pointer"
              >
                ▶ Oír original
              </button>
            </div>
            <VexFlowScore
              events={mirrorBaseMidis.map((m) => ({
                midis: [m],
                duration: "8",
                label: NOTE_NAMES_ES_SHARP[mod12(m)]
              }))}
              clef="treble"
              height={132}
              onNoteClick={(_, m) => playPianoNote(m[0], 0.6)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-accent">Reflejo en espejo</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    playTimedSequence(
                      mirrorInvertedMidis.map((m, i) => ({ midis: [m], offset: i * 0.28, duration: 0.35 }))
                    )
                  }
                  className="px-3 py-1 text-xs font-semibold bg-accent-soft text-accent rounded-md cursor-pointer"
                >
                  ▶ Oír espejo
                </button>
                <button
                  type="button"
                  onClick={() =>
                    playTimedSequence(
                      mirrorBaseMidis.map((m, i) => ({
                        midis: [m, mirrorInvertedMidis[i]],
                        offset: i * 0.34,
                        duration: 0.42
                      }))
                    )
                  }
                  className="px-3 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer"
                >
                  ▶ Oír ambas juntas
                </button>
              </div>
            </div>
            <VexFlowScore
              events={mirrorInvertedMidis.map((m) => ({
                midis: [m],
                duration: "8",
                label: NOTE_NAMES_ES_SHARP[mod12(m)]
              }))}
              clef="treble"
              height={132}
              onNoteClick={(_, m) => playPianoNote(m[0], 0.6)}
            />
          </div>
        </div>
      </div>
    );
  }

  if (lab === "contrapunto") {
    return (
      <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Resolvedor de contrapunto a 2 voces (VexFlow)
            </h2>
            <p className="text-xs text-muted mt-1">
              Calcula una voz superior por grado conjunto evitando quintas y octavas paralelas con el bajo.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCptProg("251")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                cptProg === "251" ? "bg-accent text-white" : "bg-subtle text-ink"
              }`}
            >
              II–V–I
            </button>
            <button
              type="button"
              onClick={() => setCptProg("1625")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                cptProg === "1625" ? "bg-accent text-white" : "bg-subtle text-ink"
              }`}
            >
              I–VI–II–V
            </button>
            <button
              type="button"
              onClick={() =>
                playTimedSequence(
                  cptLines.map((l, idx) => ({
                    midis: [l.bass, l.top],
                    offset: idx * 0.85,
                    duration: 0.9
                  }))
                )
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>Oír 2 voces</span>
            </button>
          </div>
        </div>

        <VexFlowScore
          events={cptLines.map((l) => ({
            midis: [l.top],
            duration: "q",
            label: `${l.name}: ${NOTE_NAMES_ES_SHARP[mod12(l.top)]}`
          }))}
          clef="treble"
          timeSignature="4/4"
          title="Voz superior (contrapunto)"
          height={128}
          onNoteClick={(_, m) => playPianoNote(m[0], 0.7)}
        />
        <VexFlowScore
          events={cptLines.map((l) => ({
            midis: [l.bass],
            duration: "q",
            label: `${NOTE_NAMES_ES_SHARP[mod12(l.bass)]} (${l.motion.split(" ")[0]})`
          }))}
          clef="bass"
          timeSignature="4/4"
          title="Línea de bajo"
          height={128}
          onNoteClick={(_, m) => playPianoNote(m[0], 0.7)}
        />
      </div>
    );
  }

  if (lab === "voicings") {
    return (
      <div className="mt-6 space-y-8">
        {focus === "guitar" && (
          <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold text-accent">
                  GUITARRA 6 CUERDAS · SETS DE CUERDAS E INVERSIONES REALES
                </p>
                <h2 className="font-display text-xl font-semibold text-ink">
                  Drops 2, 3, 2+4, Tríadas y Sistema V (Ted Greene) en el mástil
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Elegí el juego de cuerdas (1-2-3 a 4-5-6 o saltos) y alterná las 4 inversiones sin salir de la física real del instrumento.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onStartPractice({
                    tab: "diapason",
                    viewMode: "diapason",
                    explorerMode: "acorde",
                    focusInstrument: "guitar",
                    fretInstrument: "guitar_6",
                    guitarVoicingFamily: "drop2",
                    guitarStringSet: "1-2-3-4",
                    presetId: "maj7",
                    rootPc,
                    sourceTitle: "Guitarra · Drops, Tríadas y Sistema V",
                    practiceGuide: "Recorré Drop 2/3/2+4 y tríadas por cada grupo de cuerdas y sus 4 inversiones."
                  })
                }
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Abrir en Cabina (Guitarra) →
              </button>
            </div>
            <FretboardVisualizer
              rootPitchClass={rootPc}
              scaleIntervals={[0, 4, 7, 11]}
              scaleName={`${NOTE_NAMES_ES_SHARP[rootPc]}Maj7 · Drops y Sistema V`}
              instrument="guitar_6"
              chordMode
              voicingFamily="drop2"
              stringSet="1-2-3-4"
              onPlayNote={(m, d) => playPianoNote(m, d ?? 0.6)}
            />
          </div>
        )}

        {focus === "bass" && (
          <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold text-accent">
                  BAJO 4/5 CUERDAS · REGISTRO GRAVE SIN EMBARRE
                </p>
                <h2 className="font-display text-xl font-semibold text-ink">
                  Décimas abiertas, Shell medio-agudo y Notas guía sobre el bajo
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Intervalos limpios para el bajo eléctrico (1-2-3-4) o contrabajo Simandl (1-2-4), más líneas de notas guía (3ª y 7ª).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onStartPractice({
                    tab: "diapason",
                    viewMode: "diapason",
                    explorerMode: "acorde",
                    focusInstrument: "bass",
                    fretInstrument: "bass_4",
                    bassStyle: "electric_1fpf",
                    bassHarmonyPreset: "tenths",
                    presetId: "maj7",
                    rootPc,
                    sourceTitle: "Bajo · Armonía abierta (10ªs y Shell)",
                    practiceGuide: "Tocá fundamental + 10ª en registro medio-agudo y alterná con shell 1–3–7."
                  })
                }
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Abrir en Cabina (Bajo) →
              </button>
            </div>
            <FretboardVisualizer
              rootPitchClass={rootPc}
              scaleIntervals={[0, 4, 7, 11]}
              scaleName={`${NOTE_NAMES_ES_SHARP[rootPc]}Maj7 · Décimas y Shell en Bajo`}
              instrument="bass_4"
              chordMode
              bassStyle="electric_1fpf"
              bassHarmonyPreset="tenths"
              onPlayNote={(m, d) => playBassNote(m, d ?? 0.7)}
            />
          </div>
        )}

        {focus === "piano" && (
          <div className="bg-surface border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-semibold text-accent">
                PIANO 88 TECLAS · PALETA DE MOODY, LH/RH Y VOICINGS SIN FUNDAMENTAL
              </p>
              <h2 className="font-display text-lg font-semibold text-ink">
                Harmonizar sobre el bajo y repartir Drop 2 / Drop 3 entre ambas manos
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Probá abajo cada celda de la matriz LH/RH o abrí la Cabina con colores diferenciados para mano izquierda (LH), derecha (RH) y notas guía.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 shrink-0">
              {(
                [
                  { id: "drop2", lbl: "Drop 2 LH/RH" },
                  { id: "moody", lbl: "Paleta de Moody" },
                  { id: "rootless_a", lbl: "Rootless A" }
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    onStartPractice({
                      tab: "piano",
                      explorerMode: "acorde",
                      focusInstrument: "piano",
                      pianoVoicingMode: mode.id,
                      presetId: "maj9",
                      rootPc,
                      sourceTitle: `Piano · ${mode.lbl}`,
                      practiceGuide: "Observá en el teclado el reparto entre mano izquierda, derecha y notas guía."
                    })
                  }
                  className="px-3 py-1.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                >
                  {mode.lbl} →
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {VOICING_PRESETS.map((v) => {
            const midis = v.semis.map((s) => 55 + rootPc + s);
            return (
              <div key={v.id} className="bg-surface border border-line rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">
                      {NOTE_NAMES_ES_SHARP[rootPc]} · {v.label}
                    </h3>
                    <p className="text-xs text-muted">{v.fingers}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => playChord(midis, 1.5)}
                      className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
                    >
                      ▶
                    </button>
                    <button
                      type="button"
                      onClick={() => playChord(midis, 1.0, 0.14)}
                      className="px-2.5 py-1 text-xs font-semibold bg-subtle text-ink rounded-lg cursor-pointer"
                    >
                      Arp
                    </button>
                  </div>
                </div>
                <VexFlowScore
                  events={[
                    { midis, duration: "w", label: "Acorde" },
                    ...midis.map((m) => ({
                      midis: [m],
                      duration: "8" as const,
                      label: NOTE_NAMES_ES_SHARP[mod12(m)]
                    }))
                  ]}
                  clef="treble"
                  height={132}
                  onNoteClick={(_, m) => playChord(m, 0.9)}
                />
              </div>
            );
          })}
        </div>

        {/* Matriz completa 13 Disposiciones x 4 Inversiones */}
        <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              Tabla completa de Drops e Inversiones (13 disposiciones × 4 bajos sobre DoΔ7)
            </h2>
            <p className="text-xs text-muted mt-1">
              Tocá cualquier celda para escuchar la distribución exacta entre mano izquierda (izq.) y mano derecha (der.), transpuesta o en Do de referencia.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead className="bg-subtle text-muted">
                <tr>
                  <th className="text-left p-2 font-semibold sticky left-0 bg-subtle z-10 min-w-[110px]">
                    En el bajo
                  </th>
                  {DROPS_COLUMNS.map((col) => (
                    <th key={col} className="text-left p-2 font-semibold whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {DROPS_FULL_MATRIX.map((row, rIdx) => (
                  <tr key={row.bassLabel} className="hover:bg-canvas/60">
                    <td className="p-2 font-semibold text-ink sticky left-0 bg-surface border-r border-line">
                      <div>{row.bassLabel}</div>
                      <div className="text-[10px] font-normal text-muted">{row.invLabel}</div>
                    </td>
                    {row.cells.map((cell, cIdx) => {
                      const key = `${rIdx}-${cIdx}`;
                      const active = selectedDropCell === key;
                      return (
                        <td key={key} className="p-1.5 align-top">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDropCell(key);
                              playChord(cell.midis.map((m) => m + rootPc), 1.35);
                            }}
                            className={`w-full text-left p-2 rounded-lg border cursor-pointer transition-colors min-w-[115px] ${
                              active
                                ? "bg-accent-soft border-accent text-ink"
                                : "bg-canvas border-line hover:border-accent/50 text-ink"
                            }`}
                          >
                            <div className="text-[10px] text-muted">
                              izq. <strong className="text-ink">{cell.lh}</strong>
                            </div>
                            <div className="text-[11px] font-semibold text-accent mt-0.5">
                              der. {cell.rh}
                            </div>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Drops LH/RH 12 tonalidades + Sistema V Ted Greene */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-surface border border-line rounded-xl p-5 space-y-3">
            <h3 className="font-display text-lg font-semibold text-ink">
              Drop 2 (fundamental) a dos manos en las 12 tonalidades
            </h3>
            <p className="text-xs text-muted">
              Tocá cualquier fila para escuchar el reparto exacto entre mano izquierda y mano derecha.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DROPS_LH_RH_12.map((item) => (
                <button
                  key={item.chord}
                  type="button"
                  onClick={() => playChord(item.midis, 1.35)}
                  className="p-2.5 rounded-lg bg-canvas border border-line hover:border-accent text-left cursor-pointer transition-colors"
                >
                  <p className="text-xs font-semibold text-accent">{item.chord}</p>
                  <p className="text-[11px] text-muted mt-0.5">
                    Izq: <strong className="text-ink">{item.lh}</strong>
                  </p>
                  <p className="text-[11px] text-ink/90">Der: {item.rh}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface border border-line rounded-xl p-5 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">
                8 espaciados de tríadas (D3)
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TRIAD_SPACINGS_D3.map((d) => (
                  <span
                    key={d.id}
                    className="px-2.5 py-1 text-[11px] bg-canvas border border-line rounded-md text-ink"
                  >
                    {d.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-line">
              <h3 className="font-display text-lg font-semibold text-ink">
                Sistema V de Ted Greene (14 grupos)
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TETRAD_V_GROUPS_D4.map((d) => (
                  <span
                    key={d.id}
                    className="px-2.5 py-1 text-[11px] bg-subtle border border-line rounded-md text-ink font-medium"
                  >
                    {d.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // lab === "cifrados"
  return (
    <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">
          Verificador de cifrados, tensiones y bajo
        </h2>
        <p className="text-xs text-muted mt-1">
          Probá una nota de melodía y una nota de bajo sobre cualquier acorde en {NOTE_NAMES_ES_SHARP[rootPc]}.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-muted">Calidad del acorde</span>
          <select
            value={cifChord}
            onChange={(e) => setCifChord(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
          >
            {Object.entries(CHORD_QUALITIES).map(([k, v]) => (
              <option key={k} value={k}>
                {NOTE_NAMES_ES_SHARP[rootPc]} {v.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-muted">Nota de melodía</span>
          <select
            value={cifMelPc}
            onChange={(e) => setCifMelPc(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
          >
            {NOTE_NAMES_ES_SHARP.map((n, pc) => (
              <option key={n} value={pc}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-muted">Nota en el bajo</span>
          <select
            value={cifBassPc}
            onChange={(e) => setCifBassPc(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
          >
            {NOTE_NAMES_ES_SHARP.map((n, pc) => (
              <option key={n} value={pc}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        className={`p-4 rounded-xl border ${
          cipherAnalysis.info.ok ? "bg-accent-soft border-accent/30" : "bg-canvas border-line"
        }`}
      >
        <div className="flex items-center gap-2">
          {cipherAnalysis.info.ok ? (
            <CheckCircle2 className="w-5 h-5 text-accent shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-muted shrink-0" />
          )}
          <p className="font-semibold text-ink">
            {cipherAnalysis.info.name} — {cipherAnalysis.info.role}
          </p>
        </div>
        <p className="text-xs text-muted mt-2">
          <strong>Notas del acorde:</strong> {cipherAnalysis.chordNotes.join(" · ")} &nbsp;|&nbsp;{" "}
          <strong>Bajo:</strong> {cipherAnalysis.invLabel}
        </p>
        <button
          type="button"
          onClick={() => playChord(cipherAnalysis.chordMidis, 1.6)}
          className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Escuchar combinación</span>
        </button>
      </div>

      <VexFlowScore
        events={[
          {
            midis: cipherAnalysis.chordMidis.slice(1),
            duration: "w",
            label: `${NOTE_NAMES_ES_SHARP[rootPc]}${cifChord === "maj" ? "" : cifChord}`
          },
          { midis: [72 + cifMelPc], duration: "h", label: `Mel: ${NOTE_NAMES_ES_SHARP[cifMelPc]}` }
        ]}
        clef="treble"
        height={140}
        onNoteClick={(_, m) => playChord(m, 1.2)}
      />
    </div>
  );
}
