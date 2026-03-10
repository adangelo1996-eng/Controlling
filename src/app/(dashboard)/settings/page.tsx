import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <div className="flex flex-1 flex-col p-4 md:p-6">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold">Impostazioni</h1>
      </header>
      <main className="flex-1 p-4">
        <Card>
          <CardHeader>
            <CardTitle>Impostazioni</CardTitle>
            <CardDescription>
              Gestione organizzazione, team e preferenze AI.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Configurazione in fase di implementazione.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
