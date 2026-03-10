"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface TableWidgetProps {
  title: string;
  datasetId: string;
}

export function TableWidget({ title, datasetId }: TableWidgetProps) {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ datasetId, limit: 100 }),
    })
      .then((r) => r.json())
      .then((d) => {
        const rows = d.data ?? [];
        setData(rows);
        if (rows.length > 0) {
          setColumns(Object.keys(rows[0] as Record<string, unknown>));
        }
      })
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [datasetId]);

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
        <div className="overflow-auto max-h-[300px] rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted/80">
              <tr>
                {columns.map((col) => (
                  <th key={col} className="px-4 py-2 text-left font-medium">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 50).map((row, i) => (
                <tr key={i} className="border-t border-border/50">
                  {columns.map((col) => (
                    <td key={col} className="px-4 py-2">
                      {row[col] != null ? String(row[col]) : "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {data.length > 50 && (
            <div className="border-t border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
              Mostrate 50 di {data.length} righe
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
