import { STANDARDS_CORPUS } from "../../data/standardsCorpus";
import {
  COKER_18_ACTIVITIES,
  RUS_MODES,
  LEFKOWITZ_BROWN_SCALES,
  BARRY_HARRIS_FORMULAS,
  PARKER_RHYTHM_PATTERNS,
  BAKER_DOM_SCALES
} from "../../data/auditExtras";
import { StandardNode, MaterialNode, LegacyAlias } from "../schema";

export function loadStandardsAndExtras(): {
  standards: StandardNode[];
  materials: MaterialNode[];
  aliases: Record<string, LegacyAlias>;
} {
  const standards: StandardNode[] = [];
  const materials: MaterialNode[] = [];
  const aliases: Record<string, LegacyAlias> = {};

  const stdList = Array.isArray(STANDARDS_CORPUS) ? STANDARDS_CORPUS : [];
  for (const st of stdList) {
    const stdId = st.id || `std_${st.title?.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
    const extractedConceptIds = new Set<string>();

    if (st.layers) {
      for (const layer of Object.values(st.layers) as any[]) {
        if (layer?.chords) {
          for (const ch of layer.chords) {
            if (ch.scaleSuggestion) {
              extractedConceptIds.add(ch.scaleSuggestion.toLowerCase().replace(/[^a-z0-9]+/g, "_"));
            }
          }
        }
      }
    }

    const standardNode: StandardNode = {
      id: stdId,
      type: "standard",
      labels: [{ locale: "es", text: st.title, kind: "preferred", status: "approved", source: "standardsCorpus.ts" }],
      composer: st.composer || "Traditional / Standard",
      style: st.style || "Jazz / Bossa Nova",
      conceptIds: Array.from(extractedConceptIds),
      editorialStatus: "active"
    };

    standards.push(standardNode);
    aliases[stdId] = {
      legacyId: stdId,
      legacySource: "standardsCorpus.ts",
      canonicalId: stdId,
      nodeType: "standard",
      match: "exact",
      status: "active"
    };
  }

  // Ingest audit extras items as materials with rich concept links
  const extraItems = [
    ...COKER_18_ACTIVITIES.map((c) => ({ id: c.id, title: c.label, concepts: ["rutinapractica"] })),
    ...RUS_MODES.map((m) => ({ id: `russell_${m.rn.toLowerCase()}`, title: m.name, concepts: ["lidiocromatico"] })),
    ...LEFKOWITZ_BROWN_SCALES.map((s) => ({ id: `lb_${s.id}`, title: s.label, concepts: ["escalaporacorde"] })),
    ...BARRY_HARRIS_FORMULAS.map((f) => ({ id: f.id, title: f.name, concepts: ["barryharris"] })),
    ...PARKER_RHYTHM_PATTERNS.map((p) => ({ id: p.id, title: p.title, concepts: ["ritmomelodico"] })),
    ...BAKER_DOM_SCALES.map((b) => ({ id: `baker_${b.id}`, title: b.label, concepts: ["bebop"] }))
  ];

  for (const ex of extraItems) {
    const materialNode: MaterialNode = {
      id: ex.id,
      type: "material",
      labels: [{ locale: "es", text: ex.title, kind: "preferred", status: "approved", source: "auditExtras.ts" }],
      studyBlock: 1,
      level: 2,
      conceptIds: ex.concepts,
      editorialStatus: "active"
    };
    materials.push(materialNode);
    aliases[ex.id] = {
      legacyId: ex.id,
      legacySource: "auditExtras.ts",
      canonicalId: ex.id,
      nodeType: "material",
      match: "exact",
      status: "active"
    };
  }

  // Curated entries resolved from former quarantine list
  const curatedStandards: StandardNode[] = [
    {
      id: "std_a_ra",
      type: "standard",
      labels: [
        { locale: "es", text: "A rã", kind: "preferred", status: "approved", source: "sources.json" }
      ],
      composer: "João Donato & Caetano Veloso",
      style: "MPB / Samba-Jazz",
      conceptIds: ["rearmonizacionmodal"],
      relatedSectionIds: ["rmod"],
      editorialStatus: "active"
    },
    {
      id: "std_holberg_suite",
      type: "standard",
      labels: [
        { locale: "es", text: "Holberg Suite", kind: "preferred", status: "approved", source: "sources.json" }
      ],
      composer: "Edvard Grieg",
      style: "Clásico / Cuerdas",
      conceptIds: ["figuracionpianistica"],
      relatedSectionIds: ["pnocrd"],
      editorialStatus: "active"
    }
  ];

  for (const st of curatedStandards) {
    standards.push(st);
    aliases[st.id] = {
      legacyId: st.labels[0].text,
      legacySource: "sources.json",
      canonicalId: st.id,
      nodeType: "standard",
      match: "curated",
      status: "active"
    };
  }

  const tangoNotesMaterial: MaterialNode = {
    id: "mat_elementos_tecnicos_tango",
    type: "material",
    materialKind: "notes",
    labels: [
      {
        locale: "es",
        text: "Elementos técnicos de tango",
        kind: "preferred",
        status: "approved",
        source: "sources.json"
      }
    ],
    studyBlock: 2,
    level: 2,
    conceptIds: ["tangoinstrumentos"],
    relatedSectionIds: ["tan"],
    sourceLocator: "roles de cada instrumento, bajos de enlace",
    editorialStatus: "active"
  };
  materials.push(tangoNotesMaterial);
  aliases[tangoNotesMaterial.id] = {
    legacyId: "— — «Elementos técnicos de tango» (apunte)",
    legacySource: "sources.json",
    canonicalId: tangoNotesMaterial.id,
    nodeType: "material",
    match: "curated",
    status: "active"
  };

  return {
    standards,
    materials,
    aliases
  };
}
