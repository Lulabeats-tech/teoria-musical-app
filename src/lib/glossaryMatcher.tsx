// src/lib/glossaryMatcher.tsx
// Cruce dinámico y completo de términos contra src/data/glossary.json
// (soporta singular/plural, con/sin tildes y sin distinción de mayúsculas/minúsculas).

import React from "react";
import { GLOSSARY_RICH_LIST, GLOSSARY_RICH_MAP, type RichGlossaryEntry } from "./data";

const STOP_TERMS = new Set([
  "tema",
  "temas",
  "nota",
  "notas",
  "acorde",
  "acordes",
  "escala",
  "escalas",
  "modo",
  "paso",
  "pasos",
  "linea",
  "línea",
  "lineas",
  "líneas",
  "parte",
  "partes",
  "grupo",
  "grupos",
  "uso",
  "usos",
  "area",
  "área",
  "base",
  "bases",
  "estilo",
  "estilos",
  "forma",
  "formas",
  "color",
  "colores",
  "piano",
  "guitarra",
  "bajo",
  "voz",
  "voces",
  "curso",
  "libro",
  "app",
  "mayor",
  "menor",
  "jazz",
  "tango",
  "sonido",
  "sonidos",
  "ritmo",
  "ritmos",
  "ejemplo",
  "estudio",
  "clase",
  "mano",
  "manos",
  "dedo",
  "dedos",
  "cuerda",
  "cuerdas",
  "texto",
  "practica",
  "práctica",
  "general",
  "todos",
  "sobre",
  "como",
  "para",
  "desde"
]);

