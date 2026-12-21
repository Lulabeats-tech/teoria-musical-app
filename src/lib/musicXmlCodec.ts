export type ScoreDurationCode = "w" | "h" | "q" | "8";

export interface ScoreTimemapEvent {
  id: string;
  barIndex: number;       // 0-based measure index
  beatStart: number;      // cumulative quarter-note beats from start
  durationCode: ScoreDurationCode;
  durationBeats: number;  // 4, 2, 1, 0.5
  isRest: boolean;
  concertMidis: number[]; // empty for rests; concert pitch for audio/piano
  chordSymbol?: string;   // optional chord label above start of bar/event
}

export interface ParsedMusicXmlScore {
  title: string;
  keyFifths: number;
  clef: "treble" | "bass";
  bpm: number;
  events: ScoreTimemapEvent[];
}

const STEP_TO_PC: Record<string, number> = {
  C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11
};

const PC_TO_SHARP: Array<{ step: string; alter: number }> = [
  { step: "C", alter: 0 }, { step: "C", alter: 1 }, { step: "D", alter: 0 },
  { step: "D", alter: 1 }, { step: "E", alter: 0 }, { step: "F", alter: 0 },
  { step: "F", alter: 1 }, { step: "G", alter: 0 }, { step: "G", alter: 1 },
  { step: "A", alter: 0 }, { step: "A", alter: 1 }, { step: "B", alter: 0 }
];

const PC_TO_FLAT: Array<{ step: string; alter: number }> = [
  { step: "C", alter: 0 }, { step: "D", alter: -1 }, { step: "D", alter: 0 },
  { step: "E", alter: -1 }, { step: "E", alter: 0 }, { step: "F", alter: 0 },
  { step: "G", alter: -1 }, { step: "G", alter: 0 }, { step: "A", alter: -1 },
  { step: "A", alter: 0 }, { step: "B", alter: -1 }, { step: "B", alter: 0 }
];

export function durationCodeToBeats(code: ScoreDurationCode): number {
  if (code === "w") return 4;
  if (code === "h") return 2;
  if (code === "8") return 0.5;
  return 1;
}

function beatsToDurationCode(beats: number): ScoreDurationCode {
  if (beats >= 3.5) return "w";
  if (beats >= 1.75) return "h";
  if (beats >= 0.85) return "q";
  return "8";
}

function codeToXmlType(code: ScoreDurationCode): string {
  if (code === "w") return "whole";
  if (code === "h") return "half";
  if (code === "8") return "eighth";
  return "quarter";
}

export function midiToStepAlterOct(midi: number, preferFlats: boolean): { step: string; alter: number; octave: number } {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const entry = (preferFlats ? PC_TO_FLAT : PC_TO_SHARP)[pc];
  return { step: entry.step, alter: entry.alter, octave };
}

/** Parses standard uncompressed MusicXML (.musicxml / .xml) into a flat ScoreTimemapEvent[] */
export function parseMusicXmlToTimemap(xmlText: string): ParsedMusicXmlScore {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "application/xml");

  const title =
    doc.querySelector("work > work-title")?.textContent?.trim() ||
    doc.querySelector("credit > credit-words")?.textContent?.trim() ||
    "Partitura importada";

  const fifthsEl = doc.querySelector("attributes > key > fifths");
  const keyFifths = fifthsEl ? Number(fifthsEl.textContent) || 0 : 0;

  const clefSign = doc.querySelector("attributes > clef > sign")?.textContent?.trim();
  const clef: "treble" | "bass" = clefSign === "F" ? "bass" : "treble";

  const soundTempo = doc.querySelector("sound[tempo]")?.getAttribute("tempo");
  const bpm = soundTempo ? Math.max(40, Math.min(240, Math.round(Number(soundTempo)))) : 108;

  const part = doc.querySelector("part");
  const measures = part ? Array.from(part.querySelectorAll("measure")) : [];

  const events: ScoreTimemapEvent[] = [];
  let divisions = 4;
  let globalBeat = 0;

  measures.forEach((mEl, barIdx) => {
    const divEl = mEl.querySelector("attributes > divisions");
    if (divEl) {
      const parsedDiv = Number(divEl.textContent);
      if (parsedDiv > 0) divisions = parsedDiv;
    }

    let pendingHarmony: string | undefined;
    const children = Array.from(mEl.children);

    for (const child of children) {
      if (child.tagName === "harmony") {
        const rootStep = child.querySelector("root > root-step")?.textContent?.trim() ?? "";
        const rootAlter = Number(child.querySelector("root > root-alter")?.textContent ?? "0");
        const kind = child.querySelector("kind")?.getAttribute("text") ?? child.querySelector("kind")?.textContent?.trim() ?? "";
        const acc = rootAlter === 1 ? "♯" : rootAlter === -1 ? "♭" : "";
        pendingHarmony = `${rootStep}${acc}${kind === "major" ? "" : kind === "minor" ? "m" : kind}`.trim();
        continue;
      }

      if (child.tagName !== "note") continue;

      const isChordMember = child.querySelector("chord") !== null;
      const isRest = child.querySelector("rest") !== null;
      const durVal = Number(child.querySelector("duration")?.textContent ?? divisions);
      const beats = Math.max(0.5, durVal / divisions);
      const code = beatsToDurationCode(beats);

      let midi = -1;
      if (!isRest) {
        const step = child.querySelector("pitch > step")?.textContent?.trim() ?? "C";
        const alter = Number(child.querySelector("pitch > alter")?.textContent ?? "0");
        const octave = Number(child.querySelector("pitch > octave")?.textContent ?? "4");
        midi = (octave + 1) * 12 + (STEP_TO_PC[step] ?? 0) + alter;
      }

      if (isChordMember && events.length > 0 && midi >= 0) {
        events[events.length - 1].concertMidis.push(midi);
        events[events.length - 1].concertMidis.sort((a, b) => a - b);
        continue;
      }

      events.push({
        id: `xml_${barIdx}_${events.length}`,
        barIndex: barIdx,
        beatStart: globalBeat,
        durationCode: code,
        durationBeats: durationCodeToBeats(code),
        isRest,
        concertMidis: isRest || midi < 0 ? [] : [midi],
        chordSymbol: pendingHarmony
      });
      pendingHarmony = undefined;
      globalBeat += durationCodeToBeats(code);
    }
  });

  return { title, keyFifths, clef, bpm, events };
}

