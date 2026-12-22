// Lazy async loaders with in-memory promise + value caching for heavy JSON datasets and core modules.
// Preserves all existing synchronous imports while allowing views to fetch heavy datasets on demand.

import { useEffect, useState } from "react";
import type { HtmlArchiveData } from "../data/htmlArchive";
import type { CitationInfo } from "./data";
import type { NavSection } from "../data/navMap";

export interface BergonziChapterMetaRaw extends NavSection {
  id: string;
  vol: number;
  categoriaOriginal: string;
  instrumentoOriginal: string;
  relacionados: string[];
}

export interface BergonziRawPayload {
  chapters: BergonziChapterMetaRaw[];
  content: Record<string, string>;
  citations: Record<string, CitationInfo>;
  shortToChapters: Record<string, string[]>;
}

export interface SourcesRawPayload {
  bibliography: string[];
  citationsBySection: Record<string, CitationInfo>;
  [key: string]: unknown;
}

export interface RhythmArchivePayload {
  laboratorioRitmico: {
    senas: Array<[string, string, string]>;
    claves: Record<string, [string, string, number]>;
    bodyPresets: Array<[string, Record<string, string>]>;
    [key: string]: unknown;
  };
  rutinaRitmica: {
    stages: Array<[string, string, string[]]>;
    materials: Array<{
      id: string;
      title: string;
      src: string;
      description: string;
      sourcesList?: string[];
      explBullets?: string[];
    }>;
    bodyPercussion: Record<"parado" | "sentado", Record<string, [string, string]>>;
    glossary: Array<{
      id: string;
      term: string;
      definition: string;
      source: string;
    }>;
    studyGuide: Array<{
      id: string;
      n: number;
      t: string;
      sub: string;
      pasos: Array<{
        id: string;
        t: string;
        idea: string;
        prac: string[];
        listo: string;
        libro: string;
      }>;
    }>;
    [key: string]: unknown;
  };
  entrenadorRcs: {
    transforms: Array<{
      signal: string;
      name: string;
      desc: string;
    }>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export type LazyDatasetKey =
  | "content"
  | "bergonzi"
  | "htmlArchive"
  | "sources"
  | "rhythmArchive"
  | "coreData"
  | "masterCatalog";

const valueCache = new Map<LazyDatasetKey, unknown>();
const promiseCache = new Map<LazyDatasetKey, Promise<unknown>>();

function loadCached<T>(key: LazyDatasetKey, importer: () => Promise<T>): Promise<T> {
  if (valueCache.has(key)) {
    return Promise.resolve(valueCache.get(key) as T);
  }
  const existing = promiseCache.get(key);
  if (existing) {
    return existing as Promise<T>;
  }
  const pending = importer()
    .then((resolved) => {
      valueCache.set(key, resolved);
      promiseCache.delete(key);
      return resolved;
    })
    .catch((err) => {
      promiseCache.delete(key);
      throw err;
    });
  promiseCache.set(key, pending);
  return pending;
}

export function getCachedLazyData<T>(key: LazyDatasetKey): T | null {
  return valueCache.has(key) ? (valueCache.get(key) as T) : null;
}

export function clearLazyDataCache(key?: LazyDatasetKey): void {
  if (key) {
    valueCache.delete(key);
    promiseCache.delete(key);
  } else {
    valueCache.clear();
    promiseCache.clear();
  }
}

export function loadContentData(): Promise<Record<string, string>> {
  return loadCached("content", async () => {
    const mod = await import("../data/content.json");
    return (mod.default ?? mod) as Record<string, string>;
  });
}

export function loadBergonziData(): Promise<BergonziRawPayload> {
  return loadCached("bergonzi", async () => {
    const mod = await import("../data/bergonzi.json");
    return (mod.default ?? mod) as unknown as BergonziRawPayload;
  });
}

export function loadHtmlArchiveData(): Promise<HtmlArchiveData> {
  return loadCached("htmlArchive", async () => {
    const mod = await import("../data/htmlArchive.json");
    return (mod.default ?? mod) as unknown as HtmlArchiveData;
  });
}

export function loadSourcesData(): Promise<SourcesRawPayload> {
  return loadCached("sources", async () => {
    const mod = await import("../data/sources.json");
    return (mod.default ?? mod) as unknown as SourcesRawPayload;
  });
}

export function loadRhythmArchiveData(): Promise<RhythmArchivePayload> {
  return loadCached("rhythmArchive", async () => {
    const mod = await import("../data/rhythmArchive.json");
    return (mod.default ?? mod) as unknown as RhythmArchivePayload;
  });
}

export type CoreDataModule = typeof import("./data");
export function loadCoreDataModule(): Promise<CoreDataModule> {
  return loadCached("coreData", () => import("./data"));
}

export type MasterCatalogModule = typeof import("../catalog/masterCatalog");
export function loadMasterCatalogModule(): Promise<MasterCatalogModule> {
  return loadCached("masterCatalog", () => import("../catalog/masterCatalog"));
}

export function preloadLazyDataset(key: LazyDatasetKey): void {
  switch (key) {
    case "content":
      void loadContentData();
      break;
    case "bergonzi":
      void loadBergonziData();
      break;
    case "htmlArchive":
      void loadHtmlArchiveData();
      break;
    case "sources":
      void loadSourcesData();
      break;
    case "rhythmArchive":
      void loadRhythmArchiveData();
      break;
    case "coreData":
      void loadCoreDataModule();
      break;
    case "masterCatalog":
      void loadMasterCatalogModule();
      break;
  }
}

export interface LazyDataState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

export function useLazyData<T>(
  key: LazyDatasetKey,
  loader: () => Promise<T>,
  enabled = true
): LazyDataState<T> {
  const initialCached = enabled ? getCachedLazyData<T>(key) : null;
  const [data, setData] = useState<T | null>(initialCached);
  const [loading, setLoading] = useState<boolean>(enabled && initialCached === null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const cached = getCachedLazyData<T>(key);
    if (cached !== null) {
      setData(cached);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    loader()
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, loader, enabled]);

  return { data, loading, error };
}

export function useContentData(enabled = true): LazyDataState<Record<string, string>> {
  return useLazyData("content", loadContentData, enabled);
}

export function useBergonziData(enabled = true): LazyDataState<BergonziRawPayload> {
  return useLazyData("bergonzi", loadBergonziData, enabled);
}

export function useHtmlArchiveData(enabled = true): LazyDataState<HtmlArchiveData> {
  return useLazyData("htmlArchive", loadHtmlArchiveData, enabled);
}

export function useSourcesData(enabled = true): LazyDataState<SourcesRawPayload> {
  return useLazyData("sources", loadSourcesData, enabled);
}

export function useRhythmArchive(enabled = true): LazyDataState<RhythmArchivePayload> {
  return useLazyData("rhythmArchive", loadRhythmArchiveData, enabled);
}

export function useCoreDataModule(enabled = true): LazyDataState<CoreDataModule> {
  return useLazyData("coreData", loadCoreDataModule, enabled);
}

export function useMasterCatalogModule(enabled = true): LazyDataState<MasterCatalogModule> {
  return useLazyData("masterCatalog", loadMasterCatalogModule, enabled);
}
