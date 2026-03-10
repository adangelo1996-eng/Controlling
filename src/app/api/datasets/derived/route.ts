import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

    const { data: datasets, error } = await supabase
      .from("datasets")
      .select(`
        id,
        name,
        status,
        created_at,
        dataset_columns (
          id,
          name,
          type,
          semantic_role,
          column_order
        )
      `)
      .eq("org_id", orgRes.data.org_id)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ datasets: datasets ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Errore" },
      { status: 500 }
    );
  }
}
