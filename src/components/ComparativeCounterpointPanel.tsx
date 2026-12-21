import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  Music2,
  Play,
  Square,
} from "lucide-react";
import {
  COUNTERPOINT_PRESETS,
  judgeCounterpoint,
} from "../lib/counterpointJudge";
import {
  analyzeComparativeCounterpoint,
  formatMidiShort,
  type CounterpointParadigm,
  type SpeciesLevel,
} from "../lib/counterpointLab";
import {
  generateGenreCounterpoint,
  type CounterpointGenre,
} from "../lib/genreCounterpointEngine";
import { playChord } from "../lib/audio";

const PARADIGM_OPTIONS: Array<{
  id: CounterpointParadigm;
  label: string;
  hint: string;
}> = [
  { id: "species_1_5", label: "Especies 1–5 (Fux)", hint: "Disciplina modal y especies" },
  { id: "invertible_8ve", label: "Invertible 8ª", hint: "Vigila 5ªs → 4ªs descubiertas" },
  { id: "invertible_10th", label: "Invertible 10ª", hint: "Reinvierte terceras/sextas" },
  { id: "invertible_12th", label: "Invertible 12ª", hint: "Transforma 6ªs en 7ªs" },
  { id: "modern_linear", label: "Lineal Moderno", hint: "Tensión Hindemith y eje simétrico" },
];

const GENRE_OPTIONS: Array<{
  id: CounterpointGenre;
  label: string;
  defaultProg: string;
}> = [
  { id: "jazz", label: "Jazz (Guide Tones)", defaultProg: "Dm9 | G13 | Cmaj9 | A7alt" },
  { id: "tango", label: "Tango (Cromatismo)", defaultProg: "Am | E7 | Am | Dm" },
  { id: "folclore", label: "Folclore (3ªs / Hemiola)", defaultProg: "Am | G | F | E7" },
  { id: "flamenco", label: "Flamenco (Frigio ♭2→1)", defaultProg: "Dm | C | Bb | A7" },
];

const LINEAR_STUDY = {
  id: "hindemith_linear",
  title: "Estudio Lineal Simétrico (Tipo Hindemith / Bartók)",
  lower: [48, 50, 51, 54, 53, 55, 52, 48],
  upper: [67, 65, 64, 61, 63, 60, 64, 67],
};

