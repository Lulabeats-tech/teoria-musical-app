import { CIRCLE_OF_FOURTHS, NOTE_NAMES } from "../../lib/audio";
import { loadAdaptiveWeights, type AdaptiveWeightEntry } from "../../lib/adaptiveRhythmWeights";
import type { FsrsCard } from "../../lib/fsrsScheduler";
import { STORAGE_KEYS, todayISO, type StudyProgress } from "../../lib/storage";
import type { CatalogBundle, CatalogId, PracticeLaunchSpec } from "../schema";

export type StudyRecommendationKind =
  | "fsrs_due"
  | "weak_rhythm"
  | "next_unlocked"
  | "routine_continuity";

export interface StudyRecommendation {
  id: string;
  kind: StudyRecommendationKind;
  badge: string;
  title: string;
  reason: string;
  priorityScore: number;
  suggestedKeyPc: number;
  suggestedKeyName: string;
  durationLabel: string;
  targetPillar: "ruta" | "aprender" | "practicar" | "componer";
  targetSubTab?: string;
  targetToolId?: string;
  sectionId?: string;
  launchSpec: PracticeLaunchSpec;
}

const KEY_NAME_TO_PC: Record<string, number> = {
  C: 0,
  Do: 0,
  "C#": 1,
  Db: 1,
  "D♭": 1,
  Reb: 1,
  D: 2,
  Re: 2,
  "D#": 3,
  Eb: 3,
  "E♭": 3,
  Mib: 3,
  E: 4,
  Mi: 4,
  F: 5,
  Fa: 5,
  "F#": 6,
  Gb: 6,
  "G♭": 6,
  Solb: 6,
  G: 7,
  Sol: 7,
  "G#": 8,
  Ab: 8,
  "A♭": 8,
  Lab: 8,
  A: 9,
  La: 9,
  "A#": 10,
  Bb: 10,
  "B♭": 10,
  Sib: 10,
  B: 11,
  Si: 11,
};

function parseKeyPc(keyName?: string): number {
  if (!keyName) return 0;
  const trimmed = keyName.trim();
  return KEY_NAME_TO_PC[trimmed] ?? 0;
}

function getWeakestKeyPc(progress: StudyProgress, candidateIds: string[] = []): number {
  // First check candidate-specific key mastery
  for (const cid of candidateIds) {
    const mastered = progress.keyMastery?.[cid];
    if (Array.isArray(mastered) && mastered.length > 0 && mastered.length < 12) {
      const nextPc = CIRCLE_OF_FOURTHS.find((pc) => !mastered.includes(pc));
      if (nextPc !== undefined) return nextPc;
    }
  }

  // Global frequency count across all mastered keys (lowest count wins along Circle of Fourths)
  const counts = new Array<number>(12).fill(0);
  for (const arr of Object.values(progress.keyMastery ?? {})) {
    if (!Array.isArray(arr)) continue;
    for (const pc of arr) {
      if (pc >= 0 && pc <= 11) counts[pc] += 1;
    }
  }

  let bestPc = CIRCLE_OF_FOURTHS[0];
  let bestCount = counts[bestPc];
  for (const pc of CIRCLE_OF_FOURTHS) {
    if (counts[pc] < bestCount) {
      bestCount = counts[pc];
      bestPc = pc;
    }
  }
  return bestPc;
}

function safeReadFsrsDeck(): FsrsCard[] {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.FSRS_DECK);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FsrsCard[]) : [];
  } catch {
    return [];
  }
}

function safeReadAdaptiveWeights(): AdaptiveWeightEntry[] {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
    return [];
  }
  try {
    return Object.values(loadAdaptiveWeights());
  } catch {
    return [];
  }
}

function mapCategoryToTarget(
  category: FsrsCard["category"]
): { pillar: "practicar"; subTab: string; toolId: string } {
  switch (category) {
    case "ritmo":
      return { pillar: "practicar", subTab: "ritmo", toolId: "radar" };
    case "oído":
      return { pillar: "practicar", subTab: "oido", toolId: "funcional" };
    case "melodía":
      return { pillar: "practicar", subTab: "impro", toolId: "celulas" };
    default:
      return { pillar: "practicar", subTab: "oido", toolId: "fsrs" };
  }
}

