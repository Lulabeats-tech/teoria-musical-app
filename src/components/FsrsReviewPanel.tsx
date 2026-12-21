import { useEffect, useMemo, useState } from "react";
import { Brain, CheckCircle2, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  DEFAULT_FSRS_DECK,
  type FsrsCard,
  type FsrsRating,
  computeRetrievability,
  previewNextIntervalDays,
  reviewFsrsCard,
  todayISO
} from "../lib/fsrsScheduler";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../lib/storage";

const STORAGE_KEY = STORAGE_KEYS.FSRS_DECK;

const CATEGORY_STYLE: Record<FsrsCard["category"], string> = {
  armonía: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  melodía: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  oído: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  ritmo: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
};

const RATING_OPTIONS: Array<{ rating: FsrsRating; label: string; hint: string; cls: string }> = [
  {
    rating: 1,
    label: "Otra vez",
    hint: "Olvidado",
    cls: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20"
  },
  {
    rating: 2,
    label: "Difícil",
    hint: "Esfuerzo alto",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
  },
  {
    rating: 3,
    label: "Bien",
    hint: "Fluido",
    cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
  },
  {
    rating: 4,
    label: "Fácil",
    hint: "Dominado",
    cls: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20"
  }
];

function loadDeck(): FsrsCard[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FSRS_DECK;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as FsrsCard[];
    }
  } catch {
    // fallback to default deck
  }
  return DEFAULT_FSRS_DECK;
}

function formatIntervalDays(days: number): string {
  if (days <= 0) return "Hoy mismo";
  if (days === 1) return "1 día";
  return `${days} días`;
}

