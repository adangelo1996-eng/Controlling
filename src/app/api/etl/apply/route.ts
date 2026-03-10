import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { applyStep } from "@/lib/etl/transformations";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { rawDatasetId, steps } = body;

    if (!rawDatasetId || !Array.isArray(steps)) {
      return NextResponse.json(
        { error: "rawDatasetId e steps (array) richiesti" },
        { status: 400 }
      );
    }

    const { data: rawDs, error: dsError } = await supabase
      .from("raw_datasets")
      .select("raw_schema, org_id")
      .eq("id", rawDatasetId)
      .single();

    if (dsError || !rawDs) {
      return NextResponse.json(
        { error: "Dataset non trovato" },
        { status: 404 }
      );
    }

    const orgRes = await supabase
      .from("org_members")
      .select("org_id")
      .eq("user_id", user.id)
      .eq("org_id", rawDs.org_id)
      .single();

    if (orgRes.error) {
      return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
    }

    const { data: rawRows } = await supabase
      .from("raw_data_rows")
      .select("id, row_data, row_index")
      .eq("raw_dataset_id", rawDatasetId)
      .order("row_index");

    const rows = (rawRows ?? []).map((r) => r.row_data as Record<string, unknown>);
    let result = rows;

    for (const step of steps) {
      if (step.type && step.config) {
        result = applyStep(result, { type: step.type, config: step.config });
      }
    }

    const schema = rawDs.raw_schema as { columns?: Array<{ name: string; inferredType: string }> };
    const columns = schema?.columns ?? [];
    const columnNames = result.length > 0
      ? Object.keys(result[0])
      : columns.map((c) => c.name);

    return NextResponse.json({
      rows: result,
      columns: columnNames.map((name, i) => {
        const col = columns.find((c) => c.name === name);
        return {
          name,
          index: i,
          inferredType: col?.inferredType ?? "string",
        };
      }),
      rowCount: result.length,
    });
  } catch (err) {
    console.error("ETL apply error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore" },
      { status: 500 }
    );
  }
}
