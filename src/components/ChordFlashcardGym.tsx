import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Shuffle, Square, Volume2, VolumeX, Zap } from "lucide-react";
import {
  AudioPrecisionScheduler,
  CIRCLE_OF_FOURTHS,
  NOTE_NAMES,
  playChord,
  playMetronomeClick
} from "../lib/audio";
import { parseProgressionText, solveProgressionVoiceLeading } from "../lib/voiceLeadingEngine";
import { transposeChordSymbol } from "../lib/chordProParser";
import { useInstrument } from "../context/InstrumentContext";

type DeckId = "ii_v_i_major" | "ii_v_i_minor" | "maj7_12" | "dom_7alt" | "tritone_subs";
type OrderMode = "fourths" | "chromatic" | "random";

interface FlashcardEntry {
  id: string;
  symbol: string;
  romanFunction: string;
  keyLabel: string;
  hint: string;
  midis: number[];
}

const DECK_OPTIONS: Array<{ id: DeckId; label: string; desc: string }> = [
  { id: "ii_v_i_major", label: "II–V–I Mayor (12 tonos)", desc: "Cadencias mayores con función sintáctica" },
  { id: "ii_v_i_minor", label: "iiø–V7♭9–i Menor", desc: "Cadencia menor y sensible" },
  { id: "maj7_12", label: "Maj9 en 12 tonos", desc: "Voicings sin raíz (3–5–7–9)" },
  { id: "dom_7alt", label: "Dominantes 7alt / 13♭9", desc: "Reflejos de tensión alterada" },
  { id: "tritone_subs", label: "Sustituciones tritonales", desc: "ii7 → subV7 → Imaj7" }
];

const KEY_SYMBOL_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

function rotateToStartPc(order: number[], startPc: number): number[] {
  const idx = order.indexOf(((startPc % 12) + 12) % 12);
  if (idx <= 0) return order;
  return [...order.slice(idx), ...order.slice(0, idx)];
}

function buildDeck(deckId: DeckId, order: OrderMode, startKeyPc: number): FlashcardEntry[] {
  let rootOrder =
    order === "fourths"
      ? rotateToStartPc([...CIRCLE_OF_FOURTHS], startKeyPc)
      : order === "chromatic"
      ? rotateToStartPc(Array.from({ length: 12 }, (_, i) => i), startKeyPc)
      : [...CIRCLE_OF_FOURTHS];

  if (order === "random") {
    for (let i = rootOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rootOrder[i], rootOrder[j]] = [rootOrder[j], rootOrder[i]];
    }
  }

  const rawItems: Array<{ symbol: string; fn: string; keyLabel: string; hint: string }> = [];
  for (const tonicPc of rootOrder) {
    const keyLabel = NOTE_NAMES[tonicPc];
    const n = (pc: number) => KEY_SYMBOL_NAMES[((pc % 12) + 12) % 12];

    if (deckId === "ii_v_i_major") {
      rawItems.push(
        { symbol: `${n(tonicPc + 2)}m9`, fn: "ii7", keyLabel, hint: "Fórmula: ♭3–5–♭7–9" },
        { symbol: `${n(tonicPc + 7)}13`, fn: "V7", keyLabel, hint: "Notas guía: 3ª y ♭7ª resuelven ½ tono" },
        { symbol: `${n(tonicPc)}maj9`, fn: "Imaj7", keyLabel, hint: "Reposo: 3–5–7–9" }
      );
    } else if (deckId === "ii_v_i_minor") {
      rawItems.push(
        { symbol: `${n(tonicPc + 2)}m7b5`, fn: "iiø7", keyLabel: `${keyLabel}m`, hint: "Semidisminuido: ♭3–♭5–♭7" },
        { symbol: `${n(tonicPc + 7)}7b9`, fn: "V7♭9", keyLabel: `${keyLabel}m`, hint: "3ª mayor hacia la tónica menor" },
        { symbol: `${n(tonicPc)}m9`, fn: "i7", keyLabel: `${keyLabel}m`, hint: "Dórico / menor melódico" }
      );
    } else if (deckId === "maj7_12") {
      rawItems.push({
        symbol: `${n(tonicPc)}maj9`,
        fn: "Imaj9",
        keyLabel,
        hint: "Rootless A/B (3–5–7–9)"
      });
    } else if (deckId === "dom_7alt") {
      rawItems.push({
        symbol: `${n(tonicPc)}7alt`,
        fn: "V7alt",
        keyLabel,
        hint: "♭9 / ♯9 / ♯11 / ♭13 (Superlocria)"
      });
    } else {
      rawItems.push(
        { symbol: `${n(tonicPc + 2)}m7`, fn: "ii7", keyLabel, hint: "Prepara el bajo cromático" },
        { symbol: `${n(tonicPc + 1)}7#11`, fn: "subV7", keyLabel, hint: "Mismo tritono que V7" },
        { symbol: `${n(tonicPc)}maj9`, fn: "Imaj7", keyLabel, hint: "Llegada por semitono descendente" }
      );
    }
  }

  const progText = rawItems.map((it) => it.symbol).join(" | ");
  const parsed = parseProgressionText(progText);
  const solved = solveProgressionVoiceLeading(parsed, "piano_rootless", "1-2-3-4", 60);

  return rawItems.map((it, idx) => ({
    id: `${deckId}_${idx}_${it.symbol}`,
    symbol: it.symbol,
    romanFunction: it.fn,
    keyLabel: it.keyLabel,
    hint: it.hint,
    midis: solved.steps[idx]?.voicing.midis ?? [60, 64, 67, 71]
  }));
}

