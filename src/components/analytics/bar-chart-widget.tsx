"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface BarChartWidgetProps {
  title: string;
  datasetId: string;
  xColumn: string;
  yColumns: string[];
}

export function BarChartWidget({
  title,
  datasetId,
  xColumn,
  yColumns,
}: BarChartWidgetProps) {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ datasetId, limit: 500 }),
    })
      .then((r) => r.json())
      .then((d) => {
        const rows = d.data ?? [];
        const grouped: Record<string, Record<string, unknown>> = {};
        for (const row of rows) {
          const key = String(row[xColumn] ?? "");
          if (!grouped[key]) {
            grouped[key] = { [xColumn]: key };
            for (const col of yColumns) {
              grouped[key][col] = 0;
            }
          }
          for (const col of yColumns) {
            const v = row[col];
            const n = typeof v === "number" ? v : parseFloat(String(v));
            grouped[key][col] = (grouped[key][col] as number) + (isNaN(n) ? 0 : n);
          }
        }
        setData(
          Object.values(grouped)
            .sort((a, b) => (b[yColumns[0]] as number) - (a[yColumns[0]] as number))
            .slice(0, 15)
        );
      })
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [datasetId, xColumn, yColumns]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[200px] w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <p className="text-sm font-medium">{title}</p>
      </CardHeader>
      <CardContent>
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 80 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis type="number" className="text-xs" />
              <YAxis type="category" dataKey={xColumn} width={80} className="text-xs" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                }}
              />
              {yColumns.map((col) => (
                <Bar key={col} dataKey={col} fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
