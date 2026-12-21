import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Volume2,
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  RefreshCw,
  Music,
} from "lucide-react";
import {
  playChord,
  playPianoNote,
  playTimedSequence,
  NOTE_NAMES_ES,
} from "../lib/audio";
import type { EarStats } from "../lib/storage";

export type FunctionalEarMode = "grados" | "funciones";
export type FunctionalTonalMode = "mayor" | "menor";
export type FunctionalEarLevel = 1 | 2 | 3;

interface FunctionalEarTrainerProps {
  mode: FunctionalEarMode;
  earStats: EarStats;
  onUpdateEarStats: (next: EarStats) => void;
  initialRootPc?: number;
}

const CIRCLE_OF_FOURTHS = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7]; // C, F, Bb, Eb, Ab, Db, Gb, B, E, A, D, G
const KEY_NAMES_ES_FLAT = [
  "Do",
  "Re♭",
  "Re",
  "Mi♭",
  "Mi",
  "Fa",
  "Sol♭",
  "Sol",
  "La♭",
  "La",
  "Si♭",
  "Si",
];

interface ScaleDegreeDef {
  id: string;
  semi: number;
  label: string;
  fullName: string;
  isTriadMajor: boolean;
  isTriadMinor: boolean;
  isDiatonicMajor: boolean;
  isDiatonicMinor: boolean;
  majorResPath: number[]; // relative semitones played to demonstrate resolution
  minorResPath: number[];
  majorResText: string;
  minorResText: string;
}

