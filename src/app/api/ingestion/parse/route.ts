import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseFile } from "@/lib/parsers";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: "Nessun file fornito" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mimetype = file.type || "application/octet-stream";
    const filename = file.name;

    const results = await parseFile(buffer, mimetype, filename);

    return NextResponse.json({
      success: true,
      results,
      filename,
    });
  } catch (err) {
    console.error("Parse error:", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Errore durante il parsing",
      },
      { status: 500 }
    );
  }
}
