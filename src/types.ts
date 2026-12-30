export type ChartMode = "euro" | "percent";

export interface IncomeItem {
  id: string;
  name: string;
  value: number;
  color?: string;
}

export interface ExpenseItem {
  id: string;
  name: string;
  value: number;
}

export interface CostCategory {
  id: string;
  name: string;
  value: number;
  children: ExpenseItem[];
  color?: string;
}

export interface AppData {
  income: IncomeItem[];
  costs: CostCategory[];
  mode: ChartMode;
  customHeight: boolean;
  chartHeight: number;
}

export interface SavedDraft {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  data: AppData;
}

export interface SankeyChartHandle {
  downloadPNG: () => void;
  downloadSVG: () => void;
}
