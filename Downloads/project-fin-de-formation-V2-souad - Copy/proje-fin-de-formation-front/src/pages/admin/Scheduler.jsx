import { AppLayout } from "@/components/AppLayout";
import { Clock, Pause } from "lucide-react";
const mockSchedules = [];
export default function AdminSchedulerPage() {
    return (<AppLayout>
      <div className="w-full space-y-6">
        <h1 className="text-2xl font-heading font-bold">Planification des collectes</h1>

        <div className="grid gap-4">
          {mockSchedules.map(t => (<div key={t.id} className="bg-card rounded-lg shadow-card border border-border p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${t.active ? "bg-importance-low/15" : "bg-muted"}`}>
                  {t.active ? <Clock className="w-5 h-5 text-importance-low"/> : <Pause className="w-5 h-5 text-muted-foreground"/>}
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm">{t.name}</h3>
                  <p className="text-xs text-muted-foreground">Source : {t.source} · Cron : <code className="bg-muted px-1.5 py-0.5 rounded text-[10px]">{t.cron}</code></p>
                </div>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p>Dernière exécution : {t.lastRun}</p>
                <p>Prochaine : <span className="text-foreground font-medium">{t.nextRun}</span></p>
              </div>
            </div>))}
        </div>
      </div>
    </AppLayout>);
}
