"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface PreviewColumn {
  name: string;
  index?: number;
  inferredType?: string;
  sampleValues?: unknown[];
}

interface PreviewTableProps {
  result: {
    columns: PreviewColumn[];
    rows: Record<string, unknown>[];
  };
  maxRows?: number;
  className?: string;
}

export function PreviewTable({
  result,
  maxRows = 20,
  className,
}: PreviewTableProps) {
  const { columns, rows } = result;
  const displayRows = useMemo(
    () => rows.slice(0, maxRows),
    [rows, maxRows]
  );

  return (
    <div
      className={cn(
        "overflow-auto rounded-lg border border-border",
        className
      )}
    >
      <table className="w-full min-w-[600px] text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            {columns.map((col) => (
              <th
                key={col.index}
                className="px-4 py-3 text-left font-medium"
              >
                {col.name}
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  ({col.inferredType})
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row, i) => (
            <tr
              key={i}
              className="border-b border-border/50 hover:bg-muted/30"
            >
              {columns.map((col) => (
                <td
                  key={col.name}
                  className={cn(
                    "px-4 py-2",
                    (col.inferredType === "number" ||
                      col.inferredType === "currency" ||
                      col.inferredType === "percentage") &&
                      "font-mono text-right tabular-nums"
                  )}
                >
                  {row[col.name] != null ? String(row[col.name]) : "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > maxRows && (
        <div className="border-t border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
          Mostrate {maxRows} di {rows.length} righe
        </div>
      )}
    </div>
  );
}
