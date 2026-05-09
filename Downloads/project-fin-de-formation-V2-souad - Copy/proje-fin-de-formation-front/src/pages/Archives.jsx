import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { ArticleCard } from "@/components/ArticleCard";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/apiClient";
import { Archive, X, Search } from "lucide-react";
import { getImportanceLabel } from "@/lib/utils";

const sports = ["Football", "Basketball", "Tennis", "Rugby", "Athlétisme", "Natation", "Cyclisme"];
const importances = ["haute", "moyenne", "basse", "normale"];

export default function ArchivesPage() {
  const [sportFilter, setSportFilter] = useState("");
  const [impFilter, setImpFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ['articles', 'archive'],
    queryFn: async () => {
      const { data } = await apiClient.get('/articles');
      return Array.isArray(data) ? data : (data.articles || data.items || []);
    }
  });

  const filtered = (articles || []).filter(a => {
    if (sportFilter && a.sport !== sportFilter)
      return false;
    if (impFilter && getImportanceLabel(a) !== impFilter)
      return false;
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesTitle = (a.title || "").toLowerCase().includes(query);
      const matchesContent = (a.summary || a.content || "").toLowerCase().includes(query);
      if (!matchesTitle && !matchesContent) return false;
    }
    
    return true;
  });

  return (
    <AppLayout>
      <div className="w-full space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Archives</h1>
            <p className="text-sm text-muted-foreground mt-1">Retrouvez tous les articles collectés</p>
          </div>
          
          <div className="relative w-full md:w-72">
            <input 
              type="text"
              placeholder="Rechercher un article..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-card border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-foreground focus:border-accent focus:ring-1 focus:ring-accent/20 transition-all outline-none"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select value={sportFilter} onChange={e => setSportFilter(e.target.value)} className="bg-card border border-border rounded-xl px-4 py-2.5 text-sm text-foreground focus:border-accent focus:ring-1 focus:ring-accent/20 transition-all">
            <option value="">Tous les sports</option>
            {sports.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={impFilter} onChange={e => setImpFilter(e.target.value)} className="bg-card border border-border rounded-xl px-4 py-2.5 text-sm text-foreground focus:border-accent focus:ring-1 focus:ring-accent/20 transition-all">
            <option value="">Toute importance</option>
            {importances.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
          {(sportFilter || impFilter || searchQuery) && (
            <button 
              onClick={() => { setSportFilter(""); setImpFilter(""); setSearchQuery(""); }} 
              className="inline-flex items-center gap-1 text-sm text-accent font-semibold hover:underline"
            >
              <X className="w-3.5 h-3.5" />
              Réinitialiser
            </button>
          )}
        </div>

        <p className="text-sm text-muted-foreground font-medium">{isLoading ? "Chargement..." : `${filtered.length} article(s)`}</p>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {isLoading ? (
            [...Array(6)].map((_, i) => (
              <div key={i} className="bg-card rounded-xl border border-border p-5 h-72 animate-pulse" />
            ))
          ) : filtered.length > 0 ? (
            filtered.map(a => <ArticleCard key={a.id} article={a} />)
          ) : (
            <div className="col-span-full text-center py-16">
              <Archive className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground font-medium">Aucun article trouvé avec ces filtres.</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

