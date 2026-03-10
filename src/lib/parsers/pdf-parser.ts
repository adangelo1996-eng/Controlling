import type { ParsedResult } from "./types";

export async function parsePDF(
  buffer: Buffer,
  _filename?: string
): Promise<ParsedResult[]> {
  try {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    const textResult = await parser.getText();
    await parser.destroy();
    const text = textResult.text ?? "";
    if (!text?.trim()) {
      return [{ columns: [], rows: [], rawRows: [], sourceType: "pdf" }];
    }
    const lines = text.split(/\n/).filter((l) => l.trim());
    if (lines.length === 0) return [];

    const rows = lines.map((line) => {
      const parts = line.split(/\s{2,}|\t/);
      return parts.map((p) => p.trim() || null);
    });

    const headerRow = rows[0] ?? [];
    const dataRows = rows.slice(1);
    const columns = headerRow.map((h, i) => ({
      name: String(h || `Colonna ${i + 1}`),
      index: i,
      inferredType: "string" as const,
      sampleValues: dataRows.map((r) => r[i]).filter(Boolean).slice(0, 5),
    }));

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
        sourceType: "pdf",
      },
    ];
  } catch (err) {
    throw new Error(
      "PDF parsing failed. Try exporting the PDF to Excel or CSV for better results. " +
        (err instanceof Error ? err.message : "")
    );
  }
}
