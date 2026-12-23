import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import {
  UNIFIED_BACKUP_SCHEMA_VERSION,
  exportUnifiedBackupJSON,
  getPersistenceInventory,
  hasPreRestoreSnapshot,
  parseAndValidateUnifiedBackup,
  restoreUnifiedBackup,
  undoLastRestore,
  type BackupValidationResult,
  type PersistenceAreaStatus,
} from "../lib/backupSystem";
import { todayISO, triggerDownloadJSON, type StudyProgress } from "../lib/storage";

interface BackupManagerModalProps {
  open: boolean;
  onClose: () => void;
  progress: StudyProgress;
  onRestoreProgress: (next: StudyProgress) => void;
}

function formatDateLabel(iso?: string): string {
  if (!iso) return "Fecha desconocida (archivo legado)";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("es-AR", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function BackupManagerModal({
  open,
  onClose,
  progress,
  onRestoreProgress,
}: BackupManagerModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inventory, setInventory] = useState<PersistenceAreaStatus[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [pendingValidation, setPendingValidation] =
    useState<BackupValidationResult | null>(null);
  const [preserveMissing, setPreserveMissing] = useState(true);
  const [statusBanner, setStatusBanner] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setPendingValidation(null);
      return;
    }
    setInventory(getPersistenceInventory(progress));
    setCanUndo(hasPreRestoreSnapshot());
  }, [open, progress]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleExportFull = () => {
    const json = exportUnifiedBackupJSON(progress);
    triggerDownloadJSON(`cuaderno-musical-backup-v${UNIFIED_BACKUP_SCHEMA_VERSION}-${todayISO()}.json`, json);
    setStatusBanner({
      ok: true,
      text: `Backup completo (esquema v${UNIFIED_BACKUP_SCHEMA_VERSION}) descargado con todos tus módulos y preferencias.`,
    });
  };

  const handleFileChosen = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const validation = parseAndValidateUnifiedBackup(String(reader.result ?? ""));
      setPendingValidation(validation);
      setStatusBanner(null);
    };
    reader.onerror = () => {
      setStatusBanner({
        ok: false,
        text: "No se pudo leer el archivo seleccionado.",
      });
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = () => {
    if (!pendingValidation?.ok || !pendingValidation.payload) return;
    const restored = restoreUnifiedBackup(pendingValidation.payload, {
      preserveExistingUnspecifiedModules: preserveMissing,
      createSafetySnapshot: true,
      currentProgress: progress,
    });
    onRestoreProgress(restored);
    setPendingValidation(null);
    setInventory(getPersistenceInventory(restored));
    setCanUndo(hasPreRestoreSnapshot());
    setStatusBanner({
      ok: true,
      text: "Backup restaurado correctamente. Se guardó una instantánea previa por si deseas deshacer.",
    });
  };

  const handleUndoRestore = () => {
    const reverted = undoLastRestore();
    if (!reverted) {
      setStatusBanner({
        ok: false,
        text: "No hay una instantánea previa disponible para deshacer.",
      });
      return;
    }
    onRestoreProgress(reverted);
    setInventory(getPersistenceInventory(reverted));
    setStatusBanner({
      ok: true,
      text: "Se restauró el estado inmediatamente anterior a la importación.",
    });
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-ink/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Centro de Respaldo y Persistencia"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] bg-surface border border-line rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4 bg-canvas">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-ink truncate">
                Respaldo Integral y Persistencia (Esquema v{UNIFIED_BACKUP_SCHEMA_VERSION})
              </h2>
              <p className="text-xs text-muted truncate">
                Exporta e importa en un solo archivo todos los módulos, estadísticas y preferencias.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar centro de respaldo"
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Primary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-canvas border border-line rounded-xl p-4">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-ink">
                Copia de seguridad completa con verificación de integridad
              </p>
              <p className="text-xs text-muted">
                Compatible con backups anteriores (v1–v4) y migración automática al esquema v{UNIFIED_BACKUP_SCHEMA_VERSION}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportFull}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Exportar backup completo</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-ink bg-surface border border-line hover:border-accent/60 rounded-lg cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>Seleccionar archivo .json</span>
              </button>
              {canUndo && (
                <button
                  type="button"
                  onClick={handleUndoRestore}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Deshacer última restauración</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  handleFileChosen(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          {statusBanner && (
            <div
              role="status"
              className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center gap-2.5 ${
                statusBanner.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              {statusBanner.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{statusBanner.text}</span>
            </div>
          )}

          {/* Validation & Confirmation Panel before Overwrite */}
          {pendingValidation && (
            <div className="border border-accent/40 bg-accent-soft/40 rounded-xl p-5 space-y-4">
              {!pendingValidation.ok ? (
                <div className="flex items-start gap-3 text-rose-800">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">Archivo de respaldo inválido</p>
                    <p className="text-xs">{pendingValidation.error}</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-accent" aria-hidden="true" />
                        <h3 className="font-display text-base font-semibold text-ink">
                          Confirmar restauración de datos
                        </h3>
                      </div>
                      <p className="text-xs text-muted tabular-nums">
                        Versión del esquema: <strong>v{pendingValidation.schemaVersion}</strong> ·{" "}
                        Exportado: <strong>{formatDateLabel(pendingValidation.exportedAt)}</strong> ·{" "}
                        Integridad:{" "}
                        <strong>
                          {pendingValidation.checksumStatus === "valid"
                            ? "Verificada (SHA/FNV)"
                            : pendingValidation.checksumStatus === "mismatch"
                            ? "Modificado manualmente"
                            : "Formato legado (sin checksum)"}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {pendingValidation.warnings.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1 text-xs text-amber-900">
                      {pendingValidation.warnings.map((w, i) => (
                        <p key={i}>{w}</p>
                      ))}
                    </div>
                  )}

                  {pendingValidation.summary && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                      <div className="bg-surface border border-line rounded-lg p-2.5">
                        <p className="text-muted">Secciones</p>
                        <p className="font-mono text-base font-semibold text-ink tabular-nums">
                          {pendingValidation.summary.completedSections}
                        </p>
                      </div>
                      <div className="bg-surface border border-line rounded-lg p-2.5">
                        <p className="text-muted">Apuntes</p>
                        <p className="font-mono text-base font-semibold text-ink tabular-nums">
                          {pendingValidation.summary.notesCount}
                        </p>
                      </div>
                      <div className="bg-surface border border-line rounded-lg p-2.5">
                        <p className="text-muted">Tarjetas FSRS</p>
                        <p className="font-mono text-base font-semibold text-ink tabular-nums">
                          {pendingValidation.summary.fsrsCardsCount}
                        </p>
                      </div>
                      <div className="bg-surface border border-line rounded-lg p-2.5">
                        <p className="text-muted">Minutos totales</p>
                        <p className="font-mono text-base font-semibold text-ink tabular-nums">
                          {pendingValidation.summary.weeklyMinutesTotal}
                        </p>
                      </div>
                    </div>
                  )}

                  <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preserveMissing}
                      onChange={(e) => setPreserveMissing(e.target.checked)}
                      className="rounded border-line text-accent"
                    />
                    <span>
                      Conservar módulos locales si el backup seleccionado es de una versión anterior sin esos campos
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-line">
                    <button
                      type="button"
                      onClick={() => setPendingValidation(null)}
                      className="px-3.5 py-2 text-xs font-medium text-muted hover:text-ink border border-line rounded-lg cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleExportFull}
                      className="px-3.5 py-2 text-xs font-semibold text-ink bg-surface border border-line hover:border-accent rounded-lg cursor-pointer"
                    >
                      Descargar copia actual primero
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmRestore}
                      className="px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                    >
                      Sobrescribir y restaurar backup
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Inventory of All Persisted LocalStorage Spaces */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-ink">
                Módulos incluidos en la persistencia local ({inventory.length})
              </h3>
              <span className="text-xs text-muted">
                Fuente única de verdad sincronizada
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {inventory.map((item) => (
                <div
                  key={item.key}
                  className="bg-canvas border border-line rounded-xl p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{item.label}</span>
                    <span className="text-[11px] text-muted">{item.category}</span>
                  </div>
                  <p className="text-xs text-muted tabular-nums">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
