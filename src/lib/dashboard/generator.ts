export type WidgetType = "kpi" | "line_chart" | "bar_chart" | "table";

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  title: string;
  dataSource: string;
  column?: string;
  xColumn?: string;
  yColumns?: string[];
  groupBy?: string;
  aggregation?: "sum" | "avg" | "count";
}

export interface PageConfig {
  id: string;
  title: string;
  widgets: WidgetConfig[];
}

export interface DashboardConfig {
  pages: PageConfig[];
}

interface ColumnInfo {
  name: string;
  type: string;
  semantic_role?: string | null;
}

interface DatasetInfo {
  id: string;
  name: string;
  columns: ColumnInfo[];
}

export function generateDashboard(datasets: DatasetInfo[]): DashboardConfig {
  const pages: PageConfig[] = [];
  let widgetId = 0;

  const genId = () => `w${++widgetId}`;

  for (const ds of datasets) {
    const cols = ds.columns ?? [];
    const numericCols = cols.filter(
      (c) =>
        ["number", "currency", "percentage"].includes(c.type) ||
        ["revenue", "cost", "profit", "balance"].includes(c.semantic_role ?? "")
    );
    const periodCol = cols.find((c) =>
      ["period", "date", "month", "year"].includes(c.semantic_role ?? "")
    ) ?? cols.find((c) => c.type === "date");
    const categoryCol = cols.find((c) =>
      ["category", "account", "dimension"].includes(c.semantic_role ?? "")
    ) ?? cols.find((c) => c.type === "string");

    const pageWidgets: WidgetConfig[] = [];

    for (const col of numericCols.slice(0, 4)) {
      pageWidgets.push({
        id: genId(),
        type: "kpi",
        title: col.name,
        dataSource: ds.id,
        column: col.name,
        aggregation: "sum",
      });
    }

    if (periodCol && numericCols.length > 0) {
      pageWidgets.push({
        id: genId(),
        type: "line_chart",
        title: `Trend - ${numericCols[0]?.name ?? "Valore"}`,
        dataSource: ds.id,
        xColumn: periodCol.name,
        yColumns: numericCols.slice(0, 3).map((c) => c.name),
      });
    }

    if (categoryCol && numericCols.length > 0) {
      pageWidgets.push({
        id: genId(),
        type: "bar_chart",
        title: `${numericCols[0]?.name ?? "Valore"} per ${categoryCol.name}`,
        dataSource: ds.id,
        xColumn: categoryCol.name,
        yColumns: [numericCols[0].name],
        groupBy: categoryCol.name,
        aggregation: "sum",
      });
    }

    pageWidgets.push({
      id: genId(),
      type: "table",
      title: `Dettaglio - ${ds.name}`,
      dataSource: ds.id,
    });

    pages.push({
      id: `page-${ds.id}`,
      title: ds.name,
      widgets: pageWidgets,
    });
  }

  if (pages.length === 0) {
    pages.push({
      id: "empty",
      title: "Overview",
      widgets: [],
    });
  }

  return { pages };
}
