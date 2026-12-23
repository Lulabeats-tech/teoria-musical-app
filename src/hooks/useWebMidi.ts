import { useCallback, useEffect, useRef, useState } from "react";

export interface MidiNoteEvent {
  note: number;
  velocity: number;
  channel: number;
  timestamp: number;
}

export interface MidiDeviceInfo {
  id: string;
  name: string;
}

export interface UseWebMidiOptions {
  enabled?: boolean;
  onNoteOn?: (event: MidiNoteEvent) => void;
  onNoteOff?: (event: MidiNoteEvent) => void;
}

export interface UseWebMidiResult {
  supported: boolean;
  connected: boolean;
  inputs: MidiDeviceInfo[];
  outputs: MidiDeviceInfo[];
  midiOutEnabled: boolean;
  setMidiOutEnabled: (enabled: boolean) => void;
  selectedOutputId: string | null;
  setSelectedOutputId: (id: string | null) => void;
  lastNote: MidiNoteEvent | null;
  sendNote: (note: number, velocity?: number, durationMs?: number, channel?: number) => void;
  sendChord: (notes: number[], velocity?: number, durationMs?: number, channel?: number) => void;
}

function listPorts(map: MIDIInputMap | MIDIOutputMap): MidiDeviceInfo[] {
  const out: MidiDeviceInfo[] = [];
  map.forEach((port, key) => {
    out.push({
      id: port.id || key,
      name: port.name || "Dispositivo MIDI"
    });
  });
  return out;
}

export function useWebMidi(options: UseWebMidiOptions = {}): UseWebMidiResult {
  const { enabled = true, onNoteOn, onNoteOff } = options;
  const supported =
    typeof navigator !== "undefined" && typeof navigator.requestMIDIAccess === "function";

  const [inputs, setInputs] = useState<MidiDeviceInfo[]>([]);
  const [outputs, setOutputs] = useState<MidiDeviceInfo[]>([]);
  const [midiOutEnabled, setMidiOutEnabled] = useState<boolean>(false);
  const [selectedOutputId, setSelectedOutputId] = useState<string | null>(null);
  const [lastNote, setLastNote] = useState<MidiNoteEvent | null>(null);

  const accessRef = useRef<MIDIAccess | null>(null);
  const onNoteOnRef = useRef(onNoteOn);
  const onNoteOffRef = useRef(onNoteOff);
  onNoteOnRef.current = onNoteOn;
  onNoteOffRef.current = onNoteOff;

  const bindInputs = useCallback((access: MIDIAccess) => {
    const inList = listPorts(access.inputs);
    const outList = listPorts(access.outputs);
    setInputs(inList);
    setOutputs(outList);
    setSelectedOutputId((prev) => {
      if (prev && outList.some((o) => o.id === prev)) return prev;
      return outList[0]?.id ?? null;
    });

    access.inputs.forEach((port) => {
      port.onmidimessage = (event: MIDIMessageEvent) => {
        if (!event.data || event.data.length < 3) return;
        const status = event.data[0];
        const cmd = status & 0xf0;
        const channel = (status & 0x0f) + 1;
        const note = event.data[1];
        const velocity = event.data[2];
        const ts = event.timeStamp ?? performance.now();

        if (cmd === 0x90 && velocity > 0) {
          const payload: MidiNoteEvent = { note, velocity, channel, timestamp: ts };
          setLastNote(payload);
          onNoteOnRef.current?.(payload);
        } else if (cmd === 0x80 || (cmd === 0x90 && velocity === 0)) {
          onNoteOffRef.current?.({ note, velocity: 0, channel, timestamp: ts });
        }
      };
    });
  }, []);

  useEffect(() => {
    if (!supported || !enabled) return;
    let active = true;

    try {
      Promise.resolve(navigator.requestMIDIAccess())
        .then((access) => {
          if (!active) return;
          accessRef.current = access;
          bindInputs(access);
          access.onstatechange = () => {
            if (!active || !accessRef.current) return;
            bindInputs(accessRef.current);
          };
        })
        .catch(() => {
          // Silent fallback when Web MIDI is denied or unsupported in iframe
        });
    } catch {
      // Synchronous SecurityError in restricted iframe contexts
    }

    return () => {
      active = false;
      if (accessRef.current) {
        accessRef.current.onstatechange = null;
        accessRef.current.inputs.forEach((port) => {
          port.onmidimessage = null;
        });
      }
    };
  }, [supported, enabled, bindInputs]);

  const sendNote = useCallback(
    (note: number, velocity = 96, durationMs = 140, channel = 1) => {
      if (!midiOutEnabled || !accessRef.current) return;
      const clampedNote = Math.max(0, Math.min(127, Math.round(note)));
      const clampedVel = Math.max(1, Math.min(127, Math.round(velocity)));
      const ch = Math.max(0, Math.min(15, channel - 1));
      const output =
        (selectedOutputId ? accessRef.current.outputs.get(selectedOutputId) : null) ??
        Array.from(accessRef.current.outputs.values())[0];
      if (!output?.send) return;
      try {
        output.send([0x90 + ch, clampedNote, clampedVel]);
        const end = (typeof performance !== "undefined" ? performance.now() : 0) + Math.max(30, durationMs);
        output.send([0x80 + ch, clampedNote, 0], end);
      } catch {
        // Ignore transient MIDI output failures
      }
    },
    [midiOutEnabled, selectedOutputId]
  );

  const sendChord = useCallback(
    (notes: number[], velocity = 82, durationMs = 900, channel = 1) => {
      if (!midiOutEnabled) return;
      notes.forEach((n) => sendNote(n, velocity, durationMs, channel));
    },
    [midiOutEnabled, sendNote]
  );

  return {
    supported,
    connected: inputs.length > 0 || outputs.length > 0,
    inputs,
    outputs,
    midiOutEnabled,
    setMidiOutEnabled,
    selectedOutputId,
    setSelectedOutputId,
    lastNote,
    sendNote,
    sendChord
  };
}
