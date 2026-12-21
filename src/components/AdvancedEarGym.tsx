import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RefreshCw, CheckCircle2, XCircle, Sparkles } from "lucide-react";
import { NOTE_NAMES, NOTE_NAMES_ES, playChord, playPianoNote } from "../lib/audio";
import { Piano88 } from "./Piano88";

type GymBlock = "enclosures" | "tensiones" | "sustituciones";

interface GymQuestion {
  id: string;
  answerId: string;
  promptLabel: string;
  explanation: string;
  rootPc: number;
  previewMidis: number[];
  play: (arpeggiate?: boolean) => void;
}

const ENCLOSURE_TYPES = [
  {
    id: "diat_above_chrom_below",
    label: "Diatónica sup. + Cromática inf.",
    offsets: [2, -1, 0],
    desc: "Rodea la nota objetivo (3ª) desde 1 tono arriba y ½ tono abajo antes de resolver."
  },
  {
    id: "chrom_above_below",
    label: "Doble cromática (sup. + inf.)",
    offsets: [1, -1, 0],
    desc: "Enmarcado simétrico a ½ tono arriba y ½ tono abajo (lenguaje Parker/Powell)."
  },
  {
    id: "chrom_below_run",
    label: "Aproximación cromática ascendente",
    offsets: [-2, -1, 0],
    desc: "Dos semitonos consecutivos subiendo hasta resolver en la nota guía."
  },
  {
    id: "chrom_above_run",
    label: "Aproximación cromática descendente",
    offsets: [2, 1, 0],
    desc: "Dos semitonos consecutivos bajando hasta resolver en la nota guía."
  }
];

const TENSION_CHORDS = [
  {
    id: "7b9",
    label: "Dominante 7♭9",
    intervals: [0, 4, 7, 10, 13],
    desc: "La ♭9 (1 semitono sobre la octava) aporta tensión sombría de menor armónica."
  },
  {
    id: "7#11",
    label: "Dominante 7♯11 (Lidio ♭7)",
    intervals: [0, 4, 7, 10, 18],
    desc: "La ♯11 crea color brillante/flotante sobre dominantes sustitutos (♭II7)."
  },
  {
    id: "m7b5",
    label: "Semidisminuido (m7♭5 / ø)",
    intervals: [0, 3, 6, 10],
    desc: "Tríada disminuida con 7ª menor: función típica de iiø en menor."
  },
  {
    id: "13b9",
    label: "Dominante 13♭9",
    intervals: [0, 4, 10, 13, 21],
    desc: "Combina la brillantez de la 13ª natural con la fricción de la ♭9."
  },
  {
    id: "maj9#11",
    label: "Mayor 9♯11 (Lidio)",
    intervals: [0, 4, 7, 11, 14, 18],
    desc: "Color cinematográfico abierto característico del modo Lidio."
  },
  {
    id: "7alt",
    label: "Dominante Alterado (7♯9♭13)",
    intervals: [0, 4, 10, 15, 20],
    desc: "Máxima tensión cromática antes de resolver un semitono abajo o una quinta abajo."
  }
];

const SUBSTITUTION_PROGS = [
  {
    id: "ii_v_i_std",
    label: "ii7 – V7 – Imaj7 (Original)",
    desc: "Cadencia funcional estándar en modo mayor con movimiento de fundamentales por cuartas.",
    chords: [
      [2, 5, 9, 12],
      [7, 11, 14, 17],
      [0, 4, 7, 11]
    ]
  },
  {
    id: "ii_subv_i",
    label: "ii7 – ♭II7 – Imaj7 (Sustitución Tritonal)",
    desc: "Enfoque Levine: reemplaza V7 por ♭II7 compartiendo las mismas notas guía (3ª↔7ª).",
    chords: [
      [2, 5, 9, 12],
      [1, 5, 8, 11],
      [0, 4, 7, 11]
    ]
  },
  {
    id: "ii_v_i_min",
    label: "iiø – V7♭9 – im7 (Menor)",
    desc: "Sonoridad dramática menor usando semidisminuido y dominante con novena bemol.",
    chords: [
      [2, 5, 8, 12],
      [7, 11, 14, 17, 20],
      [0, 3, 7, 10]
    ]
  },
  {
    id: "modal_interchange",
    label: "IVmaj7 – ivm7 – Imaj7 (Intercambio Modal)",
    desc: "Préstamo del modo paralelo menor (ivm7) generando resolución nostálgica hacia la tónica.",
    chords: [
      [5, 9, 12, 16],
      [5, 8, 12, 15],
      [0, 4, 7, 11]
    ]
  }
];

interface AdvancedEarGymProps {
  rootPc: number;
}

