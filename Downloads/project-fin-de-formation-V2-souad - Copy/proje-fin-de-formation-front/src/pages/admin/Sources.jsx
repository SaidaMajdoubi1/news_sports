import { AppLayout } from "@/components/AppLayout";
import { Globe, Rss, Code, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/apiClient";
const typeIcon = { rss: Rss, api: Code, scraping: Globe };
export default function AdminSourcesPage() {
  const { data: sources = [], isLoading } = useQuery({
    queryKey: ['sources'],
    queryFn: async () => {
      const { data } = await apiClient.get('/sources');
      return Array.isArray(data) ? data : (data.sources || data.items || []);
    }
  });
  
    return (<AppLayout>
      <div className="w-full space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-heading font-bold">Gestion des sources</h1>
          <button className="gradient-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity">
            + Ajouter une source
          </button>
        </div>

        <div className="bg-card rounded-lg shadow-card border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-semibold">Source</th>
                <th className="text-left px-4 py-3 font-semibold">Type</th>
                <th className="text-left px-4 py-3 font-semibold">Sport</th>
                <th className="text-left px-4 py-3 font-semibold">Statut</th>
                <th className="text-right px-4 py-3 font-semibold">Articles</th>
                <th className="text-right px-4 py-3 font-semibold">Dernière collecte</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    <div className="flex items-center justify-center gap-2">
                       <Loader2 className="w-4 h-4 animate-spin" />
                       Chargement des sources...
                    </div>
                  </td>
                </tr>
              ) : sources.length > 0 ? (
                sources.map(s => {
                  const Icon = typeIcon[s.type?.toLowerCase()] || Globe;
                  return (
                    <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium">{s.name}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1.5">
                          <Icon className="w-3.5 h-3.5 text-muted-foreground"/>
                          {(s.type || "SCRAPING").toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3">{s.sport || s.sport_category || "N/A"}</td>
                      <td className="px-4 py-3">
                        {s.active ? (
                          <span className="flex items-center gap-1 text-importance-low">
                            <CheckCircle2 className="w-3.5 h-3.5"/>Actif
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-importance-high">
                            <XCircle className="w-3.5 h-3.5"/>Inactif
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">{s.articlesCount ?? s.articles_count ?? 0}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{s.lastCollect ?? s.last_collected_at ?? "Jamais"}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Aucune source configurée.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>);
}
