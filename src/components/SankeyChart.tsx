import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import Highcharts from "highcharts/esm/highcharts.js";
import "highcharts/esm/modules/sankey.js";
import "highcharts/esm/modules/exporting.js";
import type { CostCategory, IncomeItem, SankeyChartHandle, ChartMode } from "../types";
import { useI18n } from "../i18n";
import type { Translate } from "../i18n";
import {
  COLOR_PALETTE,
  COLOR_SECONDARY,
  downloadBlob,
  escapeHtml,
  formatCurrency,
  formatPercent,
  getColorAssignments,
} from "../utils/finance";

const BUDGET_ID = "budget-node";

type ExportableChart = Highcharts.Chart & {
  exportChart: (options?: { type?: string }) => void;
  getSVG: () => string;
};

interface GraphLink {
  color: string;
  from: string;
  to: string;
  weight: number;
}

interface GraphNode {
  id: string;
  name: string;
  color: string;
}

interface Graph {
  nodes: GraphNode[];
  links: GraphLink[];
}

interface SankeyChartProps {
  income: IncomeItem[];
  costs: CostCategory[];
  mode: ChartMode;
  height: number;
}

function buildGraph(
  income: IncomeItem[],
  costs: CostCategory[],
  mode: ChartMode,
  t: Translate,
): Graph {
  const nodes: GraphNode[] = [{ id: BUDGET_ID, name: t("Budget"), color: "#44536f" }];
  const links: GraphLink[] = [];
  const incomeTotal = income.reduce((total, item) => total + item.value, 0);
  const costTotal = costs.reduce((total, item) => total + item.value, 0);
  const denominator = mode === "percent" ? incomeTotal || costTotal || 1 : 1;
  const valueFor = (value: number) => (mode === "percent" ? (value / denominator) * 100 : value);

  const colorAssignments = getColorAssignments(income, costs);
  let secondaryIndex = 0;
  const nextSecondary = () => {
    secondaryIndex = secondaryIndex >= 2 ? 0 : secondaryIndex + 1;
    return secondaryIndex;
  };

  income.forEach((item, index) => {
    if (item.value <= 0) return;
    const id = `income-${index}`;
    const color = item.color || colorAssignments.income[index] || COLOR_PALETTE[0];
    nodes.push({ id, name: item.name || `Einkommen ${index + 1}`, color });
    links.push({ color, from: id, to: BUDGET_ID, weight: valueFor(item.value) });
  });

  costs.forEach((category, categoryIndex) => {
    if (category.value <= 0 && category.children.length === 0) return;
    const categoryId = `cost-${categoryIndex}`;
    const categoryColor = category.color || colorAssignments.costs[categoryIndex] || COLOR_PALETTE[0];
    const categoryValue = category.children.length
      ? category.children.reduce((total, child) => total + child.value, 0)
      : category.value;
    if (categoryValue <= 0) return;
    nodes.push({
      id: categoryId,
      name: category.name || `Ausgabe ${categoryIndex + 1}`,
      color: categoryColor,
    });
    links.push({
      color: categoryColor,
      from: BUDGET_ID,
      to: categoryId,
      weight: valueFor(categoryValue),
    });

    category.children.forEach((child, childIndex) => {
      if (child.value <= 0) return;
      const childId = `cost-${categoryIndex}-child-${childIndex}`;
      const childColor =
        category.color ||
        COLOR_SECONDARY[Math.max(0, COLOR_PALETTE.indexOf(categoryColor))][nextSecondary()];
      nodes.push({
        id: childId,
        name: child.name || `Position ${childIndex + 1}`,
        color: childColor,
      });
      links.push({
        color: childColor,
        from: categoryId,
        to: childId,
        weight: valueFor(child.value),
      });
    });
  });

  return { nodes, links };
}

function displayValue(value: number, mode: ChartMode): string {
  return mode === "percent" ? formatPercent(value) : formatCurrency(value);
}

function budgetLabel(
  point: any,
  incomeTotal: number,
  costTotal: number,
  mode: ChartMode,
  t: Translate,
): string {
  const denominator = mode === "percent" ? incomeTotal || costTotal || 1 : 1;
  const budget = mode === "percent" ? (incomeTotal / denominator) * 100 : incomeTotal;
  const expenses = mode === "percent" ? (costTotal / denominator) * 100 : costTotal;
  const remaining = budget - expenses;
  const remainingLabel = t(remaining >= 0 ? "Übrig" : "Fehlbetrag");
  return `<span style="padding-left: 25px">${escapeHtml(point.name)}: <b>${displayValue(budget, mode)}</b><br/>${t("Ausgaben")}: <b>${displayValue(expenses, mode)}</b><br/>${remainingLabel}: <b>${displayValue(Math.abs(remaining), mode)}</b></span>`;
}

