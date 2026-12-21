// src/components/IdiomaticTranslationModal.tsx
import { useState } from "react";
import { X, Sparkles, Volume2 } from "lucide-react";
import { useInstrument } from "../context/InstrumentContext";
import { playChord, playPianoNote } from "../lib/audio";

interface IdiomaticTranslationModalProps {
  isOpen: boolean;
  onClose: () => void;
  exerciseTitle?: string;
  conceptName?: string;
  rootPc?: number;
  onSendToCabina?: (instrument: string) => void;
}

export function IdiomaticTranslationModal({
  isOpen,
  onClose,
  exerciseTitle = "Ejercicio armónico general",
  conceptName = "Conducción de voces y Drops",
  rootPc = 0,
  onSendToCabina
}: IdiomaticTranslationModalProps) {
  const { meta } = useInstrument();
  const [activeTab, setActiveTab] = useState<"piano" | "guitar" | "bass" | "melodic">("piano");
  const [transposition, setTransposition] = useState<"C" | "Bb" | "Eb" | "F">("C");

  if (!isOpen) return null;

  const noteNames = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Sib", "Si"];
  const currentRootName = noteNames[rootPc];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
      <div className="bg-surface border border-line rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-line flex items-center justify-between sticky top-0 bg-surface z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-accent-soft text-accent rounded-md">
                Traducción Idiomática
              </span>
              <span className="text-xs text-muted">Tónica: {currentRootName}</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-ink mt-0.5">{exerciseTitle}</h2>
            <p className="text-xs text-muted">{conceptName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Instrument Tabs */}
        <div className="px-6 pt-4 bg-canvas border-b border-line flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("piano")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer ${
              activeTab === "piano"
                ? "bg-surface text-accent border-t-2 border-accent shadow-xs"
                : "text-muted hover:text-ink bg-subtle"
            }`}
          >
            🎹 Piano (88 teclas)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("guitar")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer ${
              activeTab === "guitar"
                ? "bg-surface text-accent border-t-2 border-accent shadow-xs"
                : "text-muted hover:text-ink bg-subtle"
            }`}
          >
            🎸 Guitarra (Sistema V / Drops)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("bass")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer ${
              activeTab === "bass"
                ? "bg-surface text-accent border-t-2 border-accent shadow-xs"
                : "text-muted hover:text-ink bg-subtle"
            }`}
          >
            🎸 Bajo (4/5 cuerdas / Walking)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("melodic")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer ${
              activeTab === "melodic"
                ? "bg-surface text-accent border-t-2 border-accent shadow-xs"
                : "text-muted hover:text-ink bg-subtle"
            }`}
          >
            🎼 Melódicos (VexFlow / Transposición)
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 flex-1">
          {activeTab === "piano" && (
            <div className="space-y-4">
              <div className="bg-subtle border border-line rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Realización pianística (Mark Levine / Barry Harris)
                  </h3>
                  <button
                    type="button"
                    onClick={() => playChord([48 + rootPc, 59 + rootPc, 64 + rootPc, 67 + rootPc], 1.5)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Escuchar Voicing</span>
                  </button>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Reparto estricto entre mano izquierda (LH) y mano derecha (RH). Las fundamentales o shell voicings (3ª y 7ª) van abajo, mientras que las tensiones superiores y la melodía se reparten arriba sin pisar el registro del bajo.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-surface p-3 rounded-lg border border-line">
                    <span className="font-semibold text-accent">Mano Izquierda (LH):</span>
                    <p className="text-ink mt-1">Fundamental ({currentRootName}) + 3ª o 7ª guía.</p>
                  </div>
                  <div className="bg-surface p-3 rounded-lg border border-line">
                    <span className="font-semibold text-accent">Mano Derecha (RH):</span>
                    <p className="text-ink mt-1">Drop 2 o Tríadas superiores con conducción mínima de voces.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "guitar" && (
            <div className="space-y-4">
              <div className="bg-subtle border border-line rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Realización en Guitarra (Sistema V de Ted Greene y Drops 2/3)
                  </h3>
                  <button
                    type="button"
                    onClick={() => playChord([52 + rootPc, 59 + rootPc, 64 + rootPc, 67 + rootPc], 1.5)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Escuchar en Mástil</span>
                  </button>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Distribución en sets de 4 cuerdas contiguas (Cuerdas 1-2-3-4, 2-3-4-5, 3-4-5-6) permitiendo tocar acordes complejos con púa o técnica híbrida sin cruzar los dedos.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-surface p-3 rounded-lg border border-line">
                    <span className="font-semibold text-accent">Set Superior (1-4):</span>
                    <p className="text-ink mt-1">Ideal para acompañamiento de voz o ensamble.</p>
                  </div>
                  <div className="bg-surface p-3 rounded-lg border border-line">
                    <span className="font-semibold text-accent">Set Medio (2-5):</span>
                    <p className="text-ink mt-1">Riqueza armónica y cercanía al registro vocal.</p>
                  </div>
                  <div className="bg-surface p-3 rounded-lg border border-line">
                    <span className="font-semibold text-accent">Set Inferior (3-6):</span>
                    <p className="text-ink mt-1">Graves profundos y voicings abiertos de Ted Greene.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "bass" && (
            <div className="space-y-4">
              <div className="bg-subtle border border-line rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Realización en Bajo (Bajo eléctrico / Contrabajo 4-5 cuerdas)
                  </h3>
                  <button
                    type="button"
                    onClick={() => playPianoNote(36 + rootPc, 0.8)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Escuchar Nota Fundamental</span>
                  </button>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Adaptación hacia walking bass, arpegios conducidos, décimas paralelas y shell voicings de contrabajo para cimentar la gravedad tonal de la progresión.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-surface p-3 rounded-lg border border-line">
                    <span className="font-semibold text-accent">Walking Bass & Arpegios:</span>
                    <p className="text-ink mt-1">Línea de 4 notas por compás con aproximaciones cromáticas.</p>
                  </div>
                  <div className="bg-surface p-3 rounded-lg border border-line">
                    <span className="font-semibold text-accent">Décimas Paralelas:</span>
                    <p className="text-ink mt-1">Duplicación armónica con la fundamental y la 3ª o 10ª.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "melodic" && (
            <div className="space-y-4">
              <div className="bg-subtle border border-line rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Adaptación para Instrumentos Melódicos y Transposición
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted">Afinación:</span>
                    {(["C", "Bb", "Eb", "F"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTransposition(t)}
                        className={`px-2 py-1 text-xs font-mono rounded font-semibold cursor-pointer ${
                          transposition === t
                            ? "bg-accent text-white"
                            : "bg-surface text-ink border border-line"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Lectura en pentagrama (VexFlowScore) adaptada al instrumento transpositor elegido (ej. {transposition === "Bb" ? "Saxo Tenor / Trompeta en Sib" : transposition === "Eb" ? "Saxo Alto en Mib" : transposition === "F" ? "Corno en Fa" : "Concierto en Do"}).
                </p>
                <div className="p-4 bg-surface rounded-xl border border-line text-center space-y-2">
                  <p className="text-xs text-muted font-mono">
                    Pentagrama transpuesto para instrumento en {transposition} (Tónica real: {currentRootName})
                  </p>
                  <div className="py-6 text-sm font-display text-ink font-semibold">
                    🎼 [Representación VexFlow para {transposition}] — Celdas melódicas de Jerry Bergonzi y notas guía.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-line bg-canvas flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Especialidad actual: <strong className="text-ink">{meta.label}</strong>
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer"
            >
              Cerrar
            </button>
            {onSendToCabina && (
              <button
                type="button"
                onClick={() => {
                  const mapped = activeTab === "guitar" ? "guitar_6" : activeTab === "bass" ? "bass_4" : "piano_88";
                  onSendToCabina(mapped);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Enviar este ejercicio a la Cabina</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
