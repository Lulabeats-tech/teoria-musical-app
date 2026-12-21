import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  FileText,
  Maximize2,
  Play,
  Printer,
  Square,
  Trash2,
  Undo2,
  Upload,
  Usb
} from "lucide-react";
import { NOTE_NAMES, playPianoNote } from "../lib/audio";
import { useInstrument } from "../context/InstrumentContext";
import { triggerPrintStudySheet } from "../lib/printSheet";
import {
  DEMO_SCORE_PRESETS,
  type ScoreDurationCode,
  type ScoreTimemapEvent,
  downloadMusicXmlFile,
  durationCodeToBeats,
  exportTimemapToMusicXml,
  parseMusicXmlToTimemap
} from "../lib/musicXmlCodec";
import { type LoopRange, useScorePlayback } from "../hooks/useScorePlayback";
import { ScoreEngineWrapper, type ScoreVisualStyle } from "./ScoreEngineWrapper";
import { Piano88 } from "./Piano88";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../lib/storage";

const STYLE_STORAGE_KEY = STORAGE_KEYS.SCORE_STYLE;

const DURATION_OPTIONS: Array<{ code: ScoreDurationCode; label: string; beats: number }> = [
  { code: "w", label: "Redonda (4)", beats: 4 },
  { code: "h", label: "Blanca (2)", beats: 2 },
  { code: "q", label: "Negra (1)", beats: 1 },
  { code: "8", label: "Corchea (½)", beats: 0.5 }
];

const QUICK_KEYS = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76]; // C4 .. E5

