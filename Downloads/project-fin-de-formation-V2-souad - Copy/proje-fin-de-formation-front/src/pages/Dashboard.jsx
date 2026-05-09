import { useState, useEffect, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchDashboardAnalytics } from "@/services/dashboardApi";
import { generateReview, exportReviewPDF, getDownloadUrl } from "@/services/reviewApi";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  AreaChart, Area,
} from "recharts";
import {
  Filter, ChevronDown, ChevronUp, BarChart3, Zap, Globe, Activity,
  Download, Newspaper, Layers, ShieldCheck, TrendingUp, RefreshCcw, Loader2,
} from "lucide-react";

const CHART_COLORS = [
  "#f97316","#3b82f6","#10b981","#ef4444","#8b5cf6",
  "#ec4899","#06b6d4","#f59e0b","#6366f1","#14b8a6",
];

function KpiCard({ icon: Icon, label, value, sub, color = "accent", delay = 0 }) {
  return (
    <div className="bg-card rounded-xl shadow-card border border-border p-5 hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-300 animate-fade-in group" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between mb-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-${color}/10 group-hover:scale-110 transition-transform`}>
          <Icon className={`w-5 h-5 text-${color}`} />
        </div>
      </div>
      <p className="text-2xl font-heading font-bold text-foreground tracking-tight">{value}</p>
      <p className="text-sm text-muted-foreground mt-1 font-medium">{label}</p>
      {sub && <p className="text-xs text-muted-foreground/70 mt-0.5">{sub}</p>}
    </div>
  );
}

function SectionTitle({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      {Icon && <Icon className="w-5 h-5 text-accent" />}
      <h2 className="text-base font-heading font-bold text-foreground">{children}</h2>
    </div>
  );
}

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ sport: "", source: "" });
  const [showFilters, setShowFilters] = useState(false);

  const { data: dash, isLoading, error, refetch } = useQuery({
    queryKey: ["dashboard-analytics", filters],
    queryFn: () => fetchDashboardAnalytics(filters),
    staleTime: 60000,
    retry: 1,
  });

  const [pdfLoading, setPdfLoading] = useState(false);

  const genMutation = useMutation({
    mutationFn: generateReview,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["dashboard-analytics"] }); },
  });

  const handleExportPDF = async () => {
    try {
      setPdfLoading(true);
      const result = await exportReviewPDF();
      if (result?.filename) {
        window.open(getDownloadUrl(result.filename), "_blank");
      }
    } catch (e) {
      console.error("PDF export failed:", e);
    } finally {
      setPdfLoading(false);
    }
  };

  const kpis = dash?.kpis || {};
  const sportData = (dash?.sport_analytics?.sports || []).map(s => ({ name: s.sport, articles: s.article_count }));
  const sourceData = (dash?.source_distribution?.sources || []).slice(0, 8).map(s => ({ name: s.name, count: s.article_count }));
  
  // Weekly aggregation
  const dailyCounts = dash?.article_volume?.by_hour || {};
  const weeklyDataMap = {};
  Object.entries(dailyCounts).forEach(([dateStr, count]) => {
    const date = new Date(dateStr);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const startOfWeek = new Date(date.setDate(diff));
    const weekLabel = `Sem du ${startOfWeek.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}`;
    
    if (!weeklyDataMap[weekLabel]) {
      weeklyDataMap[weekLabel] = { week: weekLabel, count: 0, sortKey: startOfWeek.getTime() };
    }
    weeklyDataMap[weekLabel].count += count;
  });
  const weeklyData = Object.values(weeklyDataMap).sort((a, b) => a.sortKey - b.sortKey);

  const credDist = dash?.credibility?.distribution || { high: 0, medium: 0, low: 0 };
  const credPie = [
    { name: "High", value: credDist.high, color: "#10b981" },
    { name: "Medium", value: credDist.medium, color: "#f59e0b" },
    { name: "Low", value: credDist.low, color: "#ef4444" },
  ].filter(d => d.value > 0);
  const trendKw = (dash?.trending?.trending_keywords || []).slice(0, 10);
  const impRadar = [
    { metric: "Articles", val: kpis.total_articles || 0 },
    { metric: "Sources", val: kpis.active_sources || 0 },
    { metric: "Sports", val: kpis.categories_count || 0 },
  ];
  const filterOptions = dash?.filters || {};

  // Chart tooltip style — theme-aware
  const tooltipStyle = {
    backgroundColor: "hsl(222 47% 14%)",
    border: "1px solid hsl(217 33% 22%)",
    borderRadius: 12,
    fontSize: 12,
    color: "hsl(210 40% 96%)",
    boxShadow: "0 8px 32px hsl(222 47% 5% / 0.4)",
  };

  if (error && !dash) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
            <Zap className="w-8 h-8 text-accent" />
          </div>
          <h2 className="text-xl font-heading font-bold text-foreground">No Review Data Available</h2>
          <p className="text-sm text-muted-foreground max-w-md text-center leading-relaxed">Generate your first press review to populate the dashboard with live analytics.</p>
          <button onClick={() => genMutation.mutate()} disabled={genMutation.isPending} className="mt-2 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white font-semibold text-sm hover:bg-accent/90 transition-all duration-200 disabled:opacity-50 shadow-lg shadow-accent/20">
            {genMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" />Generating...</> : <><RefreshCcw className="w-4 h-4" />Generate Review</>}
          </button>
          {genMutation.isError && <p className="text-sm text-red-400">{genMutation.error?.response?.data?.detail || genMutation.error?.message}</p>}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Tableau de bord analytique</h1>
            <p className="text-sm text-muted-foreground mt-1">{dash?.summary?.generated_date ? `Revue du ${new Date(dash.summary.generated_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : "Chargement..."}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleExportPDF}
              disabled={pdfLoading || !dash}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-all duration-200 disabled:opacity-50"
            >
              {pdfLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-muted-foreground" />}
              PDF
            </button>
            <button onClick={() => setShowFilters(!showFilters)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-all duration-200">
              <Filter className="w-4 h-4 text-muted-foreground" />{showFilters ? "Masquer" : "Filtres"}{showFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            <button onClick={() => genMutation.mutate()} disabled={genMutation.isPending || isLoading} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent/90 transition-all duration-200 disabled:opacity-50 shadow-lg shadow-accent/20">
              {(genMutation.isPending || isLoading) ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
              {genMutation.isPending ? "Génération..." : "Actualiser"}
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-card rounded-xl border border-border p-5 animate-fade-in grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block uppercase tracking-wider">Sport</label>
              <select value={filters.sport} onChange={e => setFilters(f => ({ ...f, sport: e.target.value }))} className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:border-accent focus:ring-1 focus:ring-accent/20 transition-all">
                <option value="">Tous les sports</option>
                {(filterOptions.available_sports || []).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block uppercase tracking-wider">Source</label>
              <select value={filters.source} onChange={e => setFilters(f => ({ ...f, source: e.target.value }))} className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:border-accent focus:ring-1 focus:ring-accent/20 transition-all">
                <option value="">Toutes les sources</option>
                {(filterOptions.available_sources || []).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        )}


        {/* KPI Cards */}
        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="bg-card rounded-xl border border-border p-5 h-28 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard icon={Newspaper} label="Articles collectés" value={kpis.total_articles ?? 0} delay={0} />
            <KpiCard icon={Globe} label="Sources actives" value={kpis.active_sources ?? 0} sub={`${kpis.categories_count ?? 0} catégories`} delay={80} />
            <KpiCard icon={Layers} label="Catégories" value={kpis.categories_count ?? 0} delay={160} />
            <KpiCard icon={Zap} label="Sport dominant" value={kpis.top_sport ?? "—"} delay={240} />
          </div>
        )}

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Articles per Sport */}
          <div className="bg-card rounded-xl shadow-card border border-border p-5">
            <SectionTitle icon={BarChart3}>Articles par sport</SectionTitle>
            {sportData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={sportData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 22%)" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(215 20% 65%)" }} stroke="hsl(217 33% 22%)" />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "hsl(215 20% 65%)" }} stroke="hsl(217 33% 22%)" width={100} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="articles" radius={[0, 6, 6, 0]}>
                    {sportData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground py-8 text-center">Aucune donnée</p>}
          </div>

          {/* Articles per Week */}
          <div className="bg-card rounded-xl shadow-card border border-border p-5">
            <SectionTitle icon={BarChart3}>Articles par semaine</SectionTitle>
            {weeklyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 22%)" />
                  <XAxis dataKey="week" tick={{ fontSize: 10, fill: "hsl(215 20% 65%)" }} stroke="hsl(217 33% 22%)" angle={-25} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(215 20% 65%)" }} stroke="hsl(217 33% 22%)" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Nombre d'articles" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground py-8 text-center">Aucune donnée</p>}
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Credibility Distribution Pie */}
          <div className="bg-card rounded-xl shadow-card border border-border p-5">
            <SectionTitle icon={ShieldCheck}>Distribution crédibilité</SectionTitle>
            {credPie.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={credPie} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {credPie.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground py-8 text-center">Aucune donnée</p>}
          </div>

          {/* Importance Radar */}
          <div className="bg-card rounded-xl shadow-card border border-border p-5">
            <SectionTitle icon={Activity}>Score d'importance</SectionTitle>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={impRadar}>
                <PolarGrid stroke="hsl(217 33% 22%)" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: "hsl(215 20% 65%)" }} stroke="hsl(217 33% 22%)" />
                <PolarRadiusAxis tick={{ fontSize: 9, fill: "hsl(215 20% 65%)" }} stroke="hsl(217 33% 22%)" />
                <Radar dataKey="val" stroke="#f97316" fill="#f97316" fillOpacity={0.25} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Trending Topics */}
          <div className="bg-card rounded-xl shadow-card border border-border p-5">
            <SectionTitle icon={TrendingUp}>Sujets tendance</SectionTitle>
            <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
              {trendKw.length > 0 ? trendKw.map((kw, i) => {
                const maxFreq = trendKw[0]?.frequency || 1;
                const pct = Math.max((kw.frequency / maxFreq) * 100, 8);
                return (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-xs text-foreground w-20 truncate font-medium">{kw.keyword}</span>
                    <div className="flex-1 bg-muted rounded-full h-2.5 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    </div>
                    <span className="text-xs text-muted-foreground w-6 text-right font-medium">{kw.frequency}</span>
                  </div>
                );
              }) : <p className="text-sm text-muted-foreground py-4 text-center">Aucun mot-clé</p>}
            </div>
          </div>
        </div>

        {/* Source volume area chart */}
        {sourceData.length > 0 && (
          <div className="bg-card rounded-xl shadow-card border border-border p-5">
            <SectionTitle icon={BarChart3}>Volume d'articles par source</SectionTitle>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={sourceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 22%)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(215 20% 65%)" }} stroke="hsl(217 33% 22%)" />
                <YAxis tick={{ fontSize: 11, fill: "hsl(215 20% 65%)" }} stroke="hsl(217 33% 22%)" />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="count" stroke="#f97316" fill="#f97316" fillOpacity={0.15} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

      </div>
    </AppLayout>
  );
}
