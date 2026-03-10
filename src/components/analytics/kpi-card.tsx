"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface KPICardProps {
  title: string;
  datasetId: string;
  column: string;
  aggregation?: "sum" | "avg" | "count";
}

export function KPICard({
  title,
  datasetId,
  column,
  aggregation = "sum",
}: KPICardProps) {
  const [value, setValue] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        datasetId,
        column,
        aggregation,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        const v = d.data?.[0]?.value;
        setValue(typeof v === "number" ? v : parseFloat(v) || 0);
      })
      .catch(() => setValue(0))
      .finally(() => setLoading(false));
  }, [datasetId, column, aggregation]);

  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-24" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-20" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold tabular-nums">
          {value != null
            ? new Intl.NumberFormat("it-IT", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              }).format(value)
            : "—"}
        </p>
      </CardContent>
    </Card>
  );
}
