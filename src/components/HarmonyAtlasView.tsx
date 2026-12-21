import { useMemo, useState } from "react";
import { Play, Search, ArrowRight, Sparkles, Compass, Music2, Layers, SlidersHorizontal, BookOpen } from "lucide-react";
import { HTML_ARCHIVE, NOTE_NAMES_ES_SHARP } from "../data/htmlArchive";
import {
  DIATONIC_NEUTRAL_THIRD_TABLE,
  FIGURED_BASS_TABLE,
  JUST_CHORD_TUNINGS,
  KEY_SIGNATURES_12,
  NEO_RIEMANN_MAJOR,
  NEO_RIEMANN_MINOR,
  VOICINGS_GUIDE_12
} from "../data/auditExtras";
import {
  playChord,
  playFreqChord,
  playFreqNote,
  playPianoNote,
  playTimedSequence
} from "../lib/audio";
import type { PracticeConfig } from "../lib/data";
import { usePractice } from "../context/PracticeContext";
import { StandardsLensPanel } from "./StandardsLensPanel";

export type AtlasSubTab =
  | "escalas"
  | "acordes"
  | "estandares"
  | "progresiones"
  | "generos"
  | "ciclos"
  | "afinacion"
  | "espejo"
  | "abstracta"
  | "guia";

interface HarmonyAtlasViewProps {
  initialSubTab?: AtlasSubTab;
  onStartPractice: (config: PracticeConfig) => void;
  onOpenSection: (id: string) => void;
}

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const SUB_TABS: Array<{ id: AtlasSubTab; label: string }> = [
  { id: "estandares", label: "Estándares & Rearm. (10)" },
  { id: "escalas", label: "Escalas (80)" },
  { id: "acordes", label: "Acordes e inversiones" },
  { id: "progresiones", label: "Progresiones (48)" },
  { id: "generos", label: "Géneros (32)" },
  { id: "ciclos", label: "Ciclos (11)" },
  { id: "afinacion", label: "Afinación & 24-EDO" },
  { id: "espejo", label: "Espejo & Negativa" },
  { id: "abstracta", label: "Abstracta & Sets" },
  { id: "guia", label: "Guía (5 cap.)" }
];

const JUST_RATIOS: Array<{ label: string; semi: number; num: number; den: number }> = [
  { label: "Unísono", semi: 0, num: 1, den: 1 },
  { label: "2ª menor", semi: 1, num: 16, den: 15 },
  { label: "2ª mayor", semi: 2, num: 9, den: 8 },
  { label: "3ª menor", semi: 3, num: 6, den: 5 },
  { label: "3ª mayor", semi: 4, num: 5, den: 4 },
  { label: "4ª justa", semi: 5, num: 4, den: 3 },
  { label: "Tritono", semi: 6, num: 45, den: 32 },
  { label: "5ª justa", semi: 7, num: 3, den: 2 },
  { label: "6ª menor", semi: 8, num: 8, den: 5 },
  { label: "6ª mayor", semi: 9, num: 5, den: 3 },
  { label: "7ª menor", semi: 10, num: 9, den: 5 },
  { label: "7ª mayor", semi: 11, num: 15, den: 8 },
  { label: "Octava", semi: 12, num: 2, den: 1 }
];

const PYTH_RATIOS: Array<{ label: string; semi: number; ratio: number; labelRatio: string }> = [
  { label: "Unísono", semi: 0, ratio: 1, labelRatio: "1/1" },
  { label: "2ª mayor", semi: 2, ratio: 9 / 8, labelRatio: "9/8" },
  { label: "3ª mayor", semi: 4, ratio: 81 / 64, labelRatio: "81/64" },
  { label: "4ª justa", semi: 5, ratio: 4 / 3, labelRatio: "4/3" },
  { label: "5ª justa", semi: 7, ratio: 3 / 2, labelRatio: "3/2" },
  { label: "6ª mayor", semi: 9, ratio: 27 / 16, labelRatio: "27/16" },
  { label: "7ª mayor", semi: 11, ratio: 243 / 128, labelRatio: "243/128" },
  { label: "Octava", semi: 12, ratio: 2, labelRatio: "2/1" }
];

const ARCHIVE_TO_SCALE_PRESET: Record<string, string> = {
  may: "ionian",
  mnat: "aeolian",
  marm: "harmmin",
  mmel: "melmin",
  Marm: "harmmaj",
  dbl: "dblharm",
  hmen: "hungmin",
  hmay: "hungmaj",
  nmen: "neapmin",
  nmay: "neapmaj",
  dor: "dorian",
  fri: "phrygian",
  lid: "lydian",
  mix: "mixolydian",
  loc: "locrian",
  pM: "pentmaj",
  pm: "pentmin",
  blu: "blues",
  ldo: "lyddom",
  alt: "altered",
  frd: "phrygdom",
  ton: "wholetone",
  dis: "dimhw",
  aum: "augmented",
  bbM: "bebopmaj",
  bbd: "bebopdom",
  bbm: "bebopmin",
  cro: "chromatic"
};

function norm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function playScaleSemitones(rootPc: number, semis: number[]) {
  const base = 60 + mod12(rootPc);
  const full = semis[semis.length - 1] === 12 ? semis : [...semis, 12];
  playTimedSequence(
    full.map((s, idx) => ({ midis: [base + s], duration: 0.42, offset: idx * 0.24 }))
  );
}

function mirrorSemitones(semis: number[]): number[] {
  return [...new Set(semis.map((s) => mod12(-s)))].sort((a, b) => a - b);
}

// Compute Forte-style prime form and interval-class vector for pitch-class set
function computeSetAnalysis(pcs: number[]) {
  const sorted = [...new Set(pcs.map(mod12))].sort((a, b) => a - b);
  if (sorted.length === 0) {
    return { sorted: [], normal: [], prime: [], icv: [0, 0, 0, 0, 0, 0], complement: [] };
  }
  const rotations = (arr: number[]) =>
    arr.map((_, i) => arr.map((__, j) => mod12(arr[(i + j) % arr.length] - arr[i])));
  const packScore = (a: number[]) => {
    const span = a[a.length - 1];
    return [span, ...a.slice(0).reverse()];
  };
  const compare = (a: number[], b: number[]) => {
    const sa = packScore(a);
    const sb = packScore(b);
    for (let i = 0; i < sa.length; i++) {
      if (sa[i] !== sb[i]) return sa[i] - sb[i];
    }
    return 0;
  };
  const normalRots = rotations(sorted).sort(compare);
  const inv = sorted.map((p) => mod12(12 - p)).sort((a, b) => a - b);
  const invRots = rotations(inv).sort(compare);
  const normal = normalRots[0];
  const prime = compare(normalRots[0], invRots[0]) <= 0 ? normalRots[0] : invRots[0];

  const icv = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const d = mod12(sorted[j] - sorted[i]);
      const ic = Math.min(d, 12 - d);
      if (ic >= 1 && ic <= 6) icv[ic - 1]++;
    }
  }
  const complement = Array.from({ length: 12 }, (_, i) => i).filter((p) => !sorted.includes(p));
  return { sorted, normal, prime, icv, complement };
}

