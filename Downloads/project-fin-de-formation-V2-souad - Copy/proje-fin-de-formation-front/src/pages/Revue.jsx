import { useState, useEffect, useRef, useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArticleCard } from "@/components/ArticleCard";
import {
  fetchLatestReview,
  generateReview,
  exportReviewPDF,
  getDownloadUrl,
} from "@/services/reviewApi";
import {
  Calendar,
  RefreshCcw,
  Loader2,
  Download,
  Newspaper,
  Filter,
  ChevronDown,
  Search,
} from "lucide-react";

// ─── UI labels ──────────────────────────────────────────────────
const labels = {
  title: "Sports Press Review",
  articles: "articles",
  all_sports: "All Sports",
  regenerate: "Refresh",
  generating: "Generating...",
  no_review: "No Review Available",
  no_review_desc: "Generate your first press review to see the latest sports insights.",
  generate: "Generate Review",
  pdf: "Export PDF",
};

const ALL_SPORTS = [
  "Football", "Basketball", "Tennis", "Rugby", "Cycling", "Athletics",
  "Swimming", "Handball", "Volleyball", "Motorsports", "Combat",
  "Golf", "Hockey", "E-sport", "Ski",
];

// ─── Helpers ────────────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

// ─── Skeleton Loader ────────────────────────────────────────────
const SkeletonCard = () => (
  <div className="flex flex-col bg-card rounded-xl border border-border shadow-card min-h-[440px] animate-pulse overflow-hidden">
    <div className="w-full aspect-[16/10] flex-shrink-0 bg-muted" />
    <div className="flex flex-col flex-1 p-5 gap-4">
      <div className="flex justify-between items-center">
        <div className="h-6 w-20 bg-muted rounded-lg" />
        <div className="h-5 w-12 bg-muted rounded-lg" />
      </div>
      <div className="space-y-2">
        <div className="h-5 w-full bg-muted rounded" />
        <div className="h-5 w-3/4 bg-muted rounded" />
      </div>
      <div className="space-y-2 mt-auto">
        <div className="h-4 w-full bg-muted/60 rounded" />
        <div className="h-4 w-5/6 bg-muted/60 rounded" />
      </div>
      <div className="pt-3 border-t border-border">
        <div className="h-3 w-24 bg-muted/60 rounded" />
      </div>
    </div>
  </div>
);

