import { AppLayout } from "@/components/AppLayout";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from "recharts";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/apiClient";
import { BarChart3, PieChart as PieChartIcon, Activity, Zap } from "lucide-react";
import { getImportanceLabel } from "@/lib/utils";

const PIE_COLORS = ["hsl(142, 60%, 45%)", "hsl(24, 95%, 53%)", "hsl(48, 95%, 50%)", "hsl(0, 70%, 50%)", "hsl(200, 80%, 50%)", "hsl(270, 60%, 55%)", "hsl(160, 60%, 45%)"];

// Theme-aware chart styles
const chartAxisFill = "hsl(215 20% 65%)";
const chartGridStroke = "hsl(217 33% 22%)";
const tooltipStyle = {
  backgroundColor: "hsl(222 47% 14%)",
  border: "1px solid hsl(217 33% 22%)",
  borderRadius: 12,
  fontSize: 12,
  color: "hsl(210 40% 96%)",
  boxShadow: "0 8px 32px hsl(222 47% 5% / 0.4)",
};

function SectionTitle({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-2 mb-5">
      {Icon && <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10"><Icon className="w-4 h-4 text-accent" /></div>}
      <h2 className="text-base font-heading font-bold text-foreground">{children}</h2>
    </div>
  );
}

export default function StatsPage() {
  const { data: articles = [], isLoading: articlesLoading } = useQuery({
    queryKey: ['articles', 'stats'],
    queryFn: async () => {
      const { data } = await apiClient.get('/articles');
      return Array.isArray(data) ? data : (data.articles || data.items || []);
    }
  });

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['global-stats'],
    queryFn: async () => {
      const { data } = await apiClient.get('/stats/');
      return data;
    }
  });

  // Process data for charts
  const sportCounts = (articles || []).reduce((acc, a) => {
    const s = a.sport || a.sport_category || "Inconnu";
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.entries(sportCounts).map(([name, value]) => ({ name, value }));

  const importanceCounts = (articles || []).reduce((acc, a) => {
    const key = getImportanceLabel(a);
    const existing = acc.find(item => item.name === key);
    if (existing) {
      existing.value++;
    } else {
      acc.push({ name: key, value: 1 });
    }
    return acc;
  }, []);

  // Ensure all categories are present even if count is 0
  const categories = ["haute", "moyenne", "basse", "normale"];
  const impData = categories.map(cat => {
    const found = importanceCounts.find(d => d.name === cat);
    return { name: cat, value: found ? found.value : 0 };
  });

  // Process weekly stats by sport
  const uniqueSports = [...new Set((articles || []).map(a => a.sport || a.sport_category || "Inconnu"))];
  const weeklyStatsMap = {};
  (articles || []).forEach(a => {
    let rawDate = a.published_date || a.created_at || a.date;
    let dateStr = "Inconnu";
    let sortKey = 0;
    if (rawDate) {
      const d = new Date(rawDate);
      if (!isNaN(d.getTime())) {
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const startOfWeek = new Date(d.setDate(diff));
        dateStr = `Sem du ${startOfWeek.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}`;
        sortKey = startOfWeek.getTime();
      }
    }
    const sport = a.sport || a.sport_category || "Inconnu";

    if (!weeklyStatsMap[dateStr]) {
      weeklyStatsMap[dateStr] = { date: dateStr, sortKey };
      uniqueSports.forEach(s => weeklyStatsMap[dateStr][s] = 0);
    }
    weeklyStatsMap[dateStr][sport] += 1;
  });
  const weeklyStatsBySport = Object.values(weeklyStatsMap).sort((a, b) => a.sortKey - b.sortKey);

  const avgScoreBySport = (articles || []).reduce((acc, a) => {
    const s = a.sport || a.sport_category || "Inconnu";
    const score = a.aiScore || a.importance_score || 0;
    if (!acc[s]) acc[s] = { total: 0, count: 0 };
    acc[s].total += score;
    acc[s].count += 1;
    return acc;
  }, {});

  return (<AppLayout>
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">Statistiques</h1>
        <p className="text-sm text-muted-foreground mt-1">Vue d'ensemble des données collectées</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl shadow-card border border-border p-5 hover:shadow-elevated transition-shadow duration-300">
          <SectionTitle icon={Activity}>Articles par semaine</SectionTitle>
          <ResponsiveContainer width="100%" height={240}>
            {articlesLoading ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">Chargement...</div>
            ) : weeklyStatsBySport.length > 0 ? (
              <LineChart data={weeklyStatsBySport}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: chartAxisFill }} stroke={chartGridStroke} />
                <YAxis tick={{ fontSize: 12, fill: chartAxisFill }} stroke={chartGridStroke} />
                <Tooltip contentStyle={tooltipStyle} />
                {uniqueSports.map((sport, idx) => (
                  <Line 
                    key={sport} 
                    type="monotone" 
                    dataKey={sport} 
                    stroke={PIE_COLORS[idx % PIE_COLORS.length]} 
                    strokeWidth={2}
                    activeDot={{ r: 6 }} 
                  />
                ))}
              </LineChart>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">Aucune donnée</div>
            )}
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl shadow-card border border-border p-5 hover:shadow-elevated transition-shadow duration-300">
          <SectionTitle icon={PieChartIcon}>Répartition par sport</SectionTitle>
          <ResponsiveContainer width="100%" height={240}>
            {articlesLoading ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">Chargement...</div>
            ) : (
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name }) => name}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            )}
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl shadow-card border border-border p-5 hover:shadow-elevated transition-shadow duration-300">
          <SectionTitle icon={Activity}>Par importance</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={impData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} />
              <XAxis type="number" tick={{ fontSize: 12, fill: chartAxisFill }} stroke={chartGridStroke} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: chartAxisFill }} stroke={chartGridStroke} width={80} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="value" fill="#3b82f6" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl shadow-card border border-border p-5 hover:shadow-elevated transition-shadow duration-300">
          <SectionTitle icon={Zap}>Score IA moyen par sport</SectionTitle>
          <div className="space-y-3">
            {articlesLoading ? (
              <p className="text-sm text-muted-foreground">Chargement...</p>
            ) : Object.entries(avgScoreBySport).length > 0 ? (
              Object.entries(avgScoreBySport).map(([sport, { total, count }]) => {
                const avg = Math.round(total / count);
                return (
                  <div key={sport} className="flex items-center gap-3">
                    <span className="text-sm text-foreground w-28 shrink-0 font-medium">{sport}</span>
                    <div className="flex-1 bg-muted rounded-full h-2.5 overflow-hidden">
                      <div className="h-full gradient-accent rounded-full transition-all duration-500" style={{ width: `${avg}%` }} />
                    </div>
                    <span className="text-sm font-bold text-foreground w-12 text-right">{avg}%</span>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-muted-foreground">Pas encore de données IA.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  </AppLayout>);
}
