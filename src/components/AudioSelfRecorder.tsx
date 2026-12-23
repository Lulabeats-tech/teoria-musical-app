// src/components/AudioSelfRecorder.tsx
// Grabación rápida de autoevaluación con MediaRecorder local del navegador
// para grabarse tocando y escuchar la ejecución al instante en la Cabina o Modo Atril.

import { useEffect, useRef, useState } from "react";
import { Download, Mic, Square, Trash2 } from "lucide-react";
import { STOP_ALL_AUDIO_EVENT } from "../lib/audio";

interface RecordedTake {
  id: string;
  url: string;
  durationSec: number;
  createdAtLabel: string;
  mimeType: string;
}

interface AudioSelfRecorderProps {
  compact?: boolean;
  dark?: boolean;
  contextLabel?: string;
}

function formatMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AudioSelfRecorder({
  compact = false,
  dark = false,
  contextLabel
}: AudioSelfRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [takes, setTakes] = useState<RecordedTake[]>([]);
  const [selectedTakeId, setSelectedTakeId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const takesRef = useRef<RecordedTake[]>([]);

  useEffect(() => {
    takesRef.current = takes;
  }, [takes]);

  useEffect(() => {
    const stopActiveRecording = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setRecording(false);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopActiveRecording);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopActiveRecording);
      stopActiveRecording();
      takesRef.current.forEach((tk) => URL.revokeObjectURL(tk.url));
    };
  }, []);

  const startRecording = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setErrorMsg("Tu navegador no soporta grabación local de micrófono (MediaRecorder).");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const blobType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
          const now = new Date();
          const label = `${String(now.getHours()).padStart(2, "0")}:${String(
            now.getMinutes()
          ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
          const newTake: RecordedTake = {
            id: `take_${Date.now()}`,
            url,
            durationSec,
            createdAtLabel: label,
            mimeType: blobType
          };
          setTakes((prev) => {
            const next = [newTake, ...prev];
            while (next.length > 3) {
              const removed = next.pop();
              if (removed) URL.revokeObjectURL(removed.url);
            }
            return next;
          });
          setSelectedTakeId(newTake.id);
        }
        setRecording(false);
        setElapsedSec(0);
      };

      startTimeRef.current = Date.now();
      setElapsedSec(0);
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 250);
    } catch {
      setErrorMsg("No se pudo acceder al micrófono. Verificá los permisos del navegador.");
      setRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const clearTakes = () => {
    takes.forEach((tk) => URL.revokeObjectURL(tk.url));
    setTakes([]);
    setSelectedTakeId(null);
  };

  const activeTake = takes.find((t) => t.id === selectedTakeId) ?? takes[0] ?? null;

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center gap-3 ${
        dark
          ? "bg-slate-900/90 border-slate-700 text-slate-100"
          : "bg-surface border-line text-ink"
      }`}
    >
      <div className="flex items-center gap-2 shrink-0">
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              dark
                ? "bg-rose-600 hover:bg-rose-500 text-white"
                : "bg-rose-600 hover:bg-rose-700 text-white"
            }`}
          >
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{takes.length > 0 ? "Grabar nueva toma" : "Grabar autoevaluación"}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white border border-rose-500 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Square className="w-3 h-3 fill-rose-500 text-rose-500" aria-hidden="true" />
            <span className="font-mono tabular-nums">Detener ({formatMMSS(elapsedSec)})</span>
          </button>
        )}

        {!compact && !recording && takes.length === 0 && !errorMsg && (
          <span className={`text-xs ${dark ? "text-slate-400" : "text-muted"}`}>
            Grabá tu ejecución local para escucharte al instante
            {contextLabel ? ` (${contextLabel})` : ""}.
          </span>
        )}
      </div>

      {activeTake && (
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          {takes.length > 1 && (
            <div className="flex items-center gap-1">
              {takes.map((tk, i) => (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => setSelectedTakeId(tk.id)}
                  className={`px-2 py-1 text-[11px] font-mono rounded-md border cursor-pointer ${
                    tk.id === activeTake.id
                      ? "bg-accent text-white border-accent"
                      : dark
                      ? "bg-slate-800 border-slate-700 text-slate-300"
                      : "bg-canvas border-line text-muted hover:text-ink"
                  }`}
                >
                  Toma {takes.length - i} ({formatMMSS(tk.durationSec)})
                </button>
              ))}
            </div>
          )}

          <audio
            key={activeTake.id}
            controls
            src={activeTake.url}
            aria-label="Escuchar grabación de autoevaluación"
            className="h-8 max-w-[280px] flex-1"
          />

          <a
            href={activeTake.url}
            download={`autoevaluacion_${activeTake.createdAtLabel.replace(/:/g, "-")}.webm`}
            title="Descargar toma grabada"
            className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors ${
              dark
                ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                : "border-line text-ink hover:bg-subtle"
            }`}
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            <span>Audio</span>
          </a>

          <button
            type="button"
            onClick={clearTakes}
            aria-label="Borrar tomas grabadas"
            title="Descartar tomas de la sesión"
            className={`p-1.5 rounded-md cursor-pointer ${
              dark ? "text-slate-400 hover:text-white" : "text-muted hover:text-ink"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {errorMsg && (
        <p className={`text-xs ${dark ? "text-rose-300" : "text-rose-700"}`}>{errorMsg}</p>
      )}
    </div>
  );
}
