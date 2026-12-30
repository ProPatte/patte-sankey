import type { AppData, SavedDraft } from "../types";
import { makeId } from "./finance";
import { parseAppData } from "./storage";

const DRAFTS_STORAGE_KEY = "patte:drafts:v1";
const PREVIOUS_DRAFTS_STORAGE_KEY = "cashflow-studio:drafts:v1";
const CASHFLOW_DRAFTS_STORAGE_KEY = "cashflow:drafts:v1";
const LEGACY_DRAFTS_STORAGE_KEY = "finanzflussdiagramm:drafts:v1";
const CURRENT_FORMAT = "patte";
const DRAFTS_FORMAT = "patte-drafts";
const CASHFLOW_DRAFTS_FORMAT = "cashflow-drafts";
const PREVIOUS_DRAFTS_FORMAT = "cashflow-studio-drafts";
const LEGACY_DRAFTS_FORMAT = "finanzflussdiagramm-drafts";

function dateOrNow(value: unknown): string {
  if (typeof value === "string" && !Number.isNaN(Date.parse(value))) return value;
  return new Date().toISOString();
}

function cleanDraft(value: unknown): SavedDraft | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  const name = typeof candidate.name === "string" ? candidate.name.trim().slice(0, 80) : "";
  const data = parseAppData(candidate.data);
  if (!name || !data) return null;
  return {
    id: typeof candidate.id === "string" ? candidate.id : makeId("draft"),
    name,
    createdAt: dateOrNow(candidate.createdAt),
    updatedAt: dateOrNow(candidate.updatedAt),
    data,
  };
}

export function loadSavedDrafts(): SavedDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(DRAFTS_STORAGE_KEY) ??
      window.localStorage.getItem(PREVIOUS_DRAFTS_STORAGE_KEY) ??
      window.localStorage.getItem(CASHFLOW_DRAFTS_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_DRAFTS_STORAGE_KEY);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(cleanDraft)
      .filter((draft): draft is SavedDraft => draft !== null);
  } catch {
    return [];
  }
}

export function persistSavedDrafts(drafts: SavedDraft[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
    window.localStorage.removeItem(PREVIOUS_DRAFTS_STORAGE_KEY);
    window.localStorage.removeItem(CASHFLOW_DRAFTS_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_DRAFTS_STORAGE_KEY);
  } catch {
    // The current draft still works when storage is unavailable.
  }
}

export function createSavedDraft(name: string, data: AppData): SavedDraft {
  const now = new Date().toISOString();
  return {
    id: makeId("draft"),
    name: name.trim().slice(0, 80),
    createdAt: now,
    updatedAt: now,
    data,
  };
}

export function createCurrentExport(data: AppData) {
  return {
    format: CURRENT_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function createDraftsExport(drafts: SavedDraft[]) {
  return {
    format: DRAFTS_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    drafts,
  };
}

export interface ImportResult {
  data?: AppData;
  drafts?: SavedDraft[];
}

export function parseDraftImport(value: unknown): ImportResult | null {
  if (!value || typeof value !== "object") {
    const data = parseAppData(value);
    return data ? { data } : null;
  }

  const candidate = value as Record<string, unknown>;
  if (
    candidate.format === DRAFTS_FORMAT ||
    candidate.format === CASHFLOW_DRAFTS_FORMAT ||
    candidate.format === PREVIOUS_DRAFTS_FORMAT ||
    candidate.format === LEGACY_DRAFTS_FORMAT ||
    Array.isArray(candidate.drafts)
  ) {
    if (!Array.isArray(candidate.drafts)) return null;
    const drafts = candidate.drafts
      .map(cleanDraft)
      .filter((draft): draft is SavedDraft => draft !== null);
    if (candidate.drafts.length > 0 && drafts.length === 0) return null;
    return { drafts };
  }

  const data = parseAppData(candidate.data ?? value);
  return data ? { data } : null;
}
