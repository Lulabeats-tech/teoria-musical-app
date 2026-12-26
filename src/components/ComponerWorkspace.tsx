import { Suspense, lazy, useEffect, useState } from "react";
import { PedagogicalHeader } from "./PedagogicalHeader";
import { ViewLoadingFallback } from "./ViewLoadingFallback";
import { ErrorBoundary } from "./ErrorBoundary";
import { useInstrument } from "../context/InstrumentContext";
import { stopAllAudio } from "../lib/audio";
import type { PracticeConfig } from "../lib/data";
import type { ConnectionsTarget } from "./ConnectionsDrawer";
import type { LabSubTab } from "./genres/genreTraditionsData";

const ReharmonizationLabPanel = lazy(() =>
  import("./ReharmonizationLabPanel").then((m) => ({ default: m.ReharmonizationLabPanel }))
);
const ModernTheoryLab = lazy(() =>
  import("./ModernTheoryLab").then((m) => ({ default: m.ModernTheoryLab }))
);
const UpperStructureGraphPanel = lazy(() =>
  import("./UpperStructureGraphPanel").then((m) => ({ default: m.UpperStructureGraphPanel }))
);
const StandardsLensPanel = lazy(() =>
  import("./StandardsLensPanel").then((m) => ({ default: m.StandardsLensPanel }))
);
const CounterpointLabPanel = lazy(() =>
  import("./CounterpointLabPanel").then((m) => ({ default: m.CounterpointLabPanel }))
);
const ComparativeCounterpointPanel = lazy(() =>
  import("./ComparativeCounterpointPanel").then((m) => ({ default: m.ComparativeCounterpointPanel }))
);
const OrchestrationVoicer = lazy(() =>
  import("./OrchestrationVoicer").then((m) => ({ default: m.OrchestrationVoicer }))
);
const OrchestralRangePanel = lazy(() =>
  import("./OrchestralRangePanel").then((m) => ({ default: m.OrchestralRangePanel }))
);
const ScoreMiniEditor = lazy(() =>
  import("./ScoreMiniEditor").then((m) => ({ default: m.ScoreMiniEditor }))
);
const BrazilianHarmonyLab = lazy(() =>
  import("./BrazilianHarmonyLab").then((m) => ({ default: m.BrazilianHarmonyLab }))
);
const BrazilianMastersLab = lazy(() =>
  import("./BrazilianMastersLab").then((m) => ({ default: m.BrazilianMastersLab }))
);
const AcousticsLabPanel = lazy(() =>
  import("./AcousticsLabPanel").then((m) => ({ default: m.AcousticsLabPanel }))
);
const GenreTraditionsLab = lazy(() =>
  import("./GenreTraditionsLab").then((m) => ({ default: m.GenreTraditionsLab }))
);

export type ComponerGroup = "rearm" | "contrapunto" | "generos";

interface ComponerWorkspaceProps {
  initialGroup?: ComponerGroup;
  initialTool?: string;
  initialGenreLab?: LabSubTab;
  initialPresetId?: string;
  initialNonce?: number;
  onStartPractice: (config: PracticeConfig) => void;
  onOpenConnections?: (target: ConnectionsTarget) => void;
}

const GROUP_LABELS: Array<{ id: ComponerGroup; label: string }> = [
  { id: "rearm", label: "Rearmonización & Teoría Moderna" },
  { id: "contrapunto", label: "Contrapunto & Orquestación" },
  { id: "generos", label: "Géneros & Maestros" },
];

