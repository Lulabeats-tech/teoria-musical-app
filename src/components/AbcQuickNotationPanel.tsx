import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, FileCode2 } from "lucide-react";
import { playPianoNote, STOP_ALL_AUDIO_EVENT } from "../lib/audio";
import { ABC_EXAMPLES, parseAbcMini } from "../lib/abcMiniParser";
import { useInstrument } from "../context/InstrumentContext";
import { VexFlowScore, getWrittenKeyInfo } from "./VexFlowScore";

interface AbcQuickNotationPanelProps {
  rootPc: number;
  bpm: number;
}

export function AbcQuickNotationPanel({ rootPc, bpm }: AbcQuickNotationPanelProps) {
  const { transpositionMeta, clef, setClef } = useInstrument();
  const [selectedId, setSelectedId] = useState(ABC_EXAMPLES[0].id);
  const [abcText, setAbcText] = useState(ABC_EXAMPLES[0].abc);
  const [playing, setPlaying] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const timerRef = useRef<number | null>(null);

  const parsed = useMemo(() => parseAbcMini(abcText), [abcText]);

  const clefShift = clef === "bass" ? -12 : 0;
  const writtenKeyInfo = useMemo(
    () => getWrittenKeyInfo(rootPc, transpositionMeta.semitonesUp),
    [rootPc, transpositionMeta.semitonesUp]
  );

  const displayEvents = useMemo(
    () =>
      parsed.events.map((ev) => ({
        ...ev,
        midis: ev.midis.map((m) => m + transpositionMeta.semitonesUp + clefShift)
      })),
    [parsed.events, transpositionMeta.semitonesUp, clefShift]
  );

  useEffect(() => {
    if (!playing || parsed.notes.length === 0) {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setActiveIdx(-1);
      return;
    }

    let cancelled = false;
    let i = 0;

    const tick = () => {
      if (cancelled) return;
      const note = parsed.notes[i];
      setActiveIdx(i);
      const durMs = Math.max(140, Math.round((60000 / Math.max(50, bpm)) * note.beats));
      playPianoNote(note.midi, Math.max(0.25, durMs / 1000), 0, 0.25);

      timerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        i = (i + 1) % parsed.notes.length;
        tick();
      }, durMs);
    };

    tick();
    return () => {
      cancelled = true;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [playing, parsed.notes, bpm]);

  useEffect(() => {
    const onStop = () => setPlaying(false);
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
  }, []);

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-4">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
        <div>
          <h3 className="font-display text-xl font-semibold text-ink inline-flex items-center gap-2">
            <FileCode2 className="w-5 h-5 text-accent" aria-hidden="true" />
            <span>Notación Rápida por Texto (Sintaxis ABC)</span>
          </h3>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Escribe o pega un ejemplo en formato ABC compacto (`"Dm7"D F A c | "G7"B d A F |`) y obtén partitura vectorial VexFlow, transposición automática y reproducción sincronizada.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white cursor-pointer shrink-0 ${
            playing ? "bg-red-600 hover:bg-red-700" : "bg-accent hover:bg-accent/90"
          }`}
        >
          {playing ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Detener</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Reproducir ABC</span>
            </>
          )}
        </button>
      </div>

      {/* Built-in Examples */}
      <div className="flex flex-wrap gap-1.5">
        {ABC_EXAMPLES.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => {
              setPlaying(false);
              setSelectedId(ex.id);
              setAbcText(ex.abc);
            }}
            className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
              selectedId === ex.id
                ? "bg-accent text-white border-accent"
                : "bg-canvas text-ink border-line hover:border-accent/40"
            }`}
          >
            {ex.title}
          </button>
        ))}
      </div>

      {/* Compact Editable ABC Textarea */}
      <textarea
        rows={4}
        value={abcText}
        onChange={(e) => {
          setPlaying(false);
          setSelectedId("custom");
          setAbcText(e.target.value);
        }}
        aria-label="Código ABC de la partitura"
        spellCheck={false}
        className="w-full p-3 text-xs font-mono bg-canvas border border-line rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
      />

      {/* Instant Rendered VexFlow Score */}
      <VexFlowScore
        events={displayEvents}
        clef={clef}
        keySignature={transpositionMeta.semitonesUp !== 0 ? writtenKeyInfo.keySignature : parsed.keySignature}
        timeSignature={parsed.timeSignature || "4/4"}
        activeIndex={activeIdx}
        beamSize={4}
        height={172}
        showClefToggle
        onClefChange={setClef}
        title={`${parsed.title}${transpositionMeta.semitonesUp !== 0 ? ` · Escrito (${transpositionMeta.shortLabel})` : ""}`}
        subtitle="Audio en tono real (Do) · Soporta ^ sostenido, _ bemol, = becuadro, comillas para acordes y duraciones (2, 4, /2)"
        onNoteClick={(idx) => {
          const n = parsed.notes[idx];
          if (!n) return;
          setActiveIdx(idx);
          playPianoNote(n.midi, 0.75);
        }}
      />
    </div>
  );
}
