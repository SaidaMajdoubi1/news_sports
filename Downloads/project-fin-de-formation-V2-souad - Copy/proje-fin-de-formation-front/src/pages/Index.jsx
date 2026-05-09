import { AppLayout } from "@/components/AppLayout";
import { ArticleCard } from "@/components/ArticleCard";
import { NewsCarousel } from "@/components/NewsCarousel";
import { Newspaper, TrendingUp, Database, Zap, ArrowRight, Filter, ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/apiClient";

export default function HomePage() {
  const [filters, setFilters] = useState({ sport: "", source: "", search: "" });
  const [showFilters, setShowFilters] = useState(false);

  const { data: articlesData, isLoading } = useQuery({
    queryKey: ['articles'],
    queryFn: async () => {
      const { data } = await apiClient.get('/articles');
      return Array.isArray(data) ? data : (data.articles || data.items || []);
    }
  });

  const today = new Date().toISOString().split('T')[0];
  
  // Available filter options derived from data
  const filterOptions = useMemo(() => {
    if (!articlesData) return { sports: [], sources: [] };
    const sports = [...new Set(articlesData.map(a => a.sport || a.sport_category || a.category).filter(Boolean))].sort();
    const sources = [...new Set(articlesData.map(a => a.source || a.source_name).filter(Boolean))].sort();
    return { sports, sources };
  }, [articlesData]);

  // Combined filtering logic
  const filteredArticles = useMemo(() => {
    if (!articlesData) return [];
    return articlesData.filter(a => {
      const matchesSport = !filters.sport || (a.sport || a.sport_category || a.category) === filters.sport;
      const matchesSource = !filters.source || (a.source || a.source_name) === filters.source;
      
      const searchLower = filters.search.toLowerCase();
      const matchesSearch = !filters.search || 
        (a.title || "").toLowerCase().includes(searchLower) || 
        (a.summary || a.content || "").toLowerCase().includes(searchLower);
        
      return matchesSport && matchesSource && matchesSearch;
    });
  }, [articlesData, filters]);

  // Find the latest date available in the filtered articles
  const latestAvailableDate = useMemo(() => {
    const dates = filteredArticles
      .map(a => (a.published_at || a.collected_at || "").split('T')[0])
      .filter(Boolean)
      .sort()
      .reverse();
    return dates[0] || today;
  }, [filteredArticles, today]);

  // We show ALL articles from the latest available date, sorted by importance
  const topArticles = useMemo(() => {
    return filteredArticles
      .filter(a => {
        const artDate = (a.published_at || a.collected_at || "").split('T')[0];
        return artDate === latestAvailableDate;
      })
      .sort((a, b) => {
        const scoreA = a.importance_score ?? a.aiScore ?? 0;
        const normA = scoreA <= 1 ? scoreA * 100 : scoreA;
        const scoreB = b.importance_score ?? b.aiScore ?? 0;
        const normB = scoreB <= 1 ? scoreB * 100 : scoreB;
        return normB - normA;
      });
  }, [filteredArticles, latestAvailableDate]);

  const carouselArticles = useMemo(() => {
    return filteredArticles
      .filter(a => {
        const artDate = (a.published_at || a.collected_at || "").split('T')[0];
        const rawScore = a.importance_score ?? a.aiScore ?? 0;
        const normalizedScore = rawScore <= 1 ? rawScore * 100 : rawScore;
        
        const isFromCurrentDay = artDate === latestAvailableDate;
        const isHighQuality = normalizedScore >= 80;
        
        return isFromCurrentDay && isHighQuality;
      })
      .sort((a, b) => {
        const scoreA = a.importance_score ?? a.aiScore ?? 0;
        const normA = scoreA <= 1 ? scoreA * 100 : scoreA;
        const scoreB = b.importance_score ?? b.aiScore ?? 0;
        const normB = scoreB <= 1 ? scoreB * 100 : scoreB;
        return normB - normA;
      })
      .slice(0, 5);
  }, [filteredArticles, latestAvailableDate]);

  return (
    <AppLayout>
      <div className="w-full max-w-7xl mx-auto space-y-16 py-8 px-4 sm:px-6 lg:px-8">
        {/* Hero Carousel - Now at the Top */}
        {!isLoading && (carouselArticles.length > 0 ? (
          <NewsCarousel articles={carouselArticles} />
        ) : (
          <div className="gradient-hero rounded-2xl p-10 text-primary-foreground min-h-[280px] flex flex-col justify-center border border-accent/20 shadow-xl shadow-accent/5">
            <h2 className="text-2xl md:text-3xl font-heading font-bold mb-3">Aucune actualité majeure trouvée</h2>
            <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl leading-relaxed">
              Vos filtres actuels sont peut-être trop restrictifs. Essayez de les réinitialiser ou de modifier votre recherche pour voir plus de résultats.
            </p>
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => setFilters({ sport: "", source: "", search: "" })}
                className="inline-flex items-center gap-2 bg-white text-accent px-6 py-3 rounded-xl text-sm font-bold hover:bg-white/90 transition-all shadow-lg"
              >
                Réinitialiser tout
              </button>
              <Link to="/revue" className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 px-6 py-3 rounded-xl text-sm font-bold text-white hover:bg-white/20 transition-all">
                Consulter la revue complète <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ))}

        {/* Search and Filters Header - Now below Carousel */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-card p-6 rounded-3xl border border-border shadow-sm">
          <div className="flex-1">
            <h1 className="text-4xl font-heading font-bold text-foreground mb-2 flex items-center gap-3">
              SportPulse <span className="text-accent">AI</span>
            </h1>
            <p className="text-muted-foreground text-sm font-medium">Veille sportive automatisée par intelligence artificielle</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative group w-full sm:w-80">
              <input 
                type="text" 
                placeholder="Rechercher une actualité..." 
                value={filters.search}
                onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
                className="w-full bg-muted/50 border border-border rounded-2xl pl-12 pr-4 py-3.5 text-sm text-foreground focus:bg-background focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all outline-none"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground transition-colors group-focus-within:text-accent" />
            </div>
            
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold transition-all border ${showFilters ? 'bg-accent text-accent-foreground border-accent shadow-lg shadow-accent/20' : 'bg-background text-foreground border-border hover:bg-muted'}`}
            >
              <Filter className={`w-4 h-4 ${showFilters ? 'text-accent-foreground' : 'text-muted-foreground'}`} />
              Filtres avancés
              {showFilters ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
            </button>
          </div>
        </div>

        {/* Expanded Filters Panel */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-8 bg-muted/30 rounded-3xl border border-border animate-slide-down">
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 ml-1">
                <Zap className="w-3.5 h-3.5 text-accent" /> Sport / Discipline
              </label>
              <select 
                value={filters.sport} 
                onChange={e => setFilters(f => ({ ...f, sport: e.target.value }))} 
                className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:border-accent focus:ring-1 focus:ring-accent/20 transition-all outline-none"
              >
                <option value="">Tous les sports</option>
                {filterOptions.sports.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 ml-1">
                <Database className="w-3.5 h-3.5 text-sport-football" /> Source d'information
              </label>
              <select 
                value={filters.source} 
                onChange={e => setFilters(f => ({ ...f, source: e.target.value }))} 
                className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:border-accent focus:ring-1 focus:ring-accent/20 transition-all outline-none"
              >
                <option value="">Toutes les sources</option>
                {filterOptions.sources.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        )}


        {/* Today's Articles (Important + Regular) */}
        <div className="animate-fade-in">
          <div className="flex items-center justify-between mb-8 border-b border-border pb-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-accent/10 rounded-xl">
                <Newspaper className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h2 className="text-2xl font-heading font-bold">Articles du jour</h2>
                <p className="text-sm text-muted-foreground mt-0.5">Retrouvez l'intégralité des articles de la dernière revue</p>
              </div>
            </div>
            <Link to="/revue" className="hidden sm:flex items-center gap-1.5 text-sm text-accent font-bold hover:underline">
              Voir la revue de presse <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {isLoading ? (
              [...Array(6)].map((_, i) => <div key={i} className="h-[420px] bg-muted rounded-2xl animate-pulse" />)
            ) : topArticles.length > 0 ? (
              topArticles.map(a => <ArticleCard key={a.id} article={a} />)
            ) : (
              <div className="col-span-full py-20 text-center bg-muted/20 rounded-3xl border-2 border-dashed border-border/40">
                <div className="bg-background w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-border">
                  <Search className="w-8 h-8 text-muted-foreground/40" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">Aucun article ne correspond</h3>
                <p className="text-muted-foreground max-w-md mx-auto mb-8">
                  Nous n'avons pas trouvé d'articles correspondant à vos critères de recherche pour aujourd'hui.
                </p>
                <button 
                  onClick={() => setFilters({ sport: "", source: "", search: "" })}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-accent-foreground font-bold text-sm hover:opacity-90 transition-all shadow-md"
                >
                  Effacer les filtres
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
