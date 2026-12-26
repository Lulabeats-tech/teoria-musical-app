import { useEffect, useMemo, useState } from "react";
import { BookOpen, Sparkles, Wrench } from "lucide-react";
import { NOTE_NAMES_ES_SHARP } from "../../data/noteNames";
import rawRecorder from "../../data/recorderData.json";
import type { RecorderAltGroup, RecorderFingering } from "../../data/htmlArchive";
import { useInstrument } from "../../context/InstrumentContext";
import { useHtmlArchiveData } from "../../lib/lazyDataLoader";
import { ViewLoadingFallback } from "../ViewLoadingFallback";
import { playPianoNote, playTimedSequence, stopAllAudio } from "../../lib/audio";
import type { PracticeConfig } from "../../lib/data";
import { TRANSPOSITION_OPTIONS, type MelodicTransposition } from "../MelodicCellPlayer";

const RECORDER_DATA = rawRecorder as unknown as {
  fg: Record<string, RecorderFingering[]>;
  alt: RecorderAltGroup[];
};
import { VexFlowScore } from "../VexFlowScore";
import {
  INSTRUMENT_COMPARE,
  NOTE_LATIN_KEYS,
  RECORDER_HOLES,
  mod12
} from "./genreTraditionsData";

export type InstrumentsSessionLabId = "flauta" | "sesion";

interface InstrumentsSessionViewsProps {
  lab: InstrumentsSessionLabId;
  rootPc: number;
  windTransp: MelodicTransposition;
  setWindTransp: (t: MelodicTransposition) => void;
  onStartPractice: (config: PracticeConfig) => void;
}

