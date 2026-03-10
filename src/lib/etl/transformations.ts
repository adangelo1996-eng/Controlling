export type TransformType =
  | "rename"
  | "filter"
  | "normalize_number"
  | "drop_empty_rows"
  | "map_values";

export interface TransformStep {
  type: TransformType;
  config: Record<string, unknown>;
}

export function applyRename(
  rows: Record<string, unknown>[],
  from: string,
  to: string
): Record<string, unknown>[] {
  return rows.map((row) => {
    const next = { ...row };
    if (from in next) {
      next[to] = next[from];
      delete next[from];
    }
    return next;
  });
}

export function applyFilter(
  rows: Record<string, unknown>[],
  column: string,
  operator: string,
  value?: unknown
): Record<string, unknown>[] {
  return rows.filter((row) => {
    const v = row[column];
    switch (operator) {
      case "eq":
        return v === value;
      case "neq":
        return v !== value;
      case "empty":
        return v == null || v === "";
      case "not_empty":
        return v != null && v !== "";
      case "contains":
        return String(v).toLowerCase().includes(String(value).toLowerCase());
      case "gt":
        return Number(v) > Number(value);
      case "lt":
        return Number(v) < Number(value);
      default:
        return true;
    }
  });
}

export function applyNormalizeNumber(
  rows: Record<string, unknown>[],
  column: string,
  fromLocale: "it" | "en" = "it"
): Record<string, unknown>[] {
  return rows.map((row) => {
    const v = row[column];
    if (v == null || v === "") return row;
    const str = String(v).replace(/\s/g, "");
    let num: number;
    if (fromLocale === "it") {
      num = parseFloat(str.replace(/\./g, "").replace(",", "."));
    } else {
      num = parseFloat(str.replace(/,/g, ""));
    }
    return { ...row, [column]: isNaN(num) ? v : num };
  });
}

export function applyDropEmptyRows(
  rows: Record<string, unknown>[],
  columns: string[]
): Record<string, unknown>[] {
  const cols = columns.length > 0 ? columns : Object.keys(rows[0] ?? {});
  return rows.filter((row) =>
    cols.some((c) => row[c] != null && row[c] !== "")
  );
}

export function applyMapValues(
  rows: Record<string, unknown>[],
  column: string,
  mapping: Record<string, string>
): Record<string, unknown>[] {
  return rows.map((row) => {
    const v = row[column];
    const mapped = mapping[String(v)];
    return { ...row, [column]: mapped !== undefined ? mapped : v };
  });
}

export function applyStep(
  rows: Record<string, unknown>[],
  step: TransformStep
): Record<string, unknown>[] {
  const { type, config } = step;
  switch (type) {
    case "rename":
      return applyRename(
        rows,
        config.from as string,
        config.to as string
      );
    case "filter":
      return applyFilter(
        rows,
        config.column as string,
        config.operator as string,
        config.value
      );
    case "normalize_number":
      return applyNormalizeNumber(
        rows,
        config.column as string,
        (config.from_locale as "it" | "en") ?? "it"
      );
    case "drop_empty_rows":
      return applyDropEmptyRows(
        rows,
        (config.columns as string[]) ?? []
      );
    case "map_values":
      return applyMapValues(
        rows,
        config.column as string,
        (config.mapping as Record<string, string>) ?? {}
      );
    default:
      return rows;
  }
}
