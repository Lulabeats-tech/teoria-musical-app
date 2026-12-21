import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Play, Square, Volume2 } from "lucide-react";
import { AudioPrecisionScheduler, playChord, playMetronomeClick } from "../lib/audio";
import { REHARM_RULES, type ReharmCategory } from "../lib/reharmonizationRules";
import { parseProgressionText, solveProgressionVoiceLeading } from "../lib/voiceLeadingEngine";
import { transposeChordSymbol } from "../lib/chordProParser";
import { useInstrument } from "../context/InstrumentContext";

const CATEGORY_LABELS: Record<ReharmCategory | "todas", string> = {
  todas: "Todas",
  sustitución: "Sustitución",
  dominante: "Dominante",
  intercambio_modal: "Interc. Modal",
  cromatismo: "Cromatismo",
  estructura: "Estructura"
};

export function ReharmonizationLabPanel() {
  const { transpositionKey, transpositionMeta } = useInstrument();

  const [category, setCategory] = useState<ReharmCategory | "todas">("todas");
  const [ruleId, setRuleId] = useState<string>(REHARM_RULES[0].id);
  const [mode, setMode] = useState<"before" | "after">("after");
  const [bpm, setBpm] = useState<number>(98);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number>(-1);

  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const modeRef = useRef<"before" | "after">(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const filteredRules = useMemo(
    () => (category === "todas" ? REHARM_RULES : REHARM_RULES.filter((r) => r.category === category)),
    [category]
  );

  const rule = useMemo(
    () => REHARM_RULES.find((r) => r.id === ruleId) ?? REHARM_RULES[0],
    [ruleId]
  );

  const expandedTimeline = useMemo(() => {
    const buildMap = (bars: typeof rule.originalBars) => {
      const seq = parseProgressionText(bars.map((b) => b.symbol).join(" | "));
      const solved = solveProgressionVoiceLeading(seq, "piano_rootless", "1-2-3-4", 60);
      const events: Array<{ beatStart: number; beats: number; symbol: string; midis: number[]; barIdx: number }> = [];
      let cursor = 0;
      bars.forEach((b, idx) => {
        events.push({
          beatStart: cursor,
          beats: b.beats,
          symbol: b.symbol,
          midis: solved.steps[idx]?.voicing.midis ?? [60, 64, 67, 71],
          barIdx: idx
        });
        cursor += b.beats;
      });
      return { events, totalBeats: cursor };
    };
    const before = buildMap(rule.originalBars);
    const after = buildMap(rule.reharmBars);
    return { before, after, totalBeats: Math.max(before.totalBeats, after.totalBeats) };
  }, [rule]);

  const timelineRef = useRef(expandedTimeline);
  useEffect(() => {
    timelineRef.current = expandedTimeline;
  }, [expandedTimeline]);

  const stop = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    setIsPlaying(false);
    setActiveBeat(-1);
  }, []);

  useEffect(() => {
    return () => schedulerRef.current?.stop();
  }, []);

  useEffect(() => {
    schedulerRef.current?.setBpm(bpm);
  }, [bpm]);

  const start = useCallback(() => {
    stop();
    setIsPlaying(true);

    const scheduler = new AudioPrecisionScheduler({
      bpm,
      swingFactor: 0.5,
      metroSound: "silent",
      bpmLadder: false,
      subdivisionsPerBeat: 1,
      beatsPerBar: 4,
      onStep: (e) => {
        const tl = timelineRef.current;
        const beat = e.stepIndex % tl.totalBeats;
        const activeSide = modeRef.current === "before" ? tl.before : tl.after;
        const hit = activeSide.events.find((ev) => ev.beatStart === beat);
        playMetronomeClick(beat % 4 === 0, beat % 4 === 0 ? 0.14 : 0.07, e.audioTime);
        if (hit) {
          playChord(hit.midis, Math.max(0.5, (60 / e.bpm) * hit.beats * 0.94), 0.015);
        }
        setActiveBeat(beat);
      }
    });

    schedulerRef.current = scheduler;
    scheduler.start(expandedTimeline.totalBeats, 0);
  }, [bpm, expandedTimeline.totalBeats, stop]);

  const displaySym = (sym: string) =>
    transpositionKey === "C" ? sym : transposeChordSymbol(sym, transpositionMeta.semitonesUp % 12);

  const renderRow = (side: "before" | "after") => {
    const bars = side === "before" ? rule.originalBars : rule.reharmBars;
    const events = side === "before" ? expandedTimeline.before.events : expandedTimeline.after.events;
    const isSelectedSide = mode === side;

    return (
      <div
        className={`rounded-xl border p-4 space-y-2.5 transition ${
          isSelectedSide
            ? side === "after"
              ? "border-accent bg-accent-soft/30"
              : "border-emerald-500 bg-emerald-500/10"
            : "border-line bg-canvas opacity-75"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wide text-ink">
            {side === "before" ? "Antes · Armonía Original" : "Después · Rearmonizado"}
          </span>
          <button
            type="button"
            onClick={() => setMode(side)}
            className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
              isSelectedSide
                ? "bg-accent text-white"
                : "border border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {isSelectedSide ? "Escuchando" : "Activar en vivo"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {bars.map((bar, idx) => {
            const ev = events[idx];
            const isNow =
              isPlaying &&
              isSelectedSide &&
              activeBeat >= ev.beatStart &&
              activeBeat < ev.beatStart + ev.beats;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => playChord(ev.midis, 1.15, 0.014)}
                style={{ flexGrow: bar.beats }}
                className={`min-w-[88px] rounded-xl border p-3 text-left transition cursor-pointer ${
                  isNow
                    ? "border-accent bg-accent text-white scale-[1.03]"
                    : bar.changed
                    ? "border-amber-500/60 bg-amber-500/10 text-ink hover:bg-amber-500/20"
                    : "border-line bg-surface text-ink hover:border-accent/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                  <span className={isNow ? "text-white/85" : bar.changed ? "text-amber-700 dark:text-amber-300 font-semibold" : "text-muted"}>
                    {bar.tag ?? `${bar.beats}t`}
                  </span>
                  <span className={isNow ? "text-white/75" : "text-muted"}>{bar.beats}t</span>
                </div>
                <div className="text-base font-bold font-mono mt-1">{displaySym(bar.symbol)}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-accent" />
            Laboratorio de Rearmonización “Antes / Después” en Vivo
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Conmuta al vuelo entre la progresión original y la rearmonizada sin perder el pulso del compás para comparar el efecto armónico real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode((m) => (m === "before" ? "after" : "before"))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 py-2 text-xs font-semibold text-accent hover:opacity-90 cursor-pointer"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Cambiar a {mode === "before" ? "DESPUÉS" : "ANTES"}
          </button>
          <button
            type="button"
            onClick={() => (isPlaying ? stop() : start())}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
              isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {isPlaying ? "Detener" : "Reproducir A/B"}
          </button>
        </div>
      </div>

      {/* Category filters & BPM */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(["todas", "sustitución", "dominante", "intercambio_modal", "cromatismo", "estructura"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md border px-2.5 py-1 font-medium cursor-pointer ${
                category === cat ? "border-accent bg-accent text-white" : "border-line bg-canvas text-muted hover:text-ink"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-muted">
          <span className="font-mono text-ink w-[58px]">{bpm} BPM</span>
          <input
            type="range"
            min={60}
            max={160}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-24 accent-indigo-500 cursor-pointer"
          />
        </label>
      </div>

      {/* Rule picker */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {filteredRules.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              stop();
              setRuleId(r.id);
            }}
            className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
              rule.id === r.id
                ? "border-accent bg-accent-soft/50"
                : "border-line bg-canvas hover:bg-subtle"
            }`}
          >
            <div className="text-xs font-semibold text-ink">{r.name}</div>
            <div className="text-[10px] text-muted mt-0.5 line-clamp-2">{r.summary}</div>
          </button>
        ))}
      </div>

      {/* Selected rule explanation */}
      <div className="rounded-xl border border-line bg-subtle px-4 py-3 text-xs space-y-1">
        <div className="font-semibold text-ink inline-flex items-center gap-1.5">
          <Volume2 className="h-3.5 w-3.5 text-accent" />
          {rule.name}
        </div>
        <p className="text-muted">{rule.summary}</p>
        <p className="text-ink/80">
          <strong>Cuándo usarla:</strong> {rule.whenToUse}
        </p>
      </div>

      {/* Parallel Before / After comparison tracks */}
      <div className="space-y-3">
        {renderRow("before")}
        {renderRow("after")}
      </div>
    </section>
  );
}