export function AdvancedEarGym({ rootPc }: AdvancedEarGymProps) {
  const [block, setBlock] = useState<GymBlock>("enclosures");
  const [question, setQuestion] = useState<GymQuestion | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [arpeggiated, setArpeggiated] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const generateQuestion = useCallback(
    (targetBlock: GymBlock = block) => {
      clearTimers();
      setSelected(null);

      if (targetBlock === "enclosures") {
        const enc = ENCLOSURE_TYPES[Math.floor(Math.random() * ENCLOSURE_TYPES.length)];
        const targetMidi = 60 + rootPc + 4; // target the Major 3rd!
        const noteSeq = enc.offsets.map((off) => targetMidi + off);
        const chordMidis = [48 + rootPc, 55 + rootPc, 59 + rootPc];

        const playFn = () => {
          clearTimers();
          playChord(chordMidis, 1.8, 0.01);
          noteSeq.forEach((m, i) => {
            const id = window.setTimeout(() => playPianoNote(m, 0.55, 0, 0.28), 320 + i * 320);
            timersRef.current.push(id);
          });
        };

        setQuestion({
          id: `${Date.now()}`,
          answerId: enc.id,
          promptLabel: `Identifica el tipo de enclosure hacia la 3ª (${NOTE_NAMES[(rootPc + 4) % 12]})`,
          explanation: enc.desc,
          rootPc,
          previewMidis: noteSeq,
          play: playFn
        });
        playFn();
        return;
      }

      if (targetBlock === "tensiones") {
        const tChord = TENSION_CHORDS[Math.floor(Math.random() * TENSION_CHORDS.length)];
        const base = 52 + rootPc;
        const midis = tChord.intervals.map((i) => base + i);

        const playFn = (arp = arpeggiated) => {
          clearTimers();
          if (arp) {
            midis.forEach((m, i) => {
              const id = window.setTimeout(() => playPianoNote(m, 1.1, 0, 0.24), i * 240);
              timersRef.current.push(id);
            });
          } else {
            playChord(midis, 1.75, 0.015);
          }
        };

        setQuestion({
          id: `${Date.now()}`,
          answerId: tChord.id,
          promptLabel: "¿Qué acorde con tensión acaba de sonar?",
          explanation: tChord.desc,
          rootPc,
          previewMidis: midis,
          play: playFn
        });
        playFn(arpeggiated);
        return;
      }

      // Sustituciones II-V-I
      const prog = SUBSTITUTION_PROGS[Math.floor(Math.random() * SUBSTITUTION_PROGS.length)];
      const base = 48 + rootPc;
      const preview = prog.chords[1].map((i) => base + i);

      const playFn = () => {
        clearTimers();
        prog.chords.forEach((ch, idx) => {
          const id = window.setTimeout(() => {
            playChord(ch.map((i) => base + i), 1.05, 0.015);
          }, idx * 980);
          timersRef.current.push(id);
        });
      };

      setQuestion({
        id: `${Date.now()}`,
        answerId: prog.id,
        promptLabel: "Identifica la cadencia / sustitución armónica",
        explanation: prog.desc,
        rootPc,
        previewMidis: preview,
        play: playFn
      });
      playFn();
    },
    [block, rootPc, arpeggiated]
  );

  const handleAnswer = (answerId: string) => {
    if (!question || selected !== null) return;
    setSelected(answerId);
    setAttempts((a) => a + 1);
    if (answerId === question.answerId) setHits((h) => h + 1);
  };

  const options =
    block === "enclosures"
      ? ENCLOSURE_TYPES
      : block === "tensiones"
      ? TENSION_CHORDS
      : SUBSTITUTION_PROGS;

  const pct = attempts > 0 ? Math.round((hits / attempts) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Guided Daily Routine Strip */}
      <div className="bg-canvas border border-line rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "enclosures", label: "1. Enclosures (3 min)" },
              { id: "tensiones", label: "2. Tensiones 7♭9 / ♯11 (4 min)" },
              { id: "sustituciones", label: "3. II–V–I y Sustituciones (5 min)" }
            ] as Array<{ id: GymBlock; label: string }>
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setBlock(b.id);
                setQuestion(null);
                setSelected(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                block === b.id
                  ? "bg-accent text-white border-accent"
                  : "bg-surface text-ink border-line hover:border-accent/40"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono font-semibold text-muted">
            Tono: {NOTE_NAMES[rootPc]} ({NOTE_NAMES_ES[rootPc]})
          </span>
          <span className="font-mono font-bold text-accent bg-accent-soft px-2.5 py-1 rounded">
            {hits}/{attempts} ({pct}%)
          </span>
        </div>
      </div>

      {/* Main Prompt Controls */}
      <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-semibold text-ink inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>{question ? question.promptLabel : "Pulsa «Nueva pregunta» para empezar"}</span>
            </h3>
            {block === "tensiones" && (
              <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={arpeggiated}
                  onChange={(e) => setArpeggiated(e.target.checked)}
                  className="accent-blue-800"
                />
                <span>Reproducir arpegiado lento (para aislar la tensión)</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            {question && (
              <button
                type="button"
                onClick={() => question.play(arpeggiated)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-canvas border border-line text-ink hover:border-accent/50 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Repetir</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => generateQuestion(block)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-accent text-white hover:bg-accent/90 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{question ? "Siguiente" : "Nueva pregunta"}</span>
            </button>
          </div>
        </div>

        {/* Answer Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {options.map((opt) => {
            const isPicked = selected === opt.id;
            const isCorrect = question?.answerId === opt.id;
            let cls = "bg-canvas text-ink border-line hover:border-accent/40";
            if (selected && isCorrect) {
              cls = "bg-emerald-50 text-emerald-900 border-emerald-500 ring-1 ring-emerald-400";
            } else if (selected && isPicked && !isCorrect) {
              cls = "bg-red-50 text-red-900 border-red-400";
            }
            return (
              <button
                key={opt.id}
                type="button"
                disabled={!question || selected !== null}
                onClick={() => handleAnswer(opt.id)}
                className={`p-3.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer disabled:cursor-default flex items-center justify-between gap-2 ${cls}`}
              >
                <span>{opt.label}</span>
                {selected && isCorrect && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                )}
                {selected && isPicked && !isCorrect && (
                  <XCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explanation + Keyboard Preview after Answering */}
        {selected && question && (
          <div className="space-y-3 pt-2 border-t border-line">
            <p className="text-xs text-ink">
              <strong className="text-accent">Explicación auditiva:</strong> {question.explanation}
            </p>
            <div className="bg-slate-900 rounded-xl p-3 border border-slate-800">
              <Piano88
                hand="RH"
                labelMode="note"
                rhMidis={question.previewMidis}
                onKeyClick={(midi) => playPianoNote(midi, 0.7)}
                autoScroll
                showMinimap={false}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