export function HarmonyAtlasView({
  initialSubTab = "escalas",
  onStartPractice,
  onOpenSection
}: HarmonyAtlasViewProps) {
  const { launchPractice } = usePractice();
  const [subTab, setSubTab] = useState<AtlasSubTab>(initialSubTab);
  const [rootPc, setRootPc] = useState(0);
  const [query, setQuery] = useState("");
  const [scaleBank, setScaleBank] = useState<"basicas" | "catalogo" | "messiaen">("basicas");
  const [selectedFamily, setSelectedFamily] = useState<string>("todas");
  const [selectedCycleId, setSelectedCycleId] = useState<string>(HTML_ARCHIVE.cycleDefs[3]?.id ?? "4jus");
  const [selectedAfMode, setSelectedAfMode] = useState<"arm" | "justa" | "pit" | "edo24" | "acordes">("justa");
  const [mirrorScaleIdx, setMirrorScaleIdx] = useState(0);
  const [mirrorChordIdx, setMirrorChordIdx] = useState(0);
  const [setPcs, setSetPcs] = useState<number[]>([0, 4, 7]);
  const [secondKeyPc, setSecondKeyPc] = useState<number>(7);
  const [nrMode, setNrMode] = useState<"maj" | "min">("maj");
  const [guiaIdx, setGuiaIdx] = useState(0);

  const rootFreq = 261.6256 * Math.pow(2, rootPc / 12);

  const filteredBasicas = useMemo(() => {
    const q = norm(query.trim());
    return HTML_ARCHIVE.scaleTypes.filter((s) =>
      !q ? true : norm(`${s.label} ${s.name} ${s.deg} ${s.der}`).includes(q)
    );
  }, [query]);

  const filteredCatalog = useMemo(() => {
    const q = norm(query.trim());
    return HTML_ARCHIVE.catalog.filter((s) =>
      !q
        ? true
        : norm(`${s.c} ${s.n} ${s.alt ?? ""} ${s.tags.join(" ")} ${s.g} ${s.m.map((m) => m[0]).join(" ")}`).includes(q)
    );
  }, [query]);

  const filteredProgressions = useMemo(() => {
    const q = norm(query.trim());
    return HTML_ARCHIVE.progressions.filter((p) =>
      !q ? true : norm(`${p.label} ${p.title} ${p.desc}`).includes(q)
    );
  }, [query]);

  const filteredGeneros = useMemo(() => {
    const q = norm(query.trim());
    return HTML_ARCHIVE.generos.filter((g) => {
      if (selectedFamily !== "todas") {
        const famObj = HTML_ARCHIVE.familias.find(
          (f) => (f.id ?? f.n ?? f.name ?? f.t ?? f.label) === selectedFamily
        );
        const famText = norm(JSON.stringify(famObj ?? ""));
        if (famObj && !famText.includes(norm(g.tag)) && !norm(`${g.titulo} ${g.subtitulo}`).includes(norm(selectedFamily))) {
          // soft fallback via tags array if present
          const famTags = Array.isArray(famObj.tags) ? famObj.tags.map(norm) : [];
          if (famTags.length > 0 && !famTags.some((t) => norm(g.tag).includes(t) || t.includes(norm(g.tag)))) {
            return false;
          }
        }
      }
      if (!q) return true;
      return norm(`${g.tag} ${g.titulo} ${g.subtitulo} ${g.mecanica} ${g.referentes ?? ""}`).includes(q);
    });
  }, [query, selectedFamily]);

  const activeCycle =
    HTML_ARCHIVE.cycleDefs.find((c) => c.id === selectedCycleId) ?? HTML_ARCHIVE.cycleDefs[0];

  const setAnalysis = useMemo(() => computeSetAnalysis(setPcs), [setPcs]);
  const compatibleMajorKeys = useMemo(() => {
    if (setPcs.length === 0) return [];
    return Array.from({ length: 12 }, (_, k) => {
      const scaleSet = MAJOR_SCALE.map((d) => mod12(k + d));
      return {
        pc: k,
        ok: setPcs.every((p) => scaleSet.includes(mod12(p))),
        matches: setPcs.filter((p) => scaleSet.includes(mod12(p))).length
      };
    }).filter((x) => x.ok);
  }, [setPcs]);

  const commonNotesTwoKeys = useMemo(() => {
    const a = MAJOR_SCALE.map((d) => mod12(rootPc + d));
    const b = MAJOR_SCALE.map((d) => mod12(secondKeyPc + d));
    return a.filter((p) => b.includes(p));
  }, [rootPc, secondKeyPc]);

  const playProgressionObj = (steps: Array<{ degree: number; formula: number[] }>) => {
    playTimedSequence(
      steps.map((st, idx) => {
        const chordRoot = 48 + mod12(rootPc + MAJOR_SCALE[st.degree % 7]);
        return {
          midis: st.formula.map((f) => chordRoot + f),
          duration: 1.05,
          offset: idx * 0.95
        };
      })
    );
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-10 pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink">
            Atlas Armónico y Herramientas
          </h1>
          <p className="mt-2 text-sm md:text-[15px] text-muted max-w-3xl">
            Todas las bibliotecas y módulos interactivos del catálogo completo: 80 escalas (incl. Messiaen), 15 acordes + 10 usos de inversiones, 48 progresiones, 32 géneros, 11 ciclos, afinación/24-EDO, armonía negativa, Set Theory y la guía de 5 capítulos.
          </p>
        </div>

        {/* Global tonic selector */}
        <div className="flex flex-col gap-1 shrink-0">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Tónica activa: <span className="text-accent">{NOTE_NAMES_ES_SHARP[rootPc]}</span>
          </span>
          <div className="flex flex-wrap gap-1">
            {NOTE_NAMES_ES_SHARP.map((n, pc) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setRootPc(pc);
                  playPianoNote(60 + pc, 0.45);
                }}
                className={`px-2 py-1 text-xs rounded-md font-medium cursor-pointer transition-colors ${
                  rootPc === pc
                    ? "bg-accent text-white font-semibold"
                    : "bg-subtle text-ink hover:bg-line"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="py-4 border-b border-line flex flex-wrap gap-1.5">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setSubTab(t.id);
              setQuery("");
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              subTab === t.id
                ? "bg-accent text-white"
                : "bg-surface border border-line text-ink hover:border-accent/60"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. ESCALAS (28 + 45 + 7 Messiaen = 80) */}
      {subTab === "escalas" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 p-1 bg-subtle rounded-lg self-start">
              <button
                type="button"
                onClick={() => setScaleBank("basicas")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  scaleBank === "basicas" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                Básicas y modos ({HTML_ARCHIVE.scaleTypes.length})
              </button>
              <button
                type="button"
                onClick={() => setScaleBank("catalogo")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  scaleBank === "catalogo" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                Catálogo completo ({HTML_ARCHIVE.catalog.length})
              </button>
              <button
                type="button"
                onClick={() => setScaleBank("messiaen")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  scaleBank === "messiaen" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                Modos de Messiaen ({HTML_ARCHIVE.messiaen.length})
              </button>
            </div>

            {scaleBank !== "messiaen" && (
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar escala, modo, espejo…"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
              </div>
            )}
          </div>

          {scaleBank === "basicas" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBasicas.map((sc) => {
                const notes = sc.f.map((semi) => NOTE_NAMES_ES_SHARP[mod12(rootPc + semi)]);
                const presetId = ARCHIVE_TO_SCALE_PRESET[sc.id] ?? "ionian";
                return (
                  <div
                    key={sc.id}
                    className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-ink">{sc.label}</h3>
                        <p className="text-[11px] font-mono text-accent">{sc.deg}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => playScaleSemitones(rootPc, sc.f)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span>Oír</span>
                      </button>
                    </div>
                    <p className="text-xs font-medium text-ink/90 bg-subtle px-2.5 py-1.5 rounded-lg">
                      {notes.join(" · ")}
                    </p>
                    <p className="text-xs text-muted leading-relaxed flex-1">{sc.der}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          launchPractice({
                            title: `Atlas: ${sc.label}`,
                            rootPitchClass: rootPc,
                            scaleIntervals: sc.f.filter((v) => v < 12),
                            scaleName: sc.label,
                            instrument: "piano_88",
                            octaves: 1,
                            movementPattern: "linear_up_down",
                            bpm: 90,
                            atrilMode: true
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Llevar a Cabina (Modo Atril)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onStartPractice({
                            tab: "piano",
                            explorerMode: "escala",
                            rootPc,
                            presetId,
                            viewMode: "ambos",
                            label: `Escala ${sc.label}`
                          })
                        }
                        className="text-[11px] font-semibold text-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Piano y Mástil</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {scaleBank === "catalogo" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCatalog.map((sc) => {
                const primary = sc.m[0];
                const semis = primary ? primary[2] : [0, 2, 4, 7, 9];
                return (
                  <div
                    key={sc.c}
                    className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono text-muted">{sc.c}</span>
                        <h3 className="font-display text-lg font-semibold text-ink">{sc.n}</h3>
                        {sc.alt && <p className="text-[11px] text-muted">{sc.alt}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => playScaleSemitones(rootPc, semis)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span>Oír</span>
                      </button>
                    </div>
                    <p className="text-xs text-ink/85">
                      <strong>Notas ({NOTE_NAMES_ES_SHARP[rootPc]}):</strong>{" "}
                      {semis.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" · ")}
                    </p>
                    <p className="text-[11px] text-muted">
                      <strong>Espejo:</strong> {sc.ef} · <strong>Grados clave:</strong> {sc.g} ·{" "}
                      <strong>Fuente:</strong> {sc.src}
                    </p>
                    {sc.m.length > 0 && (
                      <div className="mt-1 border-t border-line pt-2 space-y-1">
                        {sc.m.slice(0, 4).map(([mName, mDeg, mSemis], idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 text-xs text-muted"
                          >
                            <span className="truncate">
                              <span className="text-ink font-medium">{mName}</span> · {mDeg}
                            </span>
                            <button
                              type="button"
                              onClick={() => playScaleSemitones(rootPc, mSemis)}
                              className="text-[11px] text-accent font-semibold hover:underline cursor-pointer shrink-0"
                            >
                              ▶ Oír
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        launchPractice({
                          title: `Atlas: ${sc.n}`,
                          rootPitchClass: rootPc,
                          scaleIntervals: semis.filter((v) => v < 12),
                          scaleName: sc.n,
                          instrument: "piano_88",
                          octaves: 1,
                          movementPattern: "linear_up_down",
                          bpm: 88,
                          atrilMode: true
                        })
                      }
                      className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md cursor-pointer self-start transition-colors"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Llevar a Cabina (Modo Atril)</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {scaleBank === "messiaen" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {HTML_ARCHIVE.messiaen.map((m) => {
                const semis: number[] = [0];
                let acc = 0;
                for (const step of m.pat) {
                  acc += step;
                  if (acc < 12) semis.push(acc);
                }
                return (
                  <div
                    key={m.n}
                    className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                          Modo {m.n} · {m.rep} transposiciones posibles
                        </p>
                        <h3 className="font-display text-xl font-semibold text-ink">{m.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => playScaleSemitones(rootPc, semis)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span>Oír</span>
                      </button>
                    </div>
                    <p className="text-xs font-mono text-muted">
                      Patrón de semitonos: [{m.pat.join(" – ")}]
                    </p>
                    <p className="text-xs text-ink/90 bg-subtle px-3 py-2 rounded-lg">
                      {semis.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" · ")}
                    </p>
                    <p className="text-xs text-muted leading-relaxed">{m.note}</p>
                    <button
                      type="button"
                      onClick={() =>
                        launchPractice({
                          title: `Messiaen Modo ${m.n}: ${m.name}`,
                          rootPitchClass: rootPc,
                          scaleIntervals: semis,
                          scaleName: m.name,
                          instrument: "piano_88",
                          octaves: 1,
                          movementPattern: "linear_up_down",
                          bpm: 84,
                          atrilMode: true
                        })
                      }
                      className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md cursor-pointer self-start transition-colors"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Llevar a Cabina (Modo Atril)</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. ACORDES (15) & INVERSIONES (10 usos) */}
      {subTab === "acordes" && (
        <div className="mt-6 space-y-8">
          <section>
            <h2 className="font-display text-2xl font-semibold text-ink mb-3 flex items-center gap-2">
              <Music2 className="w-5 h-5 text-accent" />
              <span>15 Estructuras de acorde en {NOTE_NAMES_ES_SHARP[rootPc]}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {HTML_ARCHIVE.chordTypes.map((ch) => {
                const midis = ch.formula.map((s) => 60 + mod12(rootPc) + s);
                return (
                  <div
                    key={ch.key}
                    className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-ink">
                          {NOTE_NAMES_ES_SHARP[rootPc]}
                          {ch.sym}
                        </h3>
                        <p className="text-xs text-muted">{ch.label}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => playChord(midis, 1.4, 0)}
                          className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer"
                        >
                          ▶
                        </button>
                        <button
                          type="button"
                          onClick={() => playChord(midis, 1.0, 0.14)}
                          className="px-2 py-1 text-xs font-medium bg-subtle text-ink rounded-lg hover:bg-line cursor-pointer"
                        >
                          Arp
                        </button>
                      </div>
                    </div>
                    <p className="text-xs font-medium text-ink/90">
                      {ch.formula.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" – ")}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-ink mb-1">
              10 Usos reales de las inversiones (el bajo como melodía)
            </h2>
            <p className="text-sm text-muted mb-4">
              Escuchá cómo el mismo acorde suena distinto según qué nota conduce el bajo.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {HTML_ARCHIVE.invUsos.map((inv, idx) => (
                <div
                  key={idx}
                  className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-[15px] text-ink">
                      {idx + 1}. {inv.t}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const seq = inv.st.map(([deg, q, invPos], i) => {
                          const bassBase = 48 + mod12(rootPc + MAJOR_SCALE[deg % 7]);
                          const triad = q === 0 ? [0, 4, 7] : [0, 3, 7];
                          const voiced = triad.map((t, ti) =>
                            ti < invPos ? bassBase + t + 12 : bassBase + t
                          );
                          return { midis: voiced.sort((a, b) => a - b), duration: 0.72, offset: i * 0.62 };
                        });
                        playTimedSequence(seq);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      <span>Oír</span>
                    </button>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{inv.x}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {inv.st.map(([deg, , invPos], si) => {
                      const chordPc = mod12(rootPc + MAJOR_SCALE[deg % 7]);
                      const roman = ["I", "ii", "iii", "IV", "V", "vi", "vii°"][deg % 7];
                      const invTag = invPos === 0 ? "" : invPos === 1 ? "/3" : "/5";
                      return (
                        <span
                          key={si}
                          className="text-[11px] font-mono px-2 py-0.5 bg-subtle rounded text-ink"
                        >
                          {roman}
                          {invTag} ({NOTE_NAMES_ES_SHARP[chordPc]})
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Bajo cifrado e inversiones */}
          <section className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Bajo cifrado e inversiones (cifrado clásico y americano)
              </h2>
              <p className="text-xs text-muted mt-1">
                Compará de dónde salen los números del bajo cifrado (3, 4, 5, 6) según la nota que queda en el bajo. Tocá cualquier fila para escucharla.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-subtle text-muted">
                  <tr>
                    <th className="text-left p-2.5">Estado</th>
                    <th className="text-left p-2.5">En el bajo</th>
                    <th className="text-left p-2.5">Notas</th>
                    <th className="text-left p-2.5">Intervalos sobre el bajo</th>
                    <th className="text-left p-2.5">Cifrado completo</th>
                    <th className="text-left p-2.5">Abreviado</th>
                    <th className="text-left p-2.5">Americano</th>
                    <th className="text-right p-2.5">Audio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {FIGURED_BASS_TABLE.map((fb) => (
                    <tr key={fb.state} className="hover:bg-canvas">
                      <td className="p-2.5 font-semibold text-ink">{fb.state}</td>
                      <td className="p-2.5 text-muted">{fb.bass}</td>
                      <td className="p-2.5 font-mono text-ink">{fb.notes}</td>
                      <td className="p-2.5 text-muted">{fb.intervals}</td>
                      <td className="p-2.5 font-mono font-semibold text-accent">{fb.fullCipher}</td>
                      <td className="p-2.5 font-mono font-semibold text-ink">{fb.shortCipher}</td>
                      <td className="p-2.5 font-mono text-ink">{fb.american}</td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => playChord(fb.midis.map((m) => m + rootPc), 1.3)}
                          className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded cursor-pointer"
                        >
                          ▶
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* 2B. ESTÁNDARES & LENTE DE REARMONIZACIÓN (10) */}
      {subTab === "estandares" && (
        <StandardsLensPanel
          rootPc={rootPc}
          onChangeRootPc={setRootPc}
          onStartPractice={onStartPractice}
        />
      )}

      {/* 3. PROGRESIONES (48) */}
      {subTab === "progresiones" && (
        <div className="mt-6 space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar progresión (tango, coltrane, bossa, cumbia, flamenco…)"
              className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredProgressions.map((pr) => (
              <div
                key={pr.id}
                className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                      {pr.label}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-ink">{pr.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => playProgressionObj(pr.steps)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer shrink-0"
                  >
                    <Play className="w-3 h-3" />
                    <span>Oír</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {pr.steps.map((st, idx) => {
                    const cPc = mod12(rootPc + MAJOR_SCALE[st.degree % 7]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          playChord(
                            st.formula.map((f) => 48 + cPc + f),
                            1.2
                          )
                        }
                        className="px-2 py-1 text-xs bg-subtle hover:bg-accent-soft hover:text-accent rounded-md font-mono cursor-pointer transition-colors"
                      >
                        <span className="font-semibold">{st.numeral}</span>{" "}
                        <span className="text-muted">
                          {NOTE_NAMES_ES_SHARP[cPc]}
                          {st.type}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted leading-relaxed">{pr.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. GÉNEROS (32 en 8 familias) */}
      {subTab === "generos" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedFamily("todas")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  selectedFamily === "todas"
                    ? "bg-accent text-white"
                    : "bg-subtle text-ink hover:bg-line"
                }`}
              >
                Todas ({HTML_ARCHIVE.generos.length})
              </button>
              {HTML_ARCHIVE.familias.map((f, i) => {
                const label = String(f.label ?? f.n ?? f.name ?? f.t ?? `Familia ${i + 1}`);
                const key = String(f.id ?? label);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedFamily(key)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      selectedFamily === key
                        ? "bg-accent text-white"
                        : "bg-subtle text-ink hover:bg-line"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar género o referente…"
                className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGeneros.map((g, idx) => (
              <div
                key={idx}
                className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-2"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                  {g.tag}
                </span>
                <h3 className="font-display text-xl font-semibold text-ink">{g.titulo}</h3>
                <p className="text-xs font-medium text-muted">{g.subtitulo}</p>
                <p className="text-xs text-ink/90 leading-relaxed mt-1">{g.mecanica}</p>
                {g.progresiones?.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-line flex flex-wrap gap-1.5">
                    {g.progresiones.slice(0, 4).map((pLabel, pi) => {
                      const matched = HTML_ARCHIVE.progressions.find(
                        (p) => p.id === g.progIds?.[pi] || norm(p.title).includes(norm(pLabel))
                      );
                      return (
                        <button
                          key={pi}
                          type="button"
                          onClick={() => matched && playProgressionObj(matched.steps)}
                          className={`px-2.5 py-1 text-[11px] rounded-md border ${
                            matched
                              ? "border-accent/40 bg-accent-soft text-accent font-semibold cursor-pointer hover:bg-accent hover:text-white transition-colors"
                              : "border-line bg-subtle text-muted cursor-default"
                          }`}
                        >
                          {matched ? "▶ " : ""}
                          {pLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. CICLOS SIMÉTRICOS (11) */}
      {subTab === "ciclos" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {HTML_ARCHIVE.cycleDefs.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCycleId(c.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  selectedCycleId === c.id
                    ? "bg-accent text-white"
                    : "bg-surface border border-line text-ink hover:border-accent"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink flex items-center gap-2">
                  <Compass className="w-5 h-5 text-accent" />
                  <span>{activeCycle.label}</span>
                </h2>
                <p className="text-xs text-muted mt-1">
                  {activeCycle.groups.length === 1
                    ? "Este intervalo recorre las 12 tonalidades en un solo ciclo cerrado."
                    : `Este intervalo divide las 12 tonalidades en ${activeCycle.groups.length} ciclos cerrados independientes.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeCycle.groups.map((grp, gi) => (
                <div key={gi} className="bg-canvas border border-line rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-accent">
                      {grp.name || "Ciclo único"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const nameToPc: Record<string, number> = {
                          Do: 0, "Do#": 1, Reb: 1, Re: 2, Mib: 3, "Re#": 3, Mi: 4,
                          Fa: 5, "Fa#": 6, Solb: 6, Sol: 7, "Sol#": 8, Lab: 8, La: 9,
                          Sib: 10, "La#": 10, Si: 11
                        };
                        playTimedSequence(
                          grp.notes.map((n, idx) => ({
                            midis: [60 + (nameToPc[n] ?? 0)],
                            duration: 0.45,
                            offset: idx * 0.34
                          }))
                        );
                      }}
                      className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                    >
                      ▶ Oír ciclo
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {grp.notes.map((n, ni) => (
                      <span
                        key={ni}
                        className="px-2.5 py-1 text-xs font-semibold bg-surface border border-line rounded-md text-ink"
                      >
                        {n}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Armaduras y relativas menores (12 tonalidades) */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Armaduras y Relativas Menores (12 tonalidades)
              </h2>
              <p className="text-xs text-muted mt-1">
                Ordenadas por el círculo de quintas. Tocá cualquier tonalidad para activar esa tónica y escuchar su tónica mayor.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-subtle text-muted">
                  <tr>
                    <th className="text-left p-2.5">Mayor</th>
                    <th className="text-left p-2.5">Relativa menor</th>
                    <th className="text-left p-2.5">Armadura</th>
                    <th className="text-left p-2.5">Alteraciones</th>
                    <th className="text-right p-2.5">Oír I + vi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {KEY_SIGNATURES_12.map((k) => (
                    <tr key={k.major} className="hover:bg-canvas">
                      <td className="p-2.5 font-semibold text-ink">{k.major}</td>
                      <td className="p-2.5 text-muted">{k.relativeMinor}</td>
                      <td className="p-2.5 font-mono text-accent font-semibold">{k.signature}</td>
                      <td className="p-2.5 font-mono text-ink/90">{k.accidentals}</td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setRootPc(k.rootPc);
                            playTimedSequence([
                              { midis: [60 + k.rootPc, 64 + k.rootPc, 67 + k.rootPc], offset: 0, duration: 0.7 },
                              { midis: [57 + k.rootPc, 60 + k.rootPc, 64 + k.rootPc], offset: 0.72, duration: 0.9 }
                            ]);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold bg-accent-soft text-accent hover:bg-accent hover:text-white rounded cursor-pointer transition-colors"
                        >
                          ▶
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. AFINACIÓN, SERIE ARMÓNICA, PITAGÓRICA & 24-EDO */}
      {subTab === "afinacion" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["arm", "Serie armónica (1–16)"],
                ["justa", "Justa vs Temperada (Hz y cents)"],
                ["pit", "Pitagórica (quintas puras)"],
                ["edo24", "Cuartos de tono (24-EDO)"],
                ["acordes", "Acordes justos & 3ª neutra"]
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedAfMode(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  selectedAfMode === id
                    ? "bg-accent text-white"
                    : "bg-surface border border-line text-ink hover:border-accent"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {selectedAfMode === "arm" && (
            <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Serie armónica sobre {NOTE_NAMES_ES_SHARP[rootPc]} ({(rootFreq / 2).toFixed(1)} Hz)
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const base = rootFreq / 2;
                    Array.from({ length: 12 }, (_, i) => i + 1).forEach((n, idx) =>
                      playFreqNote(base * n, 0.55, idx * 0.28, 0.14)
                    );
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
                >
                  ▶ Oír 1–12
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                {Array.from({ length: 16 }, (_, i) => {
                  const n = i + 1;
                  const f = (rootFreq / 2) * n;
                  const midi = 69 + 12 * Math.log2(f / 440);
                  const noteName = NOTE_NAMES_ES_SHARP[mod12(Math.round(midi))];
                  const cents = Math.round((midi - Math.round(midi)) * 100);
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => playFreqNote(f, 0.9, 0, 0.18)}
                      className="p-2.5 bg-canvas hover:bg-accent-soft border border-line rounded-lg text-left cursor-pointer transition-colors"
                    >
                      <p className="text-[11px] font-mono text-muted">n={n}</p>
                      <p className="text-sm font-semibold text-ink">{noteName}</p>
                      <p className="text-[10px] text-accent">
                        {cents === 0 ? "0 c" : `${cents > 0 ? "+" : ""}${cents} c`}
                      </p>
                      <p className="text-[10px] text-muted">{f.toFixed(0)} Hz</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedAfMode === "justa" && (
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
              <div className="p-4 border-b border-line flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    Entonación Justa vs Temperamento Igual ({NOTE_NAMES_ES_SHARP[rootPc]})
                  </h2>
                  <p className="text-xs text-muted">
                    Compará los batidos del temperamento igual frente a la pureza de las razones enteras.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playFreqChord([rootFreq, rootFreq * (5 / 4), rootFreq * (3 / 2)], 1.6);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
                >
                  ▶ Tríada justa
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-subtle text-muted">
                    <tr>
                      <th className="text-left p-3">Intervalo</th>
                      <th className="text-left p-3">Razón</th>
                      <th className="text-right p-3">Justa (Hz)</th>
                      <th className="text-right p-3">Igual (Hz)</th>
                      <th className="text-right p-3">Dif. (cents)</th>
                      <th className="text-right p-3">Comparar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {JUST_RATIOS.map((r) => {
                      const fJust = rootFreq * (r.num / r.den);
                      const fEq = rootFreq * Math.pow(2, r.semi / 12);
                      const diff = 1200 * Math.log2(fJust / fEq);
                      return (
                        <tr key={r.label} className="hover:bg-canvas">
                          <td className="p-3 font-medium text-ink">{r.label}</td>
                          <td className="p-3 font-mono text-muted">
                            {r.num}/{r.den}
                          </td>
                          <td className="p-3 text-right font-mono">{fJust.toFixed(1)}</td>
                          <td className="p-3 text-right font-mono text-muted">{fEq.toFixed(1)}</td>
                          <td className="p-3 text-right font-mono text-accent">
                            {Math.abs(diff) < 0.1 ? "0" : `${diff > 0 ? "+" : ""}${diff.toFixed(1)}`}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => playFreqChord([rootFreq, fJust], 1.25)}
                              className="px-2 py-1 rounded bg-accent-soft text-accent font-semibold cursor-pointer"
                            >
                              Justa
                            </button>
                            <button
                              type="button"
                              onClick={() => playFreqChord([rootFreq, fEq], 1.25)}
                              className="px-2 py-1 rounded bg-subtle text-ink cursor-pointer"
                            >
                              Igual
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {selectedAfMode === "pit" && (
            <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
              <h2 className="font-display text-xl font-semibold text-ink">
                Afinación Pitagórica (cadena de quintas 3/2)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PYTH_RATIOS.map((p) => {
                  const fPyth = rootFreq * p.ratio;
                  const fEq = rootFreq * Math.pow(2, p.semi / 12);
                  const diff = 1200 * Math.log2(fPyth / fEq);
                  return (
                    <div key={p.label} className="bg-canvas border border-line rounded-lg p-3 space-y-2">
                      <p className="text-sm font-semibold text-ink">{p.label}</p>
                      <p className="text-xs font-mono text-muted">
                        Razón {p.labelRatio} · {diff >= 0 ? "+" : ""}
                        {diff.toFixed(1)} cents
                      </p>
                      <button
                        type="button"
                        onClick={() => playFreqChord([rootFreq, fPyth], 1.1)}
                        className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded cursor-pointer"
                      >
                        ▶ Escuchar
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {selectedAfMode === "edo24" && (
            <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    Escala de cuartos de tono (24-EDO)
                  </h2>
                  <p className="text-xs text-muted">
                    24 pasos iguales por octava (50 cents cada uno). Base de maqams árabes, música espectral y microtonal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    Array.from({ length: 25 }, (_, i) => i).forEach((step, idx) =>
                      playFreqNote(rootFreq * Math.pow(2, step / 24), 0.35, idx * 0.16, 0.16)
                    );
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
                >
                  ▶ Oír 24 pasos
                </button>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                {Array.from({ length: 24 }, (_, step) => {
                  const f = rootFreq * Math.pow(2, step / 24);
                  const isQuarter = step % 2 === 1;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => playFreqNote(f, 0.85, 0, 0.18)}
                      className={`p-2 rounded-lg border text-center cursor-pointer transition-colors ${
                        isQuarter
                          ? "bg-accent-soft border-accent/40 text-accent"
                          : "bg-canvas border-line text-ink hover:bg-subtle"
                      }`}
                    >
                      <p className="text-[11px] font-semibold">
                        {isQuarter ? `${step / 2} ¼` : NOTE_NAMES_ES_SHARP[mod12(rootPc + step / 2)]}
                      </p>
                      <p className="text-[10px] opacity-80">{step * 50} c</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedAfMode === "acordes" && (
            <div className="space-y-6">
              <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    Afinación de Acordes por Voz (razones acústicas puras)
                  </h2>
                  <p className="text-xs text-muted mt-1">
                    Ideal acústico en cents respecto al temperamento igual. La 7ª 7:4 (−31,2 c) es el color característico del blues y los cuartetos barbershop.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {JUST_CHORD_TUNINGS.map((ch) => (
                    <div key={ch.id} className="bg-canvas border border-line rounded-xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-sm text-ink">{ch.title}</h3>
                          <p className="font-mono text-[11px] text-accent">Razón {ch.ratio}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => playFreqChord(ch.voices.map((v) => rootFreq * v.ratioNum), 1.6)}
                          className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer"
                        >
                          ▶ Justo
                        </button>
                      </div>
                      <table className="w-full text-[11px]">
                        <thead className="text-muted border-b border-line">
                          <tr>
                            <th className="text-left py-1">Voz</th>
                            <th className="text-left py-1">Nota</th>
                            <th className="text-right py-1">Razón</th>
                            <th className="text-right py-1">Cents</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line/60">
                          {ch.voices.map((v) => (
                            <tr key={v.voice}>
                              <td className="py-1 text-ink">{v.voice}</td>
                              <td className="py-1 text-muted">{v.note}</td>
                              <td className="py-1 text-right font-mono">{v.ratio}</td>
                              <td className="py-1 text-right font-mono text-accent">{v.cents}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ink">
                      Progresión Afinada y Terceras Neutras (350 cents)
                    </h2>
                    <p className="text-xs text-muted mt-1">
                      Comparación grado a grado entre corrección justa por voz y terceras neutras equidistantes entre mayor (400 c) y menor (300 c).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playFreqChord(
                        [rootFreq, rootFreq * Math.pow(2, 350 / 1200), rootFreq * (3 / 2)],
                        1.7
                      )
                    }
                    className="px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
                  >
                    ▶ Oír tríada con 3ª neutra
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-subtle text-muted">
                      <tr>
                        <th className="text-left p-2.5">Grado</th>
                        <th className="text-left p-2.5">Acorde</th>
                        <th className="text-left p-2.5">Afinación justa · corrección por voz (cents)</th>
                        <th className="text-left p-2.5">Con 3ª neutra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {DIATONIC_NEUTRAL_THIRD_TABLE.map((row) => (
                        <tr key={row.degree} className="hover:bg-canvas">
                          <td className="p-2.5 font-mono font-semibold text-accent">{row.degree}</td>
                          <td className="p-2.5 font-semibold text-ink">{row.chord}</td>
                          <td className="p-2.5 font-mono text-muted">{row.justCorrection}</td>
                          <td className="p-2.5 font-mono font-semibold text-ink">{row.neutralThird}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. ESPEJO Y ARMONÍA NEGATIVA */}
      {subTab === "espejo" && (() => {
        const sc = HTML_ARCHIVE.scaleTypes[mirrorScaleIdx] ?? HTML_ARCHIVE.scaleTypes[0];
        const scMirror = mirrorSemitones(sc.f);
        const ch = HTML_ARCHIVE.chordTypes[mirrorChordIdx] ?? HTML_ARCHIVE.chordTypes[0];
        const chMirror = mirrorSemitones(ch.formula);
        return (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-accent" />
                <h2 className="font-display text-xl font-semibold text-ink">
                  Escala en espejo (eje en {NOTE_NAMES_ES_SHARP[rootPc]})
                </h2>
              </div>
              <select
                value={mirrorScaleIdx}
                onChange={(e) => setMirrorScaleIdx(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
              >
                {HTML_ARCHIVE.scaleTypes.map((s, i) => (
                  <option key={s.id} value={i}>
                    {s.label} ({s.deg})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-canvas border border-line rounded-lg p-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase text-muted">Original</p>
                  <p className="text-sm font-medium text-ink">
                    {sc.f.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" · ")}
                  </p>
                  <button
                    type="button"
                    onClick={() => playScaleSemitones(rootPc, sc.f)}
                    className="px-2.5 py-1 text-xs font-semibold bg-subtle hover:bg-line text-ink rounded cursor-pointer"
                  >
                    ▶ Oír original
                  </button>
                </div>
                <div className="bg-accent-soft border border-accent/30 rounded-lg p-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase text-accent">Espejo (invertida)</p>
                  <p className="text-sm font-medium text-ink">
                    {scMirror.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" · ")}
                  </p>
                  <button
                    type="button"
                    onClick={() => playScaleSemitones(rootPc, scMirror)}
                    className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded cursor-pointer"
                  >
                    ▶ Oír espejo
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-accent" />
                <h2 className="font-display text-xl font-semibold text-ink">
                  Acorde en espejo / negativo
                </h2>
              </div>
              <select
                value={mirrorChordIdx}
                onChange={(e) => setMirrorChordIdx(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink"
              >
                {HTML_ARCHIVE.chordTypes.map((c, i) => (
                  <option key={c.key} value={i}>
                    {NOTE_NAMES_ES_SHARP[rootPc]}
                    {c.sym} — {c.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-canvas border border-line rounded-lg p-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase text-muted">Original</p>
                  <p className="text-sm font-medium text-ink">
                    {ch.formula.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" – ")}
                  </p>
                  <button
                    type="button"
                    onClick={() => playChord(ch.formula.map((s) => 60 + mod12(rootPc) + s), 1.4)}
                    className="px-2.5 py-1 text-xs font-semibold bg-subtle hover:bg-line text-ink rounded cursor-pointer"
                  >
                    ▶ Oír original
                  </button>
                </div>
                <div className="bg-accent-soft border border-accent/30 rounded-lg p-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase text-accent">Negativo / Espejo</p>
                  <p className="text-sm font-medium text-ink">
                    {chMirror.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" – ")}
                  </p>
                  <button
                    type="button"
                    onClick={() => playChord(chMirror.map((s) => 60 + mod12(rootPc) + s), 1.4)}
                    className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded cursor-pointer"
                  >
                    ▶ Oír espejo
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Cada intervalo ascendente (+n semitonos) se refleja descendente (−n semitonos) respecto a la tónica elegida. Por ejemplo, una tríada mayor se convierte en una menor en espejo.
              </p>
            </div>
          </div>
        );
      })()}

      {/* 8. TEORÍA ABSTRACTA & SET THEORY */}
      {subTab === "abstracta" && (
        <div className="mt-6 space-y-5">
          <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent" />
                <span>Calculadora de Conjuntos (Set Theory) y Tonalidades compatibles</span>
              </h2>
              <p className="text-xs text-muted mt-1">
                Activá cualquier combinación de notas (0–11) para ver su Forma Normal, Forma Prima, Vector Interválico, Complemento y en qué escalas mayores encajan todas.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {NOTE_NAMES_ES_SHARP.map((n, pc) => {
                const on = setPcs.includes(pc);
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      playPianoNote(60 + pc, 0.45);
                      setSetPcs((prev) =>
                        prev.includes(pc) ? prev.filter((x) => x !== pc) : [...prev, pc].sort((a, b) => a - b)
                      );
                    }}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                      on
                        ? "bg-accent text-white border-accent"
                        : "bg-canvas text-ink border-line hover:border-accent"
                    }`}
                  >
                    {n} <span className="opacity-70 font-mono">{pc}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => playChord(setPcs.map((p) => 60 + p), 1.3)}
                className="px-3 py-2 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer ml-auto"
              >
                ▶ Escuchar conjunto
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-canvas border border-line rounded-lg p-3">
                <p className="text-[11px] text-muted uppercase font-semibold">Forma Normal</p>
                <p className="font-mono text-base font-semibold text-ink mt-1">
                  [{setAnalysis.normal.join(", ")}]
                </p>
              </div>
              <div className="bg-canvas border border-line rounded-lg p-3">
                <p className="text-[11px] text-muted uppercase font-semibold">Forma Prima</p>
                <p className="font-mono text-base font-semibold text-accent mt-1">
                  ({setAnalysis.prime.join("")})
                </p>
              </div>
              <div className="bg-canvas border border-line rounded-lg p-3">
                <p className="text-[11px] text-muted uppercase font-semibold">Vector Interválico</p>
                <p className="font-mono text-base font-semibold text-ink mt-1">
                  &lt;{setAnalysis.icv.join(" ")}&gt;
                </p>
              </div>
              <div className="bg-canvas border border-line rounded-lg p-3">
                <p className="text-[11px] text-muted uppercase font-semibold">Complemento</p>
                <p className="text-xs font-medium text-ink mt-1">
                  {setAnalysis.complement.map((p) => NOTE_NAMES_ES_SHARP[p]).join(" · ") || "—"}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-line">
              <p className="text-xs font-semibold text-ink mb-2">
                Tonalidades mayores que contienen todas estas notas ({compatibleMajorKeys.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {compatibleMajorKeys.length === 0 ? (
                  <span className="text-xs text-muted">
                    Ninguna escala mayor contiene este conjunto completo (es cromático o simétrico).
                  </span>
                ) : (
                  compatibleMajorKeys.map((k) => (
                    <span
                      key={k.pc}
                      className="px-2.5 py-1 text-xs font-semibold bg-accent-soft text-accent rounded-md"
                    >
                      {NOTE_NAMES_ES_SHARP[k.pc]} mayor
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Notas comunes entre dos tonalidades */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <h2 className="font-display text-xl font-semibold text-ink">
              Notas comunes entre dos tonalidades mayores
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-accent">
                {NOTE_NAMES_ES_SHARP[rootPc]} mayor
              </span>
              <span className="text-xs text-muted">vs</span>
              <select
                value={secondKeyPc}
                onChange={(e) => setSecondKeyPc(Number(e.target.value))}
                className="px-3 py-1.5 text-sm bg-canvas border border-line rounded-lg text-ink"
              >
                {NOTE_NAMES_ES_SHARP.map((n, pc) => (
                  <option key={n} value={pc}>
                    {n} mayor
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-muted">
              Comparten <strong className="text-ink">{commonNotesTwoKeys.length} notas</strong> de 7:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {commonNotesTwoKeys.map((pc) => (
                <button
                  key={pc}
                  type="button"
                  onClick={() => playPianoNote(60 + pc, 0.55)}
                  className="px-3 py-1.5 text-xs font-semibold bg-subtle hover:bg-accent-soft hover:text-accent rounded-md cursor-pointer"
                >
                  {NOTE_NAMES_ES_SHARP[pc]}
                </button>
              ))}
            </div>
          </div>

          {/* Transformaciones Neo-Riemannianas (P, R, L) */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  Transformaciones Neo-Riemannianas (P · R · L) — 24 tríadas
                </h2>
                <p className="text-xs text-muted mt-1">
                  Enlazá tríadas moviendo una sola voz por tono o semitono: <strong>P</strong> (paralela), <strong>R</strong> (relativa) y <strong>L</strong> (cambio de sensible). Ciclos hexatónicos: alternando P y L.
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setNrMode("maj")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    nrMode === "maj" ? "bg-accent text-white" : "bg-subtle text-ink"
                  }`}
                >
                  Desde Mayores (12)
                </button>
                <button
                  type="button"
                  onClick={() => setNrMode("min")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    nrMode === "min" ? "bg-accent text-white" : "bg-subtle text-ink"
                  }`}
                >
                  Desde Menores (12)
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-subtle text-muted">
                  <tr>
                    <th className="text-left p-2.5">Acorde base</th>
                    <th className="text-left p-2.5">P · Paralela</th>
                    <th className="text-left p-2.5">R · Relativa</th>
                    <th className="text-left p-2.5">L · Cambio de sensible</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(nrMode === "maj" ? NEO_RIEMANN_MAJOR : NEO_RIEMANN_MINOR).map((row) => {
                    const baseMidis =
                      row.quality === "maj"
                        ? [60 + row.rootPc, 64 + row.rootPc, 67 + row.rootPc]
                        : [60 + row.rootPc, 63 + row.rootPc, 67 + row.rootPc];
                    return (
                      <tr key={row.chord} className="hover:bg-canvas">
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() => playChord(baseMidis, 1.15)}
                            className="font-semibold text-ink hover:text-accent cursor-pointer"
                          >
                            ▶ {row.chord}
                          </button>
                        </td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() =>
                              playTimedSequence([
                                { midis: baseMidis, offset: 0, duration: 0.65 },
                                { midis: row.pMidis, offset: 0.68, duration: 0.9 }
                              ])
                            }
                            className="text-left hover:text-accent cursor-pointer"
                          >
                            <span className="font-semibold text-ink">{row.pChord}</span>{" "}
                            <span className="font-mono text-[11px] text-muted">{row.pNotes}</span>
                          </button>
                        </td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() =>
                              playTimedSequence([
                                { midis: baseMidis, offset: 0, duration: 0.65 },
                                { midis: row.rMidis, offset: 0.68, duration: 0.9 }
                              ])
                            }
                            className="text-left hover:text-accent cursor-pointer"
                          >
                            <span className="font-semibold text-ink">{row.rChord}</span>{" "}
                            <span className="font-mono text-[11px] text-muted">{row.rNotes}</span>
                          </button>
                        </td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() =>
                              playTimedSequence([
                                { midis: baseMidis, offset: 0, duration: 0.65 },
                                { midis: row.lMidis, offset: 0.68, duration: 0.9 }
                              ])
                            }
                            className="text-left hover:text-accent cursor-pointer"
                          >
                            <span className="font-semibold text-ink">{row.lChord}</span>{" "}
                            <span className="font-mono text-[11px] text-muted">{row.lNotes}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 9. GUÍA PEDAGÓGICA (5 CAPÍTULOS) */}
      {subTab === "guia" && (() => {
        const cap = HTML_ARCHIVE.guia[guiaIdx] ?? HTML_ARCHIVE.guia[0];
        return (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap gap-2">
              {HTML_ARCHIVE.guia.map((g, idx) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGuiaIdx(idx)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                    guiaIdx === idx
                      ? "bg-accent text-white border-accent"
                      : "bg-surface text-ink border-line hover:border-accent"
                  }`}
                >
                  Cap. {g.n}: {g.t}
                </button>
              ))}
            </div>

            <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                  Capítulo {cap.n} de {HTML_ARCHIVE.guia.length}
                </p>
                <h2 className="font-display text-2xl font-semibold text-ink">{cap.t}</h2>
                <p className="text-sm text-muted mt-1">{cap.sub}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {cap.pasos.map((paso, pi) => {
                  const pracList = Array.isArray(paso.prac) ? (paso.prac as string[]) : [];
                  const abrirList = Array.isArray(paso.abrir)
                    ? (paso.abrir as Array<[string, Record<string, string>]>)
                    : [];
                  const listo = typeof paso.listo === "string" ? paso.listo : "";
                  const arbol = typeof paso.arbol === "string" ? paso.arbol : "";
                  return (
                    <div
                      key={paso.id}
                      className="bg-canvas border border-line rounded-xl p-4 flex flex-col gap-2.5"
                    >
                      <p className="text-[11px] font-mono text-muted">Paso {pi + 1}</p>
                      <h3 className="font-semibold text-[15px] text-ink flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-accent shrink-0" />
                        <span>{paso.t}</span>
                      </h3>
                      <p className="text-xs text-ink/90 leading-relaxed">{paso.idea}</p>
                      {pracList.length > 0 && (
                        <ul className="space-y-1 text-xs text-muted list-disc pl-4">
                          {pracList.map((pr, idx) => (
                            <li key={idx}>{pr}</li>
                          ))}
                        </ul>
                      )}
                      {listo && (
                        <p className="text-[11px] bg-accent-soft text-accent px-2.5 py-1.5 rounded-lg">
                          <strong>Listo cuando:</strong> {listo}
                        </p>
                      )}
                      {arbol && (
                        <p className="text-[11px] text-muted/85 font-mono">{arbol}</p>
                      )}
                      {abrirList.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {abrirList.map(([lbl, target], ai) => (
                            <button
                              key={ai}
                              type="button"
                              onClick={() => {
                                const t = target?.tab;
                                if (t === "escalas") {
                                  setSubTab("escalas");
                                  setScaleBank("basicas");
                                } else if (t === "acordes") {
                                  setSubTab("acordes");
                                } else if (t === "progresiones") {
                                  setSubTab("progresiones");
                                } else if (t === "ciclos") {
                                  setSubTab("ciclos");
                                } else if (t === "espejo") {
                                  setSubTab("espejo");
                                } else if (t === "afinacion") {
                                  setSubTab("afinacion");
                                } else if (t === "abstracta") {
                                  setSubTab("abstracta");
                                } else if (t === "oido") {
                                  onStartPractice({
                                    tab: "oido",
                                    earCategory: target.set === "tri" ? "acordes" : "intervalos",
                                    earLevel: "basico",
                                    rootPc,
                                    label: lbl
                                  });
                                } else {
                                  onStartPractice({
                                    tab: "piano",
                                    explorerMode: "escala",
                                    presetId: ARCHIVE_TO_SCALE_PRESET[target?.st] ?? "ionian",
                                    rootPc,
                                    viewMode: "ambos",
                                    label: lbl
                                  });
                                }
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-surface border border-line hover:border-accent hover:text-accent rounded-md cursor-pointer transition-colors"
                            >
                              {lbl} ▸
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Guía práctica en 12 puntos (referencia rápida) */}
            <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  Guía práctica de escalas, acordes y estudio (12 puntos)
                </h2>
                <p className="text-xs text-muted mt-1">
                  Indicaciones operativas sobre registro, tempo, bordón, ciclos, transposición, digitación y oído extraídas del manual original.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {VOICINGS_GUIDE_12.map((pt) => (
                  <div key={pt.title} className="bg-canvas border border-line rounded-lg p-3.5 space-y-1">
                    <h3 className="text-xs font-semibold text-accent">{pt.title}</h3>
                    <p className="text-xs text-ink/90 leading-relaxed">{pt.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
