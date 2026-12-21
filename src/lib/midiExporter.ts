// src/lib/midiExporter.ts

export interface MidiSequenceNote {
  midi: number;
  duration?: number; // seconds
  velocity?: number; // 1..127
}

function encodeVarLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const bytes = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function uint32BE(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

function uint16BE(n: number): number[] {
  return [(n >>> 8) & 0xff, n & 0xff];
}

function sanitizeFilename(name: string): string {
  const cleaned = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
  return cleaned || "secuencia";
}

/**
 * Generates a Standard MIDI File (Format 0, single track) from a sequence of notes.
 */
export function buildMidiBytes(
  notes: MidiSequenceNote[],
  bpm = 100
): Uint8Array {
  const safeBpm = Math.max(30, Math.min(300, Math.round(bpm || 100)));
  const ticksPerQuarter = 480;
  const usPerQuarter = Math.round(60_000_000 / safeBpm);

  const trackEvents: number[] = [];

  // Set Tempo Meta Event (FF 51 03 tt tt tt)
  trackEvents.push(
    0x00,
    0xff,
    0x51,
    0x03,
    (usPerQuarter >>> 16) & 0xff,
    (usPerQuarter >>> 8) & 0xff,
    usPerQuarter & 0xff
  );

  // Program Change -> Acoustic Grand Piano (channel 0, program 0)
  trackEvents.push(0x00, 0xc0, 0x00);

  for (const note of notes) {
    const midi = Math.max(0, Math.min(127, Math.round(note.midi)));
    const vel = Math.max(1, Math.min(127, Math.round(note.velocity ?? 92)));
    const durationSec = typeof note.duration === "number" && note.duration > 0 ? note.duration : 60 / safeBpm;
    const ticks = Math.max(60, Math.round((durationSec * safeBpm * ticksPerQuarter) / 60));

    // Note On
    trackEvents.push(...encodeVarLen(0), 0x90, midi, vel);
    // Note Off after note duration
    trackEvents.push(...encodeVarLen(ticks), 0x80, midi, 0x00);
  }

  // End of Track Meta Event
  trackEvents.push(0x00, 0xff, 0x2f, 0x00);

  const header: number[] = [
    0x4d, 0x54, 0x68, 0x64, // "MThd"
    ...uint32BE(6),
    ...uint16BE(0), // Format 0
    ...uint16BE(1), // 1 track
    ...uint16BE(ticksPerQuarter)
  ];

  const trackHeader: number[] = [
    0x4d, 0x54, 0x72, 0x6b, // "MTrk"
    ...uint32BE(trackEvents.length)
  ];

  return new Uint8Array([...header, ...trackHeader, ...trackEvents]);
}

/**
 * Builds a .mid file and triggers a browser download.
 */
export function downloadSequenceAsMidi(
  notes: MidiSequenceNote[],
  filename = "secuencia",
  bpm = 100
): void {
  if (!notes.length || typeof window === "undefined") return;
  const bytes = buildMidiBytes(notes, bpm);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: "audio/midi" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${sanitizeFilename(filename.replace(/\.mid$/i, ""))}.mid`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
