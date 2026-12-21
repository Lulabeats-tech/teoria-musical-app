import { useMemo, useState } from "react";
import { Printer, FileText } from "lucide-react";
import { triggerPrintStudySheet } from "../lib/printSheet";
import {
  parseProgressionText,
  solveProgressionVoiceLeading
} from "../lib/voiceLeadingEngine";
import { useInstrument } from "../context/InstrumentContext";
import { VexFlowScore, getWrittenKeyInfo } from "./VexFlowScore";

const CIRCLE_KEYS = ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb", "B", "E", "A", "D", "G"];

interface WorkbookPrintPanelProps {
  rootPc: number;
  bpm: number;
}

export function WorkbookPrintPanel({ rootPc, bpm }: WorkbookPrintPanelProps) {
  const { transpositionMeta, clef } = useInstrument();

  const [title, setTitle] = useState("Cuaderno Diario de Práctica Musical");
  const [progression, setProgression] = useState("Dm9 G13b9 Cmaj9 A7alt");
  const [focusKeys, setFocusKeys] = useState("C · F · Bb");
  const [notesGoal, setNotesGoal] = useState(
    "1) 5 min oído funcional con cadencia · 2) 10 min enlaces suaves en piano/guitarra · 3) 10 min células Bergonzi con swing."
  );

  const parsedChords = useMemo(() => parseProgressionText(progression), [progression]);
  const vl = useMemo(
    () => solveProgressionVoiceLeading(parsedChords, "piano_rootless", "1-2-3-4", 60),
    [parsedChords]
  );

  const writtenKeyInfo = useMemo(
    () => getWrittenKeyInfo(rootPc, transpositionMeta.semitonesUp),
    [rootPc, transpositionMeta.semitonesUp]
  );

  const clefShift = clef === "bass" ? -12 : 0;
  const previewScoreEvents = useMemo(
    () =>
      vl.steps.map((st) => ({
        midis: st.voicing.midis.map((m) => m + transpositionMeta.semitonesUp + clefShift),
        duration: "w" as const,
        label: st.chord.symbol
      })),
    [vl.steps, transpositionMeta.semitonesUp, clefShift]
  );

  const today = new Date().toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });

  return (
    <div className="space-y-5">
      {/* Screen Configuration Controls */}
      <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink inline-flex items-center gap-2">
              <FileText className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Exportador de Cuaderno de Práctica (A4 / PDF)</span>
            </h2>
            <p className="text-xs text-muted mt-1 max-w-2xl">
              Prepara una hoja limpia lista para imprimir o guardar como PDF desde el navegador, incluyendo tu rutina del día, enlaces óptimos de acordes, partitura vectorial y casillas de 12 tonalidades.
            </p>
          </div>

          <button
            type="button"
            onClick={triggerPrintStudySheet}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-accent text-white hover:bg-accent/90 cursor-pointer shrink-0"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Imprimir / Guardar PDF</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-ink block">Título del cuaderno</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-line bg-canvas text-ink"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-ink block">Progresión a estudiar</span>
            <input
              type="text"
              value={progression}
              onChange={(e) => setProgression(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-line bg-canvas text-ink font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-ink block">Tonalidades foco de hoy</span>
            <input
              type="text"
              value={focusKeys}
              onChange={(e) => setFocusKeys(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-line bg-canvas text-ink font-mono"
            />
          </label>
        </div>

        <label className="space-y-1 text-xs block">
          <span className="font-semibold text-ink block">Notas / Objetivos de sesión</span>
          <textarea
            rows={2}
            value={notesGoal}
            onChange={(e) => setNotesGoal(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-line bg-canvas text-ink"
          />
        </label>
      </div>

      {/* Live Preview on Screen + Clean Print-Only Container */}
      <div className="bg-white border border-line rounded-xl p-6 md:p-8 shadow-sm space-y-6 text-slate-900">
        <WorkbookSheetContent
          title={title}
          today={today}
          focusKeys={focusKeys}
          bpm={bpm}
          transpositionLabel={transpositionMeta.label}
          clefLabel={clef === "bass" ? "Clave de Fa" : "Clave de Sol"}
          notesGoal={notesGoal}
          steps={vl.steps}
          scoreEvents={previewScoreEvents}
          clef={clef}
          keySignature={writtenKeyInfo.keySignature}
        />
      </div>

      {/* Dedicated clean print surface activated by triggerPrintStudySheet() */}
      <section className="hidden print-study-only text-slate-900 p-4 space-y-6">
        <WorkbookSheetContent
          title={title}
          today={today}
          focusKeys={focusKeys}
          bpm={bpm}
          transpositionLabel={transpositionMeta.label}
          clefLabel={clef === "bass" ? "Clave de Fa" : "Clave de Sol"}
          notesGoal={notesGoal}
          steps={vl.steps}
          scoreEvents={previewScoreEvents}
          clef={clef}
          keySignature={writtenKeyInfo.keySignature}
        />
      </section>
    </div>
  );
}

interface SheetProps {
  title: string;
  today: string;
  focusKeys: string;
  bpm: number;
  transpositionLabel: string;
  clefLabel: string;
  notesGoal: string;
  steps: ReturnType<typeof solveProgressionVoiceLeading>["steps"];
  scoreEvents: Array<{ midis: number[]; duration: "w"; label: string }>;
  clef: "treble" | "bass";
  keySignature: string;
}

function WorkbookSheetContent({
  title,
  today,
  focusKeys,
  bpm,
  transpositionLabel,
  clefLabel,
  notesGoal,
  steps,
  scoreEvents,
  clef,
  keySignature
}: SheetProps) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-2 pb-4 border-b-2 border-slate-900">
        <div>
          <h3 className="font-display text-2xl font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Fecha: {today} · Partitura: {transpositionLabel} · {clefLabel}
          </p>
        </div>
        <div className="text-right font-mono text-xs text-slate-700">
          <p className="font-bold">Foco: {focusKeys}</p>
          <p>Objetivo: {bpm} BPM</p>
        </div>
      </div>

      <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
        <p className="font-bold text-slate-800 mb-1">Rutina del día:</p>
        <p className="text-slate-700">{notesGoal}</p>
      </div>

      {scoreEvents.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Partitura de enlaces óptimos (Voice Leading)
          </h4>
          <VexFlowScore
            events={scoreEvents}
            clef={clef}
            keySignature={keySignature}
            timeSignature="4/4"
            height={148}
          />
        </div>
      )}

      <div className="space-y-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Voicings recomendados (Rootless A/B)
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {steps.map((st, idx) => (
            <div key={idx} className="border border-slate-300 rounded-lg p-2.5 text-xs">
              <p className="font-mono font-bold text-slate-900">{st.chord.symbol}</p>
              <p className="font-mono text-[11px] text-slate-700 mt-0.5">
                {st.noteNames.join(" · ")}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">{st.voicing.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Registro de estudio en las 12 tonalidades (marcar a lápiz)
        </h4>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {CIRCLE_KEYS.map((k) => (
            <div
              key={k}
              className="border border-slate-400 rounded p-2 text-center font-mono text-xs font-bold text-slate-800"
            >
              <p>{k}</p>
              <div className="mt-1.5 h-3.5 w-3.5 mx-auto border border-slate-400 rounded-xs" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
