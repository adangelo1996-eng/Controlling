"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Upload, Database } from "lucide-react";

interface RawDataset {
  id: string;
  name: string;
  source_type: string | null;
  raw_schema: Record<string, unknown>;
  created_at: string;
}

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<RawDataset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/datasets/raw")
      .then((r) => r.json())
      .then((d) => {
        setDatasets(d.datasets ?? []);
      })
      .catch(() => setDatasets([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-1 flex-col p-4 md:p-6">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold">Dataset</h1>
      </header>
      <main className="flex-1 p-4">
        <Card>
          <CardHeader>
            <CardTitle>I tuoi dataset</CardTitle>
            <CardDescription>
              Raw e derived dataset. I dati originali sono sempre preservati nel
              layer immutabile.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : datasets.length === 0 ? (
              <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-muted-foreground/25 p-8">
                <Database className="h-12 w-12 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Nessun dataset. Carica un file dalla sezione Carica dati.
                </p>
                <Link href="/ingestion">
                  <Button>
                    <Upload className="mr-2 h-4 w-4" />
                    Carica dati
                  </Button>
                </Link>
              </div>
            ) : (
              <ul className="space-y-2">
                {datasets.map((ds) => (
                  <li
                    key={ds.id}
                    className="flex items-center justify-between rounded-lg border border-border p-4"
                  >
                    <div>
                      <p className="font-medium">{ds.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {ds.source_type ?? "—"} • {new Date(ds.created_at).toLocaleDateString("it")}
                      </p>
                    </div>
                    <Link href={`/etl?rawId=${ds.id}`}>
                      <Button variant="outline" size="sm">
                        ETL
                      </Button>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
