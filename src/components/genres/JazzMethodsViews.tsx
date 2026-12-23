import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { NOTE_NAMES_ES_SHARP } from "../../data/noteNames";
import {
  BAKER_DOM_SCALES,
  BARRY_HARRIS_FORMULAS,
  BARRY_HARRIS_RULES,
  COKER_18_ACTIVITIES,
  LEFKOWITZ_BROWN_SCALES,
  MEHEGAN_PIVOT_PATHS,
  MEHEGAN_QUALITIES,
  PARKER_RHYTHM_PATTERNS,
  RUS_GRAV_TABLE,
  RUS_MODES,
  RUS_PRINCIPAL_SCALES,
  TRUMPET_VALVES
} from "../../data/auditExtras";
import { playChord, playPianoNote, playTimedSequence, stopAllAudio } from "../../lib/audio";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../../lib/storage";
import { TRANSPOSITION_OPTIONS, type MelodicTransposition } from "../MelodicCellPlayer";
import { VexFlowScore } from "../VexFlowScore";
import { mod12 } from "./genreTraditionsData";

export type JazzMethodsLabId = "russell" | "coker" | "parker_bh" | "lefkowitz";

interface JazzMethodsViewsProps {
  lab: JazzMethodsLabId;
  rootPc: number;
  windTransp: MelodicTransposition;
  setWindTransp: (t: MelodicTransposition) => void;
}

