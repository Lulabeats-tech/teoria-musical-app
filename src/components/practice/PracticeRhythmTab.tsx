// src/components/practice/PracticeRhythmTab.tsx

import { useMemo } from "react";
import type { InstrumentProfile } from "../../context/InstrumentContext";
import { stopAllAudio } from "../../lib/audio";
import { PedagogicalHeader } from "../PedagogicalHeader";
import { RhythmRadarPanel } from "../RhythmRadarPanel";
import { SubdivisionsElasticLab } from "../rhythm/SubdivisionsElasticLab";
import { DisplacementNegativeLab } from "../rhythm/DisplacementNegativeLab";
import { ClavesGroovesPolyLab } from "../rhythm/ClavesGroovesPolyLab";
import { BombometroFolkloreLab } from "../rhythm/BombometroFolkloreLab";
import { BodyPercussionRoutineLab } from "../rhythm/BodyPercussionRoutineLab";
import { StrumPatternBuilder } from "../StrumPatternBuilder";
import { RhythmicDictationPanel } from "../RhythmicDictationPanel";
import { ErrorBoundary } from "../ErrorBoundary";

export type RitmoViewMode =
  | "radar"
  | "subdivisiones"
  | "desplaza"
  | "claves"
  | "bombometro"
  | "corporal"
  | "rasgueo"
  | "dictado";

export interface PracticeRhythmTabProps {
  instrumentProfile: InstrumentProfile;
  ritmoViewMode: RitmoViewMode;
  onChangeRitmoViewMode: (mode: RitmoViewMode) => void;
  bpm?: number;
  onChangeBpm?: (bpm: number) => void;
}

export function PracticeRhythmTab({
  instrumentProfile,
  ritmoViewMode,
  onChangeRitmoViewMode,
  bpm,
  onChangeBpm,
}: PracticeRhythmTabProps) {
  const orderedRitmoTools = useMemo(() => {
    const all = [
      { id: "radar" as const, label: "Radar Rítmico" },
      { id: "subdivisiones" as const, label: "Subdivisiones, Amalgamas y Elastic" },
      { id: "desplaza" as const, label: "Desplazamiento, Ritmo Negativo y Modulación" },
      { id: "claves" as const, label: "Claves, Grooves y Polimetría" },
      { id: "bombometro" as const, label: "Bombómetro Folklore" },
      { id: "corporal" as const, label: "Percusión Corporal" },
      { id: "dictado" as const, label: "Dictado y Lectura RCS" },
      {
        id: "rasgueo" as const,
        label: instrumentProfile === "percussion" ? "Grooves y Patrones" : "Constructor de Rasgueos",
      },
    ];
    const orderByInst: Record<string, Array<(typeof all)[number]["id"]>> = {
      guitar: ["rasgueo", "bombometro", "claves", "corporal", "subdivisiones", "desplaza", "radar", "dictado"],
      percussion: ["claves", "corporal", "subdivisiones", "desplaza", "bombometro", "radar", "dictado", "rasgueo"],
    };
    const order = orderByInst[instrumentProfile] ?? [
      "radar",
      "subdivisiones",
      "desplaza",
      "claves",
      "corporal",
      "bombometro",
      "dictado",
      "rasgueo",
    ];
    return order.map((id) => all.find((t) => t.id === id)!);
  }, [instrumentProfile]);

  return (
    <section className="mt-6 space-y-5">
      <PedagogicalHeader
        title="Laboratorio de Ritmo, Subdivisión y Groove"
        goal="Desarrolla precisión rítmica interna, polirritmos, lectura de rasgueos idiomáticos y dictado rítmico por células."
        steps={[
          "Elige entre Radar, Subdivisiones/Amalgamas, Desplazamiento/Modulación, Claves/Polimetría, Bombómetro, Rasgueos o Dictado/RCS.",
          "Ajusta el tempo y el compás antes de pulsar Iniciar.",
          "Sigue la subdivisión visual en voz alta o tocando sobre el pulso.",
        ]}
      />
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-subtle rounded-xl w-fit">
        {orderedRitmoTools.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              if (m.id !== ritmoViewMode) stopAllAudio();
              onChangeRitmoViewMode(m.id);
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              ritmoViewMode === m.id
                ? "bg-surface text-accent shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <ErrorBoundary panelTitle="Laboratorio de Ritmo">
        {ritmoViewMode === "radar" ? (
          <RhythmRadarPanel initialBpm={bpm} onBpmChange={onChangeBpm} />
        ) : ritmoViewMode === "subdivisiones" ? (
          <SubdivisionsElasticLab initialBpm={bpm} onBpmChange={onChangeBpm} />
        ) : ritmoViewMode === "desplaza" ? (
          <DisplacementNegativeLab initialBpm={bpm} onBpmChange={onChangeBpm} />
        ) : ritmoViewMode === "claves" ? (
          <ClavesGroovesPolyLab initialBpm={bpm} onBpmChange={onChangeBpm} />
        ) : ritmoViewMode === "corporal" ? (
          <BodyPercussionRoutineLab initialBpm={bpm} onBpmChange={onChangeBpm} />
        ) : ritmoViewMode === "bombometro" ? (
          <BombometroFolkloreLab initialBpm={bpm} onBpmChange={onChangeBpm} />
        ) : ritmoViewMode === "rasgueo" ? (
          <StrumPatternBuilder initialBpm={bpm} onBpmChange={onChangeBpm} />
        ) : (
          <RhythmicDictationPanel initialBpm={bpm} onBpmChange={onChangeBpm} />
        )}
      </ErrorBoundary>
    </section>
  );
}
