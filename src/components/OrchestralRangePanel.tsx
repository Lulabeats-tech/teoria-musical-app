import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Music, Volume2 } from "lucide-react";
import { playChord } from "../lib/audio";
import {
  type InstrumentFamily,
  ORCHESTRAL_RANGES,
  formatMidiName,
  validateMidisForInstrument
} from "../lib/InstrumentRangeValidator";
import { useInstrument } from "../context/InstrumentContext";

interface OrchestralRangePanelProps {
  externalMidis?: number[];
}

const SAMPLE_PHRASES: Array<{ id: string; label: string; midis: number[] }> = [
  { id: "mid_melody", label: "Melodía estándar (C4–G5)", midis: [60, 64, 67, 71, 74, 79] },
  { id: "low_horn", label: "Línea grave (D3–C4)", midis: [50, 53, 55, 57, 60] },
  { id: "high_lead", label: "Clímax agudo (G4–D6)", midis: [67, 72, 76, 79, 86] },
  { id: "bass_walk", label: "Walking Bass (E1–G3)", midis: [28, 31, 35, 38, 43, 55] }
];

export function OrchestralRangePanel({ externalMidis }: OrchestralRangePanelProps) {
  const { setTranspositionPreset, setClef } = useInstrument();

  const [familyFilter, setFamilyFilter] = useState<InstrumentFamily | "todas">("todas");
  const [instrumentId, setInstrumentId] = useState<string>("tenor_sax");
  const [phraseId, setPhraseId] = useState<string>("mid_melody");
  const [octaveOffset, setOctaveOffset] = useState<number>(0);

  const filteredSpecs = useMemo(
    () =>
      familyFilter === "todas"
        ? ORCHESTRAL_RANGES
        : ORCHESTRAL_RANGES.filter((r) => r.family === familyFilter),
    [familyFilter]
  );

  const spec = useMemo(
    () => ORCHESTRAL_RANGES.find((r) => r.id === instrumentId) ?? ORCHESTRAL_RANGES[0],
    [instrumentId]
  );

  const baseMidis = useMemo(() => {
    if (externalMidis && externalMidis.length > 0 && phraseId === "score") {
      return externalMidis;
    }
    return (SAMPLE_PHRASES.find((p) => p.id === phraseId) ?? SAMPLE_PHRASES[0]).midis;
  }, [externalMidis, phraseId]);

  const activeMidis = useMemo(
    () => baseMidis.map((m) => m + octaveOffset),
    [baseMidis, octaveOffset]
  );

  const summary = useMemo(
    () => validateMidisForInstrument(activeMidis, spec),
    [activeMidis, spec]
  );

  // Ruler percentages across MIDI 21..108
  const pct = (midi: number) => Math.max(0, Math.min(100, ((midi - 21) / (108 - 21)) * 100));

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Music className="h-4 w-4 text-accent" />
            Guía de Tesituras y Validador Orquestal por Sección
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Comprueba en tiempo real si tu melodía o pasaje cae en el registro cómodo, extremo o fuera de rango de cada instrumento (en tono real).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTranspositionPreset(spec.transpositionPresetId);
              setClef(spec.clef === "bass" ? "bass" : "treble");
            }}
            className="rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:opacity-90 cursor-pointer"
          >
            Aplicar transporte al atril
          </button>
          <button
            type="button"
            onClick={() => playChord(activeMidis, 0.9, 0.16)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Oír frase
          </button>
        </div>
      </div>

      {/* Family + Instrument + Phrase selectors */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(["todas", "maderas", "metales", "cuerdas", "armónicos"] as const).map((fam) => (
            <button
              key={fam}
              type="button"
              onClick={() => setFamilyFilter(fam)}
              className={`rounded-md border px-2.5 py-1 capitalize cursor-pointer ${
                familyFilter === fam ? "border-accent bg-accent text-white" : "border-line bg-canvas text-muted hover:text-ink"
              }`}
            >
              {fam}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={instrumentId}
            onChange={(e) => {
              setInstrumentId(e.target.value);
              setOctaveOffset(0);
            }}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink"
          >
            {filteredSpecs.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>

          <select
            value={phraseId}
            onChange={(e) => {
              setPhraseId(e.target.value);
              setOctaveOffset(0);
            }}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink"
          >
            {externalMidis && externalMidis.length > 0 && (
              <option value="score">Notas de la partitura actual ({externalMidis.length})</option>
            )}
            {SAMPLE_PHRASES.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Visual Piano-Span Range Bar */}
      <div className="rounded-xl border border-line bg-canvas p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-ink">{spec.name}</span>
          <span className="font-mono text-muted">
            Absoluto: {formatMidiName(spec.absMin)}–{formatMidiName(spec.absMax)} · Cómodo:{" "}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {formatMidiName(spec.comfortMin)}–{formatMidiName(spec.comfortMax)}
            </strong>
          </span>
        </div>

        <div className="relative h-7 rounded-lg bg-slate-900 border border-slate-700 overflow-hidden">
          {/* Physical range */}
          <div
            className="absolute top-1 bottom-1 rounded bg-amber-500/35"
            style={{
              left: `${pct(spec.absMin)}%`,
              width: `${Math.max(2, pct(spec.absMax) - pct(spec.absMin))}%`
            }}
          />
          {/* Comfortable range */}
          <div
            className="absolute top-1 bottom-1 rounded bg-emerald-500/50"
            style={{
              left: `${pct(spec.comfortMin)}%`,
              width: `${Math.max(2, pct(spec.comfortMax) - pct(spec.comfortMin))}%`
            }}
          />
          {/* Note markers */}
          {summary.evaluations.map((ev, i) => (
            <div
              key={i}
              title={`${ev.noteName} (${ev.status})`}
              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-white ${
                ev.status === "fuera_de_rango"
                  ? "bg-rose-500"
                  : ev.status === "optimo"
                  ? "bg-emerald-400"
                  : "bg-amber-400"
              }`}
              style={{ left: `${pct(ev.midi)}%` }}
            />
          ))}
        </div>

        <p className="text-[11px] text-muted">{spec.tip}</p>
      </div>

      {/* Diagnostic & 1-click octave fix */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {summary.evaluations.map((ev, idx) => (
            <span
              key={idx}
              className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                ev.status === "optimo"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : ev.status === "fuera_de_rango"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
              }`}
            >
              {ev.noteName}
            </span>
          ))}
        </div>

        {summary.outOfRangeCount > 0 ? (
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
              <AlertTriangle className="h-3.5 w-3.5" />
              {summary.outOfRangeCount} fuera de rango
            </span>
            {summary.suggestedOctaveShift !== 0 && (
              <button
                type="button"
                onClick={() => setOctaveOffset((o) => o + summary.suggestedOctaveShift)}
                className="rounded-md bg-accent px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
              >
                Ajustar {summary.suggestedOctaveShift > 0 ? "+1 octava" : "−1 octava"}
              </button>
            )}
          </div>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Todas las notas son tocables ({summary.optimalCount}/{summary.evaluations.length} en zona óptima).
          </span>
        )}
      </div>
    </section>
  );
}
