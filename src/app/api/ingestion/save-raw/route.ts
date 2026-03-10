import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface SaveRawBody {
  name: string;
  sourceType: "excel" | "csv" | "pdf";
  rawSchema: {
    columns: Array<{
      name: string;
      index: number;
      inferredType: string;
    }>;
  };
  rows: Record<string, unknown>[];
  rawRows: unknown[][];
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: SaveRawBody = await request.json();
    const { name, sourceType, rawSchema, rows, rawRows } = body;

    if (!name || !rawSchema?.columns || !rows) {
      return NextResponse.json(
        { error: "Dati mancanti: name, rawSchema, rows" },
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

    const { data: rawDataset, error: dsError } = await supabase
      .from("raw_datasets")
      .insert({
        org_id: orgId,
        name,
        source_type: sourceType,
        raw_schema: {
          columns: rawSchema.columns,
          sourceType,
        },
      })
      .select("id")
      .single();

    if (dsError) {
      console.error("raw_datasets insert:", dsError);
      return NextResponse.json(
        { error: dsError.message },
        { status: 500 }
      );
    }

    const rawDatasetId = rawDataset.id;
    const rowsToInsert = rawRows.map((row, idx) => ({
      raw_dataset_id: rawDatasetId,
      row_index: idx,
      row_data: Array.isArray(row)
        ? rawSchema.columns.reduce(
            (acc, col, i) => {
              acc[col.name] = row[i] ?? null;
              return acc;
            },
            {} as Record<string, unknown>
          )
        : row as Record<string, unknown>,
    }));

    const batchSize = 100;
    for (let i = 0; i < rowsToInsert.length; i += batchSize) {
      const batch = rowsToInsert.slice(i, i + batchSize);
      const { error: rowsError } = await supabase
        .from("raw_data_rows")
        .insert(batch);
      if (rowsError) {
        console.error("raw_data_rows insert:", rowsError);
        return NextResponse.json(
          { error: rowsError.message },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      rawDatasetId,
      rowCount: rowsToInsert.length,
    });
  } catch (err) {
    console.error("Save raw error:", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Errore salvataggio",
      },
      { status: 500 }
    );
  }
}
