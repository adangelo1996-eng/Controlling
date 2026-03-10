import ExcelJS from "exceljs";
import type { ParsedResult } from "./types";
import { inferColumnType } from "./infer-types";

function rowToArray(row: ExcelJS.Row): unknown[] {
  const arr: unknown[] = [];
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    let value: unknown = cell.value;
    if (cell.type === ExcelJS.ValueType.Formula && cell.result !== undefined) {
      value = cell.result;
    }
    if (typeof value === "object" && value !== null && "text" in value) {
      value = (value as { text: string }).text;
    }
    arr[colNumber - 1] = value ?? null;
  });
  return arr;
}

export async function parseExcel(
  buffer: Buffer,
  _filename?: string
): Promise<ParsedResult[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);

  const results: ParsedResult[] = [];

  for (const sheet of workbook.worksheets) {
    if (sheet.rowCount === 0) continue;

    const rows: unknown[][] = [];
    sheet.eachRow((row) => {
      rows.push(rowToArray(row));
    });

    if (rows.length === 0) continue;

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

    results.push({
      columns,
      rows: outRows,
      rawRows: dataRows,
      sourceType: "excel",
      sheetName: sheet.name,
    });
  }

  return results.length > 0 ? results : [];
}