function stripAccents(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function expandSpanishVariants(phrase: string): string[] {
  const clean = phrase.trim().toLowerCase();
  if (clean.length < 4 || STOP_TERMS.has(clean) || STOP_TERMS.has(stripAccents(clean))) {
    return [];
  }

  const out = new Set<string>([clean, stripAccents(clean)]);
  const words = clean.split(/\s+/);
  if (words.length === 1) {
    const w = words[0];
    if (w.endsWith("es") && w.length > 5) {
      out.add(w.slice(0, -2));
      out.add(stripAccents(w.slice(0, -2)));
    } else if (w.endsWith("s") && w.length > 4 && !w.endsWith("is")) {
      out.add(w.slice(0, -1));
      out.add(stripAccents(w.slice(0, -1)));
    } else if (/[aeiouáéíóú]$/.test(w)) {
      out.add(`${w}s`);
      out.add(stripAccents(`${w}s`));
    } else if (/[nrdlzj]$/.test(w)) {
      if (w.endsWith("ción")) {
        out.add(`${w.slice(0, -4)}ciones`);
        out.add(`cion${w.slice(0, -4)}`.length ? stripAccents(`${w.slice(0, -4)}ciones`) : `${w}es`);
      } else if (w.endsWith("ión")) {
        out.add(`${w.slice(0, -3)}iones`);
      } else if (!w.endsWith("z")) {
        out.add(`${w}es`);
        out.add(stripAccents(`${w}es`));
      } else {
        out.add(`${w.slice(0, -1)}ces`);
      }
    }
  } else if (words.length >= 2 && words.length <= 4) {
    // Also pluralize head noun or last word for multi-word Spanish phrases
    const last = words[words.length - 1];
    if (last.endsWith("s") && last.length > 4) {
      const alt = [...words.slice(0, -1), last.slice(0, -1)].join(" ");
      out.add(alt);
      out.add(stripAccents(alt));
    } else if (/[aeiouáéíóú]$/.test(last)) {
      const alt = [...words.slice(0, -1), `${last}s`].join(" ");
      out.add(alt);
      out.add(stripAccents(alt));
    }
    const first = words[0];
    if (first.endsWith("s") && first.length > 4) {
      const alt = [first.slice(0, -1), ...words.slice(1)].join(" ");
      out.add(alt);
      out.add(stripAccents(alt));
    } else if (/[aeiouáéíóú]$/.test(first)) {
      const alt = [`${first}s`, ...words.slice(1)].join(" ");
      out.add(alt);
      out.add(stripAccents(alt));
    }
  }

  return Array.from(out).filter(
    (v) => v.length >= 4 && !STOP_TERMS.has(v) && !STOP_TERMS.has(stripAccents(v))
  );
}

// Curated extra surface forms that guarantee natural Spanish phrasing hits every glossary concept
const EXTRA_SURFACE_TERMS: Array<{ term: string; conceptId: string }> = [
  { term: "análisis funcional", conceptId: "analisisfuncional" },
  { term: "tónica, subdominante y dominante", conceptId: "analisisfuncional" },
  { term: "tónica", conceptId: "analisisfuncional" },
  { term: "subdominante", conceptId: "analisisfuncional" },
  { term: "dominante", conceptId: "domsecundario" },
  { term: "dominante secundario", conceptId: "domsecundario" },
  { term: "dominantes secundarios", conceptId: "domsecundario" },
  { term: "sensibles secundarios", conceptId: "domsecundario" },
  { term: "sensible secundario", conceptId: "domsecundario" },
  { term: "estructuras superiores", conceptId: "estructurasuperior" },
  { term: "estructura superior", conceptId: "estructurasuperior" },
  { term: "upper structure", conceptId: "estructurasuperior" },
  { term: "upper structures", conceptId: "estructurasuperior" },
  { term: "pares de tríadas", conceptId: "pardostriadas" },
  { term: "par de tríadas", conceptId: "pardostriadas" },
  { term: "slash chords", conceptId: "acordesbarra" },
  { term: "slash chord", conceptId: "acordesbarra" },
  { term: "acordes con barra", conceptId: "acordesbarra" },
  { term: "acorde con barra", conceptId: "acordesbarra" },
  { term: "tríada sobre el bajo", conceptId: "triadasbajo" },
  { term: "tríadas sobre el bajo", conceptId: "triadasbajo" },
  { term: "aproximación cromática", conceptId: "aproximaciones" },
  { term: "aproximaciones cromáticas", conceptId: "aproximaciones" },
  { term: "cromatismo", conceptId: "aproximaciones" },
  { term: "cromatismos", conceptId: "aproximaciones" },
  { term: "nota de aproximación", conceptId: "aproximaciones" },
  { term: "notas de aproximación", conceptId: "aproximaciones" },
  { term: "nota evitada", conceptId: "notaevitada" },
  { term: "notas evitadas", conceptId: "notaevitada" },
  { term: "avoid note", conceptId: "notaevitada" },
  { term: "avoid notes", conceptId: "notaevitada" },
  { term: "nota pivote", conceptId: "notapivote" },
  { term: "acorde pivote", conceptId: "acordepivote" },
  { term: "nota meta", conceptId: "notameta" },
  { term: "notas meta", conceptId: "notameta" },
  { term: "goal note", conceptId: "goalnote" },
  { term: "goal-note", conceptId: "goalnote" },
  { term: "target note", conceptId: "notameta" },
  { term: "target notes", conceptId: "notameta" },
  { term: "notas guía", conceptId: "guidetone" },
  { term: "nota guía", conceptId: "guidetone" },
  { term: "guide tone", conceptId: "guidetone" },
  { term: "guide-tone", conceptId: "guidetone" },
  { term: "guide tones", conceptId: "guidetone" },
  { term: "barry harris", conceptId: "barryharris" },
  { term: "sexta disminuida", conceptId: "barryharris" },
  { term: "6ª disminuida", conceptId: "barryharris" },
  { term: "block chord", conceptId: "blockchord" },
  { term: "block chords", conceptId: "blockchord" },
  { term: "bloque shearing", conceptId: "bloqueshearing" },
  { term: "george shearing", conceptId: "bloqueshearing" },
  { term: "chord melody", conceptId: "chordmelody" },
  { term: "hexatónica", conceptId: "hexatonica" },
  { term: "hexatónicas", conceptId: "hexatonica" },
  { term: "pentatónica", conceptId: "pentatonica" },
  { term: "pentatónicas", conceptId: "pentatonica" },
  { term: "tetracordio", conceptId: "tetracordios" },
  { term: "tetracordios", conceptId: "tetracordios" },
  { term: "tetracorde", conceptId: "tetracordios" },
  { term: "tetracordes", conceptId: "tetracordios" },
  { term: "tritono", conceptId: "sustitucion" },
  { term: "trítono", conceptId: "sustitucion" },
  { term: "tritonos", conceptId: "sustitucion" },
  { term: "sustitución tritonal", conceptId: "sustitucion" },
  { term: "sustitución armónica", conceptId: "sustitucion" },
  { term: "sustituciones", conceptId: "sustitucion" },
  { term: "sustitución", conceptId: "sustitucion" },
  { term: "intercambio modal", conceptId: "intercambiomodal" },
  { term: "modos", conceptId: "modosmayor" },
  { term: "modos mayores", conceptId: "modosmayor" },
  { term: "modos cromáticos", conceptId: "modoscromaticos" },
  { term: "modos folclóricos", conceptId: "modosfolkloricos" },
  { term: "drop 2", conceptId: "drop2" },
  { term: "drop 3", conceptId: "drop2" },
  { term: "drops", conceptId: "drop2" },
  { term: "comping", conceptId: "comping" },
  { term: "comping percusivo", conceptId: "compperc" },
  { term: "voicing", conceptId: "disposicionacordes" },
  { term: "voicings", conceptId: "disposicionacordes" },
  { term: "cuartal", conceptId: "cuartal" },
  { term: "cuartales", conceptId: "cuartal" },
  { term: "armonía cuartal", conceptId: "cuartal" },
  { term: "cadencia", conceptId: "cadencias" },
  { term: "cadencias", conceptId: "cadencias" },
  { term: "cadencia modal", conceptId: "cadenciamodal" },
  { term: "resolución decepcionante", conceptId: "resoluciondecept" },
  { term: "contrapunto", conceptId: "contrapunto" },
  { term: "contracanto", conceptId: "contracanto" },
  { term: "polirritmo", conceptId: "desplazamiento" },
  { term: "polirritmos", conceptId: "desplazamiento" },
  { term: "hemiola", conceptId: "desplazamiento" },
  { term: "hemiolas", conceptId: "desplazamiento" },
  { term: "síncopa", conceptId: "sincopajazz" },
  { term: "síncopas", conceptId: "sincopajazz" },
  { term: "anticipación", conceptId: "anticipacion" },
  { term: "bebop", conceptId: "bebop" },
  { term: "escala disminuida", conceptId: "escaladisminuta" },
  { term: "disminuido", conceptId: "disminuidopreparacion" },
  { term: "disminuidos", conceptId: "disminuidopreparacion" },
  { term: "escala aumentada", conceptId: "aumentada" },
  { term: "menor melódica", conceptId: "dominanteoculto" },
  { term: "menor armónica", conceptId: "escalasmenores" },
  { term: "lidia", conceptId: "lidiocromatico" },
  { term: "lidio-cromático", conceptId: "lidiocromatico" },
  { term: "lidiocromático", conceptId: "lidiocromatico" },
  { term: "montuno", conceptId: "salsapiano" },
  { term: "tumbao", conceptId: "salsapiano" },
  { term: "candombe", conceptId: "candombe" },
  { term: "bordoneo", conceptId: "guitarratango" },
  { term: "bordoneos", conceptId: "guitarratango" },
  { term: "marcato", conceptId: "ritmotango" },
  { term: "3-3-2", conceptId: "ritmotango" },
  { term: "clave", conceptId: "clave" },
  { term: "célula motívica", conceptId: "celulamotivica" },
  { term: "motivo", conceptId: "motivo" },
  { term: "motivos", conceptId: "motivo" },
  { term: "tensión", conceptId: "tensiones" },
  { term: "tensiones", conceptId: "tensiones" },
  { term: "tríada", conceptId: "gtstriada" },
  { term: "tríadas", conceptId: "gtstriada" },
  { term: "big band", conceptId: "bigband" },
  { term: "orquestación", conceptId: "orquestacion" },
  { term: "balance orquestal", conceptId: "balanceorquestal" },
  { term: "serie armónica", conceptId: "seriearmonica" },
  { term: "armónicos", conceptId: "armonicos" },
  { term: "armónico", conceptId: "armonicos" },
  { term: "walking bass", conceptId: "bajoacerc" },
  { term: "bajo caminante", conceptId: "bajoacerc" },
  { term: "décimas", conceptId: "decimasswing" },
  { term: "décima", conceptId: "decimasswing" },
  { term: "tapping", conceptId: "tappingbajo" },
  { term: "sweep picking", conceptId: "sweep" },
  { term: "jazz manouche", conceptId: "manouche" },
  { term: "manouche", conceptId: "manouche" },
  { term: "flamenco", conceptId: "flamenco" },
  { term: "neo soul", conceptId: "neosoul" },
  { term: "boogie-woogie", conceptId: "boogiewoogie" },
  { term: "rasguido", conceptId: "rasguidos" },
  { term: "rasguidos", conceptId: "rasguidos" },
  { term: "bitonalidad", conceptId: "bitonalidad" },
  { term: "voces internas", conceptId: "vocesinternas" },
  { term: "voice leading", conceptId: "vocesinternas" },
  { term: "soli", conceptId: "soli" },
  { term: "solis", conceptId: "soli" },
  { term: "sordina", conceptId: "sordinasmetales" },
  { term: "sordinas", conceptId: "sordinasmetales" },
  { term: "lengüeta", conceptId: "lengueta" },
  { term: "lengüetas", conceptId: "lengueta" },
  { term: "octavas", conceptId: "decimasswing" },
  { term: "arpegio", conceptId: "arpegioacorde" },
  { term: "arpegios", conceptId: "arpegioacorde" },
  { term: "arpegio extendido", conceptId: "arpegioextendido" },
  { term: "arpegios extendidos", conceptId: "arpegioextendido" },
  { term: "inversión", conceptId: "inversionacordes" },
  { term: "inversiones", conceptId: "inversionacordes" },
  { term: "corchetes y flechas", conceptId: "corchetesflechas" },
  { term: "pook", conceptId: "pook" },
  { term: "matrix key", conceptId: "matrixkey" },
  { term: "simetría radial", conceptId: "simetriaradial" },
  { term: "estructuras constantes", conceptId: "estructurasconstantes" },
  { term: "tono menor", conceptId: "tonomenor" },
  { term: "enlace de acordes", conceptId: "enlaceacordes" },
  { term: "movimiento de fundamentales", conceptId: "movfundamentales" },
  { term: "pregunta y respuesta", conceptId: "preguntarespuesta" },
  { term: "outline", conceptId: "outlinemelodico" },
  { term: "outlines", conceptId: "outlinemelodico" },
  { term: "cifrado", conceptId: "lecturacifrado" },
  { term: "cifrados", conceptId: "lecturacifrado" },
  { term: "diapasón", conceptId: "diapasoninteractivo" },
  { term: "spread", conceptId: "spreadvientos" }
];

// Dynamically build comprehensive lookup map from ALL entries of src/data/glossary.json
const TERM_TO_CONCEPT_ID = new Map<string, string>();

const registerTerm = (surface: string, conceptId: string) => {
  if (!GLOSSARY_RICH_MAP[conceptId]) return;
  for (const variant of expandSpanishVariants(surface)) {
    // Keep longest/most specific mapping when already registered
    if (!TERM_TO_CONCEPT_ID.has(variant)) {
      TERM_TO_CONCEPT_ID.set(variant, conceptId);
    }
  }
};

// 1. Register curated exact technical terms first (higher priority)
for (const item of EXTRA_SURFACE_TERMS) {
  registerTerm(item.term, item.conceptId);
}

// 2. Register ALL glossary.json entries (label + clean def phrases)
for (const entry of GLOSSARY_RICH_LIST) {
  const cleanLabel = entry.label.replace(/\([^)]*\)/g, "").trim();
  for (const sub of cleanLabel.split(/[\/,:]/)) {
    registerTerm(sub, entry.id);
  }
  const cleanDef = entry.def.replace(/\([^)]*\)/g, "").trim();
  // Take up to first delimiter if def begins with a crisp term title
  const head = cleanDef.split(/[:—;]/)[0]?.trim() ?? "";
  if (head.length >= 4 && head.length <= 36) {
    registerTerm(head, entry.id);
  }
  // Single-token glossary id when descriptive (>= 6 chars and not concatenated compound noise)
  if (entry.id.length >= 6 && /^[a-z]+$/.test(entry.id)) {
    registerTerm(entry.id, entry.id);
  }
}

