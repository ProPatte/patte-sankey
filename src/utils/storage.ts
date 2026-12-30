import type { AppData, CostCategory, IncomeItem } from "../types";
import { defaultData } from "./finance";

const STORAGE_KEY = "patte:data:v1";
const PREVIOUS_STORAGE_KEY = "cashflow-studio:data:v1";
const CASHFLOW_STORAGE_KEY = "cashflow:data:v1";
const LEGACY_STORAGE_KEY = "finanzflussdiagramm:data:v1";

function finiteNumber(value: unknown, fallback = 0): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : fallback;
}

function cleanName(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.slice(0, 80) : fallback;
}

function cleanIncome(value: unknown): IncomeItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 250).map((item, index) => {
    const candidate = (item ?? {}) as Record<string, unknown>;
    return {
      id: typeof candidate.id === "string" ? candidate.id : `income-${index}`,
      name: cleanName(candidate.name ?? candidate.n, `Einkommen ${index + 1}`),
      value: finiteNumber(candidate.value ?? candidate.v),
      color: typeof candidate.color === "string" ? candidate.color : undefined,
    };
  });
}

function cleanCosts(value: unknown): CostCategory[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 250).map((item, categoryIndex) => {
    const candidate = (item ?? {}) as Record<string, unknown>;
    const children = Array.isArray(candidate.children)
      ? candidate.children
      : Array.isArray(candidate.po)
        ? candidate.po
        : [];
    const cleanedChildren = children.slice(0, 250).map((child, childIndex) => {
      const childCandidate = (child ?? {}) as Record<string, unknown>;
      return {
        id:
          typeof childCandidate.id === "string"
            ? childCandidate.id
            : `cost-${categoryIndex}-child-${childIndex}`,
        name: cleanName(childCandidate.name ?? childCandidate.n, `Position ${childIndex + 1}`),
        value: finiteNumber(childCandidate.value ?? childCandidate.v),
      };
    });
    const hasChildren = cleanedChildren.length > 0;
    return {
      id:
        typeof candidate.id === "string"
          ? candidate.id
          : typeof candidate.r === "string"
            ? candidate.r
            : `cost-${categoryIndex}`,
      name: cleanName(candidate.name ?? candidate.n, `Ausgabe ${categoryIndex + 1}`),
      value: hasChildren
        ? cleanedChildren.reduce((total, child) => total + child.value, 0)
        : finiteNumber(candidate.value ?? candidate.v),
      children: cleanedChildren,
      color: typeof candidate.color === "string" ? candidate.color : undefined,
    };
  });
}

function isValidData(data: unknown): data is AppData {
  if (!data || typeof data !== "object") return false;
  const candidate = data as Record<string, unknown>;
  return Array.isArray(candidate.income) && Array.isArray(candidate.costs);
}

function normalise(data: AppData): AppData {
  const income = cleanIncome(data.income);
  const costs = cleanCosts(data.costs);
  return {
    income,
    costs,
    mode: data.mode === "percent" ? "percent" : "euro",
    customHeight: Boolean(data.customHeight),
    chartHeight: Math.min(4000, Math.max(100, finiteNumber(data.chartHeight, 250))),
  };
}

export function parseAppData(value: unknown): AppData | null {
  if (!isValidData(value)) return null;
  return normalise(value);
}

export function loadInitialData(): AppData {
  const fallback = defaultData();
  if (typeof window === "undefined") return fallback;

  const params = new URLSearchParams(window.location.search);
  const sharedIncome = params.get("i");
  const sharedCosts = params.get("c");
  if (sharedIncome && sharedCosts) {
    try {
      const parsedIncome = JSON.parse(sharedIncome);
      const parsedCosts = JSON.parse(sharedCosts);
      // Permalinks use the compact {n, v, po} representation.
      const income = cleanIncome(
        Array.isArray(parsedIncome)
          ? parsedIncome.map((item) => ({
              ...(item as Record<string, unknown>),
              name: (item as Record<string, unknown>).n,
              value: (item as Record<string, unknown>).v,
              color: (item as Record<string, unknown>).h,
            }))
          : parsedIncome,
      );
      const costs = cleanCosts(
        Array.isArray(parsedCosts)
          ? parsedCosts.map((item) => ({
              ...(item as Record<string, unknown>),
              name: (item as Record<string, unknown>).n,
              value: (item as Record<string, unknown>).v,
              color: (item as Record<string, unknown>).h,
              children: (item as Record<string, unknown>).po,
            }))
          : parsedCosts,
      );
      return normalise({
        ...fallback,
        income,
        costs,
        customHeight: params.get("height") === "custom",
        chartHeight: finiteNumber(params.get("heightValue"), 250),
      });
    } catch {
      // Invalid shared links fall back to the saved/local data below.
    }
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(PREVIOUS_STORAGE_KEY) ??
      window.localStorage.getItem(CASHFLOW_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (isValidData(parsed)) return normalise(parsed);
    }
  } catch {
    // Storage can be unavailable in private browsing; the app still works.
  }
  return fallback;
}

export function saveData(data: AppData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.localStorage.removeItem(PREVIOUS_STORAGE_KEY);
    window.localStorage.removeItem(CASHFLOW_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage quota/privacy errors.
  }
}

export function clearSavedData(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(PREVIOUS_STORAGE_KEY);
    window.localStorage.removeItem(CASHFLOW_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