export function JazzMethodsViews({
  lab,
  rootPc,
  windTransp,
  setWindTransp
}: JazzMethodsViewsProps) {
  const [rusModeIdx, setRusModeIdx] = useState<number>(0);
  const [cokerFilter, setCokerFilter] = useState<"ALL" | "E" | "M" | "L">("ALL");
  const [cokerDone, setCokerDone] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.COKER_18);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [bhFormulaIdx, setBhFormulaIdx] = useState<number>(0);
  const [bhRuleId, setBhRuleId] = useState<string>("1");
  const [lfbScaleId, setLfbScaleId] = useState<string>(LEFKOWITZ_BROWN_SCALES[0].id);

  useEffect(() => {
    stopAllAudio();
    return () => {
      stopAllAudio();
    };
  }, [lab]);

  useEffect(() => {
    const onRestore = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.COKER_18);
        setCokerDone(raw ? (JSON.parse(raw) as string[]) : []);
      } catch {
        setCokerDone([]);
      }
    };
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, []);

  const toggleCokerActivity = (id: string) => {
    setCokerDone((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(STORAGE_KEYS.COKER_18, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  if (lab === "russell") {
    const activeRus = RUS_MODES[rusModeIdx] ?? RUS_MODES[0];
    const modeMidis = activeRus.f.map((s) => 60 + rootPc + s);
    const chordMidis = activeRus.chordF.map((s) => 48 + rootPc + activeRus.off + s);
    return (
      <div className="mt-6 space-y-6">
        <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">
                Concepto Lidio-Cromático (George Russell) · 7 Modos Lidios
              </h2>
              <p className="text-xs text-muted mt-1">
                En el sistema de Russell el modo Lidio es el centro tonal sin notas evitadas («vertical»). Cada acorde diatónico deriva de un grado de la escala Lidia padre.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  playTimedSequence(
                    activeRus.f.map((s, idx) => ({
                      midis: [60 + rootPc + activeRus.off + s],
                      offset: idx * 0.24,
                      duration: 0.35
                    }))
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Oír modo</span>
              </button>
              <button
                type="button"
                onClick={() => playChord(chordMidis, 1.4)}
                className="px-3 py-1.5 text-xs font-semibold bg-subtle text-ink hover:bg-line rounded-lg cursor-pointer"
              >
                ▶ Oír acorde ({activeRus.chordLbl})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {RUS_MODES.map((m, idx) => {
              const sel = rusModeIdx === idx;
              return (
                <button
                  key={m.rn}
                  type="button"
                  onClick={() => setRusModeIdx(idx)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                    sel
                      ? "bg-accent-soft border-accent"
                      : "bg-canvas border-line hover:border-accent/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-accent">
                      {m.rn} · {m.name}
                    </span>
                    {m.ver && (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                        Vertical
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-ink mt-1">
                    {NOTE_NAMES_ES_SHARP[mod12(rootPc + m.off)]} {m.chordLbl}
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">{m.tens}</p>
                </button>
              );
            })}
          </div>

          <VexFlowScore
            events={modeMidis.map((m) => ({
              midis: [m + activeRus.off],
              duration: "8",
              label: NOTE_NAMES_ES_SHARP[mod12(m + activeRus.off)]
            }))}
            clef="treble"
            height={130}
            onNoteClick={(_, m) => playPianoNote(m[0], 0.5)}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Gravedad tonal 12 grados */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Gravedad tonal en 12 grados (de adentro hacia afuera)
                </h3>
                <p className="text-xs text-muted">
                  Orden cromático-lidio desde la tónica {NOTE_NAMES_ES_SHARP[rootPc]} hasta la nota más tensa (♭II).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  playTimedSequence(
                    RUS_GRAV_TABLE.map((g, i) => ({
                      midis: [60 + rootPc + g.semi],
                      offset: i * 0.28,
                      duration: 0.35
                    }))
                  )
                }
                className="px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
              >
                ▶ Oír serie
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {RUS_GRAV_TABLE.map((g) => (
                <button
                  key={g.order}
                  type="button"
                  onClick={() => playChord([48 + rootPc, 60 + rootPc + g.semi], 1.1)}
                  className="p-2.5 rounded-lg bg-canvas border border-line hover:border-accent text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-muted">#{g.order}</span>
                    <span className="font-mono text-xs font-bold text-accent">{g.rn}</span>
                  </div>
                  <p className="text-sm font-semibold text-ink mt-0.5">
                    {NOTE_NAMES_ES_SHARP[mod12(rootPc + g.semi)]}
                  </p>
                  <p className="text-[10px] text-muted">{g.zone}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 7 escalas principales de Russell */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <h3 className="font-display text-lg font-semibold text-ink">
              Las 7 Escalas Principales (Tónica {NOTE_NAMES_ES_SHARP[rootPc]})
            </h3>
            <div className="space-y-2">
              {RUS_PRINCIPAL_SCALES.map((sc) => (
                <div
                  key={sc.name}
                  className="p-3 rounded-lg bg-canvas border border-line flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">{sc.name}</p>
                    <p className="text-[11px] font-mono text-muted mt-0.5">
                      {sc.f.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" · ")}
                    </p>
                    <p className="text-[10px] text-accent mt-0.5">{sc.rns.join(" · ")}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        sc.f.map((s, i) => ({
                          midis: [60 + rootPc + s],
                          offset: i * 0.22,
                          duration: 0.3
                        }))
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
                  >
                    ▶
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (lab === "coker") {
    const filtered = COKER_18_ACTIVITIES.filter((a) =>
      cokerFilter === "ALL" ? true : a.level === cokerFilter
    );
    const checkedMinutes = COKER_18_ACTIVITIES.filter((a) => cokerDone.includes(a.id)).reduce(
      (acc, a) => acc + a.minutes,
      0
    );
    const totalCatalogMinutes = COKER_18_ACTIVITIES.reduce((acc, a) => acc + a.minutes, 0);
    const levelLabels: Record<"E" | "M" | "L", string> = {
      E: "Esencial",
      M: "Intermedio",
      L: "Largo plazo"
    };
    return (
      <div className="mt-6 bg-surface border border-line rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Las 18 Actividades Diarias de Jerry Coker
            </h2>
            <p className="text-xs text-muted mt-1">
              Armá tu bloque práctico combinando áreas Esenciales (E), Intermedias (M) y de Largo plazo (L). Se guarda localmente en tu navegador.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="font-mono text-lg font-semibold text-accent tabular-nums">
                {checkedMinutes} / {totalCatalogMinutes} min
              </p>
              <p className="text-[11px] text-muted tabular-nums">
                {cokerDone.length} de {COKER_18_ACTIVITIES.length} marcadas
              </p>
            </div>
            {cokerDone.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCokerDone([]);
                  try {
                    localStorage.removeItem(STORAGE_KEYS.COKER_18);
                  } catch {
                    // Ignore
                  }
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink border border-line rounded-lg cursor-pointer"
              >
                Reiniciar
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["ALL", `Todas (${COKER_18_ACTIVITIES.length})`],
              ["E", "E · Esenciales (5)"],
              ["M", "M · Intermedias (8)"],
              ["L", "L · Largo plazo (5)"]
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCokerFilter(id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                cokerFilter === id
                  ? "bg-accent text-white"
                  : "bg-subtle text-ink hover:bg-line"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((item) => {
            const checked = cokerDone.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleCokerActivity(item.id)}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                  checked
                    ? "bg-emerald-50/80 border-emerald-300 text-ink"
                    : "bg-canvas border-line hover:border-accent/50 text-ink"
                }`}
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-semibold text-accent">
                    {item.level} · {levelLabels[item.level]}
                  </span>
                  <p className={`text-xs font-semibold mt-0.5 ${checked ? "line-through text-muted" : "text-ink"}`}>
                    {item.label}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-ink bg-surface border border-line px-2 py-0.5 rounded shrink-0">
                  {item.minutes} min
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (lab === "parker_bh") {
    const activeBh = BARRY_HARRIS_FORMULAS[bhFormulaIdx] ?? BARRY_HARRIS_FORMULAS[0];
    const activeBhMidis = activeBh.semis.map((s) => 60 + rootPc + s);
    const majorName = NOTE_NAMES_ES_SHARP[rootPc];
    return (
      <div className="mt-6 space-y-6">
        {/* 4 Patrones rítmicos de Charlie Parker */}
        <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              4 Patrones Rítmicos de Charlie Parker
            </h2>
            <p className="text-xs text-muted mt-1">
              Células rítmicas reales extraídas de los solos de Parker (corcheas y silencios).
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PARKER_RHYTHM_PATTERNS.map((pat) => (
              <div key={pat.id} className="bg-canvas border border-line rounded-xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{pat.title}</h3>
                    <p className="text-xs text-muted mt-0.5">{pat.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      let offset = 0;
                      const seq: Array<{ midis: number[]; offset: number; duration: number }> = [];
                      const scale = [0, 4, 7, 9, 7, 4, 2, 0];
                      let nIdx = 0;
                      for (const [units, sound] of pat.cells) {
                        const dur = units * 0.18;
                        if (sound === 1) {
                          seq.push({
                            midis: [60 + rootPc + scale[nIdx % scale.length]],
                            offset,
                            duration: dur * 0.88
                          });
                          nIdx++;
                        }
                        offset += dur;
                      }
                      playTimedSequence(seq);
                    }}
                    className="px-3 py-1 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer shrink-0"
                  >
                    ▶ Oír
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {pat.cells.map(([units, sound], ci) => (
                    <span
                      key={ci}
                      className={`px-2 py-1 text-[11px] font-mono rounded border ${
                        sound === 1
                          ? "bg-accent-soft border-accent/40 text-accent font-semibold"
                          : "bg-subtle border-line text-muted"
                      }`}
                    >
                      {sound === 1 ? (units === 2 ? "♩" : "♪") : "𝄾"}
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-muted leading-relaxed">
                  <strong>Temas:</strong> {pat.tunes}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 14 Fórmulas de Barry Harris + VexFlow */}
        <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Las 14 Fórmulas Bebop de Barry Harris (en {majorName})
              </h2>
              <p className="text-xs text-muted mt-1">
                Resolución sobre V7 → I mediante escalas descendentes, pivots y arpegios combinados.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {BARRY_HARRIS_RULES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setBhRuleId(r.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                    bhRuleId === r.id
                      ? "bg-accent text-white border-accent"
                      : "bg-canvas text-ink border-line hover:border-accent"
                  }`}
                >
                  {r.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  playTimedSequence(
                    activeBhMidis.map((m, i) => ({
                      midis: [m],
                      offset: i * 0.22,
                      duration: 0.3
                    }))
                  )
                }
                className="px-3 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer"
              >
                ▶ Oír fórmula
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {BARRY_HARRIS_FORMULAS.map((f, idx) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setBhFormulaIdx(idx);
                  playTimedSequence(
                    f.semis.map((s, i) => ({
                      midis: [60 + rootPc + s],
                      offset: i * 0.2,
                      duration: 0.28
                    }))
                  );
                }}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  bhFormulaIdx === idx
                    ? "bg-accent-soft border-accent"
                    : "bg-canvas border-line hover:border-accent/50"
                }`}
              >
                <p className="text-xs font-semibold text-ink">{f.name}</p>
                <p className="text-[11px] text-muted mt-1 line-clamp-2">{f.desc}</p>
              </button>
            ))}
          </div>

          <VexFlowScore
            events={activeBhMidis.map((m) => ({
              midis: [m],
              duration: "8",
              label: NOTE_NAMES_ES_SHARP[mod12(m)]
            }))}
            clef="treble"
            height={132}
            onNoteClick={(_, m) => playPianoNote(m[0], 0.5)}
          />
        </div>

        {/* David Baker Dominantes + John Mehegan Acorde Pivote */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <h3 className="font-display text-lg font-semibold text-ink">
              3 Escalas de Dominante según David Baker ({majorName}7)
            </h3>
            <div className="space-y-2.5">
              {BAKER_DOM_SCALES.map((sc) => (
                <div
                  key={sc.id}
                  className="p-3 rounded-lg bg-canvas border border-line flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-ink">{sc.label}</p>
                    <p className="text-[11px] font-mono text-accent mt-0.5">
                      {sc.semis.map((s) => NOTE_NAMES_ES_SHARP[mod12(rootPc + s)]).join(" · ")}
                    </p>
                    <p className="text-[11px] text-muted mt-1">{sc.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playTimedSequence(
                        sc.semis.map((s, i) => ({
                          midis: [60 + rootPc + s],
                          offset: i * 0.22,
                          duration: 0.3
                        }))
                      )
                    }
                    className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer shrink-0"
                  >
                    ▶
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <h3 className="font-display text-lg font-semibold text-ink">
              Acorde Pivote de John Mehegan (3 caminos hacia {majorName})
            </h3>
            <div className="space-y-2.5">
              {MEHEGAN_PIVOT_PATHS.map((path) => {
                const pcs = path.offsets(rootPc);
                return (
                  <div
                    key={path.id}
                    className="p-3 rounded-lg bg-canvas border border-line flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-ink">{path.label}</p>
                      <p className="text-xs font-mono text-accent mt-0.5">
                        {pcs.map((p) => NOTE_NAMES_ES_SHARP[p]).join(" → ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        playTimedSequence(
                          pcs.map((p, i) => ({
                            midis: [48 + p, 60 + p, 64 + p, 67 + p],
                            offset: i * 0.65,
                            duration: 0.72
                          }))
                        )
                      }
                      className="px-2.5 py-1 text-xs font-semibold bg-accent text-white rounded-md cursor-pointer shrink-0"
                    >
                      ▶ Oír
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="pt-2 border-t border-line flex flex-wrap gap-1.5">
              {MEHEGAN_QUALITIES.map((q) => (
                <span
                  key={q.code}
                  className="px-2 py-1 text-[11px] bg-subtle border border-line rounded text-ink font-mono"
                >
                  <strong>{q.code}</strong>: {q.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // lab === "lefkowitz"
  const activeLfb =
    LEFKOWITZ_BROWN_SCALES.find((s) => s.id === lfbScaleId) ?? LEFKOWITZ_BROWN_SCALES[0];
  const transpMeta =
    TRANSPOSITION_OPTIONS.find((o) => o.id === windTransp) ?? TRANSPOSITION_OPTIONS[0];
  const lfbConcertMidis = activeLfb.semis.map((s) => 60 + rootPc + s);
  const lfbWrittenMidis = lfbConcertMidis.map((m) => m + transpMeta.semitonesUp);
  const writtenRootPc = (rootPc + transpMeta.semitonesUp) % 12;

  return (
    <div className="mt-6 space-y-6">
      <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              18 Escalas-Acorde de Lefkowitz-Brown (páginas exactas)
            </h2>
            <p className="text-xs text-muted mt-1">
              Sonido real: {NOTE_NAMES_ES_SHARP[rootPc]} · Escrito ({transpMeta.label}): {NOTE_NAMES_ES_SHARP[writtenRootPc]} ({transpMeta.instruments}).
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
                playTimedSequence(
                  lfbConcertMidis.map((m, i) => ({ midis: [m], offset: i * 0.22, duration: 0.3 }))
                )
              }
              className="px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              ▶ Oír {activeLfb.label.split("—")[0]}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {LEFKOWITZ_BROWN_SCALES.map((sc) => {
            const sel = sc.id === lfbScaleId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setLfbScaleId(sc.id);
                  playTimedSequence(
                    sc.semis.map((s, i) => ({
                      midis: [60 + rootPc + s],
                      offset: i * 0.2,
                      duration: 0.28
                    }))
                  );
                }}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  sel
                    ? "bg-accent-soft border-accent"
                    : "bg-canvas border-line hover:border-accent/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">{sc.label}</span>
                  <span className="font-mono text-[10px] text-accent shrink-0">
                    pp. {sc.pages}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-muted mt-1">
                  {sc.semis.map((s) => NOTE_NAMES_ES_SHARP[mod12(writtenRootPc + s)]).join(" · ")}
                </p>
              </button>
            );
          })}
        </div>

        <VexFlowScore
          events={lfbWrittenMidis.map((m) => ({
            midis: [m],
            duration: "8",
            label: NOTE_NAMES_ES_SHARP[mod12(m)]
          }))}
          clef="treble"
          height={132}
          onNoteClick={(idx) => playPianoNote(lfbConcertMidis[idx] ?? 60 + rootPc, 0.5)}
        />
      </div>

      {/* Tabla de válvulas de trompeta */}
      <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
        <h3 className="font-display text-lg font-semibold text-ink">
          Digitaciones de válvulas para Trompeta (Do4 – Si4 escrito · transposición {transpMeta.label})
        </h3>
        <p className="text-xs text-muted">
          Tocá cualquier nota para escuchar su altura real concert (en trompeta en Si♭ suena 2 semitonos debajo de la escritura).
        </p>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {TRUMPET_VALVES.map((tv) => (
            <button
              key={tv.note}
              type="button"
              onClick={() => playPianoNote(60 + tv.semi - transpMeta.semitonesUp, 0.55)}
              className="p-3 rounded-lg bg-canvas border border-line hover:border-accent text-center cursor-pointer transition-colors"
            >
              <p className="text-sm font-semibold text-ink">{tv.note}</p>
              <p className="font-mono text-xs font-bold text-accent mt-1">
                Válvulas: {tv.valves}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