const SCALE_DEGREES_12: ScaleDegreeDef[] = [
  {
    id: "deg_0",
    semi: 0,
    label: "1",
    fullName: "Tónica",
    isTriadMajor: true,
    isTriadMinor: true,
    isDiatonicMajor: true,
    isDiatonicMinor: true,
    majorResPath: [0],
    minorResPath: [0],
    majorResText: "Nota de reposo absoluto (centro tonal).",
    minorResText: "Nota de reposo absoluto (centro tonal).",
  },
  {
    id: "deg_1",
    semi: 1,
    label: "♭2",
    fullName: "2ª menor / Napolitana",
    isTriadMajor: false,
    isTriadMinor: false,
    isDiatonicMajor: false,
    isDiatonicMinor: false,
    majorResPath: [1, 0],
    minorResPath: [1, 0],
    majorResText: "Tensión frigia: desciende un semitono hacia 1.",
    minorResText: "Tensión frigia: desciende un semitono hacia 1.",
  },
  {
    id: "deg_2",
    semi: 2,
    label: "2",
    fullName: "2ª mayor / Supertónica",
    isTriadMajor: false,
    isTriadMinor: false,
    isDiatonicMajor: true,
    isDiatonicMinor: true,
    majorResPath: [2, 0],
    minorResPath: [2, 0],
    majorResText: "Resuelve descendiendo por grado conjunto hacia 1 (o sube a 3).",
    minorResText: "Resuelve descendiendo por grado conjunto hacia 1 (o sube a ♭3).",
  },
  {
    id: "deg_3",
    semi: 3,
    label: "♭3",
    fullName: "3ª menor / Mediante menor",
    isTriadMajor: false,
    isTriadMinor: true,
    isDiatonicMajor: false,
    isDiatonicMinor: true,
    majorResPath: [3, 4],
    minorResPath: [3],
    majorResText: "Color blues/menor prestado: tiende a resolver ascendiendo a 3 (o baja a 2→1).",
    minorResText: "Nota estable de la tríada menor (define la cualidad).",
  },
  {
    id: "deg_4",
    semi: 4,
    label: "3",
    fullName: "3ª mayor / Mediante",
    isTriadMajor: true,
    isTriadMinor: false,
    isDiatonicMajor: true,
    isDiatonicMinor: false,
    majorResPath: [4],
    minorResPath: [4, 3],
    majorResText: "Nota estable de la tríada mayor (define la cualidad luminosa).",
    minorResText: "Aproximación cromática superior: desciende medio tono a ♭3.",
  },
  {
    id: "deg_5",
    semi: 5,
    label: "4",
    fullName: "4ª justa / Subdominante",
    isTriadMajor: false,
    isTriadMinor: false,
    isDiatonicMajor: true,
    isDiatonicMinor: true,
    majorResPath: [5, 4],
    minorResPath: [5, 3],
    majorResText: "Fuerte atracción descendente de semitono hacia 3.",
    minorResText: "Resuelve descendiendo hacia la 3ª menor (♭3).",
  },
  {
    id: "deg_6",
    semi: 6,
    label: "♯4/♭5",
    fullName: "Tritono / Lidia / Blue note",
    isTriadMajor: false,
    isTriadMinor: false,
    isDiatonicMajor: false,
    isDiatonicMinor: false,
    majorResPath: [6, 7],
    minorResPath: [6, 7],
    majorResText: "Sensible del V grado: sube medio tono hacia la 5ª justa (5).",
    minorResText: "Blue note: tira hacia 5 (o desciende cromáticamente a 4).",
  },
  {
    id: "deg_7",
    semi: 7,
    label: "5",
    fullName: "5ª justa / Dominante",
    isTriadMajor: true,
    isTriadMinor: true,
    isDiatonicMajor: true,
    isDiatonicMinor: true,
    majorResPath: [7],
    minorResPath: [7],
    majorResText: "Nota estructural estable de la tríada (anclaje de tónica).",
    minorResText: "Nota estructural estable de la tríada (anclaje de tónica).",
  },
  {
    id: "deg_8",
    semi: 8,
    label: "♭6",
    fullName: "6ª menor / Submediante menor",
    isTriadMajor: false,
    isTriadMinor: false,
    isDiatonicMajor: false,
    isDiatonicMinor: true,
    majorResPath: [8, 7],
    minorResPath: [8, 7],
    majorResText: "Intercambio modal melancólico: desciende medio tono a 5.",
    minorResText: "Fuerte atracción descendente de semitono hacia 5.",
  },
  {
    id: "deg_9",
    semi: 9,
    label: "6",
    fullName: "6ª mayor / Submediante",
    isTriadMajor: false,
    isTriadMinor: false,
    isDiatonicMajor: true,
    isDiatonicMinor: false,
    majorResPath: [9, 7],
    minorResPath: [9, 7],
    majorResText: "Resuelve descendiendo hacia la 5ª justa (5).",
    minorResText: "Color dórico/melódico: desciende hacia 5 (o sube a ♭7/7).",
  },
  {
    id: "deg_10",
    semi: 10,
    label: "♭7",
    fullName: "7ª menor / Subtónica",
    isTriadMajor: false,
    isTriadMinor: false,
    isDiatonicMajor: false,
    isDiatonicMinor: true,
    majorResPath: [10, 9, 7],
    minorResPath: [10, 12],
    majorResText: "Color mixolidio/blues: desciende a 6→5 o resuelve por tono a 1.",
    minorResText: "Subtónica menor: resuelve hacia 1 (octava) o desciende a 5.",
  },
  {
    id: "deg_11",
    semi: 11,
    label: "7",
    fullName: "7ª mayor / Sensible",
    isTriadMajor: false,
    isTriadMinor: false,
    isDiatonicMajor: true,
    isDiatonicMinor: false,
    majorResPath: [11, 12],
    minorResPath: [11, 12],
    majorResText: "Sensible clásica: fuerte atracción ascendente de semitono a 1.",
    minorResText: "Sensible armónica: sube medio tono hacia la tónica (1).",
  },
];

interface HarmonicFunctionDef {
  id: string;
  label: string;
  role: string;
  level: FunctionalEarLevel;
  voicing: number[]; // relative to tonic C4 (60)
  guideTonesFrom: number[]; // [3rd, 7th] relative to C4 (60)
  guideTonesTo: number[]; // resolution [target1, target2] relative to C4 (60)
  guideTargetName: string;
  guideDesc: string;
}