export function FsrsReviewPanel() {
  const [deck, setDeck] = useState<FsrsCard[]>(loadDeck);
  const [newTopic, setNewTopic] = useState("");
  const [newKey, setNewKey] = useState("Bb");
  const [newCategory, setNewCategory] = useState<FsrsCard["category"]>("armonía");
  const [filterCat, setFilterCat] = useState<FsrsCard["category"] | "todas">("todas");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(deck));
    } catch {
      // ignore storage quota errors
    }
  }, [deck]);

  useEffect(() => {
    const onRestore = () => setDeck(loadDeck());
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, []);

  const today = todayISO();

  const dueQueue = useMemo(() => {
    return deck
      .filter((c) => c.dueISO <= today)
      .sort((a, b) => computeRetrievability(a, today) - computeRetrievability(b, today));
  }, [deck, today]);

  const activeCard = dueQueue[0] ?? null;

  const filteredDeck = useMemo(() => {
    const list = filterCat === "todas" ? deck : deck.filter((c) => c.category === filterCat);
    return [...list].sort((a, b) => a.dueISO.localeCompare(b.dueISO));
  }, [deck, filterCat]);

  const avgRetrievability = useMemo(() => {
    if (deck.length === 0) return 0;
    const sum = deck.reduce((acc, c) => acc + computeRetrievability(c, today), 0);
    return Math.round((sum / deck.length) * 100);
  }, [deck, today]);

  const handleRate = (cardId: string, rating: FsrsRating) => {
    setDeck((prev) =>
      prev.map((c) => (c.id === cardId ? reviewFsrsCard(c, rating, today) : c))
    );
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const topic = newTopic.trim();
    if (!topic) return;
    const card: FsrsCard = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      topic,
      keyName: newKey.trim() || "C",
      category: newCategory,
      stability: 1.0,
      difficulty: 5.5,
      reps: 0,
      lapses: 0,
      lastReviewISO: today,
      dueISO: today
    };
    setDeck((prev) => [card, ...prev]);
    setNewTopic("");
  };

  const handleDeleteCard = (id: string) => {
    setDeck((prev) => prev.filter((c) => c.id !== id));
  };

  const handleResetDeck = () => {
    setDeck(DEFAULT_FSRS_DECK);
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink inline-flex items-center gap-2">
              <Brain className="h-5 w-5 text-accent" />
              Repetición Espaciada Científica (FSRS)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Prioriza tus conceptos con menor probabilidad de recuerdo (R%) usando estabilidad y dificultad adaptativas guardadas en tu navegador.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDeck}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-2.5 py-1.5 text-xs text-muted hover:text-ink cursor-pointer"
            title="Restaurar tarjetas de ejemplo"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar mazo
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-line bg-canvas px-3.5 py-2.5">
            <div className="text-[11px] text-muted">Pendientes hoy</div>
            <div className="text-xl font-bold text-accent mt-0.5">{dueQueue.length}</div>
          </div>
          <div className="rounded-xl border border-line bg-canvas px-3.5 py-2.5">
            <div className="text-[11px] text-muted">Total tarjetas</div>
            <div className="text-xl font-bold text-ink mt-0.5">{deck.length}</div>
          </div>
          <div className="rounded-xl border border-line bg-canvas px-3.5 py-2.5">
            <div className="text-[11px] text-muted">Retención media</div>
            <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {avgRetrievability}%
            </div>
          </div>
        </div>
      </section>

      {/* Active Review Card */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Cola de repaso actual
        </h3>

        {activeCard ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-accent/30 bg-canvas p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                    CATEGORY_STYLE[activeCard.category]
                  }`}
                >
                  {activeCard.category}
                </span>
                <span className="font-mono text-xs text-muted">
                  Tono / Compás: <strong className="text-ink">{activeCard.keyName}</strong>
                </span>
              </div>

              <div className="text-xl font-bold text-ink">{activeCard.topic}</div>

              <div className="flex flex-wrap gap-4 text-xs text-muted font-mono">
                <span>Estabilidad: {activeCard.stability.toFixed(1)}d</span>
                <span>Dificultad: {activeCard.difficulty.toFixed(1)}/10</span>
                <span>R actual: {Math.round(computeRetrievability(activeCard, today) * 100)}%</span>
                <span>Reps: {activeCard.reps}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {RATING_OPTIONS.map((opt) => {
                const days = previewNextIntervalDays(activeCard, opt.rating);
                return (
                  <button
                    key={opt.rating}
                    type="button"
                    onClick={() => handleRate(activeCard.id, opt.rating)}
                    className={`rounded-xl border px-3 py-2.5 text-center transition cursor-pointer ${opt.cls}`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{formatIntervalDays(days)}</div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-1.5">
            <CheckCircle2 className="h-7 w-7 text-emerald-500 mx-auto" />
            <div className="text-sm font-semibold text-ink">Sesión al día</div>
            <p className="text-xs text-muted">
              No quedan tarjetas vencidas hoy. Agrega un nuevo concepto abajo o repasa la tabla de vencimientos.
            </p>
          </div>
        )}
      </section>

      {/* Add Card Form */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-semibold text-ink">Agregar concepto al mazo FSRS</h3>
        <form onSubmit={handleAddCard} className="grid gap-2.5 sm:grid-cols-[1fr_110px_130px_auto]">
          <input
            type="text"
            value={newTopic}
            onChange={(e) => setNewTopic(e.target.value)}
            placeholder="Ej. Dominante alterado 7alt en V–I menor"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
          <input
            type="text"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="Tono (Bb)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-mono text-ink focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as FsrsCard["category"])}
            className="rounded-lg border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/40"
          >
            <option value="armonía">Armonía</option>
            <option value="melodía">Melodía</option>
            <option value="oído">Oído</option>
            <option value="ritmo">Ritmo</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Añadir
          </button>
        </form>
      </section>

      {/* Full Deck Table */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Planificación del mazo ({filteredDeck.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {(["todas", "armonía", "melodía", "oído", "ritmo"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`rounded-md border px-2 py-0.5 text-[11px] capitalize cursor-pointer ${
                  filterCat === cat
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-canvas text-muted hover:text-ink"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-xs text-left">
            <thead className="bg-subtle text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Concepto</th>
                <th className="px-3 py-2 font-medium">Tono</th>
                <th className="px-3 py-2 font-medium">Categoría</th>
                <th className="px-3 py-2 font-medium text-right">Estab.</th>
                <th className="px-3 py-2 font-medium text-right">Dific.</th>
                <th className="px-3 py-2 font-medium text-right">R%</th>
                <th className="px-3 py-2 font-medium">Vence</th>
                <th className="px-3 py-2 font-medium text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredDeck.map((card) => {
                const r = Math.round(computeRetrievability(card, today) * 100);
                const isDue = card.dueISO <= today;
                return (
                  <tr key={card.id} className="hover:bg-subtle/40">
                    <td className="px-3 py-2 font-medium text-ink">{card.topic}</td>
                    <td className="px-3 py-2 font-mono text-ink">{card.keyName}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] capitalize ${
                          CATEGORY_STYLE[card.category]
                        }`}
                      >
                        {card.category}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-right text-ink">
                      {card.stability.toFixed(1)}d
                    </td>
                    <td className="px-3 py-2 font-mono text-right text-muted">
                      {card.difficulty.toFixed(1)}
                    </td>
                    <td
                      className={`px-3 py-2 font-mono text-right font-semibold ${
                        r < 60
                          ? "text-rose-600 dark:text-rose-400"
                          : r < 85
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {r}%
                    </td>
                    <td
                      className={`px-3 py-2 font-mono ${
                        isDue ? "text-accent font-semibold" : "text-muted"
                      }`}
                    >
                      {isDue ? "Hoy" : card.dueISO}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteCard(card.id)}
                        className="text-muted hover:text-rose-500 cursor-pointer"
                        title="Eliminar tarjeta"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
