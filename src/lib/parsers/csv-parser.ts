import Papa from "papaparse";
import type { ParsedResult } from "./types";
import { inferColumnType } from "./infer-types";

export async function parseCSV(
  buffer: Buffer,
  filename?: string
): Promise<ParsedResult[]> {
  const content = buffer.toString("utf-8");
  const result = Papa.parse<unknown[]>(content, {
    header: false,
    skipEmptyLines: true,
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    throw new Error("CSV parse error: " + result.errors[0]?.message);
  }

  const rows = result.data as unknown[][];
  if (rows.length === 0) return [];

  const headerRow = rows[0];
  const dataRows = rows.slice(1);
  const columns = headerRow.map((h, i) => {
    const colValues = dataRows.map((r) => r[i]).filter((v) => v != null);
    return {
      name: String(h ?? `Colonna ${i + 1}`),
      index: i,
      inferredType: inferColumnType(colValues),
      sampleValues: colValues.slice(0, 5),
    };
  });

  const outRows: Record<string, unknown>[] = dataRows.map((row) => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      obj[col.name] = row[i] ?? null;
    });
    return obj;
  });

  return [
    {
      columns,
      rows: outRows,
      rawRows: dataRows,
      sourceType: "csv",
    },
  ];
}