const FUNCTIONS_MAJOR: HarmonicFunctionDef[] = [
  {
    id: "fn_maj_I",
    label: "Imaj7",
    role: "Tónica (Reposo)",
    level: 1,
    voicing: [-12, 4, 7, 11],
    guideTonesFrom: [4, 11],
    guideTonesTo: [4, 11],
    guideTargetName: "Imaj7",
    guideDesc: "Las notas guía (3ª y 7ª mayor) establecen el reposo armónico de tónica.",
  },
  {
    id: "fn_maj_IV",
    label: "IVmaj7",
    role: "Subdominante",
    level: 1,
    voicing: [-7, 4, 5, 9],
    guideTonesFrom: [9, 4],
    guideTonesTo: [7, 4],
    guideTargetName: "Imaj7 (o V7)",
    guideDesc: "La 3ª (6 del tono) tiende a bajar a 5; la 7ª (3 del tono) queda como nota común.",
  },
  {
    id: "fn_maj_V7",
    label: "V7",
    role: "Dominante",
    level: 1,
    voicing: [-5, -1, 5, 9],
    guideTonesFrom: [-1, 5],
    guideTonesTo: [0, 4],
    guideTargetName: "Imaj7",
    guideDesc: "Tritono 3ª→7ª: la sensible (7) sube medio tono a 1 y la 7ª (4) baja medio tono a 3.",
  },
  {
    id: "fn_maj_ii7",
    label: "ii7",
    role: "Pre-dominante",
    level: 2,
    voicing: [-10, 0, 5, 9],
    guideTonesFrom: [5, 12],
    guideTonesTo: [5, 11],
    guideTargetName: "V7",
    guideDesc: "Hacia V7: la 3ª (4) se mantiene común como 7ª de V7 y la 7ª (1) baja medio tono a la sensible (7).",
  },
  {
    id: "fn_maj_vi7",
    label: "vi7",
    role: "Tónica relativa",
    level: 2,
    voicing: [-3, 0, 4, 7],
    guideTonesFrom: [0, 7],
    guideTonesTo: [0, 5],
    guideTargetName: "ii7",
    guideDesc: "Comparte 3 notas con Imaj7. Hacia ii7: la 3ª (1) se retiene como 7ª y la 7ª (5) desciende a la 3ª (4).",
  },
  {
    id: "fn_maj_bII7",
    label: "♭II7 (SubV7)",
    role: "Sustituto de tritono",
    level: 3,
    voicing: [-11, -1, 5, 8],
    guideTonesFrom: [-1, 5],
    guideTonesTo: [0, 4],
    guideTargetName: "Imaj7",
    guideDesc: "Comparte exactamente el mismo tritono (3ª y 7ª enarmónicas) que V7, pero su bajo resuelve ♭2 → 1.",
  },
  {
    id: "fn_maj_II7",
    label: "II7 (V7/V)",
    role: "Dominante secundario",
    level: 3,
    voicing: [-10, 0, 6, 9],
    guideTonesFrom: [6, 12],
    guideTonesTo: [5, 11],
    guideTargetName: "V7",
    guideDesc: "La 3ª mayor (♯4) desciende cromáticamente a la 7ª de V7 (4) y la 7ª (1) baja a la sensible (7).",
  },
  {
    id: "fn_maj_iii7",
    label: "iii7",
    role: "Mediante",
    level: 3,
    voicing: [-8, 2, 7, 11],
    guideTonesFrom: [7, 2],
    guideTonesTo: [7, 0],
    guideTargetName: "vi7",
    guideDesc: "Sustituto suave de tónica. Hacia vi7: la 7ª (2) baja a 1 y la 3ª (5) se mantiene común.",
  },
];

