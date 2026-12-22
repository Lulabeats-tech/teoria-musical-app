import { CatalogBundle, AnyCatalogNode, CatalogQualityReport, LegacyAlias, RelationEdge, CatalogId } from "./schema";
import { loadAuthorsAndSources } from "./adapters/fromAuthorsAndSources";
import { loadSectionsAndBergonzi } from "./adapters/fromSectionsAndBergonzi";
import { loadConceptsAndRoutines } from "./adapters/fromConceptsAndRoutines";
import { loadStandardsAndExtras } from "./adapters/fromStandardsAndExtras";
import { registerLegacyIdResolver } from "../lib/storage";

let cachedBundle: CatalogBundle | null = null;

export function getCatalogBundle(): CatalogBundle {
  if (cachedBundle) return cachedBundle;

  const authAndSources = loadAuthorsAndSources();
  const secAndBerg = loadSectionsAndBergonzi();
  const concAndRout = loadConceptsAndRoutines();
  const stdAndExt = loadStandardsAndExtras();

  const nodes: Record<CatalogId, AnyCatalogNode> = {};
  const aliases: Record<string, LegacyAlias> = {
    ...authAndSources.aliases,
    ...secAndBerg.aliases,
    ...concAndRout.aliases,
    ...stdAndExt.aliases
  };

  const quarantinedNodes = [...authAndSources.quarantined];
  const orphanedNodes: CatalogId[] = [];
  const unknownLocators: CatalogId[] = [];
  let totalNodes = 0;

  const registerNode = (node: AnyCatalogNode) => {
    const existing = nodes[node.id];
    if (existing) {
      const mergedLabels = [
        ...existing.labels,
        ...node.labels.filter(
          (nl) => !existing.labels.some((el) => el.text === nl.text && el.locale === nl.locale)
        )
      ];
      const merged: AnyCatalogNode = {
        ...node,
        ...existing,
        labels: mergedLabels
      } as AnyCatalogNode;

      if ("locator" in existing && "locator" in node && existing.locator && node.locator) {
        if (existing.locator.locatorStatus === "unknown" && node.locator.locatorStatus !== "unknown") {
          (merged as { locator: typeof node.locator }).locator = node.locator;
        } else if (
          existing.locator.locatorStatus === "unknown" &&
          node.locator.locatorStatus === "unknown" &&
          !existing.locator.printPage &&
          node.locator.printPage
        ) {
          (merged as { locator: typeof node.locator }).locator = node.locator;
        }
      }

      nodes[node.id] = merged;
      return;
    }

    nodes[node.id] = node;
    totalNodes++;
  };

  for (const a of authAndSources.authors) registerNode(a);
  for (const s of authAndSources.series) registerNode(s);
  for (const w of authAndSources.works) registerNode(w);
  for (const v of authAndSources.volumes) registerNode(v);
  for (const c of authAndSources.chapters) registerNode(c);

  for (const s of secAndBerg.series) registerNode(s);
  for (const w of secAndBerg.works) registerNode(w);
  for (const v of secAndBerg.volumes) registerNode(v);
  // Register unified sections BEFORE Bergonzi chapters so shared IDs stay rich SectionNodes
  for (const s of secAndBerg.sections) registerNode(s);
  for (const c of secAndBerg.chapters) registerNode(c);

  for (const c of concAndRout.concepts) registerNode(c);
  for (const t of concAndRout.glossaryTerms) registerNode(t);
  for (const m of concAndRout.materials) registerNode(m);

  for (const st of stdAndExt.standards) registerNode(st);
  for (const m of stdAndExt.materials) registerNode(m);

  // Compute unknownLocators once after all merges are complete
  for (const node of Object.values(nodes)) {
    if ("locator" in node && node.locator && node.locator.locatorStatus === "unknown") {
      unknownLocators.push(node.id);
    }
  }

  // Materialize RelationEdges
  const edges: RelationEdge[] = [];
  let edgeIdSeq = 1;

  for (const node of Object.values(nodes)) {
    if (node.type === "section") {
      if (node.conceptIds) {
        for (const cid of node.conceptIds) {
          if (nodes[cid]) {
            edges.push({
              id: `edge_${edgeIdSeq++}`,
              sourceId: cid,
              targetId: node.id,
              relationKind: "concept_mentioned_in_section",
              provenance: "section_tags"
            });
          }
        }
      }
    } else if (node.type === "material" && node.relatedSectionIds) {
      for (const secId of node.relatedSectionIds) {
        if (nodes[secId]) {
          edges.push({
            id: `edge_${edgeIdSeq++}`,
            sourceId: node.id,
            targetId: secId,
            relationKind: "related_to",
            provenance: "material_section_link"
          });
        }
      }
    } else if (node.type === "standard" && node.relatedSectionIds) {
      for (const secId of node.relatedSectionIds) {
        if (nodes[secId]) {
          edges.push({
            id: `edge_${edgeIdSeq++}`,
            sourceId: node.id,
            targetId: secId,
            relationKind: "related_to",
            provenance: "standard_section_link"
          });
        }
      }
    } else if (node.type === "work") {
      if (node.authorId && nodes[node.authorId]) {
        edges.push({
          id: `edge_${edgeIdSeq++}`,
          sourceId: node.authorId,
          targetId: node.id,
          relationKind: "author_of",
          provenance: "work_author"
        });
      }
      if (node.volumeIds) {
        for (const vid of node.volumeIds) {
          if (nodes[vid]) {
            edges.push({
              id: `edge_${edgeIdSeq++}`,
              sourceId: node.id,
              targetId: vid,
              relationKind: "work_contains_volume",
              provenance: "work_volumes"
            });
          }
        }
      }
    } else if (node.type === "series" && node.workIds) {
      for (const wid of node.workIds) {
        if (nodes[wid]) {
          edges.push({
            id: `edge_${edgeIdSeq++}`,
            sourceId: node.id,
            targetId: wid,
            relationKind: "series_contains_work",
            provenance: "series_works"
          });
        }
      }
    } else if (node.type === "volume" && node.chapterIds) {
      for (const chId of node.chapterIds) {
        if (nodes[chId]) {
          edges.push({
            id: `edge_${edgeIdSeq++}`,
            sourceId: node.id,
            targetId: chId,
            relationKind: "volume_contains_chapter",
            provenance: "volume_chapters"
          });
        }
      }
    }
  }

  const qualityReport: CatalogQualityReport = {
    totalNodes,
    orphanedNodes,
    unknownLocators,
    quarantinedNodes,
    legacyAliasCount: Object.keys(aliases).length,
    warnings: [
      `Catálogo unificado con ${totalNodes} nodos, ${edges.length} relaciones materializadas y ${Object.keys(aliases).length} alias legacy.`
    ]
  };

  cachedBundle = {
    nodes,
    edges,
    aliases,
    areas: [
      { id: "tecnico", type: "area", slug: "tecnico", labels: [{ locale: "es", text: "Técnico e Instrumental", kind: "preferred" }], subAreaIds: [], editorialStatus: "active" },
      { id: "melodico", type: "area", slug: "melodico", labels: [{ locale: "es", text: "Melódico e Improvisación", kind: "preferred" }], subAreaIds: [], editorialStatus: "active" },
      { id: "armonico", type: "area", slug: "armonico", labels: [{ locale: "es", text: "Armonía Funcional y Contemporánea", kind: "preferred" }], subAreaIds: [], editorialStatus: "active" },
      { id: "rearmonizacion", type: "area", slug: "rearmonizacion", labels: [{ locale: "es", text: "Rearmonización y Arreglo", kind: "preferred" }], subAreaIds: [], editorialStatus: "active" },
      { id: "oido", type: "area", slug: "oido", labels: [{ locale: "es", text: "Entrenamiento Auditivo", kind: "preferred" }], subAreaIds: [], editorialStatus: "active" }
    ],
    qualityReport
  };

  return cachedBundle;
}

