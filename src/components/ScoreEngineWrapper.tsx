import { useEffect, useMemo, useRef, useState } from "react";
import { Accidental, Beam, Formatter, Renderer, Stave, StaveNote, Stem, Voice } from "vexflow";
import { getWrittenKeyInfo } from "./VexFlowScore";
import type { ScoreTimemapEvent } from "../lib/musicXmlCodec";
import { midiToStepAlterOct } from "../lib/musicXmlCodec";
import type { LoopRange } from "../hooks/useScorePlayback";
import { transposeChordSymbol } from "../lib/chordProParser";
import {
  buildRestDurationsForBeats,
  computeHalfBarBeamGroups,
  getUniformStemDirection,
} from "../lib/vexEditorialRules";

export type ScoreVisualStyle = "editorial" | "realbook";

interface ScoreEngineWrapperProps {
  title: string;
  events: ScoreTimemapEvent[];
  concertRootPc: number;
  transposeSemitones: number;
  clef: "treble" | "bass";
  visualStyle: ScoreVisualStyle;
  atrilMode: boolean;
  activeEventId: string | null;
  loopRange: LoopRange | null;
  onMeasureClick?: (barIndex: number, shiftKey: boolean) => void;
  onEventClick?: (ev: ScoreTimemapEvent) => void;
}

function midiToVexKey(midi: number, preferFlats: boolean): { key: string; acc?: string } {
  const { step, alter, octave } = midiToStepAlterOct(midi, preferFlats);
  const acc = alter === 1 ? "#" : alter === -1 ? "b" : undefined;
  return { key: `${step.toLowerCase()}${acc ?? ""}/${octave}`, acc };
}