export function ChordFlashcardGym() {
  const { transpositionKey, transpositionMeta, activeKeyPc } = useInstrument();

  const [deckId, setDeckId] = useState<DeckId>("ii_v_i_major");
  const [orderMode, setOrderMode] = useState<OrderMode>("fourths");
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [bpm, setBpm] = useState<number>(92);
  const [barsPerCard, setBarsPerCard] = useState<1 | 2 | 4>(2);
  const [guideAudio, setGuideAudio] = useState<boolean>(true);
  const [showHint, setShowHint] = useState<boolean>(true);

  const [isRunning, setIsRunning] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [beatInBar, setBeatInBar] = useState(0);
  const [barInCard, setBarInCard] = useState(0);
  const [cardsCompleted, setCardsCompleted] = useState(0);

  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const cardIndexRef = useRef(0);
  const barInCardRef = useRef(0);
  const guideAudioRef = useRef(guideAudio);
  const barsPerCardRef = useRef(barsPerCard);

  useEffect(() => {
    guideAudioRef.current = guideAudio;
  }, [guideAudio]);
  useEffect(() => {
    barsPerCardRef.current = barsPerCard;
  }, [barsPerCard]);

  const deck = useMemo(
    () => buildDeck(deckId, orderMode, activeKeyPc),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deckId, orderMode, activeKeyPc, shuffleSeed]
  );

  useEffect(() => {
    setCardIndex(0);
    cardIndexRef.current = 0;
  }, [activeKeyPc]);

  const deckRef = useRef(deck);
  useEffect(() => {
    deckRef.current = deck;
  }, [deck]);

  const stop = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    setIsRunning(false);
    setBeatInBar(0);
    setBarInCard(0);
    barInCardRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      schedulerRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    schedulerRef.current?.setBpm(bpm);
  }, [bpm]);

  const start = useCallback(() => {
    stop();
    setIsRunning(true);
    cardIndexRef.current = cardIndex % Math.max(1, deckRef.current.length);
    barInCardRef.current = 0;

    let stepCounter = 0;
    const scheduler = new AudioPrecisionScheduler({
      bpm,
      swingFactor: 0.5,
      metroSound: "silent",
      bpmLadder: false,
      subdivisionsPerBeat: 1,
      beatsPerBar: 4,
      onStep: (e) => {
        const beat = stepCounter % 4;
        if (stepCounter > 0 && beat === 0) {
          barInCardRef.current += 1;
          if (barInCardRef.current >= barsPerCardRef.current) {
            barInCardRef.current = 0;
            cardIndexRef.current = (cardIndexRef.current + 1) % deckRef.current.length;
            setCardsCompleted((c) => c + 1);
          }
        }

        const activeCard = deckRef.current[cardIndexRef.current];
        playMetronomeClick(beat === 0, beat === 0 ? 0.28 : 0.16, e.audioTime);

        if (beat === 0 && barInCardRef.current === 0 && guideAudioRef.current && activeCard?.midis.length) {
          playChord(activeCard.midis, Math.max(0.8, (60 / e.bpm) * 3.2), 0.014);
        }

        setCardIndex(cardIndexRef.current);
        setBeatInBar(beat);
        setBarInCard(barInCardRef.current);
        stepCounter += 1;
      }
    });

    schedulerRef.current = scheduler;
    scheduler.start(4, 0);
  }, [bpm, cardIndex, stop]);

  const currentCard = deck[cardIndex % deck.length];
  const nextCard = deck[(cardIndex + 1) % deck.length];
  const isAnticipatingNext =
    isRunning && barInCard === barsPerCard - 1 && beatInBar === 3;

  const displaySymbol = (sym: string) =>
    transpositionKey === "C" ? sym : transposeChordSymbol(sym, transpositionMeta.semitonesUp % 12);

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Zap className="h-4 w-4 text-accent" />
            Flashcards a Tempo (Gimnasio de Voicings)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Entrena reflejos armónicos con vista anticipada del siguiente acorde y etiquetas funcionales en los 12 tonos
            {transpositionKey !== "C" ? ` · Transpuesto para ${transpositionMeta.shortLabel}` : ""}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => (isRunning ? stop() : start())}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer transition ${
              isRunning ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {isRunning ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {isRunning ? "Detener" : "Iniciar Gimnasio"}
          </button>
          <button
            type="button"
            onClick={() => {
              stop();
              setOrderMode("random");
              setShuffleSeed((s) => s + 1);
              setCardIndex(0);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-2.5 py-2 text-xs text-ink hover:bg-canvas cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Barajar
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 border-b border-line pb-4 text-xs">
        <select
          value={deckId}
          onChange={(e) => {
            stop();
            setDeckId(e.target.value as DeckId);
            setCardIndex(0);
          }}
          className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink font-medium"
        >
          {DECK_OPTIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>

        <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
          {(
            [
              { id: "fourths" as const, label: "4ªs" },
              { id: "chromatic" as const, label: "Crom." },
              { id: "random" as const, label: "Azar" }
            ]
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                stop();
                setOrderMode(o.id);
                setCardIndex(0);
              }}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                orderMode === o.id ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1">
          <span className="text-muted">Cambio:</span>
          {([1, 2, 4] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBarsPerCard(b)}
              className={`rounded px-1.5 py-0.5 font-mono font-medium cursor-pointer ${
                barsPerCard === b ? "bg-accent-soft text-accent" : "text-muted hover:text-ink"
              }`}
            >
              {b}c
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-muted">
          <span className="font-mono text-ink w-[62px]">{bpm} BPM</span>
          <input
            type="range"
            min={45}
            max={200}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-24 accent-indigo-500 cursor-pointer"
          />
        </label>

        <button
          type="button"
          onClick={() => setGuideAudio((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 cursor-pointer ${
            guideAudio
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-line bg-canvas text-muted"
          }`}
        >
          {guideAudio ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          {guideAudio ? "Audio guía ON" : "Solo metrónomo"}
        </button>

        <button
          type="button"
          onClick={() => setShowHint((v) => !v)}
          className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-muted hover:text-ink cursor-pointer"
        >
          {showHint ? "Ocultar pista" : "Ver pista"}
        </button>
      </div>

      {/* Teleprompter stage: Current + Next */}
      <div className="grid gap-4 md:grid-cols-[1.7fr_1fr] items-stretch">
        <div className="rounded-2xl border-2 border-accent/40 bg-canvas p-6 flex flex-col justify-between min-h-[185px]">
          <div className="flex items-center justify-between text-xs">
            <span className="rounded-md bg-accent-soft px-2 py-0.5 font-mono font-semibold text-accent">
              {currentCard.romanFunction} · Tono {currentCard.keyLabel}
            </span>
            <span className="font-mono text-muted">
              Compás {barInCard + 1}/{barsPerCard} · Tarjeta {cardIndex + 1}/{deck.length}
            </span>
          </div>

          <div className="text-center py-4">
            <button
              type="button"
              onClick={() => playChord(currentCard.midis, 1.4, 0.015)}
              className="text-5xl sm:text-6xl font-bold tracking-tight text-ink hover:text-accent transition cursor-pointer"
              title="Escuchar voicing sugerido"
            >
              {displaySymbol(currentCard.symbol)}
            </button>
            {showHint && <p className="text-xs text-muted mt-2">{currentCard.hint}</p>}
          </div>

          {/* 4-beat visual pulse bar */}
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((b) => {
              const active = isRunning && beatInBar === b;
              return (
                <div
                  key={b}
                  className={`h-2.5 rounded-full transition-all ${
                    active
                      ? b === 0
                        ? "bg-accent scale-y-125"
                        : b === 3 && barInCard === barsPerCard - 1
                        ? "bg-amber-400 scale-y-125"
                        : "bg-emerald-400"
                      : "bg-subtle"
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 flex flex-col justify-between transition ${
            isAnticipatingNext
              ? "border-amber-500 bg-amber-500/15"
              : "border-line bg-subtle/60"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wide text-muted font-medium">
            <span>Siguiente →</span>
            <span className="font-mono">{nextCard.romanFunction}</span>
          </div>
          <div className="text-center py-4">
            <div className="text-3xl font-bold text-ink/90">{displaySymbol(nextCard.symbol)}</div>
            <div className="text-xs text-muted mt-1">Tono {nextCard.keyLabel}</div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted border-t border-line pt-2.5">
            <span>Completadas en sesión:</span>
            <span className="font-mono font-semibold text-ink">{cardsCompleted}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
