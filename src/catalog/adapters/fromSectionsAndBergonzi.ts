import { ALL_SECTIONS } from "../../lib/data";
import bergonziData from "../../data/bergonzi.json";
import htmlArchiveData from "../../data/htmlArchive.json";
import sourcesData from "../../data/sources.json";
import { SectionNode, ChapterNode, VolumeNode, WorkNode, SeriesNode, LegacyAlias, Locator, PracticeLaunchSpec } from "../schema";

const BERGONZI_VOL_TITLES = [
  "Melodic Structures",
  "Pentatonics",
  "Jazz Line",
  "Cheverus",
  "Thesaurus of Intervallic Melodies",
  "Developing a Jazz Vocabulary",
  "Relating Chords to Scales"
];

const INTERACTIVE_TOOL_SECTION_IDS = new Set([
  "fnt",
  "que",
  "lib",
  "diapason",
  "oid",
  "prg",
  "batest",
  "ras",
  "vx",
  "espart",
  "rmy",
  "mez"
]);

const UNPAGINATED_NOTES_AND_SYNTHESIS_DEFAULTS: Record<string, string> = {
  rec: "Síntesis pedagógica de la app (Otros recursos)",
  tetra: "apunte de cátedra (Armonía / Recursos Compositivos, UNLP)",
  bajcrom: "«Bajos Cromáticos» (consigna de cátedra, FBA-UNLP)",
  gx: "práctica habitual del piano solo",
  cme: "práctica habitual del piano solo y del chord melody",
  bh: "clínica de Barry Harris en Buenos Aires (2017)",
  motrit: "El motivo rítmico en la música latinoamericana (2º Congreso Internacional de Música Popular, FBA-UNLP, 2018)",
  esa: "apunte de cátedra (Recursos Compositivos, UNLP)",
  frascic: "apuntes de la cátedra de Recursos Compositivos (UNLP)",
  ims: "Serie de improvisación (hojas de estudio · Levine / Terry / Crook)",
  rel: "apunte teórico «Relativos en sentido ampliado»",
  rsr: "Serie de rearmonización y voicings (hojas de estudio)",
  spi: "investigación propia (A. Colli, UNLP)"
};

const WHOLE_WORK_REFERENCE_IDS = new Set([
  "sxi",
  "bgw",
  "fas",
  "gen",
  "neo",
  "moo"
]);

const RHYTHM_LAUNCH_SPECS: Record<string, Omit<PracticeLaunchSpec, "sourceNodeId" | "sourceLocator">> = {
  percot: {
    toolId: "radar",
    mode: "ritmo",
    reason: "Practicar percusión corporal, pulso y disociación en el Radar Rítmico."
  },
  timb: {
    toolId: "claves",
    mode: "ritmo",
    reason: "Practicar patrones de congas, timbal, cáscara y timelines en Claves, Grooves y Polimetría."
  },
  batest: {
    toolId: "subdivisiones",
    mode: "ritmo",
    reason: "Practicar subdivisiones irregulares, amalgamas y frase elástica (Braff)."
  },
  clv: {
    toolId: "claves",
    mode: "ritmo",
    reason: "Practicar claves 3-2/2-3, Bembé y ritmos euclidianos en Claves, Grooves y Polimetría."
  },
  batertg: {
    toolId: "desplaza",
    mode: "ritmo",
    reason: "Practicar desplazamiento de acentos, clave 3-3-2 y ritmo negativo en el laboratorio de Desplazamiento."
  },
  motrit: {
    toolId: "desplaza",
    mode: "ritmo",
    reason: "Entrenar motivo rítmico, modulación métrica, ritmo negativo y Tap Trainer."
  },
  gen: {
    toolId: "bombometro",
    mode: "ritmo",
    reason: "Practicar folklore argentino 6/8–3/4, señas y mezcla por capas en el Bombómetro."
  },
  ritcon: {
    toolId: "dictado",
    mode: "ritmo",
    reason: "Entrenar relación del ritmo con el contexto en Dictado y Lectura RCS."
  },
  ritmet: {
    toolId: "subdivisiones",
    mode: "ritmo",
    reason: "Practicar métrica, adaptación binaria a ternaria y subdivisiones irregulares."
  },
  tan: {
    toolId: "bombometro",
    mode: "ritmo",
    reason: "Practicar roles rítmicos, 3-3-2 y acompañamientos en el Bombómetro."
  }
};