function mapScopeToTarget(
  scope: AdaptiveWeightEntry["scope"]
): { pillar: "practicar" | "ruta"; subTab?: string; toolId?: string; toolLabel: string } {
  switch (scope) {
    case "dictado":
      return { pillar: "practicar", subTab: "ritmo", toolId: "dictado", toolLabel: "Dictado Rítmico" };
    case "rcs":
      return { pillar: "practicar", subTab: "ritmo", toolId: "dictado", toolLabel: "Lectura RCS" };
    case "tap":
      return { pillar: "practicar", subTab: "ritmo", toolId: "desplazamiento", toolLabel: "Desplazamiento y Ritmo Negativo" };
    case "corporal":
      return { pillar: "ruta", toolLabel: "Rutina Corporal" };
  }
}

function humanizeId(id: string): string {
  return id
    .replace(/^mat_/, "")
    .replace(/^bg_v\d+_\d+_/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

function daysOverdue(dueISO: string, today: string): number {
  const a = new Date(`${dueISO}T00:00:00`).getTime();
  const b = new Date(`${today}T00:00:00`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

/**
 * Pure recommendation engine: computes what to practice right now by crossing
 * 4 real signals from StudyProgress and the canonical CatalogBundle.
 */
export function getRecommendedStudyQueue(
  bundle: CatalogBundle,
  progress: StudyProgress,
  maxItems = 6
): StudyRecommendation[] {
  const today = todayISO();
  const completedSet = new Set(progress.completed ?? []);
  const queue: StudyRecommendation[] = [];
  const weakestGlobalPc = getWeakestKeyPc(progress);

  // ── Signal 1: Repaso vencido (FSRS deck + routine spacedReview) ──────────
  const dueRoutine = Object.entries(progress.routineState?.spacedReview ?? {})
    .filter(([, item]) => item && item.nextDate && item.nextDate <= today)
    .sort((a, b) => a[1].nextDate.localeCompare(b[1].nextDate));

  if (dueRoutine.length > 0) {
    const [matId, item] = dueRoutine[0];
    const overdue = Math.max(0, daysOverdue(item.nextDate, today));
    const node = bundle.nodes[matId];
    const title = node?.labels?.[0]?.text || humanizeId(matId);
    const keyPc = getWeakestKeyPc(progress, [matId]);
    const keyName = NOTE_NAMES[keyPc];
    const reason =
      overdue > 0
        ? `Repaso espaciado vencido hace ${overdue} ${overdue === 1 ? "día" : "días"} (Caja ${item.box}/5). Próxima tonalidad sugerida: ${keyName}.`
        : `Repaso espaciado programado para hoy (Caja ${item.box}/5). Consolidá en ${keyName}.`;

    queue.push({
      id: `rec_spaced_${matId}`,
      kind: "fsrs_due",
      badge: "Repaso vencido",
      title,
      reason,
      priorityScore: 100 + Math.min(30, overdue * 4),
      suggestedKeyPc: keyPc,
      suggestedKeyName: keyName,
      durationLabel: "8 min",
      targetPillar: "practicar",
      targetSubTab: "oido",
      targetToolId: "fsrs",
      launchSpec: {
        toolId: "fsrs",
        key: keyPc,
        sourceNodeId: node ? node.id : matId,
        reason,
      },
    });
  }

  const fsrsDeck = safeReadFsrsDeck();
  const dueFsrs = fsrsDeck
    .filter((card) => card && card.dueISO && card.dueISO <= today)
    .sort((a, b) => a.dueISO.localeCompare(b.dueISO) || b.lapses - a.lapses);

  if (dueFsrs.length > 0) {
    const top = dueFsrs[0];
    const overdue = Math.max(0, daysOverdue(top.dueISO, today));
    const keyPc = parseKeyPc(top.keyName);
    const keyName = NOTE_NAMES[keyPc];
    const target = mapCategoryToTarget(top.category);
    const reason =
      dueFsrs.length === 1
        ? `1 tarjeta FSRS pendiente${overdue > 0 ? ` (vencida hace ${overdue} d)` : " para hoy"} en ${keyName}.`
        : `${dueFsrs.length} tarjetas FSRS vencidas o para hoy; la más urgente es "${top.topic}" en ${keyName}.`;

    queue.push({
      id: `rec_fsrs_${top.id}`,
      kind: "fsrs_due",
      badge: "FSRS · Hoy",
      title: top.topic,
      reason,
      priorityScore: 98 + Math.min(25, overdue * 3 + top.lapses * 2),
      suggestedKeyPc: keyPc,
      suggestedKeyName: keyName,
      durationLabel: "10 min",
      targetPillar: target.pillar,
      targetSubTab: target.subTab,
      targetToolId: target.toolId,
      launchSpec: {
        toolId: target.toolId,
        key: keyPc,
        mode: top.category,
        sourceNodeId: top.id,
        reason,
      },
    });
  }

  // ── Signal 2: Celdas rítmicas débiles (Adaptive Rhythm Weights) ──────────
  const weakRhythm = safeReadAdaptiveWeights()
    .filter((e) => e.weight > 1)
    .sort((a, b) => b.weight - a.weight || b.errors - a.errors);

  if (weakRhythm.length > 0) {
    const worst = weakRhythm[0];
    const scopeTarget = mapScopeToTarget(worst.scope);
    const acc =
      worst.attempts > 0
        ? Math.round(((worst.attempts - worst.errors) / worst.attempts) * 100)
        : 0;
    const reason = `Precisión actual ${acc}% (${worst.errors} ${worst.errors === 1 ? "fallo" : "fallos"} en ${worst.attempts} intentos · prioridad ${worst.weight.toFixed(1)}×). Reforzá en ${scopeTarget.toolLabel}.`;

    queue.push({
      id: `rec_rhythm_${worst.scope}_${worst.id}`,
      kind: "weak_rhythm",
      badge: "Celda a reforzar",
      title: `Refuerzo rítmico: ${worst.label}`,
      reason,
      priorityScore: 90 + Math.round(worst.weight * 5),
      suggestedKeyPc: weakestGlobalPc,
      suggestedKeyName: NOTE_NAMES[weakestGlobalPc],
      durationLabel: "8 min",
      targetPillar: scopeTarget.pillar,
      targetSubTab: scopeTarget.subTab,
      targetToolId: scopeTarget.toolId,
      launchSpec: {
        toolId: scopeTarget.toolId,
        key: weakestGlobalPc,
        mode: "ritmo",
        sourceNodeId: worst.id,
        reason,
      },
    });
  }

  // ── Signal 3: Siguiente concepto/sección desbloqueado + tono más débil ───
  const prereqsByTarget = new Map<CatalogId, CatalogId[]>();
  for (const edge of bundle.edges) {
    if (edge.relationKind === "prerequisite_of") {
      const list = prereqsByTarget.get(edge.targetId) ?? [];
      list.push(edge.sourceId);
      prereqsByTarget.set(edge.targetId, list);
    }
  }

  const candidateSections = Object.values(bundle.nodes).filter(
    (node) => node.type === "section" && !completedSet.has(node.id)
  );

  // Sort by prerequisite satisfaction then pedagogical level
  const unlocked = candidateSections
    .filter((node) => {
      const reqs = prereqsByTarget.get(node.id) ?? [];
      return reqs.every((rid) => completedSet.has(rid) || progress.conceptMastery?.[rid] === "dominado");
    })
    .sort((a, b) => {
      const la = a.type === "section" ? a.nivel : 2;
      const lb = b.type === "section" ? b.nivel : 2;
      const aHasPrereq = (prereqsByTarget.get(a.id)?.length ?? 0) > 0 ? 0 : 1;
      const bHasPrereq = (prereqsByTarget.get(b.id)?.length ?? 0) > 0 ? 0 : 1;
      return aHasPrereq - bHasPrereq || la - lb;
    });

  // Pick up to 2 distinct areas so recommendations stay pedagogically diverse
  const pickedAreas = new Set<string>();
  for (const node of unlocked) {
    if (node.type !== "section") continue;
    if (pickedAreas.has(node.primaryAreaId)) continue;
    pickedAreas.add(node.primaryAreaId);

    const keyPc = getWeakestKeyPc(progress, [node.id, ...node.conceptIds]);
    const keyName = NOTE_NAMES[keyPc];
    const masteredCount = (progress.keyMastery?.[node.id] ?? []).length;
    const reqCount = prereqsByTarget.get(node.id)?.length ?? 0;
    const reason =
      reqCount > 0
        ? `Prerrequisitos completados (Nivel ${node.nivel}). Tonalidad menos practicada detectada: ${keyName} (${masteredCount}/12 tonos).`
        : `Siguiente paso sugerido de Nivel ${node.nivel} en ${node.autor}. Practicalo en ${keyName} (${masteredCount}/12 tonos dominados).`;

    const isRhythm = node.primaryAreaId === "ritmo" || node.pilar?.toLowerCase().includes("ritm");
    const launchTool = node.launchSpec?.toolId ?? (isRhythm ? "radar" : "universal");
    const launchSubTab = isRhythm ? "ritmo" : "voicings";

    queue.push({
      id: `rec_unlock_${node.id}`,
      kind: "next_unlocked",
      badge: `Desbloqueado · N${node.nivel}`,
      title: node.labels[0]?.text || node.id,
      reason,
      priorityScore: 76 - pickedAreas.size * 4,
      suggestedKeyPc: keyPc,
      suggestedKeyName: keyName,
      durationLabel: "12 min",
      targetPillar: node.launchSpec?.toolId ? "practicar" : "aprender",
      targetSubTab: node.launchSpec?.toolId ? launchSubTab : undefined,
      targetToolId: node.launchSpec?.toolId ? launchTool : undefined,
      sectionId: node.id,
      launchSpec: node.launchSpec ?? {
        conceptId: node.conceptIds[0],
        toolId: launchTool,
        key: keyPc,
        sourceNodeId: node.id,
        sourceLocator: node.locator,
        reason,
      },
    });

    if (pickedAreas.size >= 2) break;
  }

  // ── Signal 4: Continuidad de rutina diaria ───────────────────────────────
  const rs = progress.routineState;
  const activeEntries = Object.entries(rs?.activeMaterials ?? {}).filter(([, active]) => active);
  const completedTodaySet = new Set(
    rs?.completedTodayDate === today ? rs.completedTodayIds ?? [] : []
  );

  const pendingRoutine = activeEntries
    .filter(([id]) => !completedTodaySet.has(id))
    .sort((a, b) => (rs.materialLevels[a[0]] ?? 1) - (rs.materialLevels[b[0]] ?? 1));

  if (pendingRoutine.length > 0) {
    const [matId] = pendingRoutine[0];
    const lvl = rs.materialLevels[matId] ?? 1;
    const days = rs.materialDays[matId] ?? 0;
    const node = bundle.nodes[matId];
    const title = node?.labels?.[0]?.text || humanizeId(matId);
    const keyPc = getWeakestKeyPc(progress, [matId]);
    const keyName = NOTE_NAMES[keyPc];
    const streakText = rs.streakDays > 0 ? ` Racha actual: ${rs.streakDays} d.` : "";
    const reason = `Continuidad de tu rutina activa: Nivel ${lvl}, ${days} ${days === 1 ? "sesión" : "sesiones"} acumuladas. Sugerido en ${keyName}.${streakText}`;

    queue.push({
      id: `rec_routine_${matId}`,
      kind: "routine_continuity",
      badge: "Continuar rutina",
      title,
      reason,
      priorityScore: 84,
      suggestedKeyPc: keyPc,
      suggestedKeyName: keyName,
      durationLabel: "10 min",
      targetPillar: "practicar",
      targetSubTab: "voicings",
      targetToolId: "universal",
      launchSpec: {
        toolId: "universal",
        key: keyPc,
        sourceNodeId: node ? node.id : matId,
        reason,
      },
    });
  } else if (queue.length < 3) {
    // Calm continuity fallback: suggest Body Percussion / Folklore cycle if nothing else queued
    const keyName = NOTE_NAMES[weakestGlobalPc];
    queue.push({
      id: "rec_continuity_rhythm_lab",
      kind: "routine_continuity",
      badge: "Práctica diaria",
      title: "Claves, Polirritmos y Pulso Interno",
      reason: `Mantené tu pulso interno activo hoy. Podés explorar los anillos circulares o reforzar ${keyName} en Cabina.`,
      priorityScore: 55,
      suggestedKeyPc: weakestGlobalPc,
      suggestedKeyName: keyName,
      durationLabel: "10 min",
      targetPillar: "practicar",
      targetSubTab: "ritmo",
      targetToolId: "claves",
      launchSpec: {
        toolId: "claves",
        key: weakestGlobalPc,
        mode: "ritmo",
        sourceNodeId: "tool_claves_poly",
        reason: "Sesión breve de pulso interno y polimetría",
      },
    });
  }

  // Ensure every item is unique and ordered by priorityScore desc
  const seen = new Set<string>();
  const deduped = queue.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  return deduped.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, maxItems);
}
