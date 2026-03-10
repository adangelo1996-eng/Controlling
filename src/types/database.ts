export type OrgRole = "admin" | "editor" | "viewer" | "member";

export type ColumnType =
  | "number"
  | "date"
  | "string"
  | "currency"
  | "percentage"
  | "boolean";

export type SemanticRole =
  | "revenue"
  | "cost"
  | "profit"
  | "balance"
  | "period"
  | "date"
  | "month"
  | "year"
  | "category"
  | "account"
  | "dimension"
  | "currency"
  | "percentage"
  | string;

export interface Organization {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface OrgMember {
  id: string;
  org_id: string;
  user_id: string;
  role: OrgRole;
  created_at: string;
}

export interface RawDataset {
  id: string;
  org_id: string;
  name: string;
  source_file_path: string | null;
  raw_schema: Record<string, unknown>;
  source_type: string | null;
  created_at: string;
}

export interface RawDataRow {
  id: string;
  raw_dataset_id: string;
  row_index: number;
  row_data: Record<string, unknown>;
  created_at: string;
}

export interface Dataset {
  id: string;
  org_id: string;
  raw_dataset_id: string | null;
  name: string;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
}

export interface DatasetColumn {
  id: string;
  dataset_id: string;
  name: string;
  original_name: string | null;
  type: ColumnType;
  semantic_role: SemanticRole | null;
  format: string | null;
  column_order: number;
  created_at: string;
}

export interface DataRow {
  id: string;
  dataset_id: string;
  org_id: string;
  row_data: Record<string, unknown>;
  period: string | null;
  raw_row_id: string | null;
  created_at: string;
}

export interface DashboardConfig {
  pages: Array<{
    id: string;
    title: string;
    widgets: Array<Record<string, unknown>>;
    layout?: Record<string, unknown>;
  }>;
}