function validAreaId(raw: string): string {
  const map: Record<string, string> = {
    tecnico: "tecnico",
    melodico: "melodico",
    armonico: "armonico",
    rearmonizacion: "rearmonizacion",
    oido: "oido"
  };
  return map[raw] || "armonico";
}

function extractBergonziLocator(
  chId: string,
  titleText: string,
  citations: Record<string, any>
): Locator {
  const citEntry = citations[chId];
  const citasText = Array.isArray(citEntry?.citas) ? citEntry.citas.join(" ; ") : "";
  const locText = typeof citEntry?.loc === "string" ? citEntry.loc : "";

  const candidates = [titleText, citasText, locText];
  for (const text of candidates) {
    if (!text) continue;
    const match = text.match(/(pp?)\.\s*([\d–\-]+(?:\s*,\s*[\d–\-]+)*)/i);
    if (match) {
      const prefix = match[1].toLowerCase() === "p" ? "p." : "pp.";
      const rawRange = match[2].trim();
      const firstPage = parseInt(rawRange.split(/[-–,]/)[0], 10);
      return {
        locatorStatus: "known",
        printPage: `${prefix} ${rawRange}`,
        pdfPage: Number.isFinite(firstPage) ? firstPage : undefined
      };
    }
  }

  return {
    locatorStatus: "unknown",
    notes: "Ubicación exacta pendiente de verificación"
  };
}

function extractLocatorFromSourceCitas(citas?: string[]): Locator | null {
  if (!Array.isArray(citas) || citas.length === 0) return null;

  const matchedParts: string[] = [];
  let firstPdfPage: number | undefined;
  let firstChapter: string | undefined;

  for (const cita of citas) {
    if (typeof cita !== "string") continue;
    const pageMatch = cita.match(/\b(pp?\.\s*\d+(?:[–\-]\d+)?(?:\s*PDF)?(?:\s*\(impresas?\s*pp?\.\s*\d+(?:[–\-]\d+)?\))?)/i);
    if (!pageMatch) continue;

    const bookMatch = cita.match(/—\s*([^,*]+),\s*\*([^*]+)\*/);
    const authorAndBook = bookMatch ? `${bookMatch[1].trim()}, ${bookMatch[2].trim()}` : "";
    const capMatch = cita.match(/\b(cap\.\s*[IVX\d]+(?:\s*«[^»]+»)?)/i);
    if (!firstChapter && capMatch) {
      firstChapter = capMatch[1].trim();
    }

    const pdfExplicit = cita.match(/\bpp?\.\s*(\d+)(?:[–\-]\d+)?\s*PDF/i);
    const anyPage = cita.match(/\bpp?\.\s*(\d+)/i);
    if (firstPdfPage === undefined) {
      const parsed = parseInt((pdfExplicit?.[1] || anyPage?.[1] || ""), 10);
      if (Number.isFinite(parsed)) firstPdfPage = parsed;
    }

    const allPagesInCita = Array.from(
      cita.matchAll(/\bpp?\.\s*\d+(?:[–\-]\d+)?(?:\s*PDF(?:\/impresas)?)?(?:\s*\(impresas?\s*pp?\.\s*\d+(?:[–\-]\d+)?\))?/gi)
    ).map((m) => m[0].trim());

    const uniquePages = Array.from(new Set(allPagesInCita)).join(", ");
    const capPrefix = capMatch ? `${capMatch[1].trim()}, ` : "";
    matchedParts.push(
      authorAndBook ? `${authorAndBook} (${capPrefix}${uniquePages})` : `${capPrefix}${uniquePages}`
    );
  }

  if (matchedParts.length === 0) return null;

  return {
    locatorStatus: "known",
    sectionCode: firstChapter,
    printPage: matchedParts.join(" · "),
    pdfPage: firstPdfPage,
    notes: "Verificado automáticamente desde sources.json (citationsBySection)"
  };
}

