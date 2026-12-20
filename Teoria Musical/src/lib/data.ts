import { APP_NAV_MAP, ORDERED_SECTION_IDS, RUTAS_ESTUDIO, type NavSection } from "../data/navMap";
import glossaryData from "../data/glossary.json";
import rawIndexData from "../data/rawIndex.json";
import sourcesData from "../data/sources.json";
import contentData from "../data/content.json";

export interface GlossaryEntry {
  id: string;
  def: string;
}

export interface CitationInfo {
  books: string[];
  citas: string[];
  conceptIds: string[];
}

export interface FullSection extends NavSection {
  id: string;
  categoriaOriginal: string;
  instrumentoOriginal: string;
  content: string;
  citations: CitationInfo | null;
  orderIndex: number;
}

const rawById = new Map<string, { instLabel: string; category: string }>();
(rawIndexData as Array<{ id: string; instLabel: string; category: string }>).forEach((r) => {
  rawById.set(r.id, { instLabel: r.instLabel, category: r.category });
});

const citationsMap = (sourcesData as { citationsBySection: Record<string, CitationInfo> }).citationsBySection;
const contentMap = contentData as Record<string, string>;

export const GLOSSARY_LIST: GlossaryEntry[] = glossaryData as GlossaryEntry[];
export const GLOSSARY_MAP: Record<string, string> = Object.fromEntries(
  GLOSSARY_LIST.map((g) => [g.id, g.def])
);

export const BIBLIOGRAPHY: string[] = (sourcesData as { bibliography: string[] }).bibliography;

export const ALL_SECTIONS: FullSection[] = ORDERED_SECTION_IDS.map((id, idx) => {
  const meta = APP_NAV_MAP[id];
  const raw = rawById.get(id);
  return {
    id,
    ...meta,
    categoriaOriginal: raw?.category ?? "General",
    instrumentoOriginal: raw?.instLabel ?? "General",
    content: contentMap[id] ?? "",
    citations: citationsMap[id] ?? null,
    orderIndex: idx
  };
});

export const SECTION_BY_ID: Record<string, FullSection> = Object.fromEntries(
  ALL_SECTIONS.map((s) => [s.id, s])
);

// Build cross-reference map: concept tag -> section IDs citing or tagged with it
export const SECTIONS_BY_CONCEPT: Record<string, string[]> = {};
for (const g of GLOSSARY_LIST) {
  SECTIONS_BY_CONCEPT[g.id] = [];
}
for (const s of ALL_SECTIONS) {
  const seen = new Set<string>([...s.tags, ...(s.citations?.conceptIds ?? [])]);
  for (const tag of seen) {
    if (!SECTIONS_BY_CONCEPT[tag]) SECTIONS_BY_CONCEPT[tag] = [];
    if (!SECTIONS_BY_CONCEPT[tag].includes(s.id)) SECTIONS_BY_CONCEPT[tag].push(s.id);
  }
}

export const UNIQUE_AUTHORS: string[] = Array.from(
  new Set(ALL_SECTIONS.map((s) => s.autor))
).sort((a, b) => a.localeCompare(b, "es"));

export function buildOrderedExportJS(): string {
  const lines: string[] = [
    "// Ordenado pedagógicamente: pilar -> nivel -> título (A–Z)",
    "const APP_NAV_MAP = {"
  ];
  ORDERED_SECTION_IDS.forEach((id, i) => {
    const o = APP_NAV_MAP[id];
    const comma = i < ORDERED_SECTION_IDS.length - 1 ? "," : "";
    lines.push(
      `  ${JSON.stringify(id)}: { titulo: ${JSON.stringify(o.titulo)}, instrumento: ${JSON.stringify(o.instrumento)}, pilar: ${JSON.stringify(o.pilar)}, modo: ${JSON.stringify(o.modo)}, nivel: ${o.nivel}, estilo: ${JSON.stringify(o.estilo)}, autor: ${JSON.stringify(o.autor)}, tags: ${JSON.stringify(o.tags)}, resumen: ${JSON.stringify(o.resumen)} }${comma}`
    );
  });
  lines.push("};");
  lines.push("");
  lines.push("const RUTAS_ESTUDIO = [");
  RUTAS_ESTUDIO.forEach((r, i) => {
    const comma = i < RUTAS_ESTUDIO.length - 1 ? "," : "";
    lines.push(
      `  { id: ${JSON.stringify(r.id)}, titulo: ${JSON.stringify(r.titulo)}, descripcion: ${JSON.stringify(r.descripcion)}, pasos: ${JSON.stringify(r.pasos)} }${comma}`
    );
  });
  lines.push("];");
  return lines.join("\n");
}
