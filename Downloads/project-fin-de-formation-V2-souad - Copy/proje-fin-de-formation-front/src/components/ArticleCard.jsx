import { useState } from "react";
import { ImportanceBadge, SportBadge } from "./Badges";
import { Bot, Calendar, ExternalLink, Languages } from "lucide-react";
import apiClient from "@/lib/apiClient";
import { getImportanceLabel } from "@/lib/utils";

/**
 * Parses the structured summary string produced by summarize_service.py.
 * The backend emits sections separated by "\n\n":
 *   - Section 0: headline (or the article title if no structured summary)
 *   - Section 1: key-facts line  "Team A vs. Team B | Score: 2-1 | Players: ..."
 *   - Section 2: narrative prose
 *
 * Returns { headline, keyFacts, narrative }. Any missing section is "".
 */
function parseStructuredSummary(raw) {
  if (!raw) return { headline: "", keyFacts: "", narrative: "" };

  const sections = raw.split(/\n\n+/).map((s) => s.trim()).filter(Boolean);
  const isKeyFacts = (s) => /\|/.test(s) || /^(Score:|Players:|Team)/i.test(s);

  let headline = "";
  let keyFacts = "";
  let narrative = "";

  if (sections.length >= 3) {
    headline = sections[0];
    keyFacts = isKeyFacts(sections[1]) ? sections[1] : "";
    narrative = isKeyFacts(sections[1]) ? sections[2] || "" : sections[1];
  } else if (sections.length === 2) {
    if (isKeyFacts(sections[1])) {
      headline = sections[0];
      keyFacts = sections[1];
    } else {
      headline = sections[0];
      narrative = sections[1];
    }
  } else {
    // Single section case
    const text = sections[0] || "";
    const match = text.match(/(.*?)((?:Team|Score|Players|vs).*?\|.*)/is);
    if (match) {
      narrative = match[1].trim();
      keyFacts = match[2].trim();
    } else {
      narrative = text;
    }
  }

  // --- Post-processing: Move overly long facts to narrative ---
  if (keyFacts) {
    const parts = keyFacts.split("|").map(p => p.trim()).filter(Boolean);
    const shortFacts = [];
    const longFacts = [];

    parts.forEach(p => {
      if (p.length > 80) {
        longFacts.push(p);
      } else if (/^score/i.test(p) || /score\s*:/i.test(p)) {
        // Skip score facts as requested
      } else {
        shortFacts.push(p);
      }
    });

    keyFacts = shortFacts.join(" | ");
    if (longFacts.length > 0) {
      narrative = (longFacts.join(". ") + (narrative ? ". " + narrative : "")).trim();
    }
  }

  return { headline, keyFacts, narrative };
}

