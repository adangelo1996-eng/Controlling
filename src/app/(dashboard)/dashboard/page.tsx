import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  return (
    <div className="flex flex-1 flex-col p-4 md:p-6">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold">Dashboard</h1>
      </header>
      <main className="flex-1 space-y-6 p-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Benvenuto</h2>
          <p className="text-muted-foreground">
            La tua dashboard procedurale. Carica dati per iniziare.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  <Skeleton className="h-4 w-24" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <p className="text-xs text-muted-foreground">
                  <Skeleton className="h-3 w-full" />
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Prossimi passi</CardTitle>
            <CardDescription>
              Per iniziare, carica un file (Excel, CSV o PDF) dalla sezione
              Carica dati. Utilizza l&apos;ETL AI per pulire e trasformare i
              dati in linguaggio naturale.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    </div>
  );
}
