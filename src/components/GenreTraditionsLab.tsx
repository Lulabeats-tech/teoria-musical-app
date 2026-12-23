import { useEffect, useMemo, useState } from "react";
import { NOTE_NAMES_ES_SHARP } from "../data/noteNames";
import { playPianoNote, stopAllAudio } from "../lib/audio";
import type { PracticeConfig } from "../lib/data";
import { InstrumentFocusBar, useInstrument } from "../context/InstrumentContext";
import { isLabVisibleForFocus } from "../lib/instrumentClassification";
import type { ConnectionsTarget } from "./ConnectionsDrawer";
import type { MelodicTransposition } from "./MelodicCellPlayer";
import { LAB_TABS, type LabSubTab } from "./genres/genreTraditionsData";
import { TraditionsRhythmViews, type TraditionsRhythmLabId } from "./genres/TraditionsRhythmViews";
import { HarmonyScoreViews, type HarmonyScoreLabId } from "./genres/HarmonyScoreViews";
import { JazzMethodsViews, type JazzMethodsLabId } from "./genres/JazzMethodsViews";
import { InstrumentsSessionViews, type InstrumentsSessionLabId } from "./genres/InstrumentsSessionViews";

export type { LabSubTab } from "./genres/genreTraditionsData";

interface GenreTraditionsLabProps {
  initialLab?: LabSubTab;
  onStartPractice: (config: PracticeConfig) => void;
  onOpenConnections?: (target: ConnectionsTarget) => void;
}

const TRADITIONS_RHYTHM_LABS = new Set<LabSubTab>(["folklore", "tango", "flamenco", "boogie", "neosoul"]);
const HARMONY_SCORE_LABS = new Set<LabSubTab>(["espejo_partitura", "contrapunto", "voicings", "cifrados"]);
const JAZZ_METHODS_LABS = new Set<LabSubTab>(["russell", "coker", "parker_bh", "lefkowitz"]);
const INSTRUMENTS_SESSION_LABS = new Set<LabSubTab>(["flauta", "sesion"]);

export function GenreTraditionsLab({
  initialLab = "folklore",
  onStartPractice,
  onOpenConnections
}: GenreTraditionsLabProps) {
  const { focus, meta, activeKeyPc, setActiveKeyPc } = useInstrument();
  const visibleLabs = useMemo(
    () => LAB_TABS.filter((t) => isLabVisibleForFocus(t.id, focus)),
    [focus]
  );
  const [lab, setLab] = useState<LabSubTab>(initialLab);
  const [windTransp, setWindTransp] = useState<MelodicTransposition>("Bb");
  const [rootPc, setRootPc] = useState(activeKeyPc);

  useEffect(() => {
    setRootPc(activeKeyPc);
  }, [activeKeyPc]);

  useEffect(() => {
    if (initialLab) {
      stopAllAudio();
      setLab(initialLab);
    }
  }, [initialLab]);

  useEffect(() => {
    if (!visibleLabs.some((t) => t.id === lab) && visibleLabs.length > 0) {
      stopAllAudio();
      setLab(visibleLabs[0].id);
    }
  }, [visibleLabs, lab]);

  // Stop any running audio sequence cleanly when switching sub-tab or leaving the lab
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [lab]);

  const handleSelectLab = (nextLab: LabSubTab) => {
    if (nextLab !== lab) {
      stopAllAudio();
      setLab(nextLab);
    }
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">
            Patrones Tradicionales y Estudios con Partitura VexFlow
          </h2>
          <p className="mt-1 text-xs text-muted max-w-2xl">
            Folklore argentino, Tango, Flamenco, George Russell, Jerry Coker, Charlie Parker, Barry Harris, Lefkowitz-Brown, Boogie, Neo-Soul y Flauta Dulce.
          </p>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Tónica: <span className="text-accent">{NOTE_NAMES_ES_SHARP[rootPc]}</span>
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {NOTE_NAMES_ES_SHARP.map((n, pc) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setRootPc(pc);
                  setActiveKeyPc(pc);
                  playPianoNote(60 + pc, 0.35);
                }}
                className={`px-2 py-1 text-xs rounded-md font-medium cursor-pointer ${
                  rootPc === pc ? "bg-accent text-white font-semibold" : "bg-subtle text-ink hover:bg-line"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      <InstrumentFocusBar
        onOpenCrossInstrument={
          onOpenConnections
            ? () =>
                onOpenConnections({
                  type: "concept",
                  id: lab === "voicings" ? "drop2" : "guidetone",
                  title: `Laboratorio: ${LAB_TABS.find((t) => t.id === lab)?.label ?? lab}`,
                  subtitle: meta.physicsTag,
                  explanation: meta.summary,
                  openCrossInstrument: true
                })
            : undefined
        }
        className="my-4"
      />

      {/* Sub-tabs filtradas estrictamente por instrumento */}
      <div className="py-4 border-b border-line flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {visibleLabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectLab(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                lab === t.id
                  ? "bg-accent text-white"
                  : "bg-surface border border-line text-ink hover:border-accent/60"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[11px] text-muted shrink-0">
          {visibleLabs.length} labs en {meta.shortLabel}
        </span>
      </div>

      {TRADITIONS_RHYTHM_LABS.has(lab) && (
        <TraditionsRhythmViews
          lab={lab as TraditionsRhythmLabId}
          rootPc={rootPc}
          focus={focus}
          onStartPractice={onStartPractice}
        />
      )}

      {HARMONY_SCORE_LABS.has(lab) && (
        <HarmonyScoreViews
          lab={lab as HarmonyScoreLabId}
          rootPc={rootPc}
          focus={focus}
          onStartPractice={onStartPractice}
        />
      )}

      {JAZZ_METHODS_LABS.has(lab) && (
        <JazzMethodsViews
          lab={lab as JazzMethodsLabId}
          rootPc={rootPc}
          windTransp={windTransp}
          setWindTransp={setWindTransp}
        />
      )}

      {INSTRUMENTS_SESSION_LABS.has(lab) && (
        <InstrumentsSessionViews
          lab={lab as InstrumentsSessionLabId}
          rootPc={rootPc}
          windTransp={windTransp}
          setWindTransp={setWindTransp}
          onStartPractice={onStartPractice}
        />
      )}
    </div>
  );
}