// ─── Preprocessing ──────────────────────────────────────────────
const preprocessArticles = (rawArticles) => {
  if (!Array.isArray(rawArticles)) return [];
  return rawArticles.map((art) => {
    if (!art) return null;
    const clean = (str) => {
      if (!str) return "";
      let cleaned = str
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
        .replace(/<[^>]*>/g, "")
        .replace(/<?\/?extra_id_\d+>?/g, "")
        .replace(/Actualité\s*\//gi, "")
        .replace(/^(DIRECT|LIVE|MAJ|FLASH|INFO|EXCLU|ALERTE|MERCATO)\s*[:.-]*\s*/gi, "")
        .replace(/^[\s.:|/-]+|[\s.:|/-]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (cleaned) cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      return cleaned;
    };

    const title = clean(art.title) || "Untitled Article";
    const summary = art.summary || art.content || "No summary available.";

    return {
      ...art,
      title,
      summary,
      sport: art.sport || art.sport_category || art.category || "General",
      importance_score: art.importance_score ?? art.aiScore ?? 0,
    };
  }).filter(Boolean);
};

// ─── Main Page ───────────────────────────────────────────────────
export default function RevuePage() {
  const queryClient = useQueryClient();
  const [sportFilter, setSportFilter] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const { data: review, isLoading, error } = useQuery({
    queryKey: ["review-latest", sportFilter],
    queryFn: async () => {
      const data = await fetchLatestReview(sportFilter || null);
      if (data && data.articles) {
        data.articles = preprocessArticles(data.articles);
      } else if (Array.isArray(data)) {
        return { articles: preprocessArticles(data), date: new Date().toISOString() };
      }
      return data || { articles: [] };
    },
    retry: 1,
    staleTime: 60000,
  });

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      window.addEventListener("mousedown", handleClick);
    }
    return () => window.removeEventListener("mousedown", handleClick);
  }, [dropdownOpen]);

  const genMutation = useMutation({
    mutationFn: () => generateReview(sportFilter || null),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["review-latest", sportFilter] }),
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

  const allArticles = review?.articles || [];

  const groupedBySport = useMemo(() => {
    const groups = allArticles.reduce((acc, art) => {
      let sport = art.sport || "Others";
      if (sport === "General" || sport === "Autres") sport = "Others";
      if (!acc[sport]) acc[sport] = [];
      acc[sport].push(art);
      return acc;
    }, {});

    const sorted = Object.entries(groups).sort(([nA, aA], [nB, aB]) => {
      if (nA === "Others") return 1;
      if (nB === "Others") return -1;
      return aB.length - aA.length;
    });

    if (sportFilter) {
      return sorted.filter(([s]) => s.toLowerCase() === sportFilter.toLowerCase());
    }
    return sorted;
  }, [allArticles, sportFilter]);

  if (error && !review) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
            <Newspaper className="w-8 h-8 text-accent" />
          </div>
          <h2 className="text-xl font-bold text-foreground">{labels.no_review}</h2>
          <p className="text-sm text-muted-foreground text-center max-w-md">{labels.no_review_desc}</p>
          <button
            onClick={() => genMutation.mutate()}
            disabled={genMutation.isPending}
            className="px-6 py-2.5 rounded-xl bg-accent text-white font-bold hover:bg-accent/90 disabled:opacity-50"
          >
            {genMutation.isPending ? labels.generating : labels.generate}
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="w-full max-w-7xl mx-auto space-y-10 py-6 px-4">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-8 border-b border-border">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">{labels.title}</h1>
            <div className="flex items-center gap-3 text-muted-foreground text-sm font-medium">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {formatDate(review?.date || new Date())}
              </span>
              <span>•</span>
              <span>{allArticles.length} {labels.articles}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div ref={dropdownRef} className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-bold hover:bg-muted transition-all"
              >
                <Filter className="w-4 h-4 text-muted-foreground" />
                {sportFilter || labels.all_sports}
                <ChevronDown className={`w-4 h-4 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
              </button>
              {dropdownOpen && (
                <div className="absolute right-0 z-50 mt-2 w-56 bg-card border border-border rounded-xl shadow-xl overflow-hidden">
                  <div className="max-h-60 overflow-y-auto">
                    <button
                      onClick={() => { setSportFilter(""); setDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-sm ${!sportFilter ? "bg-accent/10 text-accent font-bold" : "hover:bg-muted"}`}
                    >
                      {labels.all_sports}
                    </button>
                    {ALL_SPORTS.map(s => (
                      <button
                        key={s}
                        onClick={() => { setSportFilter(s); setDropdownOpen(false); }}
                        className={`w-full text-left px-4 py-2 text-sm ${sportFilter === s ? "bg-accent/10 text-accent font-bold" : "hover:bg-muted"}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleExportPDF}
              disabled={pdfLoading || !review}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-bold hover:bg-muted disabled:opacity-50"
            >
              {pdfLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {labels.pdf}
            </button>

            <button
              onClick={() => genMutation.mutate()}
              disabled={genMutation.isPending || isLoading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent/90 disabled:opacity-50"
            >
              <RefreshCcw className={`w-4 h-4 ${genMutation.isPending ? "animate-spin" : ""}`} />
              {genMutation.isPending ? labels.generating : labels.regenerate}
            </button>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(n => <SkeletonCard key={n} />)}
          </div>
        ) : (
          <div className="space-y-12">
            {groupedBySport.length > 0 ? (
              groupedBySport.map(([sport, articles]) => (
                <div key={sport} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {articles.map((art, i) => <ArticleCard key={art.id || i} article={art} />)}
                </div>
              ))
            ) : (
              <div className="text-center py-20">
                <Newspaper className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
                <p className="text-muted-foreground font-medium">No articles available for this review.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
