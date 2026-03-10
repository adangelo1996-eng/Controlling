"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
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
import { PreviewTable } from "@/components/ingestion/preview-table";
import { Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ParsedResult {
  columns: Array<{ name: string; index: number; inferredType: string }>;
  rows: Record<string, unknown>[];
}

const QUICK_PROMPTS = [
  "Rinomina le colonne in italiano",
  "Rimuovi le righe vuote",
  "Converti i numeri dal formato italiano",
];

function ETLContent() {
  const searchParams = useSearchParams();
  const rawId = searchParams.get("rawId");

  const [dataset, setDataset] = useState<{
    id: string;
    name: string;
    schema: Array<{ name: string; inferredType: string }>;
  } | null>(null);
  const [result, setResult] = useState<ParsedResult | null>(null);
  const [steps, setSteps] = useState<Array<{ type: string; config: Record<string, unknown> }>>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadRaw = useCallback(async () => {
    if (!rawId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/etl/raw/${rawId}`);
      if (!res.ok) throw new Error("Dataset non trovato");
      const data = await res.json();
      setDataset({
        id: data.dataset.id,
        name: data.dataset.name,
        schema: data.dataset.schema ?? [],
      });
      const cols = data.dataset.schema ?? [];
      setResult({
        columns: cols.map((c: { name: string; inferredType: string }, i: number) => ({
          name: c.name,
          index: i,
          inferredType: c.inferredType ?? "string",
        })),
        rows: data.rows ?? [],
      });
      setSteps([]);
    } catch {
      toast.error("Impossibile caricare il dataset");
    } finally {
      setLoading(false);
    }
  }, [rawId]);

  useEffect(() => {
    loadRaw();
  }, [loadRaw]);

  async function handleSuggest() {
    if (!message.trim() || !rawId) return;
    setSuggesting(true);
    try {
      const res = await fetch("/api/etl/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message.trim(), rawDatasetId: rawId }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || res.statusText);
      }
      const data = await res.json();
      const s = data.suggestion;
      if (s.type && s.type !== "unknown") {
        const newStep = { type: s.type, config: s.config ?? {} };
        const newSteps = [...steps, newStep];
        setSteps(newSteps);
        setMessage("");
        const applyRes = await fetch("/api/etl/apply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rawDatasetId: rawId, steps: newSteps }),
        });
        if (applyRes.ok) {
          const applyData = await applyRes.json();
          setResult({ columns: applyData.columns, rows: applyData.rows });
        }
      } else {
        toast.error(s.description || "Non ho capito la richiesta");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore");
    } finally {
      setSuggesting(false);
    }
  }


  async function handleSave() {
    if (!rawId || !result) return;
    setSaving(true);
    try {
      const res = await fetch("/api/etl/save-derived", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawDatasetId: rawId,
          name: dataset?.name ?? "Derived",
          columns: result.columns.map((c, i) => ({
            ...c,
            index: i,
            semantic_role: null,
          })),
          rows: result.rows,
          steps,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || res.statusText);
      }
      toast.success("Dataset derivato salvato");
      window.location.href = "/analytics";
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore salvataggio");
    } finally {
      setSaving(false);
    }
  }

  if (!rawId) {
    return (
      <div className="flex flex-1 flex-col p-4 md:p-6">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold">ETL AI</h1>
        </header>
        <main className="flex-1 p-4">
          <Card>
            <CardHeader>
              <CardTitle>Seleziona un dataset</CardTitle>
              <CardDescription>
                Vai alla sezione Dataset e clicca su ETL per un raw dataset, oppure
                carica prima un file.
              </CardDescription>
            </CardHeader>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col p-4 md:p-6">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold">ETL AI - {dataset?.name ?? "..."}</h1>
      </header>
      <main className="flex-1 grid gap-4 p-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Trasformazioni in linguaggio naturale</CardTitle>
            <CardDescription>
              Descrivi le modifiche da applicare. Es: &quot;Rinomina la colonna B in
              Ricavi&quot;, &quot;Rimuovi le righe vuote&quot;
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((p) => (
                <Button
                  key={p}
                  variant="outline"
                  size="sm"
                  onClick={() => setMessage(p)}
                >
                  {p}
                </Button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Scrivi la trasformazione..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSuggest()}
              />
              <Button
                onClick={handleSuggest}
                disabled={suggesting || loading}
              >
                {suggesting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            {steps.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Step applicati:</p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {steps.map((s, i) => (
                    <li key={i}>
                      {i + 1}. {s.type} - {JSON.stringify(s.config)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>
              Anteprima dopo le trasformazioni. I dati originali restano integri.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Caricamento...</p>
            ) : result ? (
              <div className="space-y-4">
                <PreviewTable
                  result={{
                    columns: result.columns.map((c) => ({
                      ...c,
                      inferredType: c.inferredType ?? "string",
                    })),
                    rows: result.rows,
                  }}
                  maxRows={15}
                />
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? "Salvataggio..." : "Salva come derived dataset"}
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Nessun dato da mostrare
              </p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function ETLPage() {
  return (
    <Suspense fallback={<div className="flex flex-1 items-center justify-center p-8">Caricamento...</div>}>
      <ETLContent />
    </Suspense>
  );
}