export function loadSectionsAndBergonzi(): {
  series: SeriesNode[];
  works: WorkNode[];
  volumes: VolumeNode[];
  chapters: ChapterNode[];
  sections: SectionNode[];
  aliases: Record<string, LegacyAlias>;
} {
  const sections: SectionNode[] = [];
  const chaptersMap = new Map<string, ChapterNode>();
  const volumesMap = new Map<string, VolumeNode>();
  const worksMap = new Map<string, WorkNode>();
  const seriesMap = new Map<string, SeriesNode>();
  const aliases: Record<string, LegacyAlias> = {};

  const cardMetaMap = new Map<string, any[]>();
  if (htmlArchiveData && typeof htmlArchiveData === "object" && Array.isArray((htmlArchiveData as any).cardMeta)) {
    for (const cm of (htmlArchiveData as any).cardMeta) {
      if (cm.secId) {
        const list = cardMetaMap.get(cm.secId) || [];
        list.push(cm);
        cardMetaMap.set(cm.secId, list);
      }
    }
  }

  const sectionBooksMap = new Map<string, string[]>();
  if (htmlArchiveData && typeof htmlArchiveData === "object" && Array.isArray((htmlArchiveData as any).sectionBooks)) {
    for (const entry of (htmlArchiveData as any).sectionBooks) {
      if (entry?.sec && Array.isArray(entry.books) && entry.books.length > 0) {
        const existing = sectionBooksMap.get(entry.sec) || [];
        for (const bk of entry.books) {
          if (typeof bk === "string" && bk.trim() && !existing.includes(bk.trim())) {
            existing.push(bk.trim());
          }
        }
        if (existing.length > 0) {
          sectionBooksMap.set(entry.sec, existing);
        }
      }
    }
  }

  const sourcesBySection: Record<string, { books?: string[]; citas?: string[] }> =
    (sourcesData as any)?.citationsBySection || {};

  const bergonziChapters = (bergonziData as any)?.chapters || [];
  const bergonziCitations: Record<string, any> = (bergonziData as any)?.citations || {};
  const bergonziIdSet = new Set<string>(bergonziChapters.map((ch: any) => ch.id));

  const seriesId = "series_inside_improvisation";
  const workId = "work_jerry_bergonzi_inside_improvisation";

  // 1. Ingest ALL_SECTIONS (362 unified sections: 251 base + 111 Bergonzi)
  for (const s of ALL_SECTIONS) {
    const sectionId = s.id;
    const isBergonzi = bergonziIdSet.has(sectionId) || sectionId.startsWith("bg_v");
    const cards = cardMetaMap.get(sectionId) || [];
    let locator: Locator;

    if (INTERACTIVE_TOOL_SECTION_IDS.has(sectionId)) {
      locator = {
        locatorStatus: "not_applicable",
        notes: "Herramienta interactiva nativa de la app"
      };
    } else if (isBergonzi) {
      locator = extractBergonziLocator(sectionId, s.titulo || "", bergonziCitations);
    } else if (cards.length > 0 && cards[0].loc) {
      const locStr = String(cards[0].loc).trim();
      const pageMatch = locStr.match(/pp?\.\s*(\d+)/i);
      const pdfPage = pageMatch ? parseInt(pageMatch[1], 10) : undefined;
      locator = {
        locatorStatus: "known",
        printPage: locStr,
        pdfPage
      };
    } else {
      const sourceCitaLocator = extractLocatorFromSourceCitas(sourcesBySection[sectionId]?.citas);
      if (sourceCitaLocator) {
        locator = sourceCitaLocator;
      } else {
        const cardBook = cards.find((c) => typeof c.book === "string" && c.book.trim())?.book?.trim();
        const archiveBook = sectionBooksMap.get(sectionId)?.[0];
        const sourceBook = sourcesBySection[sectionId]?.books?.find((b) => typeof b === "string" && b.trim())?.trim();
        const bookTitle = archiveBook || cardBook || sourceBook;

        if (sectionId in UNPAGINATED_NOTES_AND_SYNTHESIS_DEFAULTS) {
          const sourceLabel = bookTitle || UNPAGINATED_NOTES_AND_SYNTHESIS_DEFAULTS[sectionId];
          locator = {
            locatorStatus: "not_applicable",
            printPage: sourceLabel,
            notes: `Apunte, clínica o síntesis sin paginación puntual: ${sourceLabel}`
          };
        } else if (WHOLE_WORK_REFERENCE_IDS.has(sectionId)) {
          const workLabel = bookTitle || s.titulo;
          locator = {
            locatorStatus: "not_applicable",
            printPage: `${workLabel} — Referencia general a la obra completa`,
            notes: `Referencia general a la obra completa sin paginación puntual: ${workLabel}`
          };
        } else if (bookTitle) {
          locator = {
            locatorStatus: "unknown",
            printPage: bookTitle,
            notes: `Fuente registrada sin número de página exacto: ${bookTitle}`
          };
        } else {
          locator = {
            locatorStatus: "unknown",
            notes: "Ubicación exacta pendiente de verificación"
          };
        }
      }
    }

    const primaryArea = validAreaId(s.pilar);
    const areaIds = [primaryArea];
    const launchMeta = RHYTHM_LAUNCH_SPECS[sectionId];
    const launchSpec: PracticeLaunchSpec | undefined = launchMeta
      ? {
          ...launchMeta,
          conceptId: s.tags?.[0],
          sourceNodeId: sectionId,
          sourceLocator: locator
        }
      : undefined;

    const sectionNode: SectionNode = {
      id: sectionId,
      type: "section",
      ...(isBergonzi ? { chapterId: sectionId, workId } : {}),
      labels: [
        { locale: "es", text: s.titulo, kind: "preferred", status: "approved", source: isBergonzi ? "bergonzi.json" : "content.json" }
      ],
      primaryAreaId: primaryArea,
      areaIds,
      pilar: s.pilar,
      nivel: s.nivel,
      autor: s.autor,
      resumen: s.resumen,
      tags: s.tags,
      locator,
      conceptIds: s.tags,
      ...(launchSpec ? { launchSpec } : {}),
      editorialStatus: "active"
    };

    sections.push(sectionNode);

    aliases[sectionId] = {
      legacyId: sectionId,
      legacySource: isBergonzi ? "bergonzi.json" : "ALL_SECTIONS",
      canonicalId: sectionId,
      nodeType: "section",
      match: "exact",
      status: "active"
    };
  }

  // 2. Build Bergonzi hierarchy (Series -> Work -> 7 Volumes -> 111 Chapter nodes)
  const seriesNode: SeriesNode = {
    id: seriesId,
    type: "series",
    authorId: "jerry_bergonzi",
    labels: [{ locale: "es", text: "Inside Improvisation Series", kind: "preferred", status: "approved", source: "bergonzi.json" }],
    workIds: [workId],
    editorialStatus: "active"
  };
  seriesMap.set(seriesId, seriesNode);

  const workNode: WorkNode = {
    id: workId,
    type: "work",
    seriesId,
    authorId: "jerry_bergonzi",
    labels: [{ locale: "es", text: "Inside Improvisation (Jerry Bergonzi Vols. 1-7)", kind: "preferred", status: "approved", source: "bergonzi.json" }],
    volumeIds: [],
    editorialStatus: "active"
  };
  worksMap.set(workId, workNode);

  for (let v = 1; v <= 7; v++) {
    const volId = `vol_bergonzi_v${v}`;
    const volTitle = BERGONZI_VOL_TITLES[v - 1] || `Volumen ${v}`;
    const volNode: VolumeNode = {
      id: volId,
      type: "volume",
      workId,
      volumeNumber: v,
      labels: [{ locale: "es", text: `Bergonzi Vol. ${v}: ${volTitle}`, kind: "preferred", status: "approved", source: "bergonzi.json" }],
      chapterIds: [],
      editorialStatus: "active"
    };
    volumesMap.set(volId, volNode);
    workNode.volumeIds.push(volId);
  }

  for (const ch of bergonziChapters) {
    const chId = ch.id;
    const volNum = ch.vol || 1;
    const volId = `vol_bergonzi_v${volNum}`;
    const locator = extractBergonziLocator(chId, ch.titulo || "", bergonziCitations);

    const chapterNode: ChapterNode = {
      id: chId,
      type: "chapter",
      volumeId: volumesMap.has(volId) ? volId : "vol_bergonzi_v1",
      chapterNumber: ch.nivel || 1,
      labels: [{ locale: "es", text: ch.titulo, kind: "preferred", status: "approved", source: "bergonzi.json" }],
      sectionIds: [chId],
      locator,
      editorialStatus: "active"
    };

    chaptersMap.set(chId, chapterNode);
    const targetVol = volumesMap.get(chapterNode.volumeId);
    if (targetVol) {
      targetVol.chapterIds.push(chId);
    }
  }

  return {
    series: Array.from(seriesMap.values()),
    works: Array.from(worksMap.values()),
    volumes: Array.from(volumesMap.values()),
    chapters: Array.from(chaptersMap.values()),
    sections,
    aliases
  };
}