function nodeValue(point: any): number {
  if (point.id === BUDGET_ID) {
    const incoming = (point.linksTo || []).reduce(
      (total: number, link: any) => total + (link.weight || 0),
      0,
    );
    const outgoing = (point.linksFrom || []).reduce(
      (total: number, link: any) => total + (link.weight || 0),
      0,
    );
    return Math.max(incoming, outgoing);
  }
  return point.sum ?? point.y ?? 0;
}

const SankeyChart = forwardRef<SankeyChartHandle, SankeyChartProps>(function SankeyChart(
  { income, costs, mode, height },
  ref,
) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<Highcharts.Chart | null>(null);

  useImperativeHandle(ref, () => ({
    downloadPNG: () => {
      (chartRef.current as ExportableChart | null)?.exportChart({ type: "image/png" });
    },
    downloadSVG: () => {
      const chart = chartRef.current as ExportableChart | null;
      if (!chart) return;
      const svg = chart.getSVG();
      downloadBlob(
        new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
        `patte-diagramm-${new Date().toISOString().slice(0, 10)}.svg`,
      );
    },
  }), []);

  useEffect(() => {
    if (!containerRef.current) return;
    const graph = buildGraph(income, costs, mode, t);
    const incomeTotal = income.reduce((total, item) => total + item.value, 0);
    const costTotal = costs.reduce((total, item) => total + item.value, 0);
    const linkColors = graph.links.map((link) => link.color);
    const seriesData = graph.links.map((link) => [
      link.color,
      link.from,
      link.to,
      link.weight,
    ]);

    const options: Highcharts.Options = {
      chart: {
        type: "sankey",
        height,
        backgroundColor: "#ffffff",
        marginTop: 42,
        marginBottom: 76,
        spacing: [8, 8, 8, 8],
        style: {
          fontFamily: "Inter, Segoe UI, Arial, sans-serif",
        },
      },
      title: { text: undefined },
      credits: { enabled: false },
      lang: {
        contextButtonTitle: t("Diagramm-Menü"),
        downloadPNG: t("PNG-Bild herunterladen"),
        downloadJPEG: t("JPEG-Bild herunterladen"),
        downloadSVG: t("SVG-Vektorgrafik herunterladen"),
      },
      legend: { enabled: false },
      accessibility: {
        enabled: true,
        description: t("Sankey-Diagramm der monatlichen Ein- und Ausgaben"),
      },
      exporting: {
        enabled: true,
        buttons: {
          contextButton: {
            menuItems: ["downloadPNG", "downloadJPEG", "downloadSVG"],
          },
        },
      },
      tooltip: {
        headerFormat: "",
        formatter: function (this: any) {
          const point = this.point;
          if (point?.isNode) {
            if (point.id === BUDGET_ID) {
              return budgetLabel(point, incomeTotal, costTotal, mode, t);
            }
            return `${escapeHtml(point.name)}: <b>${displayValue(nodeValue(point), mode)}</b>`;
          }
          const from = point?.fromNode?.name ?? "";
          const to = point?.toNode?.name ?? "";
          return `${escapeHtml(from)} → ${escapeHtml(to)}: <b>${displayValue(point?.weight || 0, mode)}</b>`;
        },
        style: {
          color: "#15284b",
          fontFamily: "Inter, Segoe UI, Arial, sans-serif",
          fontSize: "14px",
          boxShadow: "0 8px 24px rgba(21, 40, 75, 0.14)",
        },
      },
      series: [
        {
          type: "sankey",
          name: t("Geldflüsse"),
          keys: ["color", "from", "to", "weight"],
          data: seriesData,
          nodes: graph.nodes,
          colors: linkColors,
          borderWidth: 0,
          nodePadding: 20,
          nodeWidth: 24,
          linkOpacity: 0.55,
          inactiveOtherPoints: false,
          dataLabels: {
            enabled: true,
            allowOverlap: true,
            align: "right",
            shape: "callout",
            color: "#15284b",
            x: -25,
            padding: 0,
            style: {
              textOutline: "0",
              fontFamily: "Inter, Segoe UI, Arial, sans-serif",
              fontSize: "11px",
              fontWeight: 400,
            },
            nodeFormatter: function (this: any) {
              const point = this.point;
              if (!point) return "";
              if (point.id === BUDGET_ID) {
                return budgetLabel(point, incomeTotal, costTotal, mode, t);
              }
              return `<span style="padding-left: 25px">${escapeHtml(point.name)}: <b>${displayValue(nodeValue(point), mode)}</b></span>`;
            },
          },
        } as unknown as Highcharts.SeriesOptionsType,
      ],
    };

    const chart = Highcharts.chart(containerRef.current, options);
    chartRef.current = chart;
    return () => {
      chart.destroy();
      chartRef.current = null;
    };
  }, [income, costs, mode, height, t]);

  return <div className="sankey-chart" ref={containerRef} aria-label={t("Sankey-Diagramm")} />;
});

export default SankeyChart;
