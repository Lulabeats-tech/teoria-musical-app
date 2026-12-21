import { AUTHOR_CATALOG } from "../../lib/authorCatalog";
import { BOOK_CATALOG } from "../../lib/bookCatalog";
import sourcesData from "../../data/sources.json";
import htmlArchiveData from "../../data/htmlArchive.json";
import { AuthorNode, SeriesNode, WorkNode, VolumeNode, ChapterNode, LegacyAlias, CatalogId, Locator } from "../schema";

function norm(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function slugId(s: string): string {
  return norm(s)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

function splitCompoundAuthors(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/\s+(?:y|\/|&)\s+/i)
    .map((part) => part.replace(/\([^)]*\)/g, "").trim())
    .filter((part) => part.length >= 2);
}

const CURATED_NON_QUARANTINED_PATTERN =
  /elementos técnicos de tango|^a r[aã]$|^holberg suite$/i;

export function loadAuthorsAndSources(): {
  authors: AuthorNode[];
  series: SeriesNode[];
  works: WorkNode[];
  volumes: VolumeNode[];
  chapters: ChapterNode[];
  aliases: Record<string, LegacyAlias>;
  quarantined: { id: CatalogId; reason: string }[];
} {
  const authorsMap = new Map<string, AuthorNode>();
  const seriesMap = new Map<string, SeriesNode>();
  const worksMap = new Map<string, WorkNode>();
  const volumesMap = new Map<string, VolumeNode>();
  const chaptersMap = new Map<string, ChapterNode>();
  const aliases: Record<string, LegacyAlias> = {};
  const quarantined: { id: CatalogId; reason: string }[] = [];

  // 1. Ingest AUTHOR_CATALOG (also register individual split aliases for compound names)
  for (const ac of AUTHOR_CATALOG) {
    const isOrg = /c[aá]tedra|unlp|ilmt|empa|universidad|instituto|blog|web/i.test(ac.name);
    authorsMap.set(ac.id, {
      id: ac.id,
      type: "author",
      authorKind: isOrg ? "organization" : "person",
      labels: [
        { locale: "es", text: ac.name, kind: "preferred", status: "approved", source: "authorCatalog" },
        ...ac.aliases.map((al) => ({ locale: "es" as const, text: al, kind: "alias" as const, status: "approved" as const, source: "authorCatalog" }))
      ],
      methodSummary: ac.philosophy,
      editorialStatus: "active"
    });

    aliases[norm(ac.name)] = {
      legacyId: ac.name,
      legacySource: "authorCatalog",
      canonicalId: ac.id,
      nodeType: "author",
      match: "exact",
      status: "active"
    };

    for (const part of splitCompoundAuthors(ac.name)) {
      const partKey = norm(part);
      if (partKey && !aliases[partKey]) {
        aliases[partKey] = {
          legacyId: part,
          legacySource: "authorCatalogSplit",
          canonicalId: ac.id,
          nodeType: "author",
          match: "curated",
          status: "active"
        };
      }
    }

    for (const al of ac.aliases) {
      aliases[norm(al)] = {
        legacyId: al,
        legacySource: "authorAliases",
        canonicalId: ac.id,
        nodeType: "author",
        match: "curated",
        status: "active"
      };
    }
  }

  // 2. Ingest Ian Guest series explicitly
  const guestSeriesId = "series_ian_guest";
  seriesMap.set(guestSeriesId, {
    id: guestSeriesId,
    type: "series",
    authorId: "ian_guest",
    labels: [{ locale: "es", text: "Ian Guest Series (Harmonia y Arranjo)", kind: "preferred", status: "approved" }],
    workIds: ["work_ian_guest_harmonia", "work_ian_guest_arranjo"],
    editorialStatus: "active"
  });

  const harmWorkId = "work_ian_guest_harmonia";
  worksMap.set(harmWorkId, {
    id: harmWorkId,
    type: "work",
    seriesId: guestSeriesId,
    authorId: "ian_guest",
    labels: [{ locale: "es", text: "Harmonia: Método Prático (Vols. 1-3)", kind: "preferred", status: "approved" }],
    volumeIds: ["vol_harmonia_v1", "vol_harmonia_v2", "vol_harmonia_v3"],
    editorialStatus: "active"
  });

  for (let v = 1; v <= 3; v++) {
    const volId = `vol_harmonia_v${v}`;
    volumesMap.set(volId, {
      id: volId,
      type: "volume",
      workId: harmWorkId,
      volumeNumber: v,
      labels: [{ locale: "es", text: `Harmonia Vol. ${v}`, kind: "preferred", status: "approved" }],
      chapterIds: [],
      editorialStatus: "active"
    });
  }

  // 3. Ingest BOOK_CATALOG (resolve compound author strings to canonical author IDs)
  for (const bk of BOOK_CATALOG) {
    const workId = `work_${bk.id}`;
    const rawParts = splitCompoundAuthors(bk.author);
    const resolvedAuthorId =
      rawParts.map((p) => aliases[norm(p)]?.canonicalId).find(Boolean) ||
      aliases[norm(bk.author)]?.canonicalId ||
      `author_${slugId(rawParts[0] || bk.author)}`;

    worksMap.set(workId, {
      id: workId,
      type: "work",
      authorId: resolvedAuthorId,
      labels: [{ locale: "es", text: bk.title, kind: "preferred", status: "approved", source: "bookCatalog" }],
      volumeIds: [`vol_${bk.id}_v1`],
      editorialStatus: "active"
    });

    const volId = `vol_${bk.id}_v1`;
    volumesMap.set(volId, {
      id: volId,
      type: "volume",
      workId,
      volumeNumber: bk.volumeNumber ?? 1,
      labels: [{ locale: "es", text: bk.title, kind: "preferred", status: "approved" }],
      chapterIds: bk.chapters.map((ch, idx) => {
        const chapId = `chap_${bk.id}_${ch.secId || idx}`;
        const loc: Locator = ch.pdfPageLabel
          ? { locatorStatus: "known", pdfPage: parseInt(ch.pdfPageLabel, 10) || undefined, printPage: ch.pdfPageLabel }
          : { locatorStatus: "unknown", notes: "Ubicación pendiente" };
        chaptersMap.set(chapId, {
          id: chapId,
          type: "chapter",
          volumeId: volId,
          chapterNumber: ch.chapterSortKey || idx + 1,
          labels: [{ locale: "es", text: ch.title, kind: "preferred", status: "approved" }],
          sectionIds: [ch.secId],
          locator: loc,
          editorialStatus: "active"
        });
        return chapId;
      }),
      editorialStatus: "active"
    });

    aliases[norm(bk.title)] = {
      legacyId: bk.title,
      legacySource: "bookCatalogTitle",
      canonicalId: workId,
      nodeType: "work",
      match: "exact",
      status: "active"
    };
  }

  // 4. Process bibliography from sources.json object
  //    - Curated items ("Elementos técnicos de tango", "A rã", "Holberg Suite") are promoted in fromStandardsAndExtras.ts
  //    - Split compound author strings with " y " / " / " into alias mappings referencing existing coauthors
  const bibList = (sourcesData as any)?.bibliography || [];
  for (const item of bibList) {
    const text = (typeof item === "string" ? item : item.title || "").trim();
    if (!text) continue;

    if (CURATED_NON_QUARANTINED_PATTERN.test(text)) {
      if (/elementos técnicos de tango/i.test(text)) {
        aliases[norm(text)] = {
          legacyId: text,
          legacySource: "sources.bibliography",
          canonicalId: "mat_elementos_tecnicos_tango",
          nodeType: "material",
          match: "curated",
          status: "active"
        };
      } else if (/^a r[aã]$/i.test(text)) {
        aliases[norm(text)] = {
          legacyId: text,
          legacySource: "sources.bibliography",
          canonicalId: "std_a_ra",
          nodeType: "standard",
          match: "curated",
          status: "active"
        };
      } else if (/^holberg suite$/i.test(text)) {
        aliases[norm(text)] = {
          legacyId: text,
          legacySource: "sources.bibliography",
          canonicalId: "std_holberg_suite",
          nodeType: "standard",
          match: "curated",
          status: "active"
        };
      }
      continue;
    }

    if (text.includes(" — ")) {
      const [rawAuthorPart, rawTitlePart] = text.split(" — ");
      const authorPart = rawAuthorPart.trim();
      const titlePart = (rawTitlePart || "").trim();
      const individualAuthors = splitCompoundAuthors(authorPart);
      const primaryAuthorName = individualAuthors[0] || authorPart;

      let matchedCanonical = individualAuthors
        .map((part) => aliases[norm(part)]?.canonicalId)
        .find(Boolean);

      // Register primary author if not already present from AUTHOR_CATALOG
      if (!matchedCanonical && primaryAuthorName.length >= 2) {
        const isOrg = /c[aá]tedra|unlp|ilmt|empa|universidad|instituto|bapne|ritm[aá]tica|bomb[oó]metro|kingmetronome/i.test(primaryAuthorName);
        const newAuthId = `author_${slugId(primaryAuthorName)}`;
        if (!authorsMap.has(newAuthId)) {
          authorsMap.set(newAuthId, {
            id: newAuthId,
            type: "author",
            authorKind: isOrg ? "organization" : "person",
            labels: [
              { locale: "es", text: primaryAuthorName, kind: "preferred", status: "approved", source: "sources.json" }
            ],
            editorialStatus: "active"
          });
        }
        aliases[norm(primaryAuthorName)] = {
          legacyId: primaryAuthorName,
          legacySource: "sources.bibliography",
          canonicalId: newAuthId,
          nodeType: "author",
          match: "exact",
          status: "active"
        };
        matchedCanonical = newAuthId;
      }

      if (individualAuthors.length > 1 && matchedCanonical) {
        aliases[norm(authorPart)] = {
          legacyId: authorPart,
          legacySource: "sources.bibliography.compoundAuthor",
          canonicalId: matchedCanonical,
          nodeType: "author",
          match: "curated",
          status: "active",
          notes: `Coautores separados: ${individualAuthors.join(", ")}`
        };
      }

      // Register work if not already deduplicated by normalized title alias
      if (titlePart.length >= 4 && !aliases[norm(titlePart)]) {
        const workId = `work_src_${slugId(titlePart)}`;
        if (!worksMap.has(workId)) {
          worksMap.set(workId, {
            id: workId,
            type: "work",
            authorId: matchedCanonical,
            labels: [
              { locale: "es", text: titlePart, kind: "preferred", status: "approved", source: "sources.json" }
            ],
            volumeIds: [],
            editorialStatus: "active"
          });
        }
        aliases[norm(titlePart)] = {
          legacyId: titlePart,
          legacySource: "sources.bibliography",
          canonicalId: workId,
          nodeType: "work",
          match: "exact",
          status: "active"
        };
      }
      continue;
    }

    if (
      /^[—–-]\s*[—–-]\s*«|sonho de un carnaval|preludio y fuga|estudio op/i.test(text) ||
      text.length < 5
    ) {
      quarantined.push({ id: `quarantine_${slugId(text)}`, reason: "Obra musical suelta o entrada sin autor en bibliography" });
    }
  }

  return {
    authors: Array.from(authorsMap.values()),
    series: Array.from(seriesMap.values()),
    works: Array.from(worksMap.values()),
    volumes: Array.from(volumesMap.values()),
    chapters: Array.from(chaptersMap.values()),
    aliases,
    quarantined
  };
}
