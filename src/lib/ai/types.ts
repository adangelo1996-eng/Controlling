export type AIProvider = "openai" | "anthropic";

export interface TransformSuggestion {
  type: "rename" | "filter" | "normalize_number" | "merge_columns" | "drop_empty_rows" | "map_values";
  config: Record<string, unknown>;
  description: string;
}