/** Exports ScoreTimemapEvent[] as clean MusicXML 3.1 compatible with MuseScore/Dorico/Finale */
export function exportTimemapToMusicXml(
  events: ScoreTimemapEvent[],
  options: { title: string; keyFifths?: number; clef?: "treble" | "bass"; bpm?: number }
): string {
  const divisions = 4;
  const keyFifths = options.keyFifths ?? 0;
  const preferFlats = keyFifths < 0;
  const clefSign = options.clef === "bass" ? "F" : "G";
  const clefLine = options.clef === "bass" ? 4 : 2;
  const bpm = options.bpm ?? 108;

  const byBar = new Map<number, ScoreTimemapEvent[]>();
  events.forEach((ev) => {
    const list = byBar.get(ev.barIndex) ?? [];
    list.push(ev);
    byBar.set(ev.barIndex, list);
  });

  const barNumbers = Array.from(byBar.keys()).sort((a, b) => a - b);
  const measuresXml = barNumbers
    .map((barIdx, idx) => {
      const list = byBar.get(barIdx) ?? [];
      const attrXml =
        idx === 0
          ? `      <attributes>
        <divisions>${divisions}</divisions>
        <key><fifths>${keyFifths}</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <clef><sign>${clefSign}</sign><line>${clefLine}</line></clef>
      </attributes>
      <direction placement="above">
        <sound tempo="${bpm}"/>
      </direction>\n`
          : "";

      const notesXml = list
        .map((ev) => {
          const durDiv = Math.round(ev.durationBeats * divisions);
          const xmlType = codeToXmlType(ev.durationCode);
          const harmonyXml = ev.chordSymbol
            ? (() => {
                const m = ev.chordSymbol.match(/^([A-G])([#b♯♭]?)(.*)$/);
                if (!m) return "";
                const alter = m[2] === "#" || m[2] === "♯" ? 1 : m[2] === "b" || m[2] === "♭" ? -1 : 0;
                return `      <harmony>
        <root><root-step>${m[1]}</root-step>${alter !== 0 ? `<root-alter>${alter}</root-alter>` : ""}</root>
        <kind text="${m[3] || ""}">major</kind>
      </harmony>\n`;
              })()
            : "";

          if (ev.isRest || ev.concertMidis.length === 0) {
            return `${harmonyXml}      <note>
        <rest/>
        <duration>${durDiv}</duration>
        <type>${xmlType}</type>
      </note>`;
          }

          return (
            harmonyXml +
            ev.concertMidis
              .map((midi, ni) => {
                const p = midiToStepAlterOct(midi, preferFlats);
                return `      <note>
${ni > 0 ? "        <chord/>\n" : ""}        <pitch>
          <step>${p.step}</step>
${p.alter !== 0 ? `          <alter>${p.alter}</alter>\n` : ""}          <octave>${p.octave}</octave>
        </pitch>
        <duration>${durDiv}</duration>
        <type>${xmlType}</type>
      </note>`;
              })
              .join("\n")
          );
        })
        .join("\n");

      return `    <measure number="${barIdx + 1}">
${attrXml}${notesXml}
    </measure>`;
    })
    .join("\n");

  const safeTitle = options.title.replace(/[<>&]/g, "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="3.1">
  <work><work-title>${safeTitle}</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Estudio</part-name></score-part>
  </part-list>
  <part id="P1">
${measuresXml}
  </part>
</score-partwise>`;
}

export function downloadMusicXmlFile(xml: string, filename: string): void {
  const blob = new Blob([xml], { type: "application/vnd.recordare.musicxml+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".musicxml") ? filename : `${filename}.musicxml`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const DEMO_SCORE_PRESETS: Array<{ id: string; title: string; bpm: number; events: ScoreTimemapEvent[] }> = [
  {
    id: "jazz_ii_v_i_melody",
    title: "Estudio Melódico II–V–I (Real Book)",
    bpm: 112,
    events: [
      // Bar 0: Dm9
      { id: "d1", barIndex: 0, beatStart: 0, durationCode: "8", durationBeats: 0.5, isRest: false, concertMidis: [65], chordSymbol: "Dm9" },
      { id: "d2", barIndex: 0, beatStart: 0.5, durationCode: "8", durationBeats: 0.5, isRest: false, concertMidis: [69] },
      { id: "d3", barIndex: 0, beatStart: 1, durationCode: "8", durationBeats: 0.5, isRest: false, concertMidis: [72] },
      { id: "d4", barIndex: 0, beatStart: 1.5, durationCode: "8", durationBeats: 0.5, isRest: false, concertMidis: [76] },
      { id: "d5", barIndex: 0, beatStart: 2, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [74] },
      { id: "d6", barIndex: 0, beatStart: 3, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [72] },
      // Bar 1: G13b9
      { id: "g1", barIndex: 1, beatStart: 4, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [71], chordSymbol: "G13b9" },
      { id: "g2", barIndex: 1, beatStart: 5, durationCode: "8", durationBeats: 0.5, isRest: false, concertMidis: [68] },
      { id: "g3", barIndex: 1, beatStart: 5.5, durationCode: "8", durationBeats: 0.5, isRest: false, concertMidis: [65] },
      { id: "g4", barIndex: 1, beatStart: 6, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [64] },
      { id: "g5", barIndex: 1, beatStart: 7, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [62] },
      // Bar 2: Cmaj9
      { id: "c1", barIndex: 2, beatStart: 8, durationCode: "h", durationBeats: 2, isRest: false, concertMidis: [64], chordSymbol: "Cmaj9" },
      { id: "c2", barIndex: 2, beatStart: 10, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [67] },
      { id: "c3", barIndex: 2, beatStart: 11, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [71] },
      // Bar 3: A7alt
      { id: "a1", barIndex: 3, beatStart: 12, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [70], chordSymbol: "A7alt" },
      { id: "a2", barIndex: 3, beatStart: 13, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [67] },
      { id: "a3", barIndex: 3, beatStart: 14, durationCode: "h", durationBeats: 2, isRest: false, concertMidis: [64] }
    ]
  },
  {
    id: "bach_chorale_snippet",
    title: "Enlace Coral en Do Mayor (Acordes)",
    bpm: 84,
    events: [
      { id: "b1", barIndex: 0, beatStart: 0, durationCode: "h", durationBeats: 2, isRest: false, concertMidis: [60, 64, 67], chordSymbol: "C" },
      { id: "b2", barIndex: 0, beatStart: 2, durationCode: "h", durationBeats: 2, isRest: false, concertMidis: [60, 65, 69], chordSymbol: "F/C" },
      { id: "b3", barIndex: 1, beatStart: 4, durationCode: "h", durationBeats: 2, isRest: false, concertMidis: [59, 62, 67], chordSymbol: "G/B" },
      { id: "b4", barIndex: 1, beatStart: 6, durationCode: "h", durationBeats: 2, isRest: false, concertMidis: [60, 64, 67], chordSymbol: "C" },
      { id: "b5", barIndex: 2, beatStart: 8, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [62, 65, 69], chordSymbol: "Dm" },
      { id: "b6", barIndex: 2, beatStart: 9, durationCode: "q", durationBeats: 1, isRest: false, concertMidis: [60, 64, 67], chordSymbol: "C/E" },
      { id: "b7", barIndex: 2, beatStart: 10, durationCode: "h", durationBeats: 2, isRest: false, concertMidis: [59, 65, 67], chordSymbol: "G7" },
      { id: "b8", barIndex: 3, beatStart: 12, durationCode: "w", durationBeats: 4, isRest: false, concertMidis: [60, 64, 67], chordSymbol: "C" }
    ]
  }
];