export function ArticleCard({ article }) {
  const [currentLang, setCurrentLang] = useState("fr");
  const [translatedSummary, setTranslatedSummary] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);

  const sportName = article.sport || article.sport_category || article.category || "Sport";

  const getSourceFromUrl = (url) => {
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return "Source inconnue";
    }
  };

  const sourceName =
    article.source ||
    article.source_name ||
    (article.url ? getSourceFromUrl(article.url) : "Source inconnue");
  const sourceUrl =
    article.url || article.source_url || article.original_url || "#";

  const rawSummary =
    article.summary || article.content || "Aucun résumé disponible.";

  // If we have a translated summary, parse it too
  const activeSummary = translatedSummary || rawSummary;
  const { headline, keyFacts, narrative } = parseStructuredSummary(activeSummary);

  // Fallback plain display when there is no structure
  const plainText =
    !headline && !keyFacts
      ? activeSummary.length > 220
        ? activeSummary.substring(0, 217) + "…"
        : activeSummary
      : "";

  // Text used when sending to translation API (always the original raw)
  const textForTranslation =
    rawSummary.length > 400 ? rawSummary.substring(0, 397) + "…" : rawSummary;

  const handleTranslate = async (langCode) => {
    // If we're already showing a translation for this language, do nothing
    if (langCode === currentLang && translatedSummary) return;
    
    // If we want to go back to original (assuming original is French)
    // and we already have a translation, we can just reset.
    // But since we want to fix "French translation not working", 
    // we'll treat 'fr' as a target language like any other if the raw text isn't confirmed French.
    
    try {
      setIsTranslating(true);
      const response = await apiClient.post("/ai/translate", {
        text: textForTranslation,
        target_lang: langCode,
      });
      if (response.data?.translated_text) {
        setTranslatedSummary(response.data.translated_text);
        setCurrentLang(langCode);
      }
    } catch (error) {
      console.error("Erreur de traduction:", error);
    } finally {
      setIsTranslating(false);
    }
  };

  const imageUrl = article.image_url || "/placeholder.svg";
  const isRtl = currentLang === "ar";

  return (
    <div className="group bg-card rounded-xl shadow-card border border-border hover:shadow-elevated hover:-translate-y-1 hover:border-accent/30 transition-all duration-300 animate-fade-in text-card-foreground flex flex-col h-full overflow-hidden">
      {/* --- Thumbnail --- */}
      <div className="relative w-full aspect-[16/10] bg-muted flex items-center justify-center overflow-hidden">
        <img
          src={imageUrl}
          alt={article.title || "Image de l'article"}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = "/placeholder.svg";
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
      </div>

      <div className="flex flex-col flex-1 p-5">
        {/* --- Top bar: badges + AI score + language switcher --- */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex gap-2 flex-wrap">
            <SportBadge sport={sportName} />
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5 text-xs shrink-0">
              <Bot className="w-3.5 h-3.5 text-accent" />
              <span className="font-bold text-accent">
                {(() => {
                  const raw = article.importance_score ?? article.aiScore ?? 0;
                  return raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
                })()}%
              </span>
            </div>
            <div className="flex bg-muted/60 rounded-lg p-0.5 border border-border">
              {[
                { code: "ar", label: "AR" },
                { code: "fr", label: "FR" },
                { code: "en", label: "EN" },
              ].map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleTranslate(lang.code)}
                  disabled={isTranslating}
                  className={`text-[10px] px-2 py-0.5 rounded-md font-bold transition-all ${
                    currentLang === lang.code
                      ? "bg-accent text-accent-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* --- Structured summary body --- */}
        <div
          className={`flex-1 mb-4 space-y-2.5 transition-opacity duration-300 ${
            isTranslating ? "opacity-40" : "opacity-100"
          }`}
          dir={isRtl ? "rtl" : "ltr"}
        >
          {/* Article headline (bold, 1 line) */}
          {headline ? (
            <p
              className={`text-[15px] font-bold leading-tight text-foreground line-clamp-2 ${
                isRtl ? "text-right" : "text-left"
              }`}
            >
              {headline}
            </p>
          ) : null}

          {/* Key facts chips */}
          {keyFacts ? (
            <div
              className={`flex flex-wrap gap-1.5 ${isRtl ? "justify-end" : "justify-start"}`}
            >
              {keyFacts.split("|").map((fact, idx) => {
                const f = fact.trim();
                if (!f) return null;
                return (
                  <span
                    key={idx}
                    className="inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold bg-accent/10 text-accent border border-accent/20 leading-none uppercase tracking-tight"
                  >
                    {f}
                  </span>
                );
              })}
            </div>
          ) : null}

          {/* Narrative prose (or plain fallback) */}
          {narrative || plainText ? (
            <p
              className={`text-[13.5px] leading-[1.6] text-muted-foreground line-clamp-3 ${
                isRtl ? "text-right font-arabic" : "text-left"
              }`}
            >
              {narrative || plainText}
            </p>
          ) : null}
        </div>

        {/* --- Footer: source + date --- */}
        <div className="flex items-center justify-between text-[12px] text-muted-foreground pt-3 mt-auto border-t border-border/50">
          <div className="flex items-center gap-3">
            {sourceUrl !== "#" ? (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-accent transition-colors font-medium"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {sourceName}
              </a>
            ) : (
              <span className="flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5" />
                {sourceName}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {(() => {
                const d = article.published_at || article.published_date || article.date;
                if (!d) return "—";
                try {
                  return new Date(d).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                  });
                } catch {
                  return d;
                }
              })()}
            </span>
          </div>
        </div>
      </div>
    </div>

  );
}