export function ScoreEngineWrapper({
  title,
  events,
  concertRootPc,
  transposeSemitones,
  clef,
  visualStyle,
  atrilMode,
  activeEventId,
  loopRange,
  onMeasureClick,
  onEventClick
}: ScoreEngineWrapperProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgHostRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(820);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 50) setContainerWidth(Math.floor(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const writtenKeyInfo = useMemo(
    () => getWrittenKeyInfo(concertRootPc, transposeSemitones),
    [concertRootPc, transposeSemitones]
  );

  const groupedBars = useMemo(() => {
    const map = new Map<number, ScoreTimemapEvent[]>();
    events.forEach((ev) => {
      const list = map.get(ev.barIndex) ?? [];
      list.push(ev);
      map.set(ev.barIndex, list);
    });
    const maxBar = map.size > 0 ? Math.max(...Array.from(map.keys())) : 0;
    const result: Array<{ barIndex: number; events: ScoreTimemapEvent[] }> = [];
    for (let b = 0; b <= maxBar; b++) {
      result.push({ barIndex: b, events: map.get(b) ?? [] });
    }
    return result;
  }, [events]);

  // Reflow systems based on containerWidth & Atril Mode
  const barsPerSystem = useMemo(() => {
    if (!atrilMode) return Math.max(1, Math.min(4, groupedBars.length || 1));
    if (containerWidth < 500) return 1;
    if (containerWidth < 760) return 2;
    if (containerWidth < 1040) return 3;
    return 4;
  }, [atrilMode, containerWidth, groupedBars.length]);

  useEffect(() => {
    const host = svgHostRef.current;
    if (!host) return;
    host.innerHTML = "";

    const renderWidth = Math.max(300, containerWidth - 28);
    const systems: Array<typeof groupedBars> = [];
    for (let i = 0; i < groupedBars.length; i += barsPerSystem) {
      systems.push(groupedBars.slice(i, i + barsPerSystem));
    }
    if (systems.length === 0) systems.push([{ barIndex: 0, events: [] }]);

    const systemHeight = 148;
    const topPad = 24;
    const totalHeight = Math.max(160, systems.length * systemHeight + topPad + 16);

    const renderer = new Renderer(host, Renderer.Backends.SVG);
    renderer.resize(renderWidth, totalHeight);
    const context = renderer.getContext();

    const inkColor = visualStyle === "realbook" ? "#1e1b18" : "#0f172a";
    context.setFillStyle(inkColor);
    context.setStrokeStyle(inkColor);

    const marginX = 12;
    const usableW = renderWidth - marginX * 2;
    const preferFlats = writtenKeyInfo.preferFlats;

    systems.forEach((sysBars, sysIdx) => {
      const y = topPad + sysIdx * systemHeight + 22;
      const firstExtraW = 62;
      const baseBarW =
        sysBars.length > 0
          ? (usableW - (sysIdx === 0 ? firstExtraW : 32)) / sysBars.length
          : usableW;

      let cursorX = marginX;

      sysBars.forEach((bar, barPosInSys) => {
        const isFirstInSys = barPosInSys === 0;
        const barW = Math.max(
          110,
          baseBarW + (isFirstInSys ? (sysIdx === 0 ? firstExtraW : 32) : 0)
        );

        // Background shading for loop range
        const inLoop =
          loopRange !== null &&
          bar.barIndex >= loopRange.startBar &&
          bar.barIndex <= loopRange.endBar;

        if (loopRange !== null) {
          context.save();
          context.setFillStyle(inLoop ? "rgba(99, 102, 241, 0.08)" : "rgba(148, 163, 184, 0.07)");
          context.fillRect(cursorX, y - 16, barW, 104);
          context.restore();
        }

        const stave = new Stave(cursorX, y, barW);
        if (isFirstInSys) {
          stave.addClef(clef);
          if (sysIdx === 0) {
            try {
              stave.addKeySignature(writtenKeyInfo.keySignature);
            } catch {
              // ignore unknown signature
            }
            stave.addTimeSignature("4/4");
          }
        }
        stave.setContext(context).draw();

        // Measure number & chord symbol above staff
        context.save();
        context.setFont(
          visualStyle === "realbook" ? "Georgia, serif" : "ui-sans-serif, system-ui, sans-serif",
          10,
          "bold"
        );
        context.setFillStyle("#64748b");
        context.fillText(String(bar.barIndex + 1), cursorX + 4, y - 6);

        const chordEv = bar.events.find((e) => e.chordSymbol);
        if (chordEv?.chordSymbol) {
          const displayedChord = transposeSemitones
            ? transposeChordSymbol(chordEv.chordSymbol, transposeSemitones % 12)
            : chordEv.chordSymbol;
          context.setFont(
            visualStyle === "realbook" ? "Georgia, serif" : "ui-monospace, monospace",
            visualStyle === "realbook" ? 15 : 13,
            "bold"
          );
          context.setFillStyle("#4f46e5");
          context.fillText(
            displayedChord,
            cursorX + (isFirstInSys ? 68 : 16),
            y - 14
          );
        }
        context.restore();

        // Build VexFlow notes
        const barEvents = bar.events;
        let totalBarBeats = barEvents.reduce((s, e) => s + e.durationBeats, 0);
        const vexNotes: StaveNote[] = [];
        const noteDurs: string[] = [];
        const noteIsRest: boolean[] = [];
        const noteMidis: number[][] = [];

        barEvents.forEach((ev) => {
          const isActive = activeEventId === ev.id;
          let note: StaveNote;

          if (ev.isRest || ev.concertMidis.length === 0) {
            note = new StaveNote({
              clef,
              keys: [clef === "bass" ? "d/3" : "b/4"],
              duration: `${ev.durationCode}r`,
            });
            noteIsRest.push(true);
            noteMidis.push([]);
          } else {
            const writtenMidis = ev.concertMidis.map((m) => m + transposeSemitones);
            const mapped = writtenMidis.map((wm) => midiToVexKey(wm, preferFlats));
            const dir = getUniformStemDirection(writtenMidis, clef) === -1 ? Stem.DOWN : Stem.UP;
            note = new StaveNote({
              clef,
              keys: mapped.map((x) => x.key),
              duration: ev.durationCode,
              autoStem: false,
              ...(ev.durationCode !== "w" ? { stemDirection: dir } : {}),
            });
            mapped.forEach((x, idx) => {
              if (x.acc) {
                note.addModifier(new Accidental(x.acc), idx);
              }
            });
            noteIsRest.push(false);
            noteMidis.push(writtenMidis);
          }
          noteDurs.push(ev.durationCode);

          if (isActive) {
            note.setStyle({ fillStyle: "#4f46e5", strokeStyle: "#4f46e5" });
          }
          vexNotes.push(note);
        });

        // Pad empty or incomplete bars with exact minimal rests to reach 4.0 beats
        if (vexNotes.length === 0) {
          const wr = new StaveNote({
            clef,
            keys: [clef === "bass" ? "d/3" : "b/4"],
            duration: "wr",
          });
          wr.setCenterAlignment(true);
          vexNotes.push(wr);
          noteDurs.push("w");
          noteIsRest.push(true);
          noteMidis.push([]);
          totalBarBeats = 4;
        } else if (totalBarBeats < 4 - 1e-6) {
          const padRests = buildRestDurationsForBeats(4 - totalBarBeats);
          padRests.forEach((rd) => {
            vexNotes.push(
              new StaveNote({
                clef,
                keys: [clef === "bass" ? "d/3" : "b/4"],
                duration: `${rd}r`,
              })
            );
            noteDurs.push(rd);
            noteIsRest.push(true);
            noteMidis.push([]);
          });
          totalBarBeats = 4;
        }

        const voice = new Voice({ numBeats: Math.max(4, Math.ceil(totalBarBeats)), beatValue: 4 }).setStrict(false);
        voice.addTickables(vexNotes);
        const beamGroups = computeHalfBarBeamGroups(noteDurs, noteIsRest, 4);
        const beams = beamGroups.map((indices) => {
          const chunkMidis = indices.flatMap((idx) => noteMidis[idx] ?? []);
          const dir = getUniformStemDirection(chunkMidis, clef) === -1 ? Stem.DOWN : Stem.UP;
          return new Beam(
            indices.map((idx) => {
              vexNotes[idx].setStemDirection(dir);
              return vexNotes[idx];
            })
          );
        });
        new Formatter().joinVoices([voice]).format([voice], Math.max(60, barW - (isFirstInSys ? 86 : 26)));
        voice.draw(context, stave);
        beams.forEach((b) => b.setContext(context).draw());

        // Attach measure click target SVG overlay
        const svgEl = host.querySelector("svg");
        if (svgEl) {
          const hitRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          hitRect.setAttribute("x", String(cursorX));
          hitRect.setAttribute("y", String(y - 20));
          hitRect.setAttribute("width", String(barW));
          hitRect.setAttribute("height", "108");
          hitRect.setAttribute("fill", "transparent");
          hitRect.style.cursor = "pointer";
          hitRect.addEventListener("click", (evt) => {
            onMeasureClick?.(bar.barIndex, evt.shiftKey);
            if (bar.events[0]) onEventClick?.(bar.events[0]);
          });
          svgEl.appendChild(hitRect);
        }

        cursorX += barW;
      });
    });

    return () => {
      host.innerHTML = "";
    };
  }, [
    groupedBars,
    barsPerSystem,
    containerWidth,
    clef,
    writtenKeyInfo,
    transposeSemitones,
    visualStyle,
    activeEventId,
    loopRange,
    onMeasureClick,
    onEventClick
  ]);

  return (
    <div
      ref={containerRef}
      className={`rounded-2xl border p-3.5 transition ${
        visualStyle === "realbook"
          ? "border-amber-300/70 bg-[#fcf7ea] text-stone-900 shadow-inner"
          : "border-line bg-white text-slate-900 shadow-xs"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-2 border-b border-black/10">
        <div
          className={`text-sm font-bold ${
            visualStyle === "realbook" ? "font-serif italic tracking-wide" : "font-sans"
          }`}
        >
          {title}
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600">
          <span>Armadura: {writtenKeyInfo.keySignature}</span>
          <span>·</span>
          <span>{clef === "bass" ? "Clave de Fa" : "Clave de Sol"}</span>
          <span>·</span>
          <span>{barsPerSystem} c./sist.</span>
        </div>
      </div>

      <div ref={svgHostRef} className="w-full overflow-x-auto" />
    </div>
  );
}
