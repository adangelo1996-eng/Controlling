import { parseCSV } from "./csv-parser";
import { parseExcel } from "./excel-parser";
import { parsePDF } from "./pdf-parser";
import type { ParsedResult } from "./types";

export type { ParsedResult, ParsedColumn } from "./types";

export async function parseFile(
  buffer: Buffer,
  mimetype: string,
  filename?: string
): Promise<ParsedResult[]> {
  const mt = mimetype.toLowerCase();
  const ext = filename?.toLowerCase().split(".").pop();

  if (
    mt.includes("spreadsheet") ||
    mt.includes("excel") ||
    ext === "xlsx" ||
    ext === "xls"
  ) {
    return parseExcel(buffer, filename);
  }

  if (mt.includes("csv") || mt.includes("text") || ext === "csv") {
    return parseCSV(buffer, filename);
  }

  if (mt.includes("pdf") || ext === "pdf") {
    return parsePDF(buffer, filename);
  }

  throw new Error(`Formato non supportato: ${mimetype}. Usa Excel, CSV o PDF.`);
}
