"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface LineChartWidgetProps {
  title: string;
  datasetId: string;
  xColumn: string;
  yColumns: string[];
}

export function LineChartWidget({
  title,
  datasetId,
  xColumn,
  yColumns,
}: LineChartWidgetProps) {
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
        setData(Object.values(grouped).sort((a, b) => String(a[xColumn]).localeCompare(String(b[xColumn]))));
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

  const colors = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))"];

  return (
    <Card>
      <CardHeader>
        <p className="text-sm font-medium">{title}</p>
      </CardHeader>
      <CardContent>
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey={xColumn} className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                }}
              />
              <Legend />
              {yColumns.map((col, i) => (
                <Line
                  key={col}
                  type="monotone"
                  dataKey={col}
                  stroke={colors[i % colors.length]}
                  strokeWidth={2}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