const FUNCTIONS_MINOR: HarmonicFunctionDef[] = [
  {
    id: "fn_min_im7",
    label: "im7",
    role: "Tónica menor",
    level: 1,
    voicing: [-12, 3, 7, 10],
    guideTonesFrom: [3, 10],
    guideTonesTo: [3, 10],
    guideTargetName: "im7",
    guideDesc: "Las notas guía (♭3 y ♭7) definen el color estable de la tónica menor.",
  },
  {
    id: "fn_min_iv7",
    label: "iv7",
    role: "Subdominante menor",
    level: 1,
    voicing: [-7, 3, 5, 8],
    guideTonesFrom: [8, 3],
    guideTonesTo: [7, 3],
    guideTargetName: "im7",
    guideDesc: "La 3ª (♭6) resuelve descendiendo medio tono a la 5ª de im7; la 7ª (♭3) queda común.",
  },
  {
    id: "fn_min_V7alt",
    label: "V7(♭9)",
    role: "Dominante menor",
    level: 1,
    voicing: [-5, -1, 5, 8],
    guideTonesFrom: [-1, 5],
    guideTonesTo: [0, 3],
    guideTargetName: "im7",
    guideDesc: "La sensible (7) sube medio tono a 1 y la 7ª (4) desciende hacia ♭3.",
  },
  {
    id: "fn_min_ii07",
    label: "iiø7",
    role: "Pre-dominante menor",
    level: 2,
    voicing: [-10, 0, 5, 8],
    guideTonesFrom: [5, 12],
    guideTonesTo: [5, 11],
    guideTargetName: "V7(♭9)",
    guideDesc: "Hacia V7: la 3ª (4) se retiene como 7ª de V7 y la 7ª (1) desciende medio tono a la sensible (7).",
  },
  {
    id: "fn_min_bVI",
    label: "♭VImaj7",
    role: "Submediante mayor",
    level: 2,
    voicing: [-4, 0, 3, 7],
    guideTonesFrom: [0, 7],
    guideTonesTo: [0, 5],
    guideTargetName: "iiø7",
    guideDesc: "Color dramático del modo menor natural. Hacia iiø7: la 7ª (5) desciende a 4.",
  },
  {
    id: "fn_min_bII7",
    label: "♭II7 (SubV7)",
    role: "Sustituto de tritono",
    level: 3,
    voicing: [-11, -1, 5, 8],
    guideTonesFrom: [-1, 5],
    guideTonesTo: [0, 3],
    guideTargetName: "im7",
    guideDesc: "Comparte el tritono de V7 y resuelve con el bajo cromático ♭2 → 1 hacia la tónica menor.",
  },
  {
    id: "fn_min_bVII7",
    label: "♭VII7",
    role: "Backdoor / Modal",
    level: 3,
    voicing: [-2, 2, 5, 8],
    guideTonesFrom: [2, 8],
    guideTonesTo: [3, 7],
    guideTargetName: "im7",
    guideDesc: "Cadencia modal menor: la 3ª (2) sube a ♭3 y la 7ª (♭6) baja medio tono a 5.",
  },
];

interface ActiveQuestion {
  answerId: string;
  answerLabel: string;
  degreeDef?: ScaleDegreeDef;
  funcDef?: HarmonicFunctionDef;
  rootMidi: number;
}