const SORTED_SURFACE_TERMS = Array.from(TERM_TO_CONCEPT_ID.keys()).sort(
  (a, b) => b.length - a.length
);

const ESCAPED_PATTERNS = SORTED_SURFACE_TERMS.map((t) =>
  t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
);

export const FULL_GLOSSARY_REGEX = new RegExp(
  `(?<![\\p{L}\\p{N}])(${ESCAPED_PATTERNS.join("|")})(?![\\p{L}\\p{N}])`,
  "giu"
);

export function lookupGlossaryTerm(raw: string): RichGlossaryEntry | null {
  const low = raw.toLowerCase();
  const id = TERM_TO_CONCEPT_ID.get(low) ?? TERM_TO_CONCEPT_ID.get(stripAccents(low));
  return id ? GLOSSARY_RICH_MAP[id] ?? null : null;
}

export function renderInlineTextWithFullGlossary(
  text: string,
  onSelectConcept: (entry: RichGlossaryEntry) => void
): React.ReactNode {
  const mdParts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return mdParts.map((part, pIdx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      const inner = part.slice(2, -2);
      const exactEntry = lookupGlossaryTerm(inner);
      if (exactEntry) {
        return (
          <button
            key={pIdx}
            type="button"
            onClick={() => onSelectConcept(exactEntry)}
            title={`${exactEntry.label}: ${exactEntry.def}`}
            className="inline font-semibold underline decoration-dotted decoration-accent/70 underline-offset-4 text-ink hover:text-accent hover:bg-accent-soft/80 rounded-[3px] px-0.5 -mx-0.5 transition-colors cursor-pointer"
          >
            {inner}
          </button>
        );
      }
      return (
        <strong key={pIdx} className="font-semibold text-ink">
          {inner}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={pIdx}
          className="font-mono text-[0.9em] text-accent bg-accent-soft px-1.5 py-0.5 rounded"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    const pieces: React.ReactNode[] = [];
    let lastIndex = 0;
    FULL_GLOSSARY_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = FULL_GLOSSARY_REGEX.exec(part)) !== null) {
      if (match.index > lastIndex) {
        pieces.push(<span key={`${pIdx}-${lastIndex}`}>{part.slice(lastIndex, match.index)}</span>);
      }
      const matchedText = match[0];
      const entry = lookupGlossaryTerm(matchedText);
      if (entry) {
        pieces.push(
          <button
            key={`${pIdx}-${match.index}`}
            type="button"
            onClick={() => onSelectConcept(entry)}
            title={`${entry.label}: ${entry.def}`}
            className="inline underline decoration-dotted decoration-accent/65 underline-offset-4 text-ink hover:text-accent hover:bg-accent-soft/80 rounded-[3px] px-0.5 -mx-0.5 transition-colors cursor-pointer"
          >
            {matchedText}
          </button>
        );
      } else {
        pieces.push(<span key={`${pIdx}-${match.index}`}>{matchedText}</span>);
      }
      lastIndex = match.index + matchedText.length;
    }
    if (lastIndex < part.length) {
      pieces.push(<span key={`${pIdx}-end`}>{part.slice(lastIndex)}</span>);
    }
    return <span key={pIdx}>{pieces}</span>;
  });
}
