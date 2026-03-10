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
    const { datasetId, aggregation, column, groupBy, periodColumn, limit } = body;

    if (!datasetId) {
      return NextResponse.json(
        { error: "datasetId richiesto" },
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

    const { data: rows, error } = await supabase
      .from("data_rows")
      .select("row_data")
      .eq("dataset_id", datasetId)
      .eq("org_id", orgRes.data.org_id)
      .limit(limit ?? 1000);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const data = (rows ?? []).map((r) => r.row_data as Record<string, unknown>);

    if (aggregation && column) {
      const agg = aggregation as string;
      const col = column as string;
      const gb = groupBy as string | undefined;

      if (gb) {
        const groups: Record<string, number[]> = {};
        for (const row of data) {
          const key = String(row[gb] ?? "null");
          if (!groups[key]) groups[key] = [];
          const v = row[col];
          const n = typeof v === "number" ? v : parseFloat(String(v));
          if (!isNaN(n)) groups[key].push(n);
        }
        const result = Object.entries(groups).map(([key, vals]) => {
          let sum = 0;
          if (agg === "sum") sum = vals.reduce((a, b) => a + b, 0);
          else if (agg === "avg") sum = vals.reduce((a, b) => a + b, 0) / vals.length;
          else if (agg === "count") sum = vals.length;
          return { group: key, value: sum };
        });
        return NextResponse.json({ data: result });
      }

      const nums = data
        .map((r) => r[col])
        .map((v) => (typeof v === "number" ? v : parseFloat(String(v))))
        .filter((n) => !isNaN(n));

      let value = 0;
      if (agg === "sum") value = nums.reduce((a, b) => a + b, 0);
      else if (agg === "avg") value = nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
      else if (agg === "count") value = nums.length;

      return NextResponse.json({ data: [{ value }] });
    }

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore" },
      { status: 500 }
    );
  }
}
