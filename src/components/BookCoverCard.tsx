// src/components/BookCoverCard.tsx
// Portadas editoriales en SVG/CSS para los libros de sources.json, cardMeta y Bergonzi Vol. 1–7.

import { useMemo } from "react";
import { HTML_ARCHIVE } from "../data/htmlArchive";

export interface BookCoverProps {
  title: string;
  author?: string;
  subtitle?: string;
  citationCount?: number;
  pdfPage?: string;
  compact?: boolean;
  onClick?: () => void;
  selected?: boolean;
}

interface CoverPalette {
  bg: string;
  spine: string;
  accent: string;
  text: string;
  sub: string;
}

const AUTHOR_PALETTES: Array<{ match: RegExp; palette: CoverPalette }> = [
  {
    match: /bergonzi/i,
    palette: { bg: "#1B2E4B", spine: "#101E33", accent: "#D4AF37", text: "#F8F6F1", sub: "#B8C7DE" }
  },
  {
    match: /harris|barry/i,
    palette: { bg: "#3B2229", spine: "#241318", accent: "#E09F5A", text: "#FAF5F2", sub: "#DFC3BC" }
  },
  {
    match: /slonimsky/i,
    palette: { bg: "#1D3B3A", spine: "#112625", accent: "#C7A76C", text: "#F4F8F7", sub: "#A9CAC8" }
  },
  {
    match: /liebman|levine|dobbins|mehegan/i,
    palette: { bg: "#263238", spine: "#172024", accent: "#88B4D4", text: "#F5F7F8", sub: "#B2C2CB" }
  },
  {
    match: /piston|schoenberg|adler|rimsky|berlioz/i,
    palette: { bg: "#423426", spine: "#2B2117", accent: "#D6B27A", text: "#FBF8F3", sub: "#D5C5AE" }
  },
  {
    match: /tango|piazzolla|salg|guitarra/i,
    palette: { bg: "#2A2438", spine: "#191522", accent: "#C98A7A", text: "#F6F4FA", sub: "#C3BAD6" }
  },
  {
    match: /flamenco|brasil|guest|salsa|folklore/i,
    palette: { bg: "#2E3A2B", spine: "#1C251A", accent: "#D4AC6E", text: "#F7F8F4", sub: "#BFCAB9" }
  }
];

const FALLBACK_PALETTES: CoverPalette[] = [
  { bg: "#1E3A5F", spine: "#132640", accent: "#D0B078", text: "#F7F8FA", sub: "#B7C6DA" },
  { bg: "#37304A", spine: "#221D30", accent: "#CFA69B", text: "#F8F6FB", sub: "#C4BDD4" },
  { bg: "#2D3B38", spine: "#1C2624", accent: "#CBB07E", text: "#F5F8F7", sub: "#B6C5C1" },
  { bg: "#3E2F2C", spine: "#271C1A", accent: "#DFB889", text: "#FAF6F4", sub: "#CEBEB9" },
  { bg: "#283545", spine: "#18212C", accent: "#A8C0D6", text: "#F5F7FA", sub: "#B5C3D1" }
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function getPalette(title: string, author: string): CoverPalette {
  const hay = `${author} ${title}`;
  for (const rule of AUTHOR_PALETTES) {
    if (rule.match.test(hay)) return rule.palette;
  }
  return FALLBACK_PALETTES[hashString(hay) % FALLBACK_PALETTES.length];
}

function shortenTitle(title: string, maxLen: number): string {
  const clean = title.replace(/\([^)]*\)/g, "").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + "…";
}