export function ScoreMiniEditor() {
  const { transpositionMeta, clef, setClef } = useInstrument();

  const [title, setTitle] = useState(DEMO_SCORE_PRESETS[0].title);
  const [bpm, setBpm] = useState(DEMO_SCORE_PRESETS[0].bpm);
  const [concertRootPc, setConcertRootPc] = useState(0);
  const [events, setEvents] = useState<ScoreTimemapEvent[]>(() =>
    DEMO_SCORE_PRESETS[0].events.map((e) => ({ ...e, concertMidis: [...e.concertMidis] }))
  );
  const [visualStyle, setVisualStyle] = useState<ScoreVisualStyle>(() => {
    try {
      const saved = localStorage.getItem(STYLE_STORAGE_KEY);
      if (saved === "editorial" || saved === "realbook") return saved;
    } catch {
      // ignore
    }
    return "realbook";
  });
  const [atrilMode, setAtrilMode] = useState(true);
  const [loopRange, setLoopRange] = useState<LoopRange | null>(null);
  const [activeMidis, setActiveMidis] = useState<number[]>([]);

  // Mini-editor controls
  const [selectedDur, setSelectedDur] = useState<ScoreDurationCode>("q");
  const [nextChordLabel, setNextChordLabel] = useState<string>("");
  const [midiActive, setMidiActive] = useState(false);
  const [midiError, setMidiError] = useState<string | null>(null);
  const midiAccessRef = useRef<MIDIAccess | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STYLE_STORAGE_KEY, visualStyle);
    } catch {
      // ignore
    }
  }, [visualStyle]);

  useEffect(() => {
    const onRestore = () => {
      try {
        const saved = localStorage.getItem(STYLE_STORAGE_KEY);
        if (saved === "editorial" || saved === "realbook") setVisualStyle(saved);
      } catch {
        // ignore
      }
    };
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, []);

  const playback = useScorePlayback({
    events,
    bpm,
    loopRange,
    onActiveEventChange: (ev) => {
      setActiveMidis(ev ? ev.concertMidis : []);
    }
  });

  // Append a note or rest at the next available beat slot (packing cleanly into 4/4 bars)
  const appendEvent = useCallback(
    (midis: number[], isRest = false) => {
      const beats = durationCodeToBeats(selectedDur);
      setEvents((prev) => {
        const last = prev[prev.length - 1];
        const nextGlobalBeat = last ? last.beatStart + last.durationBeats : 0;
        const barIndex = Math.floor(nextGlobalBeat / 4);
        const ev: ScoreTimemapEvent = {
          id: `ed_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          barIndex,
          beatStart: nextGlobalBeat,
          durationCode: selectedDur,
          durationBeats: beats,
          isRest,
          concertMidis: isRest ? [] : [...midis].sort((a, b) => a - b),
          chordSymbol: nextChordLabel.trim() || undefined
        };
        return [...prev, ev];
      });
      if (nextChordLabel.trim()) setNextChordLabel("");
      if (!isRest && midis.length > 0) {
        playPianoNote(midis[0], 0.55);
      }
    },
    [selectedDur, nextChordLabel]
  );

  // Keep latest callback ref for Web MIDI listener
  const appendRef = useRef(appendEvent);
  useEffect(() => {
    appendRef.current = appendEvent;
  }, [appendEvent]);

  const toggleMidiInput = async () => {
    setMidiError(null);
    if (midiActive) {
      if (midiAccessRef.current) {
        midiAccessRef.current.inputs.forEach((inp) => {
          inp.onmidimessage = null;
        });
      }
      setMidiActive(false);
      return;
    }

    if (!navigator.requestMIDIAccess) {
      setMidiError("Web MIDI no está disponible en este navegador. Usa los botones de nota o el piano.");
      return;
    }
    try {
      const access = await navigator.requestMIDIAccess();
      midiAccessRef.current = access;
      access.inputs.forEach((inp) => {
        inp.onmidimessage = (msg) => {
          if (!msg.data || msg.data.length < 3) return;
          const status = msg.data[0] & 0xf0;
          const midi = msg.data[1];
          const velocity = msg.data[2];
          if (status === 0x90 && velocity > 0) {
            appendRef.current([midi], false);
          }
        };
      });
      setMidiActive(true);
    } catch {
      setMidiError("No se pudo conectar el controlador MIDI.");
    }
  };

  useEffect(() => {
    return () => {
      if (midiAccessRef.current) {
        midiAccessRef.current.inputs.forEach((inp) => {
          inp.onmidimessage = null;
        });
      }
    };
  }, []);

  const handleImportXml = async (file: File | null) => {
    if (!file) return;
    playback.stop();
    const text = await file.text();
    const parsed = parseMusicXmlToTimemap(text);
    setTitle(parsed.title);
    setBpm(parsed.bpm);
    setClef(parsed.clef);
    setLoopRange(null);
    if (parsed.events.length > 0) {
      setEvents(parsed.events);
    }
  };

  const handleExportXml = () => {
    const xml = exportTimemapToMusicXml(events, {
      title,
      keyFifths: 0,
      clef,
      bpm
    });
    downloadMusicXmlFile(xml, title.toLowerCase().replace(/[^a-z0-9]+/gi, "_"));
  };

  const handleMeasureClick = (barIndex: number, shiftKey: boolean) => {
    if (!shiftKey) {
      setLoopRange({ startBar: barIndex, endBar: barIndex });
      return;
    }
    setLoopRange((prev) => {
      if (!prev) return { startBar: barIndex, endBar: barIndex };
      return {
        startBar: Math.min(prev.startBar, barIndex),
        endBar: Math.max(prev.endBar, barIndex)
      };
    });
  };

  const totalBars = useMemo(
    () => (events.length > 0 ? Math.max(...events.map((e) => e.barIndex)) + 1 : 1),
    [events]
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink inline-flex items-center gap-2">
              <FileText className="h-5 w-5 text-accent" />
              Motor Editorial de Partituras (VexFlow 5 · MusicXML · Modo Atril)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Renderizado responsivo con transposición transparente ({transpositionMeta.shortLabel}), importación/exportación MusicXML, editor MIDI y PDF vectorial.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={playback.toggle}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
                playback.isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
              }`}
            >
              {playback.isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {playback.isPlaying ? "Detener" : "Reproducir cursor"}
            </button>

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-ink hover:bg-canvas cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              Importar MusicXML
              <input
                type="file"
                accept=".musicxml,.xml"
                className="hidden"
                onChange={(e) => void handleImportXml(e.target.files?.[0] ?? null)}
              />
            </label>

            <button
              type="button"
              onClick={handleExportXml}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-ink hover:bg-canvas cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar .musicxml
            </button>

            <button
              type="button"
              onClick={triggerPrintStudySheet}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-ink hover:bg-canvas cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              PDF Vectorial
            </button>
          </div>
        </div>

        {/* Presets + Engraving Style + Atril Mode + BPM */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {DEMO_SCORE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  playback.stop();
                  setTitle(p.title);
                  setBpm(p.bpm);
                  setLoopRange(null);
                  setEvents(p.events.map((e) => ({ ...e, concertMidis: [...e.concertMidis] })));
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-medium cursor-pointer transition ${
                  title === p.title ? "border-accent bg-accent text-white" : "border-line bg-canvas text-ink hover:bg-subtle"
                }`}
              >
                {p.title.split(" (")[0]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
              <button
                type="button"
                onClick={() => setVisualStyle("editorial")}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  visualStyle === "editorial" ? "bg-accent text-white" : "text-muted hover:text-ink"
                }`}
              >
                Bravura Editorial
              </button>
              <button
                type="button"
                onClick={() => setVisualStyle("realbook")}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  visualStyle === "realbook" ? "bg-amber-600 text-white" : "text-muted hover:text-ink"
                }`}
              >
                Real Book
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAtrilMode((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 cursor-pointer ${
                atrilMode ? "border-accent bg-accent-soft text-accent font-semibold" : "border-line bg-canvas text-muted"
              }`}
            >
              <Maximize2 className="h-3 w-3" />
              Modo Atril
            </button>

            <select
              value={clef}
              onChange={(e) => setClef(e.target.value as "treble" | "bass")}
              className="rounded-lg border border-line bg-canvas px-2 py-1.5 text-xs text-ink"
            >
              <option value="treble">Clave de Sol</option>
              <option value="bass">Clave de Fa</option>
            </select>

            <select
              value={concertRootPc}
              onChange={(e) => setConcertRootPc(Number(e.target.value))}
              className="rounded-lg border border-line bg-canvas px-2 py-1.5 font-mono text-xs text-ink"
              title="Armadura base (tono real)"
            >
              {NOTE_NAMES.map((n, i) => (
                <option key={n} value={i}>Tono {n}</option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 text-muted">
              <span className="font-mono text-ink w-[52px]">{bpm} BPM</span>
              <input
                type="range"
                min={50}
                max={180}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-20 accent-indigo-500 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Loop info bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <span>
            Pulsa un compás para hacer bucle sobre él · <strong>Shift + click</strong> en otro compás para extender el rango ({totalBars} compases).
          </span>
          {loopRange && (
            <button
              type="button"
              onClick={() => setLoopRange(null)}
              className="rounded-md bg-accent-soft px-2 py-0.5 font-semibold text-accent cursor-pointer"
            >
              Bucle: c. {loopRange.startBar + 1}–{loopRange.endBar + 1} (Quitar ×)
            </button>
          )}
        </div>

        {/* Main Responsive VexFlow Engraving */}
        <ScoreEngineWrapper
          title={title}
          events={events}
          concertRootPc={concertRootPc}
          transposeSemitones={transpositionMeta.semitonesUp}
          clef={clef}
          visualStyle={visualStyle}
          atrilMode={atrilMode}
          activeEventId={playback.activeEventId}
          loopRange={loopRange}
          onMeasureClick={handleMeasureClick}
        />

        {/* Mini-Editor Toolbar */}
        <div className="rounded-xl border border-line bg-canvas p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">
              Mini-Editor Rápido (Click / Web MIDI)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void toggleMidiInput()}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  midiActive
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-line bg-surface text-ink hover:bg-subtle"
                }`}
              >
                <Usb className="h-3.5 w-3.5" />
                {midiActive ? "MIDI Activo" : "Conectar MIDI"}
              </button>
              <button
                type="button"
                onClick={() => setEvents((prev) => prev.slice(0, -1))}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink hover:bg-subtle cursor-pointer"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Deshacer
              </button>
              <button
                type="button"
                onClick={() => {
                  playback.stop();
                  setLoopRange(null);
                  setEvents([]);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpiar
              </button>
            </div>
          </div>

          {midiError && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300">
              {midiError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-line bg-surface p-0.5">
              {DURATION_OPTIONS.map((d) => (
                <button
                  key={d.code}
                  type="button"
                  onClick={() => setSelectedDur(d.code)}
                  className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                    selectedDur === d.code ? "bg-accent text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={nextChordLabel}
              onChange={(e) => setNextChordLabel(e.target.value)}
              placeholder="Cifrado opcional (ej. G13)"
              className="w-40 rounded-lg border border-line bg-surface px-2.5 py-1 font-mono text-xs text-ink"
            />

            <button
              type="button"
              onClick={() => appendEvent([], true)}
              className="rounded-lg border border-line bg-subtle px-2.5 py-1 font-medium text-ink hover:bg-surface cursor-pointer"
            >
              + Silencio
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_KEYS.map((midi) => {
              const pc = midi % 12;
              const oct = Math.floor(midi / 12) - 1;
              return (
                <button
                  key={midi}
                  type="button"
                  onClick={() => appendEvent([midi], false)}
                  className="rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-xs font-semibold text-ink hover:border-accent hover:text-accent cursor-pointer transition"
                >
                  {NOTE_NAMES[pc]}{oct}
                </button>
              );
            })}
          </div>
        </div>

        {/* Synchronized Piano88 */}
        <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
          <Piano88
            hand="both"
            labelMode="note"
            lhMidis={activeMidis.filter((m) => m < 60)}
            rhMidis={activeMidis.filter((m) => m >= 60)}
            onKeyClick={(midi) => appendEvent([midi], false)}
            autoScroll
            showMinimap
          />
        </div>
      </section>

      {/* Dedicated clean vector PDF print surface */}
      <div className="print-study-only hidden">
        <ScoreEngineWrapper
          title={title}
          events={events}
          concertRootPc={concertRootPc}
          transposeSemitones={transpositionMeta.semitonesUp}
          clef={clef}
          visualStyle={visualStyle}
          atrilMode={false}
          activeEventId={null}
          loopRange={null}
        />
      </div>
    </div>
  );
}
