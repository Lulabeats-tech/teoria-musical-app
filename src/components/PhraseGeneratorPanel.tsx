import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, Shuffle } from "lucide-react";
import { NOTE_NAMES, NOTE_NAMES_ES, playChord, playPianoNote } from "../lib/audio";
import {
  PHRASE_PROGRESSIONS,
  PHRASE_RULES,
  generatePhraseFromRule,
  type PhrasePermutation
} from "../lib/melodicGrammar";
import { useInstrument } from "../context/InstrumentContext";
import { getWrittenKeyInfo } from "./VexFlowScore";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";

interface PhraseGeneratorPanelProps {
  rootPc: number;
  bpm: number;
}

export function PhraseGeneratorPanel({ rootPc, bpm }: PhraseGeneratorPanelProps) {
  const { transpositionMeta, instrumentProfile } = useInstrument();

  const [progId, setProgId] = useState(PHRASE_PROGRESSIONS[0].id);
  const [ruleId, setRuleId] = useState(PHRASE_RULES[0].id);
  const [permutation, setPermutation] = useState<PhrasePermutation>("original");
  const [variationShift, setVariationShift] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const timerRef = useRef<number | null>(null);

  const prog = PHRASE_PROGRESSIONS.find((p) => p.id === progId) ?? PHRASE_PROGRESSIONS[0];
  const rule = PHRASE_RULES.find((r) => r.id === ruleId) ?? PHRASE_RULES[0];

  const generated = useMemo(
    () => generatePhraseFromRule(rootPc, prog, rule, permutation, variationShift),
    [rootPc, prog, rule, permutation, variationShift]
  );

  const writtenKeyInfo = useMemo(
    () => getWrittenKeyInfo(rootPc, transpositionMeta.semitonesUp),
    [rootPc, transpositionMeta.semitonesUp]
  );

  const scoreEvents = useMemo(
    () =>
      generated.notes.map((n) => {
        const wMidi =
          instrumentProfile === "melodic"
            ? n.midi + transpositionMeta.semitonesUp
            : n.midi;
        const wPc = ((wMidi % 12) + 12) % 12;
        const noteName =
          instrumentProfile === "melodic"
            ? writtenKeyInfo.noteLabels[wPc]
            : NOTE_NAMES[wPc];
        return {
          midis: [n.midi],
          duration: "8" as const,
          label: `${noteName}(${n.tag})`
        };
      }),
    [generated.notes, transpositionMeta.semitonesUp, instrumentProfile, writtenKeyInfo]
  );

  useEffect(() => {
    if (!playing || generated.notes.length === 0) {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setActiveIdx(-1);
      return;
    }

    let cancelled = false;
    let idx = 0;

    const tick = () => {
      if (cancelled) return;
      const item = generated.notes[idx];
      const prevChordIdx = idx > 0 ? generated.notes[idx - 1].chordIdx : -1;

      if (item.chordIdx !== prevChordIdx) {
        const ch = prog.chords[item.chordIdx];
        const base = 48 + ((rootPc + ch.rootOffset) % 12);
        playChord(
          [base, base + ch.chordTones["3"], base + ch.chordTones["7"]],
          Math.max(0.9, (60 / bpm) * 2),
          0.01
        );
      }

      setActiveIdx(idx);
      const stepMs = Math.max(150, Math.round((60000 / Math.max(50, bpm)) * 0.5));
      playPianoNote(item.midi, Math.max(0.28, (stepMs / 1000) * 1.15), 0, 0.24);

      idx = (idx + 1) % generated.notes.length;
      timerRef.current = window.setTimeout(tick, stepMs);
    };

    tick();
    return () => {
      cancelled = true;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [playing, generated.notes, prog, rootPc, bpm]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 bg-canvas border border-line rounded-xl">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Progresión armónica"
            value={progId}
            onChange={(e) => {
              setPlaying(false);
              setProgId(e.target.value);
            }}
            className="px-3 py-1.5 text-xs font-semibold bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            {PHRASE_PROGRESSIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Regla generativa de fraseo"
            value={ruleId}
            onChange={(e) => {
              setPlaying(false);
              setRuleId(e.target.value);
              setVariationShift(0);
            }}
            className="px-3 py-1.5 text-xs font-semibold bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            {PHRASE_RULES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.author} · {r.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-lg">
            {(["original", "retrograda", "inversion"] as PhrasePermutation[]).map((perm) => (
              <button
                key={perm}
                type="button"
                onClick={() => setPermutation(perm)}
                className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors capitalize ${
                  permutation === perm ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                {perm === "retrograda" ? "Retrógrada" : perm === "inversion" ? "Inversión" : "Original"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setVariationShift((v) => v + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-surface border border-line rounded-lg text-ink hover:border-accent/50 cursor-pointer transition-colors"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Variar frase</span>
          </button>
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white cursor-pointer transition-colors ${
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
                <span>Tocar frase</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <p className="text-xs font-semibold text-ink">
            {rule.author} · {rule.label} en {NOTE_NAMES[rootPc]} ({NOTE_NAMES_ES[rootPc]})
            {transpositionMeta.semitonesUp !== 0
              ? ` → Escrito: ${writtenKeyInfo.noteLabels[writtenKeyInfo.writtenRootPc]} (${transpositionMeta.shortLabel})`
              : ""}
          </p>
          <p className="text-[11px] text-muted">{rule.description}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {prog.chords.map((ch, idx) => {
            const isCurrent = activeIdx >= 0 && generated.notes[activeIdx]?.chordIdx === idx;
            return (
              <span
                key={`${ch.degree}-${idx}`}
                className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${
                  isCurrent
                    ? "bg-accent text-white border-accent"
                    : "bg-subtle text-ink border-line"
                }`}
              >
                {NOTE_NAMES[(rootPc + ch.rootOffset) % 12]}
                {ch.suffix}
              </span>
            );
          })}
        </div>
      </div>

      <AdaptiveInstrumentScore
        events={scoreEvents}
        concertRootPc={rootPc}
        timeSignature="4/4"
        activeIndex={activeIdx}
        beamSize={4}
        title={`Frase generativa (${rule.author}) · Audio en tono real (Do)`}
        subtitle="Aproximaciones cromáticas (cr↑/cr↓), enclosures (e+/e-) y ½ tono Barry Harris · Clic en una nota para oírla"
        onNoteClick={(idx) => {
          const item = generated.notes[idx];
          if (!item) return;
          setActiveIdx(idx);
          playPianoNote(item.midi, 0.75);
        }}
      />
    </div>
  );
}
