// src/lib/printSheet.ts
// Activa temporalmente la hoja imprimible limpia (.print-study-only) durante window.print()
// sin afectar la impresión nativa del Modo Atril.

export function triggerPrintStudySheet(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const body = document.body;
  body.classList.add("printing-study-sheet");

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    body.classList.remove("printing-study-sheet");
    window.removeEventListener("afterprint", cleanup);
  };

  window.addEventListener("afterprint", cleanup);
  window.setTimeout(cleanup, 4000);
  window.print();
}
