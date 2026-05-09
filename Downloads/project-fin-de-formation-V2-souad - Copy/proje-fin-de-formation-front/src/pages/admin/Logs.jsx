import { AppLayout } from "@/components/AppLayout";
import { Info, AlertTriangle, XCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
const mockLogs = [];
const logConfig = {
    info: { icon: Info, color: "text-sport-athletics" },
    success: { icon: CheckCircle2, color: "text-importance-low" },
    warning: { icon: AlertTriangle, color: "text-importance-medium" },
    error: { icon: XCircle, color: "text-importance-high" },
};
export default function AdminLogsPage() {
    return (<AppLayout>
      <div className="w-full space-y-6">
        <h1 className="text-2xl font-heading font-bold">Logs système</h1>

        <div className="bg-card rounded-lg shadow-card border border-border overflow-hidden">
          {mockLogs.map(log => {
            const cfg = logConfig[log.type];
            const Icon = cfg.icon;
            return (<div key={log.id} className="flex items-start gap-3 px-5 py-3.5 border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                <Icon className={cn("w-4 h-4 mt-0.5 shrink-0", cfg.color)}/>
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{log.message}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{log.source} · {log.timestamp}</p>
                </div>
              </div>);
        })}
        </div>
      </div>
    </AppLayout>);
}
