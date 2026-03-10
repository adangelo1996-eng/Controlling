import type { InferredType } from "./types";

function isNumeric(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  const str = String(value).replace(/\s/g, "");
  if (str.match(/^-?\d{1,3}(\.\d{3})*(,\d+)?$/) || str.match(/^-?\d{1,3}(,\d{3})*(\.\d+)?$/)) return true;
  return !isNaN(Number(str.replace(/[.,]/g, (m) => (m === "," ? "." : ""))));
}

function isDate(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  const str = String(value);
  const d = new Date(str);
  return !isNaN(d.getTime()) && str.length <= 20;
}

function isPercentage(value: unknown): boolean {
  const str = String(value);
  return /^-?\d+([.,]\d+)?\s*%?$/.test(str.trim()) || /^-?\d+([.,]\d+)?%$/.test(str.trim());
}

export function inferColumnType(values: unknown[]): InferredType {
  const nonEmpty = values.filter((v) => v !== null && v !== undefined && v !== "");
  if (nonEmpty.length === 0) return "string";

  let numCount = 0;
  let dateCount = 0;
  let pctCount = 0;
  let boolCount = 0;

  for (const v of nonEmpty.slice(0, 100)) {
    const s = String(v).toLowerCase();
    if (["true", "false", "sì", "no", "yes", "no", "1", "0"].includes(s) && nonEmpty.length < 10) boolCount++;
    if (isPercentage(v)) pctCount++;
    else if (isDate(v)) dateCount++;
    else if (isNumeric(v)) numCount++;
  }

  const n = nonEmpty.length;
  if (boolCount / n > 0.8) return "boolean";
  if (pctCount / n > 0.7) return "percentage";
  if (dateCount / n > 0.7) return "date";
  if (numCount / n > 0.7) return isPercentage(nonEmpty[0]) ? "percentage" : "currency";
  return "string";
}
