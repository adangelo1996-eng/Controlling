"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { generateDashboard, type WidgetConfig } from "@/lib/dashboard/generator";
import { KPICard } from "@/components/analytics/kpi-card";
import { LineChartWidget } from "@/components/analytics/line-chart-widget";
import { BarChartWidget } from "@/components/analytics/bar-chart-widget";
import { TableWidget } from "@/components/analytics/table-widget";
import { BarChart3, Upload } from "lucide-react";

function renderWidget(w: WidgetConfig) {
  switch (w.type) {
    case "kpi":
      return (
        w.column && (
          <KPICard
            key={w.id}
            title={w.title}
            datasetId={w.dataSource}
            column={w.column}
            aggregation={w.aggregation}
          />
        )
      );
    case "line_chart":
      return (
        w.xColumn &&
        w.yColumns &&
        w.yColumns.length > 0 && (
          <LineChartWidget
            key={w.id}
            title={w.title}
            datasetId={w.dataSource}
            xColumn={w.xColumn}
            yColumns={w.yColumns}
          />
        )
      );
    case "bar_chart":
      return (
        w.xColumn &&
        w.yColumns &&
        w.yColumns.length > 0 && (
          <BarChartWidget
            key={w.id}
            title={w.title}
            datasetId={w.dataSource}
            xColumn={w.xColumn}
            yColumns={w.yColumns}
          />
        )
      );
    case "table":
      return <TableWidget key={w.id} title={w.title} datasetId={w.dataSource} />;
    default:
      return null;
  }
}

export default function AnalyticsPage() {
  const [config, setConfig] = useState<ReturnType<typeof generateDashboard> | null>(null);

  useEffect(() => {
    fetch("/api/datasets/derived")
      .then((r) => r.json())
      .then((d) => {
        const datasets = (d.datasets ?? []).map((ds: { id: string; name: string; dataset_columns: Array<{ name: string; type: string; semantic_role?: string | null }> }) => ({
          id: ds.id,
          name: ds.name,
          columns: (ds.dataset_columns ?? []).map((c: { name: string; type: string; semantic_role?: string | null }) => ({
            name: c.name,
            type: c.type,
            semantic_role: c.semantic_role,
          })),
        }));
        setConfig(generateDashboard(datasets));
      })
      .catch(() => setConfig(generateDashboard([])));
  }, []);

  const hasData = config && config.pages.some((p) => p.widgets.length > 0);

  return (
    <div className="flex flex-1 flex-col p-4 md:p-6">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold">Analisi</h1>
      </header>
      <main className="flex-1 p-4">
        {!hasData ? (
          <Card>
            <CardHeader>
              <CardTitle>Dashboard procedurale</CardTitle>
              <CardDescription>
                La dashboard si genera automaticamente dai dati disponibili. KPI,
                grafici e tabelle sono creati in base allo schema e ai ruoli
                semantici.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-muted-foreground/25 p-8">
                <BarChart3 className="h-12 w-12 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Nessun derived dataset. Completa l&apos;ETL per generare la
                  dashboard.
                </p>
                <Link href="/ingestion">
                  <Button>
                    <Upload className="mr-2 h-4 w-4" />
                    Carica dati
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {config?.pages.map((page) => (
              <section key={page.id}>
                <h2 className="mb-4 text-xl font-semibold">{page.title}</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {page.widgets
                    .filter((w) => w.type === "kpi")
                    .map((w) => renderWidget(w))}
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {page.widgets
                    .filter((w) => w.type === "line_chart" || w.type === "bar_chart")
                    .map((w) => renderWidget(w))}
                </div>
                <div className="mt-4">
                  {page.widgets
                    .filter((w) => w.type === "table")
                    .map((w) => renderWidget(w))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
