export type InferredType = "number" | "date" | "string" | "currency" | "percentage" | "boolean";

export interface ParsedColumn {
  name: string;
  index: number;
  inferredType: InferredType;
  sampleValues: unknown[];
}

export interface ParsedResult {
  columns: ParsedColumn[];
  rows: Record<string, unknown>[];
  rawRows: unknown[][];
  sourceType: "excel" | "csv" | "pdf";
  sheetName?: string;
}