export function ComponerWorkspace({
  initialGroup,
  initialTool,
  initialGenreLab,
  initialPresetId,
  initialNonce,
  onStartPractice,
  onOpenConnections,
}: ComponerWorkspaceProps) {
  const { activeKeyPc, setActiveKeyPc } = useInstrument();

  const [group, setGroup] = useState<ComponerGroup>(initialGroup ?? "rearm");
  const [rearmTool, setRearmTool] = useState<"rearm" | "moderna" | "upper" | "standards">("rearm");
  const [contraTool, setContraTool] = useState<"fux" | "comparado" | "solis" | "rango" | "editor">("fux");
  const [generoTool, setGeneroTool] = useState<"brasil" | "maestros" | "estilos" | "acustica">("brasil");

  useEffect(() => {
    if (initialGroup) setGroup(initialGroup);
    if (initialTool) {
      if (initialTool === "rearm" || initialTool === "moderna" || initialTool === "upper" || initialTool === "standards") {
        setRearmTool(initialTool);
      } else if (initialTool === "fux" || initialTool === "comparado" || initialTool === "solis" || initialTool === "rango" || initialTool === "editor") {
        setContraTool(initialTool);
      } else if (initialTool === "brasil" || initialTool === "maestros" || initialTool === "estilos" || initialTool === "acustica") {
        setGeneroTool(initialTool);
      }
    }
  }, [initialGroup, initialTool, initialNonce]);

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 py-8 space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium text-accent uppercase tracking-wider">
            Componer &amp; Arreglar · Laboratorios Creativos
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink tracking-tight mt-1">
            Rearmonización, Contrapunto, Orquestación y Géneros
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-xl self-start">
          {GROUP_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id !== group) stopAllAudio();
                setGroup(item.id);
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                group === item.id
                  ? "bg-surface text-accent shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <ErrorBoundary panelTitle="Laboratorio de Composición">
      <Suspense fallback={<ViewLoadingFallback label="Cargando laboratorio creativo..." compact />}>
      {group === "rearm" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "rearm" as const, label: "Rearmonización A/B" },
                { id: "moderna" as const, label: "Barry Harris · Negativa · Tonnetz" },
                { id: "upper" as const, label: "Upper Structures (Grafos)" },
                { id: "standards" as const, label: "Lente de Standards (Capas)" },
              ]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRearmTool(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  rearmTool === t.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-line text-ink hover:border-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {rearmTool === "rearm" && (
            <>
              <PedagogicalHeader
                title="Laboratorio de Rearmonización Antes / Después"
                goal="Permite comparar en vivo cómo una cadencia estándar gana color armónico al aplicar sustituciones tritonales, dominantes secundarios o intercambio modal."
                steps={[
                  "Elige una técnica de rearmonización en los filtros superiores.",
                  "Escucha primero la versión Original y luego la versión Rearmonizada para oír el contraste.",
                  "Observa las etiquetas funcionales (subV7, iv7, ♯I°7) para aplicarlas a tus arreglos.",
                ]}
              />
              <ReharmonizationLabPanel
                initialTab={
                  initialPresetId === "arriazu_armonia_1" || initialPresetId === "arriazu_curso_2026"
                    ? "arriazu"
                    : undefined
                }
                initialArriazuBook={
                  initialPresetId === "arriazu_curso_2026"
                    ? "curso-rearmonizacion-2026"
                    : initialPresetId === "arriazu_armonia_1"
                    ? "armonia-1"
                    : undefined
                }
                initialNonce={initialNonce}
              />
            </>
          )}

          {rearmTool === "moderna" && (
            <>
              <PedagogicalHeader
                title="Teoría Contemporánea (Barry Harris · Armonía Negativa · LCC / Tonnetz)"
                goal="Explora sistemas armónicos modernos: movimiento escalar de 6ª disminuida, reflexión simétrica sobre el eje tónica-dominante y gravedad tonal."
                steps={[
                  "Selecciona la pestaña teórica que quieras estudiar arriba.",
                  "Cambia el centro tonal o la tríada de partida y escucha las transformaciones en tiempo real.",
                  "Compara la versión Original vs. Negativa o navega por los vecinos P, L y R en el Tonnetz.",
                ]}
              />
              <ModernTheoryLab />
            </>
          )}

          {rearmTool === "upper" && (
            <>
              <PedagogicalHeader
                title="Grafo de Upper Structures"
                goal="Visualiza qué tríadas mayores o menores colocadas en el registro agudo generan tensiones limpias (9, ♯11, 13, ♭9) sobre acordes dominantes."
                steps={[
                  "Elige un acorde dominante base y su alteración deseada.",
                  "Explora los nodos conectados en el grafo para ver la tríada superior exacta.",
                  "Haz clic en cualquier estructura superior para escuchar el voicing completo.",
                ]}
              />
              <UpperStructureGraphPanel />
            </>
          )}

          {rearmTool === "standards" && (
            <>
              <PedagogicalHeader
                title="Lente Armónico de Standards"
                goal="Analiza standards clásicos por capas progresivas: esqueleto básico, sustituciones bebop y rearmonización moderna."
                steps={[
                  "Selecciona un standard del repertorio y ajusta la tonalidad activa.",
                  "Cambia entre capas armónicas para ver cómo evoluciona cada compás.",
                  "Lanza la práctica directa sobre la progresión elegida.",
                ]}
              />
              <StandardsLensPanel
                rootPc={activeKeyPc}
                onChangeRootPc={setActiveKeyPc}
                onStartPractice={onStartPractice}
              />
            </>
          )}
        </div>
      )}

      {group === "contrapunto" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "fux" as const, label: "Juez de Contrapunto (Fux / SATB)" },
                { id: "comparado" as const, label: "Invertible · Lineal · Géneros" },
                { id: "solis" as const, label: "Arreglista de Solis y Sección" },
                { id: "rango" as const, label: "Validador de Tesituras" },
                { id: "editor" as const, label: "Editor SMuFL y MusicXML" },
              ]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setContraTool(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  contraTool === t.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-line text-ink hover:border-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {contraTool === "fux" && (
            <>
              <PedagogicalHeader
                title="Juez de Contrapunto (Especies y Coral SATB)"
                goal="Detecta quintas y octavas paralelas, cruces de voces y saltos prohibidos para dominar la conducción clásica independiente."
                steps={[
                  "Carga un estudio de Fux o un coral SATB y escucha el enlace completo.",
                  "Modifica notas individuales y observa qué reglas se activan o resuelven.",
                  "Busca maximizar el porcentaje de movimiento contrario y oblicuo.",
                ]}
              />
              <CounterpointLabPanel />
            </>
          )}

          {contraTool === "comparado" && (
            <>
              <PedagogicalHeader
                title="Contrapunto Invertible, Lineal Moderno y Contracantos por Género"
                goal="Compara contrapunto invertible (8ª/10ª/12ª), tensión interválica de Hindemith y líneas idiomáticas en Jazz, Tango, Folclore y Flamenco."
                steps={[
                  "Elige el paradigma analítico arriba y escucha Original vs. Invertida.",
                  "Edita alturas por compás para observar cómo cambia la curva de tensión.",
                  "En la sección inferior, escribe una progresión y genera el contracanto por género.",
                ]}
              />
              <ComparativeCounterpointPanel />
            </>
          )}

          {contraTool === "solis" && (
            <>
              <PedagogicalHeader
                title="Arreglista de Solis y Orquestación de Sección"
                goal="Armoniza melodías a 4 y 5 voces (Bloque, Drop 2, Drop 2&4, Double Lead) validando rangos reales y balance dinámico."
                steps={[
                  "Elige una frase melódica y la técnica de voicing de sección.",
                  "Asigna instrumentos reales a cada voz y revisa las alertas de registro o balance.",
                  "Pulsa Partichela en cualquier instrumento para ver su parte transpuesta lista para leer.",
                ]}
              />
              <OrchestrationVoicer />
            </>
          )}

          {contraTool === "rango" && (
            <>
              <PedagogicalHeader
                title="Validador de Tesituras Orquestales"
                goal="Comprueba qué notas suenan cómodas, extremas o imposibles en maderas, metales y cuerdas antes de escribir."
                steps={[
                  "Selecciona un instrumento de la lista por familia.",
                  "Revisa su zona óptima vs. registro extremo en el mapa visual.",
                  "Prueba notas en su tesitura real y adapta la transposición escrita.",
                ]}
              />
              <OrchestralRangePanel />
            </>
          )}

          {contraTool === "editor" && (
            <>
              <PedagogicalHeader
                title="Editor y Visor de Partituras (SMuFL / MusicXML)"
                goal="Escribe pasajes cortos con teclado o MIDI, alterna entre grabado editorial y Real Book y exporta a MusicXML o PDF."
                steps={[
                  "Elige figuras rítmicas e introduce notas en el pentagrama.",
                  "Activa el Modo Atril para ajustar el flujo de compases a tu pantalla.",
                  "Exporta tu partitura en MusicXML o imprime en formato vectorial.",
                ]}
              />
              <ScoreMiniEditor />
            </>
          )}
        </div>
      )}

      {group === "generos" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "brasil" as const, label: "Bossa Nova, Choro y Samba (Chediak/Almada)" },
                { id: "maestros" as const, label: "Hermeto, Guinga y Gismonti" },
                { id: "estilos" as const, label: "Laboratorios (Tango, Folklore, Flamenco)" },
                { id: "acustica" as const, label: "Acústica y Serie Armónica" },
              ]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGeneroTool(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  generoTool === t.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-line text-ink hover:border-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {generoTool === "brasil" && (
            <>
              <PedagogicalHeader
                title="Armonía y Ritmo de la Música Brasileña"
                goal="Estudia bajos cromáticos de Bossa Nova, forma rondó A–B–C del Choro y levadas sincopadas de violão/piano en las 12 tonalidades."
                steps={[
                  "Selecciona un estilo brasileño (Bossa Nova, Choro o Samba-Jazz).",
                  "Transpón al instante usando los 12 botones de tonalidad.",
                  "Pulsa Reproducir con Levada para oír el bajo y las síncopas en tiempo real.",
                ]}
              />
              <BrazilianHarmonyLab />
            </>
          )}

          {generoTool === "maestros" && (
            <>
              <PedagogicalHeader
                title="Maestros Brasileños (Guinga · Hermeto Pascoal · Egberto Gismonti)"
                goal="Combina baixarias contrapuntísticas con pedal al aire, poliacordes de Música Universal y polimetría 6/8 vs 3/4."
                steps={[
                  "Alterna entre Baixarias & Pedal, Poliacordes de Hermeto y Polimetría.",
                  "Edita progresiones o combina dos capas armónicas independientes.",
                  "Escucha las escalas sintéticas compatibles y los grooves polimétricos.",
                ]}
              />
              <BrazilianMastersLab />
            </>
          )}

          {generoTool === "estilos" && (
            <>
              <PedagogicalHeader
                title="Laboratorios por Género (Tango, Folklore, Flamenco, Jazz)"
                goal="Explora recursos rítmicos, cadencias modales y patrones de acompañamiento propios de cada tradición musical."
                steps={[
                  "Elige el género o autor que deseas analizar.",
                  "Prueba sus células características y compáralas auditivamente.",
                  "Envía cualquier patrón directo a tu práctica instrumental.",
                ]}
              />
              <GenreTraditionsLab
                initialLab={initialGenreLab}
                onStartPractice={onStartPractice}
                onOpenConnections={onOpenConnections}
              />
            </>
          )}

          {generoTool === "acustica" && (
            <>
              <PedagogicalHeader
                title="Laboratorio de Acústica y Serie Armónica"
                goal="Comprende por qué ciertos intervalos y voicings suenan estables o ásperos desde la física de los armónicos y los batimentos."
                steps={[
                  "Activa parciales individuales de la serie armónica para oír su timbre.",
                  "Compara afinación temperada vs. entonación justa en tríadas.",
                  "Observa cómo los límites interválicos graves evitan el empastamiento.",
                ]}
              />
              <AcousticsLabPanel />
            </>
          )}
        </div>
      )}
      </Suspense>
      </ErrorBoundary>
    </div>
  );
}