export function ComparativeCounterpointPanel() {
  // Section A: Traditional / Invertible / Modern Linear
  const twoVoicePresets = useMemo(
    () => [
      ...COUNTERPOINT_PRESETS.filter((p) => p.mode === "species1").map((p) => ({
        id: p.id,
        title: p.title,
        lower: p.slices.map((s) => s.voices[0]),
        upper: p.slices.map((s) => s.voices[1]),
      })),
      LINEAR_STUDY,
    ],
    []
  );

  const [studyId, setStudyId] = useState<string>(twoVoicePresets[0].id);
  const [lowerNotes, setLowerNotes] = useState<number[]>(twoVoicePresets[0].lower);
  const [upperNotes, setUpperNotes] = useState<number[]>(twoVoicePresets[0].upper);
  const [paradigm, setParadigm] = useState<CounterpointParadigm>("invertible_8ve");
  const [species, setSpecies] = useState<SpeciesLevel>(1);
  const [cpPlayingMode, setCpPlayingMode] = useState<"original" | "inverted" | null>(null);
  const [activeCpBar, setActiveCpBar] = useState<number | null>(null);

  // Section B: Genre Counterpoint
  const [genre, setGenre] = useState<CounterpointGenre>("jazz");
  const [progressionInput, setProgressionInput] = useState<string>(
    GENRE_OPTIONS[0].defaultProg
  );
  const [genrePlaying, setGenrePlaying] = useState(false);
  const [activeGenreBar, setActiveGenreBar] = useState<number | null>(null);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setCpPlayingMode(null);
    setActiveCpBar(null);
    setGenrePlaying(false);
    setActiveGenreBar(null);
  };

  useEffect(() => () => clearTimers(), []);

  const selectStudy = (id: string) => {
    clearTimers();
    setStudyId(id);
    const found = twoVoicePresets.find((s) => s.id === id);
    if (found) {
      setLowerNotes([...found.lower]);
      setUpperNotes([...found.upper]);
    }
  };

  const shiftVoiceNote = (which: "lower" | "upper", idx: number, delta: number) => {
    if (which === "lower") {
      setLowerNotes((prev) =>
        prev.map((m, i) => (i === idx ? Math.max(36, Math.min(72, m + delta)) : m))
      );
    } else {
      setUpperNotes((prev) =>
        prev.map((m, i) => (i === idx ? Math.max(48, Math.min(84, m + delta)) : m))
      );
    }
  };

  const comparative = useMemo(
    () => analyzeComparativeCounterpoint(lowerNotes, upperNotes, paradigm, species),
    [lowerNotes, upperNotes, paradigm, species]
  );

  const fuxJudgment = useMemo(
    () =>
      judgeCounterpoint(
        lowerNotes.map((l, i) => ({
          voices: [l, upperNotes[i] ?? l + 12],
        })),
        { tonicPc: 0, mode: "species1" }
      ),
    [lowerNotes, upperNotes]
  );

  const genreResult = useMemo(
    () => generateGenreCounterpoint(genre, progressionInput),
    [genre, progressionInput]
  );

  const playTwoVoice = (mode: "original" | "inverted") => {
    if (cpPlayingMode === mode) {
      clearTimers();
      return;
    }
    clearTimers();
    setCpPlayingMode(mode);
    const lo = mode === "original" ? lowerNotes : comparative.invertedLower;
    const hi = mode === "original" ? upperNotes : comparative.invertedUpper;

    lo.forEach((mLo, idx) => {
      const t = window.setTimeout(() => {
        setActiveCpBar(idx);
        playChord([mLo, hi[idx] ?? mLo + 12], 0.58, 0.01);
      }, idx * 520);
      timersRef.current.push(t);
    });
    const endT = window.setTimeout(() => clearTimers(), lo.length * 520 + 120);
    timersRef.current.push(endT);
  };

  const playGenreDemo = () => {
    if (genrePlaying) {
      clearTimers();
      return;
    }
    clearTimers();
    setGenrePlaying(true);

    let stepMs = 0;
    genreResult.bars.forEach((bar, bIdx) => {
      const count = Math.max(bar.leadMidis.length, bar.counterMidis.length);
      for (let i = 0; i < count; i++) {
        const l = bar.leadMidis[Math.min(i, bar.leadMidis.length - 1)];
        const c = bar.counterMidis[Math.min(i, bar.counterMidis.length - 1)];
        const t = window.setTimeout(() => {
          setActiveGenreBar(bIdx);
          playChord([c, l], 0.42, 0.01);
        }, stepMs);
        timersRef.current.push(t);
        stepMs += 360;
      }
    });
    const endT = window.setTimeout(() => clearTimers(), stepMs + 120);
    timersRef.current.push(endT);
  };

  // Build SVG polyline points for Hindemith tension curve (0..5)
  const curveSvg = useMemo(() => {
    const w = 360;
    const h = 86;
    const padX = 16;
    const padY = 12;
    const pts = comparative.tensionCurve;
    if (pts.length === 0) return { polyline: "", coords: [] as Array<{ x: number; y: number; val: number }> };
    const stepX = pts.length > 1 ? (w - padX * 2) / (pts.length - 1) : 0;
    const coords = pts.map((val, idx) => {
      const x = padX + idx * stepX;
      const y = h - padY - (Math.min(5, Math.max(0, val)) / 5) * (h - padY * 2);
      return { x, y, val };
    });
    return {
      polyline: coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" "),
      coords,
    };
  }, [comparative.tensionCurve]);

  return (
    <div className="space-y-6">
      {/* SECTION A: Traditional / Invertible / Modern Linear */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-accent text-xs font-semibold uppercase tracking-wider">
              <ArrowUpDown className="w-4 h-4" />
              Contrapunto Comparado
            </div>
            <h3 className="font-display text-xl font-bold text-ink mt-1">
              Especies, Contrapunto Invertible y Tensión Lineal Moderna
            </h3>
            <p className="text-xs text-muted mt-1 max-w-2xl">
              Evalúa inversión a la 8ª/10ª/12ª (detectando 5ªs que pasan a 4ªs), especies de
              Fux y curva de tensión armónica estilo Hindemith / Bartók.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => playTwoVoice("original")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                cpPlayingMode === "original"
                  ? "bg-rose-500 text-white"
                  : "bg-accent text-white hover:bg-accent/90"
              }`}
            >
              {cpPlayingMode === "original" ? (
                <Square className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Original
            </button>

            <button
              type="button"
              onClick={() => playTwoVoice("inverted")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                cpPlayingMode === "inverted"
                  ? "bg-rose-500 text-white border-rose-500"
                  : "bg-surface border-border text-ink hover:border-accent"
              }`}
            >
              {cpPlayingMode === "inverted" ? (
                <Square className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Invertida
            </button>
          </div>
        </div>

        {/* Paradigm + Study Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Paradigma Analítico
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PARADIGM_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setParadigm(opt.id)}
                  title={opt.hint}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    paradigm === opt.id
                      ? "bg-accent/10 border-accent text-accent"
                      : "bg-subtle/50 border-border text-muted hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {paradigm === "species_1_5" && (
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-muted mr-1">Especie:</span>
                {([1, 2, 3, 4, 5] as SpeciesLevel[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpecies(sp)}
                    className={`w-7 h-7 rounded-md text-xs font-bold border cursor-pointer ${
                      species === sp
                        ? "bg-accent text-white border-accent"
                        : "bg-surface border-border text-ink hover:border-accent"
                    }`}
                  >
                    {sp}ª
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Estudio Base (Editable por compás)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {twoVoicePresets.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => selectStudy(st.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                    studyId === st.id
                      ? "bg-surface border-accent text-accent font-semibold shadow-xs"
                      : "bg-subtle/50 border-border text-ink hover:border-accent/50"
                  }`}
                >
                  {st.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bar-by-Bar Voice Editor & Inversion Preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2">
          {lowerNotes.map((lo, idx) => {
            const hi = upperNotes[idx] ?? lo + 12;
            const invLo = comparative.invertedLower[idx];
            const invHi = comparative.invertedUpper[idx];
            const isFifthAlert = comparative.fifthToFourthBars.includes(idx);
            const isActive = activeCpBar === idx;

            return (
              <div
                key={idx}
                className={`rounded-xl p-2.5 border text-center space-y-2 transition-all ${
                  isActive
                    ? "bg-accent/10 border-accent ring-2 ring-accent/30"
                    : isFifthAlert
                    ? "bg-amber-500/10 border-amber-500/40"
                    : "bg-subtle/40 border-border"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] text-muted font-semibold">
                  <span>c.{idx + 1}</span>
                  {isFifthAlert && (
                    <span className="text-amber-700 dark:text-amber-300 font-bold">
                      5ª→4ª
                    </span>
                  )}
                </div>

                {/* Upper Voice */}
                <div className="space-y-0.5">
                  <div className="text-[10px] text-muted">Sup.</div>
                  <div className="flex items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => shiftVoiceNote("upper", idx, -1)}
                      className="w-5 h-5 rounded bg-surface border border-border text-[11px] hover:border-accent cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono text-xs font-bold text-ink min-w-[28px]">
                      {formatMidiShort(hi)}
                    </span>
                    <button
                      type="button"
                      onClick={() => shiftVoiceNote("upper", idx, 1)}
                      className="w-5 h-5 rounded bg-surface border border-border text-[11px] hover:border-accent cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Lower Voice */}
                <div className="space-y-0.5">
                  <div className="text-[10px] text-muted">Inf.</div>
                  <div className="flex items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => shiftVoiceNote("lower", idx, -1)}
                      className="w-5 h-5 rounded bg-surface border border-border text-[11px] hover:border-accent cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono text-xs font-semibold text-accent min-w-[28px]">
                      {formatMidiShort(lo)}
                    </span>
                    <button
                      type="button"
                      onClick={() => shiftVoiceNote("lower", idx, 1)}
                      className="w-5 h-5 rounded bg-surface border border-border text-[11px] hover:border-accent cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="pt-1 border-t border-border/70 text-[10px] text-muted font-mono">
                  Inv: {formatMidiShort(invHi)}/{formatMidiShort(invLo)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Analytics: Hindemith Curve + Diagnostics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 bg-subtle/40 border border-border rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-ink mb-2">
              <span className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-accent" />
                Curva de Tensión Interválica (Hindemith)
              </span>
              <span className="text-[11px] font-mono text-muted">
                0 (8ª) → 5 (2ªm)
              </span>
            </div>
            <svg viewBox="0 0 360 86" className="w-full h-24 overflow-visible">
              <line x1="16" y1="74" x2="344" y2="74" stroke="currentColor" strokeOpacity="0.15" />
              <line x1="16" y1="43" x2="344" y2="43" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 3" />
              <line x1="16" y1="12" x2="344" y2="12" stroke="currentColor" strokeOpacity="0.15" />
              {curveSvg.polyline && (
                <polyline
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={curveSvg.polyline}
                />
              )}
              {curveSvg.coords.map((c, i) => (
                <g key={i}>
                  <circle cx={c.x} cy={c.y} r="3.5" fill="#6366f1" />
                  <text
                    x={c.x}
                    y={c.y - 7}
                    textAnchor="middle"
                    fontSize="9"
                    fill="currentColor"
                    opacity="0.7"
                  >
                    {c.val.toFixed(1)}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="lg:col-span-7 space-y-2">
            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-subtle border border-border text-xs font-semibold text-ink">
                Puntuación Fux: {fuxJudgment.score}/100
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-subtle border border-border text-xs font-semibold text-ink">
                Contrario + Oblicuo: {comparative.contraryObliquePct}%
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-subtle border border-border text-xs font-semibold text-ink">
                Eje Simétrico: {comparative.axisSymmetryHits}/{lowerNotes.length}
              </span>
            </div>

            <div className="space-y-1.5">
              {comparative.notes.map((n, i) => (
                <div
                  key={i}
                  className={`text-xs px-3 py-2 rounded-lg border flex items-start gap-2 ${
                    n.includes("Atención")
                      ? "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
                      : "bg-subtle/50 border-border text-ink"
                  }`}
                >
                  {n.includes("Atención") && (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  )}
                  <span>{n}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION B: Genre Idiomatic Counterlines */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-accent text-xs font-semibold uppercase tracking-wider">
              <Music2 className="w-4 h-4" />
              Contracantos por Género
            </div>
            <h3 className="font-display text-xl font-bold text-ink mt-1">
              {genreResult.title}
            </h3>
            <p className="text-xs text-muted mt-1">{genreResult.summary}</p>
          </div>

          <button
            type="button"
            onClick={playGenreDemo}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              genrePlaying
                ? "bg-rose-500 text-white"
                : "bg-accent text-white hover:bg-accent/90"
            }`}
          >
            {genrePlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {genrePlaying ? "Detener Dúo" : "Reproducir Dúo"}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {GENRE_OPTIONS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  clearTimers();
                  setGenre(g.id);
                  setProgressionInput(g.defaultProg);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  genre === g.id
                    ? "bg-accent text-white border-accent"
                    : "bg-subtle/60 border-border text-ink hover:border-accent"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-md">
            <input
              type="text"
              value={progressionInput}
              onChange={(e) => setProgressionInput(e.target.value)}
              placeholder="Ej: Dm9 | G13 | Cmaj9 | A7alt"
              aria-label="Progresión de acordes para contracanto"
              className="w-full px-3 py-2 rounded-xl bg-subtle/60 border border-border text-xs font-mono text-ink"
            />
            <span className="px-2.5 py-1.5 rounded-lg bg-subtle border border-border text-[11px] font-semibold text-muted whitespace-nowrap">
              {genreResult.timeSignature}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {genreResult.bars.map((bar) => (
            <div
              key={bar.barIndex}
              className={`rounded-xl p-3.5 border space-y-2.5 transition-all ${
                activeGenreBar === bar.barIndex
                  ? "bg-accent/10 border-accent ring-2 ring-accent/30"
                  : "bg-subtle/40 border-border"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink">
                  c.{bar.barIndex + 1} · {bar.chordSymbol}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    bar.leadMidis.forEach((l, i) => {
                      const c =
                        bar.counterMidis[Math.min(i, bar.counterMidis.length - 1)];
                      window.setTimeout(() => playChord([c, l], 0.4, 0.01), i * 300);
                    });
                  }}
                  className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                >
                  Oír
                </button>
              </div>

              <div className="space-y-1 font-mono text-xs">
                <div>
                  <span className="text-[10px] text-muted mr-1.5">Lead:</span>
                  <span className="text-ink font-semibold">
                    {bar.leadMidis.map(formatMidiShort).join(" · ")}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-muted mr-1.5">Contra:</span>
                  <span className="text-accent font-semibold">
                    {bar.counterMidis.map(formatMidiShort).join(" · ")}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-muted leading-snug border-t border-border/70 pt-2">
                <div className="font-semibold text-ink">{bar.rhythmNote}</div>
                <div className="mt-0.5">{bar.styleExplanation}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
