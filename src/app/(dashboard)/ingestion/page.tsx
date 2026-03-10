"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UploadZone, type UploadState } from "@/components/ingestion/upload-zone";
import { PreviewTable } from "@/components/ingestion/preview-table";
import type { ParsedResult } from "@/lib/parsers";
import { toast } from "sonner";

export default function IngestionPage() {
  const router = useRouter();
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [parseResults, setParseResults] = useState<ParsedResult[] | null>(null);
  const [selectedSheet, setSelectedSheet] = useState(0);
  const [datasetName, setDatasetName] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleFileSelect(file: File) {
    setUploadState("uploading");
    setProgress(0);
    setParseResults(null);
    const interval = setInterval(() => setProgress((p) => Math.min(p + 8, 85)), 80);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/ingestion/parse", {
        method: "POST",
        body: formData,
      });

      clearInterval(interval);
      setProgress(100);

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || res.statusText);
      }

      const data = await res.json();
      setParseResults(data.results);
      setSelectedSheet(0);
      setDatasetName(file.name.replace(/\.[^/.]+$/, "") || "Dataset");
      setUploadState("idle");
      toast.success("File elaborato correttamente");
    } catch (err) {
      setUploadState("error");
      toast.error(err instanceof Error ? err.message : "Errore elaborazione");
      setTimeout(() => setUploadState("idle"), 2000);
    }
  }

  async function handleSave() {
    const result = parseResults?.[selectedSheet];
    if (!result) return;

    setSaving(true);
    try {
      const res = await fetch("/api/ingestion/save-raw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: datasetName || "Dataset",
          sourceType: result.sourceType,
          rawSchema: {
            columns: result.columns.map((c) => ({
              name: c.name,
              index: c.index,
              inferredType: c.inferredType,
            })),
          },
          rows: result.rows,
          rawRows: result.rawRows,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || res.statusText);
      }

      const data = await res.json();
      toast.success(`Salvato: ${data.rowCount} righe nel layer raw`);
      setParseResults(null);
      setDatasetName("");
      router.push("/datasets");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore salvataggio");
    } finally {
      setSaving(false);
    }
  }

  const result = parseResults?.[selectedSheet];

  return (
    <div className="flex flex-1 flex-col p-4 md:p-6">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold">Carica dati</h1>
      </header>
      <main className="flex-1 space-y-6 p-4">
        <Card>
          <CardHeader>
            <CardTitle>Caricamento file</CardTitle>
            <CardDescription>
              Trascina un file Excel, CSV o PDF. Il parser generico estrarrà
              automaticamente righe e colonne. I dati vengono salvati nel layer
              raw immutabile.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <UploadZone
              onFileSelect={handleFileSelect}
              state={uploadState}
              progress={progress}
              disabled={saving}
            />

            {parseResults && parseResults.length > 0 && (
              <div className="space-y-4">
                {parseResults.length > 1 && (
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium">Foglio:</label>
                    <select
                      className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                      value={selectedSheet}
                      onChange={(e) =>
                        setSelectedSheet(Number(e.target.value))
                      }
                    >
                      {parseResults.map((r, i) => (
                        <option key={i} value={i}>
                          {r.sheetName ?? `Foglio ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Nome dataset
                  </label>
                  <Input
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    placeholder="Nome del dataset"
                    className="max-w-xs"
                  />
                </div>

                <PreviewTable result={result!} />

                <div className="flex gap-2">
                  <Button onClick={handleSave} disabled={saving}>
                    {saving ? "Salvataggio..." : "Salva nel layer raw"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setParseResults(null);
                      setDatasetName("");
                    }}
                  >
                    Annulla
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
