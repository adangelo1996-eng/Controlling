import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { suggestTransformation } from "@/lib/ai/client";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { message, rawDatasetId } = body;

    if (!message || !rawDatasetId) {
      return NextResponse.json(
        { error: "message e rawDatasetId richiesti" },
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

    const { data: rows } = await supabase
      .from("raw_data_rows")
      .select("row_data")
      .eq("raw_dataset_id", rawDatasetId)
      .limit(5);

    const schema = rawDs.raw_schema as { columns?: Array<{ name: string; inferredType: string }> };
    const schemaSummary = JSON.stringify(schema?.columns ?? []);
    const sampleRows = JSON.stringify(
      (rows ?? []).map((r) => r.row_data)
    );

    const suggestion = await suggestTransformation(
      message,
      schemaSummary,
      sampleRows
    );

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(suggestion);
    } catch {
      parsed = { type: "unknown", config: {}, description: suggestion };
    }

    return NextResponse.json({ suggestion: parsed });
  } catch (err) {
    console.error("ETL suggest error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Configura OPENAI_API_KEY o ANTHROPIC_API_KEY in .env.local",
      },
      { status: 500 }
    );
  }
}
