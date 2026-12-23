import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { NOTE_NAMES_ES_SHARP } from "../../data/noteNames";
import rawRecorder from "../../data/recorderData.json";
import type { RecorderAltGroup, RecorderFingering } from "../../data/htmlArchive";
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

export function InstrumentsSessionViews({
  lab,
  rootPc,
  windTransp,
  setWindTransp,
  onStartPractice
}: InstrumentsSessionViewsProps) {
  const { data: htmlArchive, loading: archiveLoading } = useHtmlArchiveData(lab === "sesion");
  const [recorderNote, setRecorderNote] = useState<string>("Do");
  const [sessionLevel, setSessionLevel] = useState<1 | 2 | 3>(1);
  const [sessionMinutes, setSessionMinutes] = useState<number>(30);
  const [ord4Idx, setOrd4Idx] = useState<number>(0);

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