export function FunctionalEarTrainer({
  mode,
  earStats,
  onUpdateEarStats,
  initialRootPc = 0,
}: FunctionalEarTrainerProps) {
  const [tonalMode, setTonalMode] = useState<FunctionalTonalMode>("mayor");
  const [level, setLevel] = useState<FunctionalEarLevel>(2);
  const [rootPc, setRootPc] = useState<number>(initialRootPc);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [hitsSinceRotate, setHitsSinceRotate] = useState<number>(0);
  const [rotationNotice, setRotationNotice] = useState<string | null>(null);
  const [question, setQuestion] = useState<ActiveQuestion | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const playTimerRef = useRef<number | null>(null);

  const clearPlayTimer = useCallback(() => {
    if (playTimerRef.current !== null) {
      window.clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearPlayTimer(), [clearPlayTimer]);

  const degreePool = useMemo(() => {
    return SCALE_DEGREES_12.filter((d) => {
      if (level === 3) return true;
      if (level === 2) return tonalMode === "mayor" ? d.isDiatonicMajor : d.isDiatonicMinor;
      return tonalMode === "mayor" ? d.isTriadMajor : d.isTriadMinor;
    });
  }, [level, tonalMode]);

  const functionPool = useMemo(() => {
    const base = tonalMode === "mayor" ? FUNCTIONS_MAJOR : FUNCTIONS_MINOR;
    return base.filter((f) => f.level <= level);
  }, [level, tonalMode]);

  const playPreparatoryCadence = useCallback(
    (keyPc: number, tMode: FunctionalTonalMode) => {
      const base = 60 + keyPc;
      const chords =
        tMode === "mayor"
          ? [
              [base - 12, base, base + 4, base + 7], // I
              [base - 7, base, base + 5, base + 9], // IV
              [base - 5, base - 1, base + 2, base + 5], // V7
              [base - 12, base, base + 4, base + 7], // I
            ]
          : [
              [base - 12, base, base + 3, base + 7], // i
              [base - 7, base, base + 5, base + 8], // iv
              [base - 5, base - 1, base + 2, base + 5], // V7
              [base - 12, base, base + 3, base + 7], // i
            ];

      playTimedSequence(
        chords.map((midis, i) => ({
          midis,
          duration: i === 3 ? 0.58 : 0.36,
          offset: i * 0.4,
        }))
      );
      return 4 * 0.4 + 0.45; // total seconds before mystery target
    },
    []
  );

  const playTargetOnly = useCallback((q: ActiveQuestion) => {
    if (q.degreeDef) {
      playPianoNote(q.rootMidi + q.degreeDef.semi, 1.15, 0, 0.28);
      return;
    }
    if (q.funcDef) {
      playChord(
        q.funcDef.voicing.map((s) => q.rootMidi + s),
        1.45,
        0.03
      );
    }
  }, []);

  const playCadenceAndQuestion = useCallback(
    (q: ActiveQuestion, keyPc: number, tMode: FunctionalTonalMode) => {
      clearPlayTimer();
      setIsPlayingAudio(true);
      const waitSec = playPreparatoryCadence(keyPc, tMode);
      playTimerRef.current = window.setTimeout(() => {
        playTargetOnly(q);
        playTimerRef.current = window.setTimeout(() => {
          setIsPlayingAudio(false);
        }, 700);
      }, Math.round(waitSec * 1000));
    },
    [clearPlayTimer, playPreparatoryCadence, playTargetOnly]
  );

  const playResolutionDemo = useCallback(
    (q: ActiveQuestion) => {
      if (q.degreeDef) {
        const path =
          tonalMode === "mayor" ? q.degreeDef.majorResPath : q.degreeDef.minorResPath;
        const tonicChord =
          tonalMode === "mayor"
            ? [q.rootMidi - 12, q.rootMidi, q.rootMidi + 4, q.rootMidi + 7]
            : [q.rootMidi - 12, q.rootMidi, q.rootMidi + 3, q.rootMidi + 7];
        playChord(tonicChord, Math.max(1.3, path.length * 0.55 + 0.6), 0);
        path.forEach((semi, idx) => {
          playPianoNote(q.rootMidi + semi, idx === path.length - 1 ? 0.95 : 0.42, 0.12 + idx * 0.45, 0.26);
        });
        return;
      }
      if (q.funcDef) {
        const gFrom = q.funcDef.guideTonesFrom.map((s) => q.rootMidi + s);
        const gTo = q.funcDef.guideTonesTo.map((s) => q.rootMidi + s);
        playTimedSequence([
          { midis: gFrom, duration: 0.9, offset: 0 },
          { midis: gTo, duration: 1.15, offset: 0.98 },
        ]);
      }
    },
    [tonalMode]
  );

  const buildNextQuestion = useCallback(
    (keyPc: number): ActiveQuestion => {
      const rootMidi = 60 + keyPc;
      if (mode === "grados") {
        const picked = degreePool[Math.floor(Math.random() * degreePool.length)];
        return {
          answerId: picked.id,
          answerLabel: `${picked.label} · ${picked.fullName}`,
          degreeDef: picked,
          rootMidi,
        };
      }
      const picked = functionPool[Math.floor(Math.random() * functionPool.length)];
      return {
        answerId: picked.id,
        answerLabel: `${picked.label} · ${picked.role}`,
        funcDef: picked,
        rootMidi,
      };
    },
    [mode, degreePool, functionPool]
  );

  useEffect(() => {
    const q = buildNextQuestion(rootPc);
    setQuestion(q);
    setSelectedId(null);
  }, [buildNextQuestion, rootPc]);

  const handleNewQuestion = (overrideKeyPc?: number) => {
    const targetKey = typeof overrideKeyPc === "number" ? overrideKeyPc : rootPc;
    const q = buildNextQuestion(targetKey);
    setQuestion(q);
    setSelectedId(null);
    playCadenceAndQuestion(q, targetKey, tonalMode);
  };

  const handleAnswer = (id: string) => {
    if (!question || selectedId !== null) return;
    setSelectedId(id);
    const isCorrect = id === question.answerId;
    const nextStreak = isCorrect ? earStats.streak + 1 : 0;

    const statKey = question.degreeDef
      ? `${tonalMode}_${question.degreeDef.id}`
      : `${tonalMode}_${question.answerId}`;

    const prevById = earStats.byId?.[question.answerId] ?? { ok: 0, total: 0 };
    const prevByDegree = earStats.byDegree?.[statKey] ?? { ok: 0, total: 0 };

    onUpdateEarStats({
      correct: earStats.correct + (isCorrect ? 1 : 0),
      total: earStats.total + 1,
      streak: nextStreak,
      bestStreak: Math.max(earStats.bestStreak, nextStreak),
      byId: {
        ...earStats.byId,
        [question.answerId]: {
          ok: prevById.ok + (isCorrect ? 1 : 0),
          total: prevById.total + 1,
        },
      },
      byDegree: {
        ...(earStats.byDegree ?? {}),
        [statKey]: {
          ok: prevByDegree.ok + (isCorrect ? 1 : 0),
          total: prevByDegree.total + 1,
        },
      },
    });

    if (isCorrect && autoRotate) {
      const nextCount = hitsSinceRotate + 1;
      if (nextCount >= 5) {
        setHitsSinceRotate(0);
        const curPos = CIRCLE_OF_FOURTHS.indexOf(rootPc);
        const nextKey = CIRCLE_OF_FOURTHS[(curPos + 1) % CIRCLE_OF_FOURTHS.length];
        setRotationNotice(
          `¡5 aciertos en ${KEY_NAMES_ES_FLAT[rootPc]}! Próxima pregunta en ${KEY_NAMES_ES_FLAT[nextKey]} (Círculo de 4ªs).`
        );
      } else {
        setHitsSinceRotate(nextCount);
        setRotationNotice(null);
      }
    } else if (!isCorrect) {
      setRotationNotice(null);
    }
  };

  const handleNextAfterAnswer = () => {
    let nextKey = rootPc;
    if (rotationNotice) {
      const curPos = CIRCLE_OF_FOURTHS.indexOf(rootPc);
      nextKey = CIRCLE_OF_FOURTHS[(curPos + 1) % CIRCLE_OF_FOURTHS.length];
      setRootPc(nextKey);
      setRotationNotice(null);
    }
    handleNewQuestion(nextKey);
  };

  const curCircleIdx = Math.max(0, CIRCLE_OF_FOURTHS.indexOf(rootPc));
  const nextCircleKeyPc = CIRCLE_OF_FOURTHS[(curCircleIdx + 1) % CIRCLE_OF_FOURTHS.length];
  const accuracy = earStats.total > 0 ? Math.round((earStats.correct / earStats.total) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main trainer */}
      <section className="lg:col-span-8 bg-surface border border-line rounded-xl p-5 md:p-7 space-y-6">
        {/* Controls Row: Tonal Mode + Progressive Level */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-line">
          <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
            {(["mayor", "menor"] as FunctionalTonalMode[]).map((tm) => (
              <button
                key={tm}
                type="button"
                onClick={() => setTonalMode(tm)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer transition-colors ${
                  tonalMode === tm ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                {tm === "mayor" ? "Modo Mayor" : "Modo Menor"}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg">
            {(
              [
                { id: 1 as const, label: "Niv. 1 · Tríada (1-3-5)" },
                { id: 2 as const, label: "Niv. 2 · Diatónico (1-7)" },
                { id: 3 as const, label: "Niv. 3 · Cromático (12)" },
              ]
            ).map((lv) => (
              <button
                key={lv.id}
                type="button"
                onClick={() => setLevel(lv.id)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                  level === lv.id
                    ? "bg-surface text-accent shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                {lv.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active key + Circle of Fourths Rotation */}
        <div className="bg-canvas border border-line rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-muted">Tonalidad activa:</span>
              <span className="px-2.5 py-1 font-mono font-semibold bg-accent-soft text-accent rounded-md">
                {KEY_NAMES_ES_FLAT[rootPc]} {tonalMode === "mayor" ? "Mayor" : "menor"} ({NOTE_NAMES_ES[rootPc]})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                autoRotate
                  ? "bg-accent-soft border-accent/50 text-accent"
                  : "bg-surface border-line text-muted hover:text-ink"
              }`}
            >
              <RefreshCw className="w-3 h-3" />
              <span>
                {autoRotate
                  ? `Rotar 4ªs cada 5 aciertos (${hitsSinceRotate}/5 → ${KEY_NAMES_ES_FLAT[nextCircleKeyPc]})`
                  : "Rotación automática desactivada"}
              </span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {CIRCLE_OF_FOURTHS.map((pc) => (
              <button
                key={pc}
                type="button"
                onClick={() => {
                  setRootPc(pc);
                  setHitsSinceRotate(0);
                  setRotationNotice(null);
                  playPreparatoryCadence(pc, tonalMode);
                }}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                  rootPc === pc
                    ? "bg-accent text-white"
                    : "bg-surface border border-line text-ink hover:border-accent/60"
                }`}
              >
                {KEY_NAMES_ES_FLAT[pc]}
              </button>
            ))}
          </div>
        </div>

        {/* Audio Trigger Controls */}
        <div className="space-y-3">
          <p className="text-sm text-muted">
            {mode === "grados"
              ? `Se fija la tonalidad con la cadencia ${
                  tonalMode === "mayor" ? "I – IV – V7 – I" : "i – iv – V7 – i"
                } y luego suena la nota incógnita. Identificá su grado funcional.`
              : `Se fija la tonalidad con la cadencia ${
                  tonalMode === "mayor" ? "I – IV – V7 – I" : "i – iv – V7 – i"
                } y luego suena un acorde dentro de esa tonalidad. Reconocé su función armónica.`}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => question && playCadenceAndQuestion(question, rootPc, tonalMode)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
            >
              <Volume2 className="w-4 h-4" />
              <span>{isPlayingAudio ? "Sonando…" : "Repetir cadencia + pregunta"}</span>
            </button>
            <button
              type="button"
              onClick={() => question && playTargetOnly(question)}
              className="px-3.5 py-2.5 text-xs font-semibold text-ink bg-surface border border-line hover:border-accent/60 rounded-lg cursor-pointer"
            >
              Solo pregunta
            </button>
            <button
              type="button"
              onClick={() => playPreparatoryCadence(rootPc, tonalMode)}
              className="px-3.5 py-2.5 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer"
            >
              Solo cadencia ({tonalMode === "mayor" ? "I–IV–V7–I" : "i–iv–V7–i"})
            </button>
            <button
              type="button"
              onClick={() => handleNewQuestion()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-ink bg-surface border border-line hover:border-ink/40 rounded-lg cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Nueva</span>
            </button>
          </div>
        </div>

        {/* Answer Options Grid */}
        {mode === "grados" ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {degreePool.map((deg) => {
              const isPicked = selectedId === deg.id;
              const isCorrect = question?.answerId === deg.id;
              const revealed = selectedId !== null;
              let cls = "bg-canvas border-line text-ink hover:border-accent/70";
              if (revealed && isCorrect)
                cls = "bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold";
              else if (revealed && isPicked && !isCorrect)
                cls = "bg-rose-50 border-rose-600 text-rose-900";
              else if (revealed) cls = "bg-subtle border-line text-muted";

              return (
                <button
                  key={deg.id}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleAnswer(deg.id)}
                  className={`p-3 rounded-xl border text-center transition-colors cursor-pointer disabled:cursor-default flex flex-col items-center justify-center gap-0.5 ${cls}`}
                >
                  <span className="font-mono text-base font-bold">{deg.label}</span>
                  <span className="text-[10px] leading-tight line-clamp-1 opacity-80">
                    {deg.fullName.split("/")[0].trim()}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {functionPool.map((fn) => {
              const isPicked = selectedId === fn.id;
              const isCorrect = question?.answerId === fn.id;
              const revealed = selectedId !== null;
              let cls = "bg-canvas border-line text-ink hover:border-accent/70";
              if (revealed && isCorrect)
                cls = "bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold";
              else if (revealed && isPicked && !isCorrect)
                cls = "bg-rose-50 border-rose-600 text-rose-900";
              else if (revealed) cls = "bg-subtle border-line text-muted";

              return (
                <button
                  key={fn.id}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleAnswer(fn.id)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-default flex flex-col gap-0.5 ${cls}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-lg font-semibold">{fn.label}</span>
                    {revealed && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                    {revealed && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-rose-700 shrink-0" />}
                  </div>
                  <span className="text-[11px] opacity-80">{fn.role}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Reveal & Resolution Feedback */}
        {selectedId !== null && question && (
          <div className="p-4 rounded-xl bg-canvas border border-line space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">
                  {selectedId === question.answerId
                    ? `Correcto: ${question.answerLabel}.`
                    : `Era ${question.answerLabel}. Escuchá su resolución para interiorizar su tendencia tonal.`}
                </p>
                {question.degreeDef && (
                  <p className="text-xs text-muted leading-relaxed">
                    <strong className="text-accent">Resolución natural:</strong>{" "}
                    {tonalMode === "mayor"
                      ? question.degreeDef.majorResText
                      : question.degreeDef.minorResText}
                  </p>
                )}
                {question.funcDef && (
                  <p className="text-xs text-muted leading-relaxed">
                    <strong className="text-accent">
                      Notas guía (3ª → 7ª hacia {question.funcDef.guideTargetName}):
                    </strong>{" "}
                    {question.funcDef.guideDesc}
                  </p>
                )}
                {rotationNotice && (
                  <p className="text-xs font-semibold text-accent pt-0.5">{rotationNotice}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playResolutionDemo(question)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors"
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>
                    {mode === "grados" ? "Escuchar resolución" : "Escuchar conducción 3ª → 7ª"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleNextAfterAnswer}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                >
                  {rotationNotice ? `Siguiente (${KEY_NAMES_ES_FLAT[nextCircleKeyPc]})` : "Siguiente"}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Sidebar: Global stats + Degree Accuracy Matrix */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-surface border border-line rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-ink tracking-wide">Tu registro</h2>
            {earStats.total > 0 && (
              <button
                type="button"
                onClick={() =>
                  onUpdateEarStats({
                    correct: 0,
                    total: 0,
                    streak: 0,
                    bestStreak: 0,
                    byId: {},
                    byDegree: {},
                  })
                }
                className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reiniciar</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="font-mono text-2xl font-medium text-ink tabular-nums">
                {earStats.correct}/{earStats.total}
              </p>
              <p className="text-xs text-muted mt-0.5">Aciertos</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-accent tabular-nums">{accuracy}%</p>
              <p className="text-xs text-muted mt-0.5">Precisión</p>
            </div>
            <div>
              <p className="font-mono text-xl font-medium text-ink tabular-nums">{earStats.streak}</p>
              <p className="text-xs text-muted mt-0.5">Racha actual</p>
            </div>
            <div>
              <p className="font-mono text-xl font-medium text-ink tabular-nums">
                {earStats.bestStreak}
              </p>
              <p className="text-xs text-muted mt-0.5">Mejor racha</p>
            </div>
          </div>
        </div>

        {/* Accuracy by Degree / Function (persisted in storage.ts) */}
        <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
          <div>
            <h2 className="text-xs font-semibold text-ink tracking-wide">
              Precisión por {mode === "grados" ? "grado" : "función"} ({tonalMode})
            </h2>
            <p className="text-[11px] text-muted mt-0.5">
              Guardado automáticamente en tu dispositivo.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(mode === "grados" ? SCALE_DEGREES_12 : tonalMode === "mayor" ? FUNCTIONS_MAJOR : FUNCTIONS_MINOR).map(
              (item) => {
                const statKey = `${tonalMode}_${item.id}`;
                const st = earStats.byDegree?.[statKey];
                const pct = st && st.total > 0 ? Math.round((st.ok / st.total) * 100) : null;
                let badgeCls = "bg-canvas border-line text-muted";
                if (pct !== null && pct >= 80)
                  badgeCls = "bg-emerald-50 border-emerald-200 text-emerald-900";
                else if (pct !== null && pct >= 50)
                  badgeCls = "bg-amber-50 border-amber-200 text-amber-900";
                else if (pct !== null)
                  badgeCls = "bg-rose-50 border-rose-200 text-rose-900";

                return (
                  <div
                    key={item.id}
                    className={`p-2 rounded-lg border text-center ${badgeCls}`}
                    title={st ? `${st.ok}/${st.total} aciertos` : "Sin intentos"}
                  >
                    <p className="font-mono text-xs font-bold leading-none">{item.label}</p>
                    <p className="font-mono text-[10px] mt-1 tabular-nums">
                      {pct !== null ? `${pct}%` : "—"}
                    </p>
                  </div>
                );
              }
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
