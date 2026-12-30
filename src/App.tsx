import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, PointerEvent } from "react";
import {
  BarChart3,
  Check,
  ChevronDown,
  CircleHelp,
  Download,
  FileText,
  FolderOpen,
  Info,
  Link2,
  Moon,
  PiggyBank,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import SankeyChart from "./components/SankeyChart";
import { useI18n } from "./i18n";
import { AmountInput, ColorPicker, DragHandle, EditableName, IconButton } from "./components/Controls";
import type {
  AppData,
  ChartMode,
  CostCategory,
  IncomeItem,
  SavedDraft,
} from "./types";
import {
  chartHeightFor,
  defaultData,
  downloadBlob,
  formatCurrency,
  formatPercent,
  getColorAssignments,
  makeId,
  moveByOffset,
  percentage,
  reorderItems,
  sum,
  totalCosts,
  totalIncome,
} from "./utils/finance";
import { clearSavedData, loadInitialData, saveData } from "./utils/storage";
import {
  createCurrentExport,
  createDraftsExport,
  createSavedDraft,
  loadSavedDrafts,
  parseDraftImport,
  persistSavedDrafts,
} from "./utils/drafts";

type Theme = "light" | "dark";
type DragPayload =
  | { kind: "income"; id: string }
  | { kind: "cost"; id: string }
  | { kind: "child"; categoryId: string; childId: string };

interface PointerDragState {
  pointerId: number;
  key: string;
  payload: DragPayload;
  handle: HTMLElement;
  startX: number;
  startY: number;
  active: boolean;
}

const THEME_STORAGE_KEY = "patte:theme";
const PREVIOUS_THEME_STORAGE_KEY = "cashflow-studio:theme";
const CASHFLOW_THEME_STORAGE_KEY = "cashflow:theme";
const LEGACY_THEME_STORAGE_KEY = "finanzflussdiagramm:theme";

function readTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY) ??
      window.localStorage.getItem(PREVIOUS_THEME_STORAGE_KEY) ??
      window.localStorage.getItem(CASHFLOW_THEME_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Use the system preference when storage is unavailable.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function formatDraftDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function App() {
  const { t, language, setLanguage } = useI18n();
  const [initialData] = useState<AppData>(loadInitialData);
  const [income, setIncome] = useState<IncomeItem[]>(initialData.income);
  const [costs, setCosts] = useState<CostCategory[]>(initialData.costs);
  const [mode, setMode] = useState<ChartMode>(initialData.mode);
  const [customHeight, setCustomHeight] = useState(initialData.customHeight);
  const [chartHeight, setChartHeight] = useState(initialData.chartHeight);
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [toast, setToast] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const dragRef = useRef<DragPayload | null>(null);
  const pointerDragRef = useRef<PointerDragState | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(loadSavedDrafts);
  const [managerOpen, setManagerOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editingProps = (id: string) => ({
    autoEdit: editingId === id,
    onEditingChange: (editing: boolean) => {
      if (editing) {
        setEditingId(id);
      } else {
        setEditingId((current) => (current === id ? null : current));
      }
    },
  });

  const incomeTotal = useMemo(() => totalIncome(income), [income]);
  const costTotal = useMemo(() => totalCosts(costs), [costs]);
  const balance = incomeTotal - costTotal;
  const colorAssignments = useMemo(() => getColorAssignments(income, costs), [income, costs]);
  const calculatedHeight = useMemo(
    () => chartHeightFor(costs, customHeight, chartHeight),
    [costs, customHeight, chartHeight],
  );
  const hasChartData = income.some((item) => item.value > 0) || costs.some((item) => item.value > 0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      window.localStorage.removeItem(PREVIOUS_THEME_STORAGE_KEY);
      window.localStorage.removeItem(CASHFLOW_THEME_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
    } catch {
      // The theme still works when storage is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    saveData({ income, costs, mode, customHeight, chartHeight });
  }, [income, costs, mode, customHeight, chartHeight]);

  useEffect(() => {
    persistSavedDrafts(savedDrafts);
  }, [savedDrafts]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!shareUrl) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShareUrl(null);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [shareUrl]);

  useEffect(() => {
    if (!managerOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setManagerOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [managerOpen]);

  const updateIncome = (id: string, patch: Partial<IncomeItem>) => {
    setIncome((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const addIncome = () => {
    const id = makeId("income");
    setIncome((current) => [
      ...current,
      { id, name: `Einkommen ${current.length + 1}`, value: 0 },
    ]);
    setEditingId(`income:${id}`);
  };

  const removeIncome = (id: string) => {
    setIncome((current) => current.filter((item) => item.id !== id));
    setEditingId((current) => (current === `income:${id}` ? null : current));
  };

  const updateCost = (id: string, patch: Partial<CostCategory>) => {
    setCosts((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const addCost = () => {
    const id = makeId("cost");
    setCosts((current) => [
      ...current,
      { id, name: `Ausgabe ${current.length + 1}`, value: 0, children: [] },
    ]);
    setEditingId(`cost:${id}`);
  };

  const removeCost = (id: string) => {
    setCosts((current) => current.filter((item) => item.id !== id));
    setEditingId((current) => (current === `cost:${id}` ? null : current));
  };

  const updateChild = (categoryId: string, childId: string, patch: { name?: string; value?: number }) => {
    setCosts((current) =>
      current.map((category) => {
        if (category.id !== categoryId) return category;
        const children = category.children.map((child) =>
          child.id === childId ? { ...child, ...patch } : child,
        );
        return {
          ...category,
          children,
          value: children.length ? sum(children.map((child) => child.value)) : category.value,
        };
      }),
    );
  };

  const addChild = (categoryId: string) => {
    const id = makeId(`cost-${categoryId}-child`);
    setCosts((current) =>
      current.map((category) => {
        if (category.id !== categoryId) return category;
        const childValue = category.children.length === 0 ? category.value : 0;
        const children = [
          ...category.children,
          {
            id,
            name: `Position ${category.children.length + 1}`,
            value: childValue,
          },
        ];
        return { ...category, children, value: sum(children.map((child) => child.value)) };
      }),
    );
    setEditingId(`child:${categoryId}:${id}`);
  };

  const removeChild = (categoryId: string, childId: string) => {
    setCosts((current) =>
      current.map((category) => {
        if (category.id !== categoryId) return category;
        const children = category.children.filter((child) => child.id !== childId);
        return {
          ...category,
          children,
          value: children.length ? sum(children.map((child) => child.value)) : category.value,
        };
      }),
    );
    setEditingId((current) => (current === `child:${categoryId}:${childId}` ? null : current));
  };

  const moveIncome = (id: string, direction: -1 | 1) => {
    setIncome((current) => {
      const index = current.findIndex((item) => item.id === id);
      return moveByOffset(current, index, direction);
    });
  };

  const moveCost = (id: string, direction: -1 | 1) => {
    setCosts((current) => {
      const index = current.findIndex((item) => item.id === id);
      return moveByOffset(current, index, direction);
    });
  };

  const moveChild = (categoryId: string, childId: string, direction: -1 | 1) => {
    setCosts((current) =>
      current.map((category) => {
        if (category.id !== categoryId) return category;
        const index = category.children.findIndex((child) => child.id === childId);
        return { ...category, children: moveByOffset(category.children, index, direction) };
      }),
    );
  };

  const reorderIncome = (sourceId: string, targetId: string) => {
    setIncome((current) =>
      reorderItems(
        current,
        current.findIndex((item) => item.id === sourceId),
        current.findIndex((item) => item.id === targetId),
      ),
    );
  };

  const reorderCost = (sourceId: string, targetId: string) => {
    setCosts((current) =>
      reorderItems(
        current,
        current.findIndex((item) => item.id === sourceId),
        current.findIndex((item) => item.id === targetId),
      ),
    );
  };

  const reorderChild = (categoryId: string, sourceChildId: string, targetChildId: string) => {
    setCosts((current) =>
      current.map((category) => {
        if (category.id !== categoryId) return category;
        return {
          ...category,
          children: reorderItems(
            category.children,
            category.children.findIndex((child) => child.id === sourceChildId),
            category.children.findIndex((child) => child.id === targetChildId),
          ),
        };
      }),
    );
  };

  const moveChildToCategory = (sourceCategoryId: string, childId: string, targetCategoryId: string) => {
    if (sourceCategoryId === targetCategoryId) return;
    const sourceCategory = costs.find((category) => category.id === sourceCategoryId);
    const targetCategory = costs.find((category) => category.id === targetCategoryId);
    const child = sourceCategory?.children.find((item) => item.id === childId);
    if (!sourceCategory || !targetCategory || !child) return;
    const remainderId = makeId(`cost-${targetCategoryId}-child`);

    setCosts((current) => {
      const source = current.find((category) => category.id === sourceCategoryId);
      const target = current.find((category) => category.id === targetCategoryId);
      const movingChild = source?.children.find((item) => item.id === childId);
      if (!source || !target || !movingChild) return current;

      const remainingChildren = source.children.filter((item) => item.id !== childId);
      const targetChildren = [...target.children];
      if (targetChildren.length === 0 && target.value > 0) {
        targetChildren.push({ id: remainderId, name: "Sonstiges", value: target.value });
      }
      targetChildren.push(movingChild);

      return current.map((category) => {
        if (category.id === sourceCategoryId) {
          return {
            ...category,
            children: remainingChildren,
            value: remainingChildren.length
              ? sum(remainingChildren.map((item) => item.value))
              : 0,
          };
        }
        if (category.id === targetCategoryId) {
          return {
            ...category,
            children: targetChildren,
            value: sum(targetChildren.map((item) => item.value)),
          };
        }
        return category;
      });
    });
    setToast(t("{source} zu {target} verschoben", { source: child.name, target: targetCategory.name }));
  };

  const clearDrag = () => {
    dragRef.current = null;
    setDragKey(null);
    setDragOver(null);
  };

  const startPointerDrag = (
    key: string,
    payload: DragPayload,
    event: PointerEvent<HTMLElement>,
  ) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("input, textarea, select, button, [contenteditable='true']")
    ) {
      return;
    }
    // Touch and pen dragging starts at the visible handle. Mouse users can
    // drag anywhere on a row except its inputs and action buttons.
    if (
      event.pointerType !== "mouse" &&
      (!(target instanceof Element) || !target.closest(".drag-handle"))
    ) {
      return;
    }
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Document-level listeners still work without pointer capture.
    }
    pointerDragRef.current = {
      pointerId: event.pointerId,
      key,
      payload,
      handle: event.currentTarget,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
    };
    dragRef.current = payload;
    setDragKey(key);
    setDragOver(null);
  };

  const isCompatibleKey = (payload: DragPayload, key: string) => {
    if (payload.kind === "income") return key.startsWith("income:");
    if (payload.kind === "cost") return key.startsWith("cost:");
    return key.startsWith("child:") || key.startsWith("cost:");
  };

  const dropByKey = (key: string) => {
    const payload = dragRef.current;
    if (!payload || !isCompatibleKey(payload, key)) return;
    if (payload.kind === "income") {
      reorderIncome(payload.id, key.slice("income:".length));
    } else if (payload.kind === "cost") {
      reorderCost(payload.id, key.slice("cost:".length));
    } else if (key.startsWith("cost:")) {
      const targetCategoryId = key.slice("cost:".length);
      if (targetCategoryId !== payload.categoryId) {
        moveChildToCategory(payload.categoryId, payload.childId, targetCategoryId);
      }
    } else if (key.startsWith("child:")) {
      const target = key.slice("child:".length);
      const separator = target.indexOf(":");
      if (separator < 0) return;
      const targetCategoryId = target.slice(0, separator);
      const targetChildId = target.slice(separator + 1);
      if (targetCategoryId === payload.categoryId) {
        reorderChild(payload.categoryId, payload.childId, targetChildId);
      } else {
        moveChildToCategory(payload.categoryId, payload.childId, targetCategoryId);
      }
    }
  };

  useEffect(() => {
    const dropTargetAtPoint = (
      event: globalThis.PointerEvent,
      payload: DragPayload,
    ): string | null => {
      const element = document.elementFromPoint(event.clientX, event.clientY);
      const directKey =
        element instanceof Element
          ? element.closest<HTMLElement>("[data-sort-key]")?.dataset.sortKey
          : undefined;
      if (directKey && isCompatibleKey(payload, directKey)) return directKey;

      let closestKey: string | null = null;
      let closestDistance = Number.POSITIVE_INFINITY;
      const lists = Array.from(
        document.querySelectorAll<HTMLElement>("[data-sort-list]"),
      );
      for (const list of lists) {
        const listRect = list.getBoundingClientRect();
        if (
          event.clientX < listRect.left - 48 ||
          event.clientX > listRect.right + 48 ||
          event.clientY < listRect.top - 48 ||
          event.clientY > listRect.bottom + 48
        ) {
          continue;
        }
        const rows = Array.from(
          list.querySelectorAll<HTMLElement>("[data-sort-key]"),
        ).filter(
          (row) =>
            row.closest("[data-sort-list]") === list &&
            row.dataset.sortKey &&
            isCompatibleKey(payload, row.dataset.sortKey),
        );
        for (const row of rows) {
          const rect = row.getBoundingClientRect();
          const distance = Math.abs(event.clientY - (rect.top + rect.height / 2));
          if (distance < closestDistance) {
            closestDistance = distance;
            closestKey = row.dataset.sortKey ?? null;
          }
        }
      }
      return closestKey;
    };

    const move = (event: globalThis.PointerEvent) => {
      const state = pointerDragRef.current;
      if (!state || event.pointerId !== state.pointerId) return;
      if (!state.active) {
        const distance = Math.hypot(event.clientX - state.startX, event.clientY - state.startY);
        if (distance < 6) return;
        state.active = true;
      }
      event.preventDefault();
      setDragOver(dropTargetAtPoint(event, state.payload));
    };

    const finish = (event: globalThis.PointerEvent, cancelled: boolean) => {
      const state = pointerDragRef.current;
      if (!state || event.pointerId !== state.pointerId) return;
      if (state.active && !cancelled) {
        const key = dropTargetAtPoint(event, state.payload);
        if (key) {
          dragRef.current = state.payload;
          dropByKey(key);
        }
      }
      try {
        if (state.handle.hasPointerCapture?.(state.pointerId)) {
          state.handle.releasePointerCapture(state.pointerId);
        }
      } catch {
        // The pointer may already have been released by the browser.
      }
      pointerDragRef.current = null;
      clearDrag();
    };

    const up = (event: globalThis.PointerEvent) => finish(event, false);
    const cancel = (event: globalThis.PointerEvent) => finish(event, true);
    document.addEventListener("pointermove", move, { passive: false });
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", cancel);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", cancel);
    };
  }, [income, costs]);

  const resetAll = () => {
    clearDrag();
    setEditingId(null);
    const fresh = defaultData();
    setIncome(fresh.income);
    setCosts(fresh.costs);
    setMode(fresh.mode);
    setCustomHeight(fresh.customHeight);
    setChartHeight(fresh.chartHeight);
    clearSavedData();
    window.history.replaceState({}, "", window.location.pathname);
    setToast(t("Standardwerte wiederhergestellt"));
  };

  const createPermalink = () => {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    const sharedIncome = income.map((item) => ({
      n: item.name,
      v: item.value,
      h: item.color ?? null,
    }));
    const sharedCosts = costs.map((category) => ({
      n: category.name,
      v: category.value,
      ro: category.children.length ? 1 : 0,
      r: category.id,
      h: category.color ?? null,
      po: category.children.map((child) => ({ n: child.name, v: child.value })),
    }));
    url.searchParams.set("i", JSON.stringify(sharedIncome));
    url.searchParams.set("c", JSON.stringify(sharedCosts));
    if (customHeight) {
      url.searchParams.set("height", "custom");
      url.searchParams.set("heightValue", String(chartHeight));
    }
    return url.toString();
  };

  const copyText = async (text: string) => {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch {
        // Fall back to a selection-based copy below.
      }
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    if (!copied) throw new Error("Clipboard unavailable");
  };

  const copyPermalink = async () => {
    const url = createPermalink();
    try {
      await copyText(url);
      setShareUrl(null);
      setToast(t("Permalink kopiert"));
    } catch {
      // Some browsers deny clipboard access. Show a selectable link instead.
      setShareUrl(url);
    }
  };

  const currentData = (): AppData => ({
    income,
    costs,
    mode,
    customHeight,
    chartHeight,
  });

  const applyData = (data: AppData) => {
    setIncome(data.income);
    setCosts(data.costs);
    setMode(data.mode);
    setCustomHeight(data.customHeight);
    setChartHeight(data.chartHeight);
    setEditingId(null);
    clearDrag();
  };

  const saveCurrentDraft = () => {
    const name = draftName.trim();
    if (!name) {
      setToast(t("Bitte gib dem Entwurf einen Namen"));
      return;
    }
    const existing = savedDrafts.find(
      (draft) => draft.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      setSavedDrafts((current) =>
        current.map((draft) =>
          draft.id === existing.id
            ? { ...draft, name, updatedAt: new Date().toISOString(), data: currentData() }
            : draft,
        ),
      );
      setToast(t("Entwurf „{name}“ aktualisiert", { name }));
    } else {
      setSavedDrafts((current) => [...current, createSavedDraft(name, currentData())]);
      setToast(t("Entwurf „{name}“ gespeichert", { name }));
    }
    setDraftName("");
  };

  const loadDraft = (draft: SavedDraft) => {
    applyData(draft.data);
    setManagerOpen(false);
    setToast(t("Entwurf „{name}“ geladen", { name: draft.name }));
  };

  const deleteDraft = (id: string) => {
    setSavedDrafts((current) => current.filter((draft) => draft.id !== id));
    setToast(t("Entwurf gelöscht"));
  };

  const exportJson = (payload: unknown, filename: string) => {
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }),
      filename,
    );
    setToast(t("JSON-Export gestartet"));
  };

  const importJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const result = parseDraftImport(parsed);
      if (!result) throw new Error("Unbekanntes Dateiformat");
      if (result.data) {
        applyData(result.data);
        setManagerOpen(false);
        setToast(t("JSON-Import geladen"));
      }
      if (result.drafts) {
        setSavedDrafts((current) => {
          const next = [...current];
          result.drafts?.forEach((draft) => {
            const index = next.findIndex(
              (existing) =>
                existing.id === draft.id ||
                existing.name.toLowerCase() === draft.name.toLowerCase(),
            );
            if (index >= 0) {
              next[index] = { ...draft, id: next[index].id };
            } else {
              next.push(draft);
            }
          });
          return next;
        });
        setToast(t("{count} Entwürfe importiert", { count: result.drafts.length }));
      }
    } catch {
      setToast(t("JSON-Datei konnte nicht importiert werden"));
    } finally {
      input.value = "";
    }
  };

  const rowClass = (base: string, key: string) =>
    `${base}${dragKey === key ? " dragging" : ""}${dragOver === key ? " drag-over" : ""}`;

  const resultSentence =
    incomeTotal === 0 && costTotal === 0
      ? t("Trage deine ersten Ein- und Ausgaben ein, um dein Diagramm zu erstellen.")
      : balance === 0
        ? t("Dein Einkommen und deine Ausgaben sind genau ausgeglichen.")
        : balance > 0
          ? t("Du hast nach allen Ausgaben noch {amount} übrig.", { amount: formatCurrency(balance) })
          : t("Deine Ausgaben übersteigen dein Einkommen um {amount}.", { amount: formatCurrency(Math.abs(balance)) });

  return (
    <div className="app" id="top">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="patte">
            <span className="brand-symbol"><BarChart3 size={20} strokeWidth={2.4} /></span>
            <span>patte</span>
          </a>
          <nav className="main-nav" aria-label={t("Hauptnavigation")}>
            <a className="active" href="#rechner">{t("Rechner")}</a>
            <a href="#anleitung">{t("Anleitung")}</a>
            <a href="#faq">{t("FAQ")}</a>
          </nav>
          <div className="header-tools">
            <div className="language-switch" role="group" aria-label={t("Sprache")}>
              <button type="button" className={language === "de" ? "active" : ""} aria-pressed={language === "de"} onClick={() => setLanguage("de")}>DE</button>
              <button type="button" className={language === "en" ? "active" : ""} aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button>
            </div>
            <span className="local-badge"><ShieldCheck size={15} /> {t("Lokal gespeichert")}</span>
            <IconButton
              label={t(theme === "light" ? "Dunkles Design aktivieren" : "Helles Design aktivieren")}
              onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </IconButton>
          </div>
        </div>
      </header>

      <main>
        <section className="page-intro">
          <div className="intro-copy">
            <div className="eyebrow"><Sparkles size={14} /> {t("INTERAKTIVER FINANZRECHNER")}</div>
            <h1>{language === "en" ? t("Sankey-Diagramm erstellen") : <>{t("Sankey-Diagramm")} <span>{t("erstellen")}</span></>}</h1>
            <p>{t("Visualisiere, wie dein Geld fließt – von den Einnahmen bis zu den Ausgaben.")}</p>
          </div>
          <div className="intro-note">
            <span className="note-icon"><BarChart3 size={23} /></span>
            <div><strong>{t("Sankey-Diagramm")}</strong><span>{t("Ein- und Ausgaben auf einen Blick")}</span></div>
          </div>
        </section>

        <div className="workspace-grid">
          <section className="card builder-card" id="rechner" aria-labelledby="builder-title">
            <div className="builder-header">
              <div className="builder-title">
                <span className="emoji" aria-hidden="true">💰</span>
                <div><h2 id="builder-title">{t("Deine Finanzen")}</h2><p>{t("Beträge pro Monat")}</p></div>
              </div>
              <IconButton label={t("Standardwerte zurücksetzen")} onClick={resetAll}>
                <RotateCcw size={17} />
              </IconButton>
            </div>

            <div className="builder-body">
              <div className="form-section income-section">
                <div className="section-heading">
                  <div><span className="section-dot income-dot" /><h3>{t("Einkommen")}</h3></div>
                  <span className="section-total">{formatCurrency(incomeTotal)}</span>
                </div>
                <div className="positions-list" data-sort-list="income">
                  {income.map((item, index) => (
                    <div
                      className={rowClass("position-row income-row", `income:${item.id}`)}
                      key={item.id}
                      data-sort-key={`income:${item.id}`}
                      onPointerDown={(event) => startPointerDrag(`income:${item.id}`, { kind: "income", id: item.id }, event)}
                    >
                      <div className="position-info">
                        <DragHandle
                          label={t("{name} sortieren", { name: item.name })}
                          onMove={(direction) => moveIncome(item.id, direction)}
                        />
                        <EditableName
                          {...editingProps(`income:${item.id}`)}
                          name={item.name}
                          label={item.name}
                          onChange={(name) => updateIncome(item.id, { name })}
                        />
                        <div className="row-actions">
                          <ColorPicker
                            value={item.color || colorAssignments.income[index] || "#3592c6"}
                            label={item.name}
                            onChange={(color) => updateIncome(item.id, { color })}
                          />
                          <IconButton label={t("{name} löschen", { name: item.name })} onClick={() => removeIncome(item.id)}>
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      </div>
                      <AmountInput
                        id={`income-${item.id}`}
                        value={item.value}
                        label={t("Betrag für {name}", { name: item.name })}
                        onChange={(value) => updateIncome(item.id, { value })}
                      />
                    </div>
                  ))}
                </div>
                <button type="button" className="add-position" onClick={addIncome}>
                  <Plus size={17} /> {t("Position hinzufügen")}
                </button>
              </div>

              <div className="form-section expenses-section">
                <div className="section-heading">
                  <div><span className="section-dot expense-dot" /><h3>{t("Ausgaben")}</h3></div>
                  <span className="section-total">{formatCurrency(costTotal)}</span>
                </div>
                <div className="expense-list" data-sort-list="costs">
                  {costs.map((category, categoryIndex) => (
                    <div className="expense-group" key={category.id}>
                      <div
                        className={rowClass("position-row expense-parent", `cost:${category.id}`)}
                        data-sort-key={`cost:${category.id}`}
                        onPointerDown={(event) => startPointerDrag(`cost:${category.id}`, { kind: "cost", id: category.id }, event)}
                      >
                        <div className="position-info">
                          <DragHandle
                            label={t("{name} sortieren", { name: category.name })}
                            onMove={(direction) => moveCost(category.id, direction)}
                          />
                          <EditableName
                            {...editingProps(`cost:${category.id}`)}
                            name={category.name}
                            label={category.name}
                            onChange={(name) => updateCost(category.id, { name })}
                          />
                          <div className="row-actions">
                            <ColorPicker
                              value={category.color || colorAssignments.costs[categoryIndex] || "#3592c6"}
                              label={category.name}
                              onChange={(color) => updateCost(category.id, { color })}
                            />
                            {categoryIndex > 0 && (
                              <IconButton label={t("{name} löschen", { name: category.name })} onClick={() => removeCost(category.id)}>
                                <Trash2 size={16} />
                              </IconButton>
                            )}
                          </div>
                        </div>
                        <AmountInput
                          id={`cost-${category.id}`}
                          value={category.value}
                          label={t("Betrag für {name}", { name: category.name })}
                          readOnly={category.children.length > 0}
                          onChange={(value) => updateCost(category.id, { value })}
                        />
                      </div>
                      {category.children.length > 0 && (
                        <div className="children-list" data-sort-list={`children:${category.id}`}>
                          {category.children.map((child, childIndex) => (
                            <div
                              className={rowClass("position-row child-row", `child:${category.id}:${child.id}`)}
                              key={child.id}
                              data-sort-key={`child:${category.id}:${child.id}`}
                              onPointerDown={(event) => startPointerDrag(`child:${category.id}:${child.id}`, { kind: "child", categoryId: category.id, childId: child.id }, event)}
                            >
                              <div className="position-info">
                                <DragHandle
                                  label={t("{name} sortieren", { name: child.name })}
                                  onMove={(direction) => moveChild(category.id, child.id, direction)}
                                />
                                <EditableName
                                  {...editingProps(`child:${category.id}:${child.id}`)}
                                  name={child.name}
                                  label={child.name}
                                  onChange={(name) => updateChild(category.id, child.id, { name })}
                                />
                                <div className="row-actions">
                                  <IconButton
                                    label={t("{name} löschen", { name: child.name })}
                                    onClick={() => removeChild(category.id, child.id)}
                                  >
                                    <Trash2 size={15} />
                                  </IconButton>
                                </div>
                              </div>
                              <AmountInput
                                id={`child-${child.id}`}
                                value={child.value}
                                label={t("Betrag für {name}", { name: child.name })}
                                onChange={(value) => updateChild(category.id, child.id, { value })}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                      <button type="button" className="add-position add-child" onClick={() => addChild(category.id)}>
                        <Plus size={15} /> {t("Unterposition hinzufügen")}
                      </button>
                    </div>
                  ))}
                </div>
                <button type="button" className="add-position add-category" onClick={addCost}>
                  <Plus size={17} /> {t("Ausgabe hinzufügen")}
                </button>
              </div>

              <div className="chart-settings">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={customHeight}
                    onChange={(event) => setCustomHeight(event.target.checked)}
                  />
                  <span className="custom-checkbox" aria-hidden="true"><Check size={12} /></span>
                  <span>{t("Höhe des Charts selbst bestimmen")}</span>
                  <span className="help-icon" title={t("Bestimmt die Höhe des Diagramms unabhängig von den Positionen.")}><CircleHelp size={16} /></span>
                </label>
                {customHeight && (
                  <div className="height-field">
                    <label htmlFor="chart-height">{t("Höhe des Flussdiagramms")}</label>
                    <div className="height-input">
                      <input
                        id="chart-height"
                        type="number"
                        min={100}
                        max={4000}
                        step={10}
                        value={chartHeight}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          if (Number.isFinite(value)) setChartHeight(Math.min(4000, Math.max(100, value)));
                        }}
                      />
                      <span>px</span>
                    </div>
                  </div>
                )}
              </div>

              <p className="form-hint"><Info size={14} /> {t("Zum Sortieren ziehen · Unterpositionen auch in andere Kategorien")}</p>
            </div>
          </section>

          <section className="card result-card" ref={resultRef} aria-labelledby="result-title">
            <div className="result-header">
              <div>
                <span className="result-kicker">{t("DEINE ÜBERSICHT")}</span>
                <h2 id="result-title">{t("Sankey-Diagramm")}</h2>
              </div>
              <div className="result-actions">
                <div className="mode-toggle" aria-label={t("Darstellung des Diagramms")}>
                  <button type="button" className={mode === "euro" ? "selected" : ""} aria-pressed={mode === "euro"} onClick={() => setMode("euro")}>€</button>
                  <button type="button" className={mode === "percent" ? "selected" : ""} aria-pressed={mode === "percent"} onClick={() => setMode("percent")}>%</button>
                </div>
                <button type="button" className="drafts-header-button" onClick={() => setManagerOpen(true)} title={t("Entwürfe speichern und laden")}>
                  <FolderOpen size={17} />
                  <span>{t("Entwürfe")}</span>
                  {savedDrafts.length > 0 && <span className="drafts-count">{savedDrafts.length}</span>}
                </button>
              </div>
            </div>

            <div className="result-summary">
              <div><span>{t("Budget")}</span><strong>{formatCurrency(incomeTotal)}</strong></div>
              <div><span>{t("Ausgaben")}</span><strong>{formatCurrency(costTotal)}</strong></div>
              <div className={balance < 0 ? "summary-negative" : "summary-positive"}>
                <span>{t(balance < 0 ? "Fehlbetrag" : "Übrig")}</span>
                <strong>{formatCurrency(Math.abs(balance))}</strong>
              </div>
            </div>

            <p className={`result-sentence ${balance < 0 ? "negative" : ""}`}>{resultSentence}</p>

            <div className="chart-toolbar">
              <span className="live-label"><span className="live-dot" /> {t("Live-Vorschau")}</span>
              <button type="button" onClick={copyPermalink}><Link2 size={15} /> {t("Permalink kopieren")}</button>
            </div>

            {hasChartData ? (
              <SankeyChart income={income} costs={costs} mode={mode} height={calculatedHeight} />
            ) : (
              <div className="empty-chart">
                <span><Wallet size={28} /></span>
                <h3>{t("Noch keine Geldflüsse")}</h3>
                <p>{t("Trage ein Einkommen oder eine Ausgabe ein, um das Diagramm zu sehen.")}</p>
              </div>
            )}

            <div className="breakdown">
              <div className="breakdown-heading"><h3>{t("Aufschlüsselung")}</h3><span>{t("Betrag & Anteil")}</span></div>
              <div className="tables-grid">
                <table className="data-table">
                  <thead><tr><th>{t("Einkommen")}</th><th>{t("Betrag")}</th><th>{t("Anteil")}</th></tr></thead>
                  <tbody>
                    {income.length ? income.map((item) => (
                      <tr key={item.id}>
                        <td>{item.name}</td>
                        <td>{formatCurrency(item.value)}</td>
                        <td>{formatPercent(percentage(item.value, incomeTotal))}</td>
                      </tr>
                    )) : <tr><td colSpan={3} className="empty-table">{t("Noch keine Positionen")}</td></tr>}
                  </tbody>
                  <tfoot><tr><th>{t("Summe")}</th><td>{formatCurrency(incomeTotal)}</td><td>100,00 %</td></tr></tfoot>
                </table>
                <table className="data-table">
                  <thead><tr><th>{t("Ausgaben")}</th><th>{t("Betrag")}</th><th>{t("Anteil")}</th></tr></thead>
                  <tbody>
                    {costs.length ? costs.map((category) => (
                      <tr key={category.id}>
                        <td>{category.name}{category.children.length > 0 && <span className="table-subtext">{category.children.length} {t("Unterpositionen")}</span>}</td>
                        <td>{formatCurrency(category.value)}</td>
                        <td>{formatPercent(percentage(category.value, costTotal))}</td>
                      </tr>
                    )) : <tr><td colSpan={3} className="empty-table">{t("Noch keine Positionen")}</td></tr>}
                  </tbody>
                  <tfoot><tr><th>{t("Summe")}</th><td>{formatCurrency(costTotal)}</td><td>100,00 %</td></tr></tfoot>
                </table>
              </div>
              {balance !== 0 && incomeTotal > 0 && (
                <div className={`balance-row ${balance < 0 ? "negative" : "positive"}`}>
                  <span>{t(balance < 0 ? "Fehlbetrag" : "Verbleibendes Budget")}</span>
                  <strong>{formatCurrency(Math.abs(balance))}</strong>
                </div>
              )}
            </div>
          </section>
        </div>

        <section className="info-section" id="anleitung">
          <div className="section-intro">
            <span className="eyebrow"><Sparkles size={14} /> {t("SO FUNKTIONIERT’S")}</span>
            <h2>{t("Geldflüsse einfach verständlich machen")}</h2>
            <p>{t("In drei Schritten zu deinem persönlichen Sankey-Diagramm.")}</p>
          </div>
          <div className="steps-grid">
            <article className="step-card"><span className="step-number">01</span><span className="step-icon"><PiggyBank size={22} /></span><h3>{t("Einnahmen auflisten")}</h3><p>{t("Gehalt, Kapitalerträge oder Selbstständigkeit: Trage alle Quellen deiner Einnahmen ein.")}</p></article>
            <article className="step-card"><span className="step-number">02</span><span className="step-icon"><BarChart3 size={22} /></span><h3>{t("Ausgaben strukturieren")}</h3><p>{t("Nutze eine oder zwei Ebenen, um Ausgaben nach Themen und Unterpositionen zu sortieren.")}</p></article>
            <article className="step-card"><span className="step-number">03</span><span className="step-icon"><Download size={22} /></span><h3>{t("Diagramm teilen")}</h3><p>{t("Lade dein Diagramm als Bild herunter oder kopiere einen Permalink für deine Übersicht.")}</p></article>
          </div>
        </section>

        <section className="faq-section" id="faq">
          <div className="section-intro"><span className="eyebrow">{t("HÄUFIGE FRAGEN")}</span><h2>{t("Gut zu wissen")}</h2></div>
          <div className="faq-list">
            <details><summary>{t("Was ist ein Sankey-Diagramm?")}<ChevronDown size={18} /></summary><p>{t("Ein Sankey-Diagramm stellt Mengenflüsse dar. Die Dicke der Balken zeigt, wie hoch der Geldbetrag ist – von der Quelle bis zum Ziel.")}</p></details>
            <details><summary>{t("Wie kann ich Ausgaben in zwei Ebenen darstellen?")}<ChevronDown size={18} /></summary><p>{t("Füge einer Ausgabe eine Unterposition hinzu. Der Betrag der übergeordneten Kategorie wird dann automatisch aus ihren Unterpositionen berechnet.")}</p></details>
            <details><summary>{t("Kann ich mein Diagramm herunterladen?")}<ChevronDown size={18} /></summary><p>{t("Ja. Öffne das Hamburger-Menü oben rechts im Diagramm und wähle PNG, JPEG oder SVG.")}</p></details>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div><span className="footer-brand">patte</span><span>{t("Lokaler Sankey-Rechner · Keine Finanzberatung")}</span></div>
        <span className="footer-note">{t("Deine Daten bleiben lokal in deinem Browser")}</span>
      </footer>

      {managerOpen && (
        <div className="modal-backdrop" onMouseDown={() => setManagerOpen(false)}>
          <div
            className="manager-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="manager-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="manager-header">
              <div><span className="share-modal-icon"><FolderOpen size={20} /></span><h2 id="manager-title">{t("Entwürfe & Backup")}</h2></div>
              <IconButton label={t("Entwürfe-Dialog schließen")} onClick={() => setManagerOpen(false)}><X size={18} /></IconButton>
            </div>
            <p className="manager-description">{t("Speichere deinen aktuellen Stand unter einem Namen und lade ihn später wieder. JSON-Dateien eignen sich für Backups und den Austausch zwischen Geräten.")}</p>

            <section className="manager-section">
              <h3>{t("Aktuellen Stand speichern")}</h3>
              <div className="save-draft-row">
                <input
                  value={draftName}
                  maxLength={80}
                  placeholder={t("z. B. Monatsbudget Januar")}
                  aria-label={t("Name des neuen Entwurfs")}
                  onChange={(event) => setDraftName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") saveCurrentDraft();
                  }}
                />
                <button type="button" className="primary-button" onClick={saveCurrentDraft}><Save size={16} /> {t("Speichern")}</button>
              </div>
            </section>

            <section className="manager-section">
              <div className="manager-section-heading"><h3>{t("Gespeicherte Entwürfe")}</h3><span>{savedDrafts.length}</span></div>
              {savedDrafts.length === 0 ? (
                <p className="manager-empty">{t("Noch keine Entwürfe gespeichert.")}</p>
              ) : (
                <div className="draft-list">
                  {savedDrafts.map((draft) => (
                    <div className="draft-item" key={draft.id}>
                      <div className="draft-item-info">
                        <strong>{draft.name}</strong>
                        <span>{formatDraftDate(draft.updatedAt)} · {draft.data.income.length} {t("Einnahmen")} · {draft.data.costs.length} {t("Ausgaben")}</span>
                      </div>
                      <div className="draft-item-actions">
                        <button type="button" className="draft-load-button" onClick={() => loadDraft(draft)}>{t("Laden")}</button>
                        <IconButton label={t("{name} löschen", { name: draft.name })} onClick={() => deleteDraft(draft.id)}><Trash2 size={16} /></IconButton>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="manager-section">
              <h3>{t("JSON-Backup")}</h3>
              <p className="manager-section-description">{t("Exportiere den aktuellen Stand oder alle gespeicherten Entwürfe als JSON-Datei.")}</p>
              <div className="backup-actions">
                <button type="button" className="secondary-button" onClick={() => exportJson(createCurrentExport(currentData()), `patte-entwurf-${new Date().toISOString().slice(0, 10)}.json`)}><Download size={16} /> {t("Aktuellen Stand exportieren")}</button>
                <button type="button" className="secondary-button" disabled={savedDrafts.length === 0} onClick={() => exportJson(createDraftsExport(savedDrafts), `patte-entwuerfe-${new Date().toISOString().slice(0, 10)}.json`)}><FileText size={16} /> {t("Alle Entwürfe exportieren")}</button>
                <button type="button" className="secondary-button" onClick={() => fileInputRef.current?.click()}><Upload size={16} /> {t("JSON importieren")}</button>
                <input ref={fileInputRef} className="visually-hidden-file" type="file" accept=".json,application/json" aria-label={t("JSON-Datei importieren")} onChange={importJson} />
              </div>
            </section>
          </div>
        </div>
      )}

      {shareUrl && (
        <div className="modal-backdrop" onMouseDown={() => setShareUrl(null)}>
          <div
            className="share-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="share-modal-header">
              <div><span className="share-modal-icon"><Link2 size={20} /></span><h3 id="share-title">{t("Permalink teilen")}</h3></div>
              <IconButton label={t("Permalink-Dialog schließen")} onClick={() => setShareUrl(null)}><X size={18} /></IconButton>
            </div>
            <p>{t("Der Browser erlaubt den automatischen Kopiervorgang nicht. Du kannst den Link unten markieren und kopieren.")}</p>
            <div className="share-link-field">
              <Link2 size={16} />
              <input readOnly value={shareUrl} aria-label="Permalink" onFocus={(event) => event.target.select()} />
            </div>
            <button type="button" className="primary-button" onClick={() => setShareUrl(null)}>{t("Verstanden")}</button>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status"><span><Check size={16} /></span>{toast}<button type="button" aria-label={t("Hinweis schließen")} onClick={() => setToast(null)}><X size={16} /></button></div>
      )}
    </div>
  );
}

export default App;
