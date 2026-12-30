import type { AppData, CostCategory, IncomeItem } from "../types";

export const COLOR_PALETTE = ["#14c57e", "#3592c6", "#ff6b4a", "#ffd749"];
export const PRESET_COLORS = [
  "#14c57e",
  "#3592c6",
  "#ff6b4a",
  "#ffd749",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
  "#f97316",
  "#ef4444",
  "#64748b",
  "#94a3b8",
];
export const COLOR_SECONDARY = [
  ["#14c57e", "#97e8ca", "#caf3e3"],
  ["#3592c6", "#3ba4df", "#42b6f8"],
  ["#ff6b4a", "#fc9381", "#f9beb7"],
  ["#ffd749", "#fce088", "#fcecc0"],
];

export function getColorAssignments(income: IncomeItem[], costs: CostCategory[]) {
  let colorIndex = 0;
  const nextColor = () => {
    colorIndex = colorIndex >= COLOR_PALETTE.length - 1 ? 0 : colorIndex + 1;
    return COLOR_PALETTE[colorIndex];
  };

  const incomeColors = income.map((item) => {
    if (item.value <= 0) return item.color;
    const defaultColor = nextColor();
    return item.color || defaultColor;
  });
  const costColors = costs.map((category) => {
    if (category.value <= 0 && category.children.length === 0) return category.color;
    const defaultColor = nextColor();
    return category.color || defaultColor;
  });

  return { income: incomeColors, costs: costColors };
}

let idCounter = 0;

export function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "0,00";
  return new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCurrency(value: number, decimals = 2): string {
  return `${formatNumber(value, decimals)} €`;
}

export function formatPercent(value: number, decimals = 2): string {
  return `${formatNumber(value, decimals)} %`;
}

/** Accepts both German (1.900,00) and plain decimal (1900.00) input. */
export function parseAmount(input: string): number | null {
  let value = input.trim().replace(/€|\s/g, "");
  if (!value) return 0;

  if (value.includes(",")) {
    value = value.replace(/\./g, "").replace(",", ".");
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(value)) {
    value = value.replace(/\./g, "");
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0);
}

export function reorderItems<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }
  const reordered = [...items];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);
  return reordered;
}

export function moveByOffset<T>(items: T[], fromIndex: number, offset: -1 | 1): T[] {
  return reorderItems(items, fromIndex, fromIndex + offset);
}

export function totalIncome(income: IncomeItem[]): number {
  return sum(income.map((item) => item.value));
}

export function totalCosts(costs: CostCategory[]): number {
  return sum(costs.map((item) => item.value));
}

export function percentage(value: number, total: number): number {
  return total > 0 ? (value / total) * 100 : 0;
}

export function chartHeightFor(
  costs: CostCategory[],
  customHeight: boolean,
  requestedHeight: number,
): number {
  const childCount = sum(costs.map((category) => category.children.length));
  const rows = Math.max(costs.length, childCount);
  const automaticHeight = rows > 6 ? 400 + (rows - 6) * 28 : 400;
  return customHeight
    ? Math.min(4160, Math.max(260, requestedHeight) + 160)
    : automaticHeight;
}

export function defaultData(): AppData {
  return {
    income: [
      { id: "income-salary", name: "Gehalt", value: 1900 },
      { id: "income-other", name: "Weitere Einkünfte", value: 400 },
    ],
    costs: [
      {
        id: "cost-housing",
        name: "Wohnen",
        value: 950,
        children: [
          { id: "cost-rent", name: "Miete", value: 850 },
          { id: "cost-electricity", name: "Strom", value: 100 },
        ],
      },
      {
        id: "cost-daily",
        name: "Täglicher Bedarf",
        value: 650,
        children: [
          { id: "cost-food", name: "Lebensmittel", value: 400 },
          { id: "cost-car", name: "Auto", value: 250 },
        ],
      },
      { id: "cost-saving", name: "Sparen", value: 700, children: [] },
    ],
    mode: "euro",
    customHeight: false,
    chartHeight: 250,
  };
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#039;",
      '"': "&quot;",
    };
    return entities[character];
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