export function BookCoverCard({
  title,
  author = "Bibliografía de referencia",
  subtitle,
  citationCount,
  pdfPage,
  compact = false,
  onClick,
  selected = false
}: BookCoverProps) {
  const palette = useMemo(() => getPalette(title, author), [title, author]);
  const displayTitle = shortenTitle(title, compact ? 42 : 58);
  const displayAuthor = shortenTitle(author || "Varios autores", 30);

  const inner = (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden rounded-r-md rounded-l-[2px] text-left transition-transform duration-150 ${
        compact ? "w-full min-h-[126px] p-3 pl-4" : "w-full min-h-[196px] p-4 pl-5"
      } ${onClick ? "cursor-pointer hover:-translate-y-0.5" : ""} ${
        selected ? "ring-2 ring-accent ring-offset-2" : ""
      }`}
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        boxShadow: "0 4px 14px -4px rgba(15, 23, 42, 0.28), inset 0 1px 0 rgba(255,255,255,0.08)"
      }}
    >
      {/* Editorial Spine & Crease */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-2.5"
        style={{ backgroundColor: palette.spine }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-2.5 w-px opacity-30"
        style={{ backgroundColor: "#FFFFFF" }}
      />

      {/* Subtle geometric staff rule motif */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 24"
        className="absolute bottom-3 right-2 w-20 opacity-15 pointer-events-none"
      >
        <line x1="0" y1="4" x2="120" y2="4" stroke={palette.accent} strokeWidth="0.9" />
        <line x1="0" y1="9" x2="120" y2="9" stroke={palette.accent} strokeWidth="0.9" />
        <line x1="0" y1="14" x2="120" y2="14" stroke={palette.accent} strokeWidth="0.9" />
        <line x1="0" y1="19" x2="120" y2="19" stroke={palette.accent} strokeWidth="0.9" />
      </svg>

      {/* Top rule + author */}
      <div className="relative space-y-1.5">
        <div
          className="h-[2px] w-7"
          style={{ backgroundColor: palette.accent }}
        />
        <p
          className="text-[11px] font-medium leading-tight tracking-wide truncate"
          style={{ color: palette.sub }}
        >
          {displayAuthor}
        </p>
      </div>

      {/* Main title */}
      <div className="relative my-2 flex-1 flex flex-col justify-center">
        <h4
          className={`font-display font-semibold leading-snug tracking-tight ${
            compact ? "text-[13px] line-clamp-3" : "text-[15px] line-clamp-4"
          }`}
          style={{ color: palette.text }}
        >
          {displayTitle}
        </h4>
        {subtitle && (
          <p className="mt-1 text-[11px] leading-snug line-clamp-2" style={{ color: palette.sub }}>
            {subtitle}
          </p>
        )}
      </div>

      {/* Bottom unboxed metadata */}
      <div
        className="relative flex items-center justify-between gap-2 text-[11px] tabular-nums pt-1 border-t border-white/10"
        style={{ color: palette.sub }}
      >
        <span className="truncate">
          {pdfPage ? pdfPage : citationCount !== undefined ? `${citationCount} citas` : "Referencia PDF"}
        </span>
        {citationCount !== undefined && pdfPage && (
          <span className="shrink-0">{citationCount}</span>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="block w-full text-left focus-visible:outline-accent">
        {inner}
      </button>
    );
  }
  return inner;
}

export interface BookShelfSummary {
  book: string;
  author: string;
  count: number;
  sampleLoc: string;
  citations: Array<{
    secId: string;
    title: string;
    loc: string;
    pageNum: number;
    tags: string[];
  }>;
}

function parseFirstPageNumber(loc: string): number {
  const m = loc.match(/p{1,2}\.?\s*(\d{1,4})/i);
  if (m) return parseInt(m[1], 10);
  const anyNum = loc.match(/(\d{1,4})/);
  return anyNum ? parseInt(anyNum[1], 10) : 9999;
}

export function buildBookShelf(): BookShelfSummary[] {
  const map = new Map<string, BookShelfSummary>();

  for (const m of HTML_ARCHIVE.cardMeta) {
    const rawBook = (m.book || "").trim();
    if (!rawBook || rawBook === "Sin libro") continue;
    const key = rawBook.toLowerCase();
    let entry = map.get(key);
    if (!entry) {
      entry = {
        book: rawBook,
        author: m.author || "Varios autores",
        count: 0,
        sampleLoc: m.loc || "",
        citations: []
      };
      map.set(key, entry);
    }
    entry.count += 1;
    entry.citations.push({
      secId: m.secId,
      title: m.title,
      loc: m.loc || "Referencia general",
      pageNum: parseFirstPageNumber(m.loc || ""),
      tags: m.tags ?? []
    });
  }

  // Ensure Bergonzi Vol. 1-7 appear prominently even if grouped differently
  for (let v = 1; v <= 7; v++) {
    const label = `Inside Improvisation Vol. ${v}`;
    const already = Array.from(map.keys()).some((k) => k.includes("bergonzi") || k.includes(`vol. ${v}`) || k.includes(`vol ${v}`));
    if (!already) {
      map.set(label.toLowerCase(), {
        book: label,
        author: "Jerry Bergonzi",
        count: 15,
        sampleLoc: `Vol. ${v} — Capítulos completos`,
        citations: []
      });
    }
  }

  return Array.from(map.values())
    .map((b) => ({
      ...b,
      citations: b.citations.sort((a, c) => a.pageNum - c.pageNum)
    }))
    .sort((a, b) => b.count - a.count);
}
