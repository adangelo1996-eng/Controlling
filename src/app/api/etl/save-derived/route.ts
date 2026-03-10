import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { rawDatasetId, name, columns, rows, steps } = body;

    if (!rawDatasetId || !name || !columns || !rows) {
      return NextResponse.json(
        { error: "rawDatasetId, name, columns, rows richiesti" },
        { status: 400 }
      );
    }

    const orgRes = await supabase
      .from("org_members")
      .select("org_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (orgRes.error || !orgRes.data?.org_id) {
      return NextResponse.json(
        { error: "Organizzazione non trovata" },
        { status: 403 }
      );
    }

    const orgId = orgRes.data.org_id;

    const { data: rawDs } = await supabase
      .from("raw_datasets")
      .select("id")
      .eq("id", rawDatasetId)
      .eq("org_id", orgId)
      .single();

    if (!rawDs) {
      return NextResponse.json({ error: "Raw dataset non trovato" }, { status: 404 });
    }

    const { data: dataset, error: dsError } = await supabase
      .from("datasets")
      .insert({
        org_id: orgId,
        raw_dataset_id: rawDatasetId,
        name,
        status: "active",
      })
      .select("id")
      .single();

    if (dsError) {
      return NextResponse.json({ error: dsError.message }, { status: 500 });
    }

    const datasetId = dataset.id;

    for (const col of columns) {
      await supabase.from("dataset_columns").insert({
        dataset_id: datasetId,
        name: col.name,
        type: col.inferredType ?? "string",
        semantic_role: col.semantic_role ?? null,
        column_order: col.index ?? 0,
      });
    }

    const { data: rawRows } = await supabase
      .from("raw_data_rows")
      .select("id")
      .eq("raw_dataset_id", rawDatasetId)
      .order("row_index");

    const rawIdMap = (rawRows ?? []).reduce(
      (acc, r, i) => {
        acc[i] = r.id;
        return acc;
      },
      {} as Record<number, string>
    );

    const rowsToInsert = rows.map((row: Record<string, unknown>, idx: number) => ({
      dataset_id: datasetId,
      org_id: orgId,
      row_data: row,
      raw_row_id: rawIdMap[idx] ?? null,
    }));

    const batchSize = 100;
    for (let i = 0; i < rowsToInsert.length; i += batchSize) {
      const batch = rowsToInsert.slice(i, i + batchSize);
      const { error: rowsError } = await supabase
        .from("data_rows")
        .insert(batch);
      if (rowsError) {
        return NextResponse.json({ error: rowsError.message }, { status: 500 });
      }
    }

    if (steps?.length > 0) {
      const { data: trans } = await supabase
        .from("transformations")
        .insert({
          org_id: orgId,
          raw_dataset_id: rawDatasetId,
          dataset_id: datasetId,
          name: `${name} pipeline`,
          status: "applied",
        })
        .select("id")
        .single();

      if (trans) {
        for (let i = 0; i < steps.length; i++) {
          await supabase.from("transformation_steps").insert({
            transformation_id: trans.id,
            step_order: i,
            type: steps[i].type,
            config: steps[i].config ?? {},
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      datasetId,
      rowCount: rowsToInsert.length,
    });
  } catch (err) {
    console.error("Save derived error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore" },
      { status: 500 }
    );
  }
}
