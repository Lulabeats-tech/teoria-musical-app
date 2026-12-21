import { GLOSSARY_LIST, GLOSSARY_RICH_LIST } from "../../lib/data";
import { ROUTINE_MATERIALS } from "../../data/routines";
import { EXTRA_HTML_ROUTINE_MATERIALS } from "../../data/extraRoutines";
import { ConceptNode, GlossaryTermNode, MaterialNode, LegacyAlias } from "../schema";

export function loadConceptsAndRoutines(): {
  concepts: ConceptNode[];
  glossaryTerms: GlossaryTermNode[];
  materials: MaterialNode[];
  aliases: Record<string, LegacyAlias>;
} {
  const concepts: ConceptNode[] = [];
  const glossaryTerms: GlossaryTermNode[] = [];
  const materials: MaterialNode[] = [];
  const aliases: Record<string, LegacyAlias> = {};

  // 1. Ingest Glossary / Concepts (176 concepts)
  const richList = Array.isArray(GLOSSARY_RICH_LIST) && GLOSSARY_RICH_LIST.length > 0 ? GLOSSARY_RICH_LIST : GLOSSARY_LIST;
  for (const g of richList) {
    const conceptId = g.id;
    const category = (g as any).category || "Armonía";
    const primaryAreaId = category.toLowerCase().includes("ritmo") ? "melodico" : category.toLowerCase().includes("oido") ? "oido" : "armonico";

    const conceptNode: ConceptNode = {
      id: conceptId,
      type: "concept",
      primaryAreaId,
      areaIds: [primaryAreaId],
      labels: [
        { locale: "es", text: (g as any).label || g.id, kind: "preferred", status: "approved", source: "glossary.json" }
      ],
      definition: g.def,
      relatedConceptIds: [],
      editorialStatus: "active"
    };

    const termNode: GlossaryTermNode = {
      id: `term_${conceptId}`,
      type: "glossaryTerm",
      conceptId,
      labels: [{ locale: "es", text: (g as any).label || g.id, kind: "preferred", status: "approved", source: "glossary.json" }],
      definition: g.def,
      category,
      editorialStatus: "active"
    };

    concepts.push(conceptNode);
    glossaryTerms.push(termNode);

    aliases[conceptId] = {
      legacyId: conceptId,
      legacySource: "glossary.json",
      canonicalId: conceptId,
      nodeType: "concept",
      match: "exact",
      status: "active"
    };
  }

  // 2. Ingest Routines and Extra Materials (39 materials)
  const allMats = [...(Array.isArray(ROUTINE_MATERIALS) ? ROUTINE_MATERIALS : []), ...(Array.isArray(EXTRA_HTML_ROUTINE_MATERIALS) ? EXTRA_HTML_ROUTINE_MATERIALS : [])];
  for (const m of allMats) {
    const matId = m.id;
    const materialNode: MaterialNode = {
      id: matId,
      type: "material",
      labels: [{ locale: "es", text: m.titulo || m.id, kind: "preferred", status: "approved", source: "routines.ts" }],
      studyBlock: 1,
      level: 1,
      conceptIds: m.conceptIds || [],
      editorialStatus: "active"
    };

    materials.push(materialNode);

    aliases[matId] = {
      legacyId: matId,
      legacySource: "routines.ts",
      canonicalId: matId,
      nodeType: "material",
      match: "exact",
      status: "active"
    };
  }

  // 3. Register required LegacyAlias fix: tectro -> tectrp
  aliases["tectro"] = {
    legacyId: "tectro",
    legacySource: "auditExtras",
    canonicalId: "tectrp",
    nodeType: "material",
    match: "curated",
    status: "active",
    notes: "Corregido enlace roto de sectionId tectro hacia tectrp"
  };

  return {
    concepts,
    glossaryTerms,
    materials,
    aliases
  };
}