function RecorderSvg({ fingering }: { fingering: string }) {
  const closed = new Set(
    fingering
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
  return (
    <svg viewBox="0 0 60 175" className="w-12 h-36 mx-auto" aria-label={`Digitación ${fingering}`}>
      <rect x="20" y="6" width="20" height="162" rx="8" fill="#f3ede4" stroke="#8c7b6b" strokeWidth="1.5" />
      <text x="10" y="24" fontSize="9" fill="#6b5d51" fontWeight="600">p</text>
      {RECORDER_HOLES.map((h, i) => {
        const y = i === 0 ? 20 : 32 + i * 18;
        const x = i === 0 ? 18 : 30;
        const isClosed = closed.has(h);
        return (
          <circle
            key={h}
            cx={x}
            cy={y}
            r={i === 0 ? 5 : 5.5}
            fill={isClosed ? "#1F2421" : "#ffffff"}
            stroke="#5e4f42"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}

interface InstrumentTechnicalSheet {
  id: "flauta_dulce" | "trompeta" | "bajo" | "guitarra";
  name: string;
  matchesFocus: string[];
  sources: string;
  tuningAndRange: string;
  coreTechnique: string[];
  maintenance: string;
  practiceConfig: (rootPc: number, windTransp: MelodicTransposition) => PracticeConfig;
  practiceLabel: string;
}

const INSTRUMENT_TECH_SHEETS: InstrumentTechnicalSheet[] = [
  {
    id: "flauta_dulce",
    name: "Flauta Dulce (Contralto / Soprano)",
    matchesFocus: ["melodic", "theory"],
    sources: "Mario Videla — Método completo para flauta dulce contralto (Tomo 1) · M. Pagliaro (Caps. 4–7)",
    tuningAndRange: "F4–G6 (Contralto en Fa) · C5–D7 (Soprano en Do) · Digitación barroca inglesa",
    coreTechnique: [
      "Articulación barroca con sílabas suaves ('tu – du – ru') manteniendo flujo de aire constante.",
      "Control del pulgar izquierdo entornado (half-holing) para el salto limpio a la 2ª octava.",
      "Afinación compensada mediante presión de aire y digitaciones alternativas (horquilla).",
    ],
    maintenance:
      "Secar el canal de viento tras cada sesión, evitar cambios bruscos de temperatura y aceitar la madera (peral/boj/arce) periódicamente.",
    practiceLabel: "Practicar digitación y arpegios →",
    practiceConfig: (rootPc) => ({
      tab: "celulas",
      focusInstrument: "melodic",
      cellId: "mel_arp_maj7",
      melodicApproach: "arpeggios",
      melodicTransposition: "C",
      rootPc,
      sourceTitle: "Flauta Dulce · Mario Videla (Digitación y Articulación)",
      practiceGuide: "Ejecutá los arpegios en legato y articulación 'tu-du' cuidando la afinación del registro agudo.",
    }),
  },
  {
    id: "trompeta",
    name: "Trompeta y Metales (Bb / C)",
    matchesFocus: ["melodic"],
    sources: "J. B. Arban — Complete Conservatory Method for Trumpet · M. Pagliaro (Cap. 11: Pistones y afinación)",
    tuningAndRange: "F#3–C6 escrito (E3–Bb5 sonido real en Sib) · 3 pistones Perinet (-2, -1, -3 st)",
    coreTechnique: [
      "Notas largas y flexibilidad labial sobre la serie armónica (sin pistones y por combinaciones).",
      "Picado simple ('tu'), doble ('tu-ku') y triple ('tu-tu-ku') según el método de Arban.",
      "Compensación con bomba de 1ª y 3ª válvula en combinaciones 1–3 (Re/Do#) y 1–2–3 (Do# grave).",
    ],
    maintenance:
      "Aceitar pistones con lubricante sintético ligero, engrasar bombas de afinación y enjuagar la boquilla semanalmente (Pagliaro cap. 11).",
    practiceLabel: "Abrir estudios en Sib (Arban) →",
    practiceConfig: (rootPc) => ({
      tab: "celulas",
      focusInstrument: "melodic",
      cellId: "mel_arp_maj7",
      melodicApproach: "arpeggios",
      melodicTransposition: "Bb",
      rootPc,
      sourceTitle: "Trompeta en Sib · J. B. Arban (Flexibilidad y Picado)",
      practiceGuide: "Practicá intervalos quebrados y arpegios con emisión estable y compensación de 3ª bomba.",
    }),
  },
  {
    id: "bajo",
    name: "Bajo Eléctrico (4 / 5 cuerdas)",
    matchesFocus: ["bass"],
    sources: "Ed Friedland (Hal Leonard Bass Method / Slap) · Jaco Pastorius (Modern Electric Bass) · Gary Willis (101 Bass Tips) · EMPA (Formación Básica III / Tapping)",
    tuningAndRange: "E1–G3 (4 cdas: E-A-D-G) · B0–G3 (5 cdas: B-E-A-D-G) · Escrito 8ª arriba en Clave de Fa",
    coreTechnique: [
      "Mano izquierda con 1 dedo por traste (posición media/aguda) o técnica Simandl 1-2-4 en trastes graves (Friedland / Willis).",
      "Muteo activo de cuerdas graves con pulgar flotante (Gary Willis) y ataque parejo con índice/medio (Pastorius).",
      "Tapping a dos manos y armónicos naturales/artificiales (EMPA Formación Básica III · Pastorius).",
    ],
    maintenance:
      "Revisar curvatura del alma (truss rod), altura de selletas (acción), octavación en el traste 12 y limpieza de cuerdas tras cada ensayo.",
    practiceLabel: "Abrir Diapasón de Bajo →",
    practiceConfig: (rootPc) => ({
      tab: "diapason",
      focusInstrument: "bass",
      fretInstrument: "bass_4",
      fretSystem: "bass_low_pos",
      explorerMode: "escala",
      presetId: "dorian",
      rootPc,
      sourceTitle: "Bajo Eléctrico · Friedland, Pastorius, Willis y EMPA",
      practiceGuide: "Recorré las posiciones del diapasón con 1 dedo por traste, muteo limpio y conducción hacia 3ª y 7ª.",
    }),
  },
  {
    id: "guitarra",
    name: "Guitarra (6 / 7 cuerdas · Eléctrica y Clásica)",
    matchesFocus: ["guitar"],
    sources: "William Leavitt — A Modern Method for Guitar (Vol. 1) · Matteo Carcassi — Méthode complète Op. 59 · Mick Goodrick",
    tuningAndRange: "E2–E5 sonido real (E3–E6 escrito en Clave de Sol) · 6 cdas (E-A-D-G-B-E) / 7 cdas (+B1)",
    coreTechnique: [
      "Lectura y digitación en posiciones fijas del mástil sin desplazar la mano (William Leavitt Vol. 1).",
      "Independencia de arpegios de mano derecha p-i-m-a y escalas apoyadas/tiradas (Matteo Carcassi Op. 59).",
      "Visualización horizontal por cuerda única y familias Drop 2 / Drop 3 en los 4 sets de cuerdas.",
    ],
    maintenance:
      "Controlar humedad (45–55% en tapa maciza), hidratar diapasón de palisandro/ébano y verificar octavación y altura de puente.",
    practiceLabel: "Abrir Diapasón de Guitarra →",
    practiceConfig: (rootPc) => ({
      tab: "diapason",
      focusInstrument: "guitar",
      fretInstrument: "guitar_6",
      fretSystem: "pos_1",
      explorerMode: "escala",
      presetId: "ionian",
      rootPc,
      sourceTitle: "Guitarra · William Leavitt & Matteo Carcassi",
      practiceGuide: "Estudiá la escala en posición fija (Leavitt) combinando púa alternada o arpegio p-i-m-a (Carcassi).",
    }),
  },
];

export function InstrumentsSessionViews({
  lab,
  rootPc,
  windTransp,
  setWindTransp,
  onStartPractice
}: InstrumentsSessionViewsProps) {
  const { focus } = useInstrument();
  const { data: htmlArchive, loading: archiveLoading } = useHtmlArchiveData(lab === "sesion");
  const [recorderNote, setRecorderNote] = useState<string>("Do");
  const [sessionLevel, setSessionLevel] = useState<1 | 2 | 3>(1);
  const [sessionMinutes, setSessionMinutes] = useState<number>(30);
  const [ord4Idx, setOrd4Idx] = useState<number>(0);

  const orderedTechSheets = useMemo(() => {
    return [...INSTRUMENT_TECH_SHEETS].sort((a, b) => {
      const aMatch = a.matchesFocus.includes(focus) ? 0 : 1;
      const bMatch = b.matchesFocus.includes(focus) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [focus]);

  useEffect(() => {
    stopAllAudio();
    return () => {
      stopAllAudio();
    };
  }, [lab]);

  const activeSessionPlan = useMemo(() => {
    if (!htmlArchive) return null;
    const keys = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];
    const scaleBank =
      sessionLevel === 1
        ? htmlArchive.scaleTypes.slice(0, 6)
        : sessionLevel === 2
        ? htmlArchive.scaleTypes.slice(6, 18)
        : htmlArchive.scaleTypes.slice(18);
    const progBank =
      sessionLevel === 1
        ? htmlArchive.progressions.slice(0, 12)
        : sessionLevel === 2
        ? htmlArchive.progressions.slice(12, 30)
        : htmlArchive.progressions.slice(30);
    const s = scaleBank[rootPc % scaleBank.length] ?? htmlArchive.scaleTypes[0];
    const p = progBank[(rootPc + sessionLevel) % progBank.length] ?? htmlArchive.progressions[0];
    const perm = htmlArchive.ord4[ord4Idx] ?? [0, 1, 2, 3];
    const permSemis = perm.map((stepIdx) => [0, 2, 4, 7][stepIdx] ?? 0);
    return {
      keyName: NOTE_NAMES_ES_SHARP[keys[rootPc % 12]],
      scale: s,
      prog: p,
      permText: perm.map((x) => x + 1).join(" – "),
      permMidis: permSemis.map((semi) => 60 + rootPc + semi),
      split: [
        { label: "Calentamiento y sonido", min: Math.round(sessionMinutes * 0.2) },
        { label: `Escala: ${s.label}`, min: Math.round(sessionMinutes * 0.3) },
        { label: `Progresión: ${p.label}`, min: Math.round(sessionMinutes * 0.35) },
        { label: "Oído e improvisación libre", min: Math.max(2, sessionMinutes - Math.round(sessionMinutes * 0.85)) }
      ]
    };
  }, [htmlArchive, sessionLevel, sessionMinutes, rootPc, ord4Idx]);

  if (lab === "flauta") {
    const transpMeta =
      TRANSPOSITION_OPTIONS.find((o) => o.id === windTransp) ?? TRANSPOSITION_OPTIONS[0];
    const recorderPositions = RECORDER_DATA.fg[recorderNote] ?? RECORDER_DATA.fg.Do ?? [];
    return (
      <div className="mt-6 space-y-6">
        <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">
                Digitaciones de Flauta Dulce y Transposición ({transpMeta.label})
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Referencia acústica: {transpMeta.instruments}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg" role="group" aria-label="Transposición">
                {TRANSPOSITION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWindTransp(opt.id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                      windTransp === opt.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    {opt.id === "C" ? "Do" : opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  onStartPractice({
                    tab: "celulas",
                    focusInstrument: "melodic",
                    cellId: "mel_arp_maj7",
                    melodicApproach: "arpeggios",
                    melodicTransposition: windTransp,
                    rootPc,
                    sourceTitle: `Melódicos · Transposición ${transpMeta.label}`,
                    practiceGuide: "Practicá arpegios desplegados y conducción de notas guía 3ª→7ª en partitura transpuesta."
                  })
                }
                className="px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Abrir Partiturador ({windTransp === "C" ? "Do" : windTransp}) →
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {NOTE_LATIN_KEYS.map((k, idx) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setRecorderNote(k);
                  playPianoNote(72 + idx - transpMeta.semitonesUp, 0.55);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  recorderNote === k ? "bg-accent text-white" : "bg-subtle text-ink hover:bg-line"
                }`}
              >
                {NOTE_NAMES_ES_SHARP[idx]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {recorderPositions.map((pos, i) => (
              <div key={i} className="bg-canvas border border-line rounded-xl p-3 text-center space-y-1">
                <p className="text-xs font-semibold text-ink">
                  {recorderNote}
                  {pos.oct}
                </p>
                <RecorderSvg fingering={pos.t} />
                <p className="text-[11px] font-mono text-muted">{pos.t}</p>
                {pos.n && <p className="text-[10px] text-accent">{pos.n}</p>}
              </div>
            ))}
          </div>
        </div>

        {/* Fichas técnicas instrumentales conectadas a la bibliografía */}
        <section className="space-y-3" aria-label="Fichas técnicas por instrumento">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-semibold text-ink flex items-center gap-2">
                <Wrench className="w-4 h-4 text-accent" />
                <span>Fichas Técnicas y Bibliografía por Instrumento</span>
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Flauta Dulce (Videla), Trompeta (Arban), Bajo (Friedland, Pastorius, Willis, EMPA) y Guitarra (Leavitt, Carcassi) — priorizando tu instrumento activo.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orderedTechSheets.map((sheet) => {
              const isActiveFocus = sheet.matchesFocus.includes(focus);
              return (
                <div
                  key={sheet.id}
                  className={`bg-surface rounded-xl p-5 space-y-3 border ${
                    isActiveFocus ? "border-accent/60 shadow-xs" : "border-line"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-display text-lg font-semibold text-ink">{sheet.name}</h4>
                        {isActiveFocus && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-accent-soft text-accent border border-accent/30">
                            Instrumento activo
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-muted mt-0.5">{sheet.tuningAndRange}</p>
                    </div>
                  </div>

                  <p className="text-xs text-ink/90 flex items-start gap-1.5 bg-canvas border border-line rounded-lg px-3 py-2">
                    <BookOpen className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                    <span>{sheet.sources}</span>
                  </p>

                  <ul className="space-y-1 text-xs text-ink/90 list-disc pl-4">
                    {sheet.coreTechnique.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>

                  <p className="text-[11px] text-muted leading-relaxed">
                    <strong className="text-ink">Luthería y cuidado:</strong> {sheet.maintenance}
                  </p>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onStartPractice(sheet.practiceConfig(rootPc, windTransp))}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                    >
                      {sheet.practiceLabel}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INSTRUMENT_COMPARE.map((ins) => (
            <div key={ins.name} className="bg-surface border border-line rounded-xl p-5 space-y-2">
              <h3 className="font-display text-lg font-semibold text-ink">{ins.name}</h3>
              <p className="text-xs text-muted">
                <strong>Registro:</strong> {ins.range}
              </p>
              <p className="text-xs text-ink/90 leading-relaxed">{ins.role}</p>
              <p className="text-xs text-accent font-medium">{ins.tip}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // lab === "sesion"
  if (archiveLoading || !htmlArchive || !activeSessionPlan) {
    return (
      <div className="mt-6">
        <ViewLoadingFallback label="Cargando generador de sesiones y permutaciones ORD4..." compact />
      </div>
    );
  }

  return (
    <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-5">
      <h2 className="font-display text-2xl font-semibold text-ink flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-accent" />
        <span>Generador de sesión + 24 permutaciones de Bergonzi (ORD4)</span>
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="text-xs font-semibold text-muted block mb-1">Nivel</span>
          <div className="flex gap-1.5">
            {([1, 2, 3] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setSessionLevel(lv)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  sessionLevel === lv ? "bg-accent text-white" : "bg-subtle text-ink"
                }`}
              >
                Nivel {lv}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="text-xs font-semibold text-muted block mb-1">
            Duración: {sessionMinutes} min
          </span>
          <input
            type="range"
            min={15}
            max={90}
            step={5}
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
            className="w-full accent-accent"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-muted block mb-1">
            Permutación Bergonzi ({ord4Idx + 1}/24)
          </span>
          <select
            value={ord4Idx}
            onChange={(e) => setOrd4Idx(Number(e.target.value))}
            className="w-full px-3 py-1.5 text-sm bg-canvas border border-line rounded-lg text-ink font-mono"
          >
            {htmlArchive.ord4.map((p, i) => (
              <option key={i} value={i}>
                #{i + 1}: {p.map((x) => x + 1).join(" – ")}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="bg-canvas border border-line rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-ink">
            Tonalidad sugerida: <span className="text-accent">{activeSessionPlan.keyName}</span> · Permutación{" "}
            <span className="font-mono text-accent">{activeSessionPlan.permText}</span>
          </p>
          <button
            type="button"
            onClick={() =>
              playTimedSequence(
                activeSessionPlan.permMidis.map((m, i) => ({
                  midis: [m],
                  offset: i * 0.28,
                  duration: 0.35
                }))
              )
            }
            className="px-3 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer"
          >
            ▶ Oír célula
          </button>
        </div>
        <VexFlowScore
          events={activeSessionPlan.permMidis.map((m) => ({
            midis: [m],
            duration: "8",
            label: NOTE_NAMES_ES_SHARP[mod12(m)]
          }))}
          clef="treble"
          beamSize={4}
          height={128}
          onNoteClick={(_, m) => playPianoNote(m[0], 0.55)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {activeSessionPlan.split.map((blk, i) => (
            <div key={i} className="bg-surface border border-line rounded-lg p-3">
              <p className="text-[11px] font-mono text-accent">{blk.min} min</p>
              <p className="text-xs font-semibold text-ink mt-0.5">{blk.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
