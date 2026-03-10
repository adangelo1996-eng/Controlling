import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: rawDs, error: dsError } = await supabase
      .from("raw_datasets")
      .select("id, name, raw_schema, source_type, org_id")
      .eq("id", id)
      .single();

    if (dsError || !rawDs) {
      return NextResponse.json({ error: "Dataset non trovato" }, { status: 404 });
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
      .select("id, row_data, row_index")
      .eq("raw_dataset_id", id)
      .order("row_index")
      .limit(100);

    const schema = rawDs.raw_schema as { columns?: Array<{ name: string; inferredType: string }> };
    const outRows = (rows ?? []).map((r) => r.row_data as Record<string, unknown>);

    return NextResponse.json({
      dataset: {
        id: rawDs.id,
        name: rawDs.name,
        source_type: rawDs.source_type,
        schema: schema?.columns ?? [],
      },
      rows: outRows,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore" },
      { status: 500 }
    );
  }
}
