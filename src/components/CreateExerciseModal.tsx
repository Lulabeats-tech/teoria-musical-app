// src/components/CreateExerciseModal.tsx
// Modal "+ Crear / Deducir Ejercicio Propio" combinando las 80 escalas del Atlas,
// distancias 2ª..10ª / arpegios / células, cualidad diatónica o cromática fija,
// ejecución melódica vs armónica, dirección, extensión y auto-vínculo bibliográfico.

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Play, Plus, Upload, X } from "lucide-react";
import { NOTE_NAMES } from "../lib/audio";
import { GLOSSARY_RICH_LIST } from "../lib/data";
import { STUDY_BLOCK_META } from "../data/syllabusMap";
import {
  ATLAS_SCALES_80,
  DIRECTION_OPTIONS,
  DISTANCE_OPTIONS,
  INSTRUMENT_OPTIONS,
  QUALITY_OPTIONS,
  buildExerciseEvents,
  playExerciseQuick,
  suggestBooksForQuery
} from "../lib/exerciseBuilder";
import {
  exportCustomExercisesJSON,
  parseImportedCustomExercises,
  todayISO,
  triggerDownloadJSON,
  type CustomExercise,
  type ExerciseBookLink,
  type ExerciseCatalogKind,
  type ExerciseDirectionMode,
  type ExerciseExecutionMode,
  type ExerciseInstrumentId,
  type ExerciseIntervalDistance,
  type ExerciseIntervalQuality
} from "../lib/storage";
import { VexFlowScore } from "./VexFlowScore";

interface CreateExerciseModalProps {
  open: boolean;
  prefill?: Partial<CustomExercise> | null;
  existingExercises: CustomExercise[];
  onClose: () => void;
  onSave: (ex: CustomExercise) => void;
  onImportExercises: (exs: CustomExercise[]) => void;
}