export function resolveLegacyId(legacyId: string): CatalogId {
  if (!legacyId) return "";
  const bundle = getCatalogBundle();
  if (bundle.nodes[legacyId]) return legacyId;
  const alias = bundle.aliases[legacyId] || bundle.aliases[legacyId.toLowerCase()];
  if (alias) return alias.canonicalId;
  return legacyId;
}

export function getNodeById(id: string): AnyCatalogNode | null {
  const canonical = resolveLegacyId(id);
  const bundle = getCatalogBundle();
  return bundle.nodes[canonical] || null;
}

export function getConceptWithRelations(conceptId: string) {
  const canonical = resolveLegacyId(conceptId);
  const bundle = getCatalogBundle();
  const node = bundle.nodes[canonical];
  if (!node) return null;
  const relatedEdges = bundle.edges.filter((e) => e.sourceId === canonical || e.targetId === canonical);
  return {
    node,
    relations: relatedEdges
  };
}

export function getAuthorDossier(authorId: string) {
  const canonical = resolveLegacyId(authorId);
  const bundle = getCatalogBundle();
  const node = bundle.nodes[canonical];
  if (!node) return null;
  const relatedEdges = bundle.edges.filter((e) => e.sourceId === canonical || e.targetId === canonical);
  return {
    node,
    relations: relatedEdges
  };
}

export function getBreadcrumbsForNode(id: string): string[] {
  const node = getNodeById(id);
  if (!node) return ["Catálogo General"];
  if (node.type === "section") return ["Pilar Pedagógico", node.primaryAreaId, node.labels[0]?.text || node.id];
  if (node.type === "concept") return ["Conceptos", node.primaryAreaId, node.labels[0]?.text || node.id];
  if (node.type === "author") return ["Maestros", node.labels[0]?.text || node.id];
  return [node.type.toUpperCase(), node.labels[0]?.text || node.id];
}

export function getCatalogQualityReport(): CatalogQualityReport {
  return getCatalogBundle().qualityReport;
}

registerLegacyIdResolver(resolveLegacyId);
