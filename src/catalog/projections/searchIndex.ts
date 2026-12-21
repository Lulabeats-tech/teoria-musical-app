import { getCatalogBundle } from "../masterCatalog";
import { SearchIndexItem, AnyCatalogNode } from "../schema";

function norm(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

let cachedIndex: SearchIndexItem[] | null = null;

export function getAllSearchIndexItems(): SearchIndexItem[] {
  if (cachedIndex) return cachedIndex;

  const bundle = getCatalogBundle();
  const items: SearchIndexItem[] = [];

  for (const node of Object.values(bundle.nodes) as AnyCatalogNode[]) {
    const primaryLabel = node.labels?.[0]?.text || node.id;
    let subtitle = "";
    let pillar: string | undefined;
    let conceptId: string | undefined;
    let sectionId: string | undefined;
    let bookId: string | undefined;

    if (node.type === "section") {
      subtitle = `${node.autor} · Nivel ${node.nivel}`;
      pillar = node.pilar;
      sectionId = node.id;
    } else if (node.type === "concept") {
      subtitle = node.definition?.slice(0, 90) || "Concepto teórico";
      conceptId = node.id;
    } else if (node.type === "author") {
      subtitle = node.methodSummary || "Maestro y Autor de Referencia";
    } else if (node.type === "work") {
      subtitle = "Obra / Tratado de Referencia";
      bookId = node.id;
    } else if (node.type === "chapter") {
      subtitle = "Capítulo de Obra";
    } else if (node.type === "standard") {
      subtitle = `Compositor: ${node.composer} (${node.style})`;
    } else if (node.type === "material") {
      subtitle = `Bloque ${node.studyBlock} · Nivel ${node.level}`;
    } else if (node.type === "glossaryTerm") {
      subtitle = node.definition?.slice(0, 90) || "Término del Glosario";
      conceptId = node.conceptId;
    } else {
      subtitle = `Elemento tipo ${node.type}`;
    }

    const allText = [
      primaryLabel,
      subtitle,
      node.id,
      "tags" in node && Array.isArray((node as any).tags) ? (node as any).tags.join(" ") : "",
      "definition" in node ? (node as any).definition : "",
      "composer" in node ? (node as any).composer : ""
    ].join(" ");

    items.push({
      id: node.id,
      nodeType: node.type,
      title: primaryLabel,
      subtitle,
      normalizedText: norm(allText),
      breadcrumbs: [node.type.toUpperCase(), primaryLabel],
      pillar,
      conceptId,
      sectionId,
      bookId
    });
  }

  cachedIndex = items;
  return cachedIndex;
}