export function CreateExerciseModal({
  open,
  prefill,
  existingExercises,
  onClose,
  onSave,
  onImportExercises
}: CreateExerciseModalProps) {
  const [title, setTitle] = useState("");
  const [scaleId, setScaleId] = useState(ATLAS_SCALES_80[0]?.id ?? "st_major");
  const [rootPc, setRootPc] = useState(0);
  const [distance, setDistance] = useState<ExerciseIntervalDistance>("3");
  const [quality, setQuality] = useState<ExerciseIntervalQuality>("diatonico");
  const [execution, setExecution] = useState<ExerciseExecutionMode>("melodico");
  const [direction, setDirection] = useState<ExerciseDirectionMode>("paso_a_paso");
  const [octaves, setOctaves] = useState<1 | 2>(1);
  const [instrument, setInstrument] = useState<ExerciseInstrumentId>("piano_88");
  const [bpm, setBpm] = useState(88);
  const [catalogKind, setCatalogKind] = useState<ExerciseCatalogKind>("tecnico");
  const [studyBlock, setStudyBlock] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [level, setLevel] = useState<1 | 2 | 3 | 4>(2);
  const [conceptId, setConceptId] = useState("");
  const [selectedBooks, setSelectedBooks] = useState<ExerciseBookLink[]>([]);
  const [bookQuery, setBookQuery] = useState("");
  const [notes, setNotes] = useState("");
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(-1);
  const stopAudioRef = useRef<(() => void) | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      stopAudioRef.current?.();
      stopAudioRef.current = null;
      return;
    }
    setTitle(prefill?.title ?? "");
    if (prefill?.scaleId) setScaleId(prefill.scaleId);
    setRootPc(prefill?.rootPc ?? 0);
    if (prefill?.distance) setDistance(prefill.distance);
    if (prefill?.quality) setQuality(prefill.quality);
    if (prefill?.execution) setExecution(prefill.execution);
    if (prefill?.direction) setDirection(prefill.direction);
    if (prefill?.octaves) setOctaves(prefill.octaves);
    if (prefill?.instrument) setInstrument(prefill.instrument);
    setBpm(prefill?.bpm ?? 88);
    setCatalogKind(prefill?.catalogKind ?? "tecnico");
    setStudyBlock(prefill?.studyBlock ?? 1);
    setLevel(prefill?.level ?? 2);
    setConceptId(prefill?.linkedConceptIds?.[0] ?? "");
    setSelectedBooks(prefill?.linkedBooks ?? []);
    setNotes(prefill?.notes ?? "");
    setImportMsg(null);
    setActiveStepIdx(-1);
  }, [open, prefill]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const selectedScale = useMemo(
    () => ATLAS_SCALES_80.find((s) => s.id === scaleId) ?? ATLAS_SCALES_80[0],
    [scaleId]
  );

  const suggestedBooks = useMemo(() => {
    const q = bookQuery.trim() || selectedScale?.name || "escala mayor";
    return suggestBooksForQuery(q, 5);
  }, [bookQuery, selectedScale]);

  const draftExercise = useMemo<CustomExercise>(() => {
    const distShort = DISTANCE_OPTIONS.find((d) => d.id === distance)?.short ?? distance;
    const qualShort = QUALITY_OPTIONS.find((q) => q.id === quality)?.short ?? quality;
    const autoTitle = `${selectedScale?.name ?? "Escala"} en ${NOTE_NAMES[rootPc]} · ${distShort} (${qualShort})`;
    return {
      id: `user_${Date.now().toString(36)}`,
      title: title.trim() || autoTitle,
      origin: "usuario",
      catalogKind,
      studyBlock,
      level,
      scaleId: selectedScale?.id ?? "st_major",
      scaleName: selectedScale?.name ?? "Escala Mayor",
      scaleIntervals: selectedScale?.intervals ?? [0, 2, 4, 5, 7, 9, 11],
      rootPc,
      distance,
      quality,
      execution,
      direction,
      octaves,
      instrument,
      bpm,
      linkedConceptIds: conceptId ? [conceptId] : [],
      linkedBooks: selectedBooks.length > 0 ? selectedBooks : suggestedBooks.slice(0, 1),
      notes: notes.trim() || undefined,
      createdAt: todayISO()
    };
  }, [
    title,
    selectedScale,
    rootPc,
    distance,
    quality,
    execution,
    direction,
    octaves,
    instrument,
    bpm,
    catalogKind,
    studyBlock,
    level,
    conceptId,
    selectedBooks,
    suggestedBooks,
    notes
  ]);

  const previewEvents = useMemo(
    () => buildExerciseEvents(draftExercise).slice(0, 16),
    [draftExercise]
  );

  const handleToggleBook = (book: ExerciseBookLink) => {
    setSelectedBooks((prev) => {
      const exists = prev.some((b) => b.book === book.book && b.loc === book.loc);
      if (exists) return prev.filter((b) => !(b.book === book.book && b.loc === book.loc));
      return [...prev, book].slice(0, 4);
    });
  };

  const handlePreviewPlay = () => {
    stopAudioRef.current?.();
    stopAudioRef.current = playExerciseQuick(draftExercise, (i) => setActiveStepIdx(i));
  };

  const handleSave = () => {
    stopAudioRef.current?.();
    onSave(draftExercise);
    onClose();
  };

  const handleExportJSON = () => {
    triggerDownloadJSON("ejercicios_propios.json", exportCustomExercisesJSON(existingExercises));
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const imported = parseImportedCustomExercises(String(reader.result ?? ""));
      if (!imported) {
        setImportMsg("El archivo JSON no tiene un formato válido de ejercicios.");
        return;
      }
      onImportExercises(imported);
      setImportMsg(`Importados ${imported.length} ejercicios.`);
    };
    reader.readAsText(file);
  };

  if (!open) return null;

  const groupedScales = {
    "Básicas (28)": ATLAS_SCALES_80.filter((s) => s.group === "Básicas (28)"),
    "Catálogo (45)": ATLAS_SCALES_80.filter((s) => s.group === "Catálogo (45)"),
    "Messiaen (7)": ATLAS_SCALES_80.filter((s) => s.group === "Messiaen (7)")
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Crear o deducir ejercicio propio"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[880px] max-h-[92vh] bg-surface border border-line rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="px-6 py-4 border-b border-line flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              Crear o deducir ejercicio propio
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Combiná cualquiera de las {ATLAS_SCALES_80.length} escalas del Atlas con intervalos diatónicos o cromáticos fijos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Title */}
          <div className="space-y-1.5">
            <label htmlFor="ex-title" className="block text-xs font-semibold text-ink">
              Nombre del ejercicio (opcional, se autogenera si queda vacío)
            </label>
            <input
              id="ex-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={draftExercise.title}
              className="w-full px-3.5 py-2 text-sm bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {/* 1. Escala base y tonalidad */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="ex-scale" className="block text-xs font-semibold text-ink">
                1. Escala base ({ATLAS_SCALES_80.length} disponibles)
              </label>
              <select
                id="ex-scale"
                value={scaleId}
                onChange={(e) => setScaleId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink cursor-pointer"
              >
                {Object.entries(groupedScales).map(([grp, list]) => (
                  <optgroup key={grp} label={grp}>
                    {list.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ex-root" className="block text-xs font-semibold text-ink">
                Tonalidad inicial
              </label>
              <select
                id="ex-root"
                value={rootPc}
                onChange={(e) => setRootPc(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink cursor-pointer"
              >
                {NOTE_NAMES.map((n, idx) => (
                  <option key={n} value={idx}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2 & 3. Distancia y Cualidad */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ex-dist" className="block text-xs font-semibold text-ink">
                2. Distancia interválica
              </label>
              <select
                id="ex-dist"
                value={distance}
                onChange={(e) => setDistance(e.target.value as ExerciseIntervalDistance)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink cursor-pointer"
              >
                {DISTANCE_OPTIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ex-qual" className="block text-xs font-semibold text-ink">
                3. Cualidad / Tipo de intervalo
              </label>
              <select
                id="ex-qual"
                value={quality}
                disabled={distance === "arpegio_1357" || distance === "celula_1235"}
                onChange={(e) => setQuality(e.target.value as ExerciseIntervalQuality)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink cursor-pointer disabled:opacity-50"
              >
                {QUALITY_OPTIONS.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4. Ejecución, Dirección, Extensión, Instrumento, BPM */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-ink">4. Ejecución</span>
              <div className="flex p-1 bg-subtle rounded-lg gap-1">
                <button
                  type="button"
                  onClick={() => setExecution("melodico")}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    execution === "melodico" ? "bg-surface text-accent shadow-xs" : "text-muted"
                  }`}
                >
                  Melódico
                </button>
                <button
                  type="button"
                  onClick={() => setExecution("armonico")}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    execution === "armonico" ? "bg-surface text-accent shadow-xs" : "text-muted"
                  }`}
                >
                  Armónico
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-ink">Extensión</span>
              <div className="flex p-1 bg-subtle rounded-lg gap-1">
                {([1, 2] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOctaves(o)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      octaves === o ? "bg-surface text-accent shadow-xs" : "text-muted"
                    }`}
                  >
                    {o} oct
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ex-inst" className="block text-xs font-semibold text-ink">
                Instrumento
              </label>
              <select
                id="ex-inst"
                value={instrument}
                onChange={(e) => setInstrument(e.target.value as ExerciseInstrumentId)}
                className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg text-ink cursor-pointer"
              >
                {INSTRUMENT_OPTIONS.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ex-bpm" className="block text-xs font-semibold text-ink tabular-nums">
                Tempo inicial: {bpm} BPM
              </label>
              <input
                id="ex-bpm"
                type="range"
                min={48}
                max={180}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-full accent-accent mt-2"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ex-dir" className="block text-xs font-semibold text-ink">
              Dirección y patrón espacial
            </label>
            <select
              id="ex-dir"
              value={direction}
              onChange={(e) => setDirection(e.target.value as ExerciseDirectionMode)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink cursor-pointer"
            >
              {DIRECTION_OPTIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          {/* Live VexFlow preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink">Vista previa en pentagrama</p>
              <button
                type="button"
                onClick={handlePreviewPlay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md cursor-pointer transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Escuchar secuencia</span>
              </button>
            </div>
            <VexFlowScore
              events={previewEvents}
              clef={instrument === "bass_4" || instrument === "bass_5" ? "bass" : "treble"}
              activeIndex={activeStepIdx}
              height={128}
            />
          </div>

          {/* 5. Catalogación y auto-vínculo bibliográfico */}
          <div className="pt-4 border-t border-line space-y-4">
            <h3 className="text-sm font-semibold text-ink">5. Catalogación y vínculo bibliográfico</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-muted">Tipo</span>
                <div className="flex p-1 bg-subtle rounded-lg gap-1">
                  <button
                    type="button"
                    onClick={() => setCatalogKind("tecnico")}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      catalogKind === "tecnico" ? "bg-surface text-accent shadow-xs" : "text-muted"
                    }`}
                  >
                    Técnico
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatalogKind("conceptual")}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      catalogKind === "conceptual" ? "bg-surface text-accent shadow-xs" : "text-muted"
                    }`}
                  >
                    Conceptual
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ex-block" className="block text-xs font-medium text-muted">
                  Bloque de la Rutina
                </label>
                <select
                  id="ex-block"
                  value={studyBlock}
                  onChange={(e) => setStudyBlock(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6)}
                  className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg text-ink cursor-pointer"
                >
                  {([1, 2, 3, 4, 5, 6] as const).map((b) => (
                    <option key={b} value={b}>
                      {STUDY_BLOCK_META[b].title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ex-level" className="block text-xs font-medium text-muted">
                  Dificultad
                </label>
                <select
                  id="ex-level"
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg text-ink cursor-pointer"
                >
                  <option value={1}>N1 · Iniciación</option>
                  <option value={2}>N2 · Intermedio</option>
                  <option value={3}>N3 · Avanzado</option>
                  <option value={4}>N4 · Experimental</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="ex-concept" className="block text-xs font-medium text-muted">
                  Vincular a concepto (176)
                </label>
                <select
                  id="ex-concept"
                  value={conceptId}
                  onChange={(e) => setConceptId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg text-ink cursor-pointer"
                >
                  <option value="">Sin concepto vinculado</option>
                  {GLOSSARY_RICH_LIST.slice()
                    .sort((a, b) => a.label.localeCompare(b.label, "es"))
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ex-bookq" className="block text-xs font-medium text-muted">
                  Sugerir citas por palabra clave (639 citas PDF)
                </label>
                <input
                  id="ex-bookq"
                  type="text"
                  value={bookQuery}
                  onChange={(e) => setBookQuery(e.target.value)}
                  placeholder={`Ej: ${selectedScale?.name.split(" ")[0] ?? "Bergonzi"}`}
                  className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs text-muted">
                Citas sugeridas de <span className="font-medium text-ink">sources.json</span> (seleccioná las que respaldan el ejercicio):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {suggestedBooks.map((b, i) => {
                  const active = selectedBooks.some((s) => s.book === b.book && s.loc === b.loc);
                  return (
                    <button
                      key={`${b.book}-${i}`}
                      type="button"
                      onClick={() => handleToggleBook(b)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        active
                          ? "border-accent bg-accent-soft text-ink"
                          : "border-line bg-canvas text-muted hover:text-ink hover:border-ink/30"
                      }`}
                    >
                      <p className="font-semibold text-ink truncate">{b.book}</p>
                      <p className="truncate mt-0.5">{b.loc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ex-notes" className="block text-xs font-medium text-muted">
                Notas o criterio de dominio
              </label>
              <textarea
                id="ex-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej: Mantener muñeca suelta, acentuar la segunda nota de cada intervalo..."
                className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="px-6 py-4 border-t border-line bg-canvas flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJSON}
              disabled={existingExercises.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface border border-line hover:border-ink/30 rounded-lg cursor-pointer disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar JSON ({existingExercises.length})</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface border border-line hover:border-ink/30 rounded-lg cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportFile(f);
                e.target.value = "";
              }}
            />
            {importMsg && <span className="text-xs text-accent">{importMsg}</span>}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-muted hover:text-ink cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Guardar en Programa y Rutina</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
