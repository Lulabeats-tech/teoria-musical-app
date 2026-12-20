import { useMemo } from "react";
import { NOTE_NAMES, playPianoNote } from "../lib/audio";

export type FretInstrument = "guitarra" | "bajo";
export type LabelMode = "notas" | "intervalos";

interface FretboardVisualizerProps {
  instrument: FretInstrument;
  onChangeInstrument: (inst: FretInstrument) => void;
  rootPc: number;
  highlightedPcs: Set<number>;
  activeMidi: number | null;
  onNotePlay: (midi: number) => void;
  labelMode: LabelMode;
  onChangeLabelMode: (mode: LabelMode) => void;
}

// Standard tuning open-string MIDIs (displayed high string at top -> low string at bottom)
const TUNING_GUITAR = [64, 59, 55, 50, 45, 40]; // E4 B3 G3 D3 A2 E2
const TUNING_BASS = [43, 38, 33, 28]; // G2 D2 A1 E1
const FRET_MARKERS = new Set([3, 5, 7, 9, 12]);

const INTERVAL_NAMES = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];

export function FretboardVisualizer({
  instrument,
  onChangeInstrument,
  rootPc,
  highlightedPcs,
  activeMidi,
  onNotePlay,
  labelMode,
  onChangeLabelMode
}: FretboardVisualizerProps) {
  const strings = instrument === "guitarra" ? TUNING_GUITAR : TUNING_BASS;
  const frets = useMemo(() => Array.from({ length: 13 }, (_, i) => i), []); // 0..12

  const handlePlay = (midi: number) => {
    playPianoNote(midi, 0.9);
    onNotePlay(midi);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
            <button
              type="button"
              onClick={() => onChangeInstrument("guitarra")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                instrument === "guitarra"
                  ? "bg-surface text-accent shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              Guitarra (6 cuerdas)
            </button>
            <button
              type="button"
              onClick={() => onChangeInstrument("bajo")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                instrument === "bajo"
                  ? "bg-surface text-accent shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              Bajo (4 cuerdas)
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
          <button
            type="button"
            onClick={() => onChangeLabelMode("notas")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              labelMode === "notas"
                ? "bg-surface text-ink shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            Notas
          </button>
          <button
            type="button"
            onClick={() => onChangeLabelMode("intervalos")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              labelMode === "intervalos"
                ? "bg-surface text-accent shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            Intervalos (1, ♭3, 5…)
          </button>
        </div>
      </div>

      {/* Scrollable fretboard neck */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[740px] bg-canvas border border-line rounded-xl p-4 select-none">
          {/* Fret numbers */}
          <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] mb-2">
            {frets.map((f) => (
              <div
                key={f}
                className={`text-center font-mono text-[10px] ${
                  FRET_MARKERS.has(f) ? "text-accent font-semibold" : "text-muted"
                }`}
              >
                {f === 0 ? "Al aire" : f}
              </div>
            ))}
          </div>

          {/* Strings */}
          <div className="divide-y divide-line/80 border-y border-line">
            {strings.map((openMidi, sIdx) => (
              <div key={sIdx} className="grid grid-cols-[repeat(13,minmax(0,1fr))] relative h-10 items-center">
                {/* Horizontal string wire */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-ink/20 pointer-events-none"
                  style={{ height: `${1 + sIdx * 0.35}px` }}
                />

                {frets.map((fret) => {
                  const midi = openMidi + fret;
                  const pc = midi % 12;
                  const isRoot = pc === rootPc;
                  const isInSet = highlightedPcs.has(pc);
                  const isActive =
                    activeMidi !== null && (activeMidi === midi || activeMidi % 12 === pc);
                  const intervalIdx = (pc - rootPc + 12) % 12;
                  const display =
                    labelMode === "notas" ? NOTE_NAMES[pc] : INTERVAL_NAMES[intervalIdx];

                  return (
                    <div
                      key={fret}
                      className={`relative z-10 h-full flex items-center justify-center ${
                        fret === 0
                          ? "border-r-4 border-r-ink/40 bg-subtle/50"
                          : "border-r border-r-line"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handlePlay(midi)}
                        aria-label={`Cuerda ${sIdx + 1}, traste ${fret}, nota ${NOTE_NAMES[pc]}`}
                        className={`w-7 h-7 rounded-full font-mono text-[10px] font-semibold flex items-center justify-center transition-all cursor-pointer ${
                          isActive
                            ? "bg-amber-500 text-white scale-110 shadow-md ring-2 ring-amber-300"
                            : isRoot
                            ? "bg-accent text-white shadow-xs"
                            : isInSet
                            ? "bg-accent-soft text-accent border border-accent/35 hover:bg-accent hover:text-white"
                            : "bg-transparent text-transparent hover:bg-subtle hover:text-muted"
                        }`}
                      >
                        {display}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Bottom marker dots */}
          <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] mt-2">
            {frets.map((f) => (
              <div key={f} className="flex justify-center gap-1 h-2">
                {f === 12 ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-ink/25" />
                    <span className="w-1.5 h-1.5 rounded-full bg-ink/25" />
                  </>
                ) : FRET_MARKERS.has(f) ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-ink/20" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-muted">
        Hacé clic en cualquier traste para escuchar la nota real. Las tónicas aparecen en azul oscuro, el resto de las notas en azul claro y la nota activa en ámbar sincronizada con el piano.
      </p>
    </div>
  );
}
