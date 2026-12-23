import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Copy, Check, Minus, Music2, Plus, RotateCcw, Square, Volume2 } from "lucide-react";
import { playChord, STOP_ALL_AUDIO_EVENT } from "../lib/audio";
import {
  CHORDPRO_PRESETS,
  formatChordNotation,
  parseChordPro,
  transposeChordSymbol
} from "../lib/chordProParser";
import { parseProgressionText, solveProgressionVoiceLeading } from "../lib/voiceLeadingEngine";

export function SongbookPanel() {
  const [presetId, setPresetId] = useState<string>(CHORDPRO_PRESETS[0].id);
  const [rawText, setRawText] = useState<string>(CHORDPRO_PRESETS[0].content);
  const [transpose, setTranspose] = useState<number>(0);
  const [useLatin, setUseLatin] = useState<boolean>(false);
  const [showEditor, setShowEditor] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeChordIdx, setActiveChordIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const timerRef = useRef<number | null>(null);

  const stopPlayback = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setActiveChordIdx(null);
  };

  useEffect(() => {
    const onStop = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsPlaying(false);
      setActiveChordIdx(null);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const parsed = useMemo(() => parseChordPro(rawText), [rawText]);

  const transposedKey = useMemo(() => {
    const tr = transposeChordSymbol(parsed.key, transpose);
    return formatChordNotation(tr, useLatin);
  }, [parsed.key, transpose, useLatin]);

  const uniqueTransposedChords = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ raw: string; display: string }> = [];
    for (const ch of parsed.allChords) {
      const tr = transposeChordSymbol(ch, transpose);
      if (!seen.has(tr)) {
        seen.add(tr);
        list.push({ raw: tr, display: formatChordNotation(tr, useLatin) });
      }
    }
    return list;
  }, [parsed.allChords, transpose, useLatin]);

  const chordSequenceString = useMemo(
    () =>
      parsed.allChords
        .map((c) => transposeChordSymbol(c, transpose).split("/")[0])
        .join(" | "),
    [parsed.allChords, transpose]
  );

  const solvedVoicings = useMemo(() => {
    const prog = parseProgressionText(chordSequenceString);
    return solveProgressionVoiceLeading(prog, "piano_rootless", "1-2-3-4", 60);
  }, [chordSequenceString]);

  const handleSelectPreset = (id: string) => {
    stopPlayback();
    const found = CHORDPRO_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(id);
    setRawText(found.content);
    setTranspose(0);
  };

  const handlePlaySingleChord = (symbol: string) => {
    const base = symbol.split("/")[0];
    const parsedProg = parseProgressionText(base);
    if (parsedProg.length === 0) return;
    const solved = solveProgressionVoiceLeading(parsedProg, "piano_rootless", "1-2-3-4", 60);
    const midis = solved.steps[0]?.voicing.midis;
    if (midis && midis.length > 0) {
      playChord(midis, 1.35, 0.018);
    }
  };

  const handlePlayAll = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    const steps = solvedVoicings.steps;
    if (steps.length === 0) return;
    setIsPlaying(true);
    let idx = 0;
    const stepMs = Math.max(650, Math.round((60 / Math.max(60, Math.min(200, parsed.tempo))) * 2000));

    const trigger = () => {
      const step = steps[idx];
      if (step?.voicing.midis.length) {
        playChord(step.voicing.midis, stepMs / 1000 * 0.92, 0.012);
      }
      setActiveChordIdx(idx);
      idx = (idx + 1) % steps.length;
    };

    trigger();
    timerRef.current = window.setInterval(trigger, stepMs);
  };

  const handleCopySummary = async () => {
    const text = uniqueTransposedChords.map((c) => c.display).join(" | ");
    try {
      await navigator.clipboard.writeText(`${parsed.title} (${transposedKey})\n${text}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  let runningChordIndex = -1;

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-accent" />
            Cancionero Inteligente ChordPro (Transponible)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Edita cifrado en formato <span className="font-mono">[Cmaj9]letra</span>, transpone al instante en 12 tonos respetando bajos invertidos y alterna entre sistema americano y latino.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePlayAll}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              isPlaying
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
            {isPlaying ? "Detener" : "Escuchar progresión"}
          </button>
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-2.5 py-1.5 text-xs text-ink hover:bg-canvas cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copiado" : "Copiar acordes"}
          </button>
        </div>
      </div>

      {/* Presets + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CHORDPRO_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p.id)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition ${
                presetId === p.id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-canvas text-ink hover:bg-subtle"
              }`}
            >
              {p.genre}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Transposer */}
          <div className="inline-flex items-center rounded-lg border border-line bg-canvas overflow-hidden">
            <button
              type="button"
              onClick={() => setTranspose((t) => (t <= -11 ? 0 : t - 1))}
              className="px-2 py-1 text-xs text-ink hover:bg-subtle cursor-pointer"
              title="Bajar 1 semitono"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-2.5 py-1 text-xs font-mono font-medium text-ink min-w-[54px] text-center">
              {transpose > 0 ? `+${transpose}` : transpose} st
            </span>
            <button
              type="button"
              onClick={() => setTranspose((t) => (t >= 11 ? 0 : t + 1))}
              className="px-2 py-1 text-xs text-ink hover:bg-subtle cursor-pointer"
              title="Subir 1 semitono"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            {transpose !== 0 && (
              <button
                type="button"
                onClick={() => setTranspose(0)}
                className="px-2 py-1 border-l border-line text-muted hover:text-ink cursor-pointer"
                title="Volver al tono original"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Notation switch */}
          <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setUseLatin(false)}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer transition ${
                !useLatin ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              C–D–E
            </button>
            <button
              type="button"
              onClick={() => setUseLatin(true)}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer transition ${
                useLatin ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              Do–Re–Mi
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowEditor((v) => !v)}
            className="rounded-lg border border-line bg-subtle px-2.5 py-1 text-xs text-ink hover:bg-canvas cursor-pointer"
          >
            {showEditor ? "Ocultar editor" : "Editar ChordPro"}
          </button>
        </div>
      </div>

      {/* Main Layout: Rendered Lead Sheet + Optional Editor */}
      <div className={`grid gap-4 ${showEditor ? "lg:grid-cols-[1.25fr_1fr]" : "grid-cols-1"}`}>
        {/* Rendered ChordPro View */}
        <div className="rounded-xl border border-line bg-canvas p-4 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2.5">
            <div>
              <h4 className="text-base font-bold text-ink">{parsed.title}</h4>
              {parsed.artist && <p className="text-xs text-muted">{parsed.artist}</p>}
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="rounded-md bg-accent-soft px-2 py-0.5 font-semibold text-accent">
                Tono: {transposedKey}
              </span>
              <span className="text-muted">♩ = {parsed.tempo}</span>
            </div>
          </div>

          <div className="space-y-3 leading-relaxed">
            {parsed.lines.map((line, lineIdx) => {
              if (line.type === "comment") {
                return (
                  <div
                    key={lineIdx}
                    className="pt-2 text-[11px] font-semibold uppercase tracking-wider text-accent"
                  >
                    {line.raw}
                  </div>
                );
              }

              return (
                <div key={lineIdx} className="flex flex-wrap items-end gap-y-2">
                  {line.segments.map((seg, segIdx) => {
                    let chordDisplay: string | null = null;
                    let chordRaw: string | null = null;
                    let thisIdx = -1;
                    if (seg.chord) {
                      runningChordIndex += 1;
                      thisIdx = runningChordIndex;
                      chordRaw = transposeChordSymbol(seg.chord, transpose);
                      chordDisplay = formatChordNotation(chordRaw, useLatin);
                    }
                    const isActive = thisIdx !== -1 && activeChordIdx === thisIdx;
                    return (
                      <span key={segIdx} className="inline-flex flex-col items-start mr-0.5">
                        <span className="min-h-[20px]">
                          {chordDisplay && chordRaw ? (
                            <button
                              type="button"
                              onClick={() => handlePlaySingleChord(chordRaw)}
                              className={`mr-1 rounded px-1 py-0.5 font-mono text-xs font-bold leading-none transition cursor-pointer ${
                                isActive
                                  ? "bg-accent text-white scale-105"
                                  : "text-accent hover:bg-accent-soft"
                              }`}
                              title="Escuchar acorde"
                            >
                              {chordDisplay}
                            </button>
                          ) : null}
                        </span>
                        <span className="whitespace-pre text-sm text-ink">
                          {seg.text || "\u00A0"}
                        </span>
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Unique chords bar */}
          {uniqueTransposedChords.length > 0 && (
            <div className="border-t border-line pt-3">
              <div className="text-[11px] font-medium text-muted mb-1.5 inline-flex items-center gap-1">
                <Music2 className="h-3.5 w-3.5" />
                Acordes del tema ({uniqueTransposedChords.length}) — pulsa para oír voicing:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {uniqueTransposedChords.map((c) => (
                  <button
                    key={c.raw}
                    type="button"
                    onClick={() => handlePlaySingleChord(c.raw)}
                    className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-xs font-medium text-ink hover:border-accent hover:text-accent cursor-pointer transition"
                  >
                    {c.display}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Raw ChordPro Editor */}
        {showEditor && (
          <div className="flex flex-col rounded-xl border border-line bg-canvas p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span className="font-medium uppercase tracking-wide">Fuente ChordPro editable</span>
              <span className="font-mono">{parsed.allChords.length} acordes</span>
            </div>
            <textarea
              value={rawText}
              onChange={(e) => {
                stopPlayback();
                setRawText(e.target.value);
              }}
              spellCheck={false}
              className="flex-1 min-h-[260px] w-full resize-y rounded-lg border border-line bg-surface p-3 font-mono text-xs leading-relaxed text-ink focus:outline-none focus:ring-2 focus:ring-accent/40"
              placeholder="{title: Mi tema}&#10;[Cmaj7]Primera línea con [Dm7]acordes [G7]en línea"
            />
            <p className="text-[11px] text-muted">
              Directivas soportadas: <code className="font-mono">{"{title: ...}"}</code>,{" "}
              <code className="font-mono">{"{artist: ...}"}</code>,{" "}
              <code className="font-mono">{"{key: ...}"}</code>,{" "}
              <code className="font-mono">{"{tempo: ...}"}</code> y{" "}
              <code className="font-mono">{"{comment: ...}"}</code>.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
