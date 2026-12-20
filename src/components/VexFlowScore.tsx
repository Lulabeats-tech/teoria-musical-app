import { useEffect, useRef } from "react";
import { Accidental, Beam, Formatter, Renderer, Stave, StaveNote, Voice } from "vexflow";

export interface VexScoreEvent {
  midis: number[];
  duration?: "w" | "h" | "q" | "8" | "16";
  label?: string;
}

interface VexFlowScoreProps {
  events: VexScoreEvent[];
  clef?: "treble" | "bass";
  timeSignature?: string;
  keySignature?: string;
  activeIndex?: number;
  title?: string;
  subtitle?: string;
  preferFlats?: boolean;
  beamSize?: number;
  height?: number;
  onNoteClick?: (index: number, midis: number[]) => void;
}

const SHARP_NAMES = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"];
const FLAT_NAMES = ["c", "db", "d", "eb", "e", "f", "gb", "g", "ab", "a", "bb", "b"];

function midiToVexKey(midi: number, preferFlats: boolean): { key: string; accidental: string | null } {
  const clamped = Math.max(24, Math.min(96, Math.round(midi)));
  const pc = ((clamped % 12) + 12) % 12;
  const octave = Math.floor(clamped / 12) - 1;
  const name = (preferFlats ? FLAT_NAMES : SHARP_NAMES)[pc];
  const accidental = name.length > 1 ? name.slice(1) : null;
  return { key: `${name}/${octave}`, accidental };
}

function durationToBeats(dur: string): number {
  if (dur === "w") return 4;
  if (dur === "h") return 2;
  if (dur === "8") return 0.5;
  if (dur === "16") return 0.25;
  return 1;
}

export function VexFlowScore({
  events,
  clef = "treble",
  timeSignature,
  keySignature,
  activeIndex = -1,
  title,
  subtitle,
  preferFlats = true,
  beamSize = 0,
  height = 140,
  onNoteClick
}: VexFlowScoreProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = "";
    if (!events || events.length === 0) return;

    const noteSpacing = events.length > 10 ? 48 : events.length > 6 ? 62 : 76;
    const width = Math.max(360, events.length * noteSpacing + 110);

    try {
      const renderer = new Renderer(el, Renderer.Backends.SVG);
      renderer.resize(width, height);
      const context = renderer.getContext();
      context.setFillStyle("#1F2421");
      context.setStrokeStyle("#1F2421");

      const stave = new Stave(12, Math.max(12, Math.floor((height - 96) / 2)), width - 24);
      stave.addClef(clef);
      if (keySignature) {
        try {
          stave.addKeySignature(keySignature);
        } catch {
          // ignore invalid key signature
        }
      }
      if (timeSignature) {
        try {
          stave.addTimeSignature(timeSignature);
        } catch {
          // ignore invalid time signature
        }
      }
      stave.setContext(context).draw();

      const staveNotes = events.map((ev, idx) => {
        const dur = ev.duration ?? "8";
        const converted = (ev.midis.length > 0 ? ev.midis : [60]).map((m) =>
          midiToVexKey(m, preferFlats)
        );
        const note = new StaveNote({
          clef,
          keys: converted.map((c) => c.key),
          duration: dur
        });

        converted.forEach((c, ki) => {
          if (c.accidental) {
            note.addModifier(new Accidental(c.accidental), ki);
          }
        });

        if (idx === activeIndex) {
          note.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
          note.setStemStyle({ strokeStyle: "#1E3A8A" });
        }

        return note;
      });

      const totalBeats = events.reduce(
        (sum, ev) => sum + durationToBeats(ev.duration ?? "8"),
        0
      );
      const voice = new Voice({
        numBeats: Math.max(1, Math.ceil(totalBeats)),
        beatValue: 4
      }).setStrict(false);
      voice.addTickables(staveNotes);

      const beams: Beam[] = [];
      if (beamSize >= 2) {
        for (let i = 0; i < staveNotes.length; i += beamSize) {
          const chunk = staveNotes.slice(i, i + beamSize);
          const allBeamable = chunk.every((_, ci) => {
            const d = events[i + ci]?.duration ?? "8";
            return d === "8" || d === "16";
          });
          if (chunk.length >= 2 && allBeamable) {
            beams.push(new Beam(chunk));
          }
        }
      } else {
        const auto = Beam.generateBeams(staveNotes);
        beams.push(...auto);
      }

      new Formatter().joinVoices([voice]).format([voice], Math.max(220, width - 110));
      voice.draw(context, stave);
      beams.forEach((b) => b.setContext(context).draw());

      // Draw optional compact labels below each notehead
      context.save();
      context.setFont("Inter, sans-serif", 10, "600");
      staveNotes.forEach((sn, idx) => {
        const label = events[idx]?.label;
        if (!label) return;
        const x = sn.getAbsoluteX() + 4;
        context.setFillStyle(idx === activeIndex ? "#1E3A8A" : "#64748B");
        context.fillText(label, x - label.length * 2.6, height - 10);
      });
      context.restore();

      // Attach click handlers cleanly to rendered note groups
      if (onNoteClick) {
        const svg = el.querySelector("svg");
        if (svg) {
          const noteEls = svg.querySelectorAll(".vf-stavenote");
          noteEls.forEach((node, idx) => {
            if (!events[idx]) return;
            const g = node as SVGGElement;
            g.style.cursor = "pointer";
            g.addEventListener("click", () => onNoteClick(idx, events[idx].midis));
          });
        }
      }
    } catch {
      // Fail gracefully without breaking surrounding layout
    }
  }, [events, clef, timeSignature, keySignature, activeIndex, preferFlats, beamSize, height, onNoteClick]);

  return (
    <div className="bg-surface border border-line rounded-xl p-3 overflow-x-auto">
      {(title || subtitle) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1 pb-1.5">
          {title && <p className="text-xs font-semibold text-ink">{title}</p>}
          {subtitle && <p className="text-[11px] text-muted">{subtitle}</p>}
        </div>
      )}
      <div ref={containerRef} className="min-w-fit flex items-center" />
    </div>
  );
}
