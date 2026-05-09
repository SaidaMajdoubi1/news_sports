"""
Review Service — Person 5 Module (Upgraded)
Intelligent Press Review Generator:
  • Consumes Person 3 (summaries, keywords, classification, importance) and
    Person 4 (credibility, filtering, dedup) outputs as-is.
  • Ranks articles by importance score.
  • Organises by sport category.
  • Builds structured sections: headlines, summaries, trends, top sources, keyword insights.
  • Generates AI executive summary from structured data.
  • Multilingual labels (FR/EN/AR) for review sections.
  • Maintains review history + cache with thread-safe singleton.
"""

import logging
import datetime
import uuid
import threading
import re
from typing import Dict, List, Any, Optional
from collections import Counter, defaultdict

from backend.ai_agent.pipeline import run_scraping_pipeline

logger = logging.getLogger(__name__)


class ReviewService:
    """Thread-safe singleton review service with history & scheduling support."""

    _instance = None
    _lock = threading.Lock()

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._latest_review: Optional[Dict[str, Any]] = None
        self._all_processed_articles: List[Dict[str, Any]] = []
        self._sport_reviews: Dict[str, Dict[str, Any]] = {}
        self._review_history: List[Dict[str, Any]] = []
        self._review_cache: Dict[str, Dict[str, Any]] = {}
        self._generation_count: int = 0
        self._last_generated_at: Optional[str] = None
        self._initialized = True

    def deduplicate_text(self, text: str, max_sentences: int = 3) -> str:
        """Removes repeated phrases, AI artifacts, markdown, and limits to max_sentences."""
        if not text:
            return ""

        # 1. Strip markdown, emoji, and HTML-like noise
        text = re.sub(r'<[^>]+>', '', text)
        text = re.sub(r'[\*_`~]+', '', text)  # Remove markdown formatting
        text = re.sub(r'📋|🏷️|🌍|✅|❌|[🎯🔥💡⭐]+', '', text)  # Remove emoji
        text = re.sub(r'(?:Summary|Résumé|ملخص|Tags|Translation|Traduction)\s*:?\s*', '', text, flags=re.IGNORECASE)
        text = re.sub(r'summarize\s*:', '', text, flags=re.IGNORECASE)
        text = re.sub(r'résumé\s*:', '', text, flags=re.IGNORECASE)
        text = re.sub(r'\[.*?\]', '', text)  # [caption] style noise
        text = re.sub(r'<!--.*?-->', '', text)  # HTML comments
        # Remove photo credits and attributions
        text = re.sub(r'\(?\s*photo\s+credits?\s*:.*?\)?', '', text, flags=re.I)
        text = re.sub(r'\(?\s*par\s+\w+\s*\)?', '', text, flags=re.I)
        text = re.sub(r'©\s*.*?(?=\.|$)', '', text, flags=re.I)
        # Remove trailing incomplete markers
        text = re.sub(r'\.\.\.$', '.', text)
        text = re.sub(r'\s+\?$', '.', text)
        text = re.sub(r'\s+', ' ', text).strip()

        # 2. Capitalize first character
        if text:
            text = text[0].upper() + text[1:] if len(text) > 1 else text.upper()

        # 3. Sentence-level deduplication
        raw_sentences = re.split(r'(?<=[.!?])\s+', text)
        unique_sentences = []
        seen: set = set()
        for s in raw_sentences:
            s = s.strip()
            key = s.lower()
            if not s or len(s) < 8:
                continue
            if key in seen:
                continue
            seen.add(key)
            unique_sentences.append(s)

        # 4. Enforce sentence cap
        chosen = unique_sentences[:max_sentences]
        result = " ".join(chosen).strip()
        if result and result[-1] not in '.!?':
            result += '.'
        return result

    # ──────────────────────────────────────────────────────
    # ARTICLE SELECTION & RANKING
    # ──────────────────────────────────────────────────────

    def select_top_articles(
        self, articles: List[Dict[str, Any]], limit: int = 25
    ) -> List[Dict[str, Any]]:
        """Select and rank top articles by importance score (Person 3 output)."""
        for article in articles:
            if "importance_score" not in article:
                article["importance_score"] = 0.5

        sorted_articles = sorted(
            articles,
            key=lambda x: x.get("importance_score", 0),
            reverse=True,
        )
        return sorted_articles[:limit]

    # ──────────────────────────────────────────────────────
    # SECTION BUILDERS
    # ──────────────────────────────────────────────────────

    def _extract_keywords(
        self, articles: List[Dict[str, Any]], top_k: int = 10
    ) -> List[Dict[str, Any]]:
        """Extract top keywords from articles (using Person 3's extracted keywords if available)."""
        keyword_freq: Counter = Counter()

        for article in articles:
            # Use pre-extracted keywords from Person 3
            keywords = article.get("keywords", [])
            if isinstance(keywords, list):
                for kw in keywords:
                    if isinstance(kw, str) and len(kw) > 2:
                        keyword_freq[kw.lower()] += 1

            # Fallback: extract from title and sport
            if not keywords:
                sport = article.get("sport", "").lower()
                title = article.get("title", "").lower()
                if sport:
                    keyword_freq[sport] += 1
                for word in title.split():
                    clean = word.strip(".,;:!?\"'()[]")
                    if len(clean) > 4 and clean not in {
                        "sports", "today", "match", "game", "about",
                        "their", "after", "which", "could", "would",
                    }:
                        keyword_freq[clean] += 1

        return [{"keyword": k, "count": v} for k, v in keyword_freq.most_common(top_k)]

    def _identify_trends(self, articles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Identify trending topics and patterns in articles."""
        sports_trend = Counter(a.get("sport", "General") for a in articles)
        sources_trend = Counter(a.get("source", "Unknown") for a in articles)

        return {
            "trending_sports": [
                {"sport": s, "count": c} for s, c in sports_trend.most_common(5)
            ],
            "trending_sources": [
                {"source": s, "count": c} for s, c in sources_trend.most_common(5)
            ],
        }

    def _aggregate_top_sources(
        self, articles: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """Aggregate article counts by source."""
        sources: Dict[str, Dict] = defaultdict(
            lambda: {"count": 0, "articles": []}
        )

        for article in articles:
            source = article.get("source", "Unknown")
            sources[source]["count"] += 1
            sources[source]["articles"].append(article.get("title", ""))

        result = [
            {
                "source": source,
                "article_count": data["count"],
                "top_articles": data["articles"][:3],
            }
            for source, data in sources.items()
        ]

        return sorted(result, key=lambda x: x["article_count"], reverse=True)

    def _build_headlines_section(
        self, articles: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Build headlines section with top stories."""
        top_5 = articles[:5]
        return {
            "title": "Breaking Headlines",
            "description": "Top 5 most important stories of the day",
            "articles": [
                {
                    "rank": i + 1,
                    "title": a.get("title", ""),
                    "source": a.get("source", ""),
                    "importance": a.get("importance_score", 0),
                    "sport": a.get("sport", ""),
                    "image_url": a.get("image_url"),
                }
                for i, a in enumerate(top_5)
            ],
        }

    def _build_sports_sections(
        self, articles: List[Dict[str, Any]]
    ) -> Dict[str, List[Dict]]:
        """Build organized sections by sport category with multilingual summaries."""
        logger.info(f"Building sports sections for {len(articles)} articles.")
        categories: Dict[str, List] = defaultdict(list)

        for article in articles:
            sport = article.get("sport", "General")
            raw_summary = article.get("summary", "") or ""
            
            # Get multilingual summaries if available, fallback to single summary
            translations = article.get("translations", {})
            if not translations and raw_summary:
                # Fallback: use English summary for all languages
                clean_summary = self.deduplicate_text(raw_summary, max_sentences=3)[:400] or "No summary available."
                translations = {"en": clean_summary, "fr": clean_summary, "ar": clean_summary}
            
            categories[sport].append({
                "id": article.get("id", str(uuid.uuid4())),
                "title": article.get("title", ""),
                "url": article.get("url", ""),
                "source": article.get("source", ""),
                "published_date": article.get("published_date", ""),
                # Default summary (English)
                "summary": translations.get("en", self.deduplicate_text(raw_summary, max_sentences=3)[:400]) or "No summary available.",
                # Multilingual summaries for UI tabs
                "translations": {
                    "en": translations.get("en", self.deduplicate_text(raw_summary, max_sentences=3)[:400]) or "",
                    "fr": translations.get("fr", translations.get("en", self.deduplicate_text(raw_summary, max_sentences=3)[:400])) or "",
                    "ar": translations.get("ar", translations.get("en", self.deduplicate_text(raw_summary, max_sentences=3)[:400])) or "",
                },
                "importance_score": article.get("importance_score", 0),
                "keywords": article.get("keywords", []),
                "image_url": article.get("image_url"),
            })

        # Sort each category by importance
        for sport in categories:
            categories[sport].sort(
                key=lambda x: x["importance_score"], reverse=True
            )

        return dict(categories)

    def _build_trends_section(self, articles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Build trends and insights section."""
        trends = self._identify_trends(articles)
        keywords = self._extract_keywords(articles, top_k=15)

        return {
            "title": "Today's Trends",
            "trending_sports": trends["trending_sports"],
            "trending_sources": trends["trending_sources"],
            "top_keywords": keywords,
        }

    def _build_sources_section(self, articles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Build top sources insights section."""
        sources = self._aggregate_top_sources(articles)
        return {
            "title": "Source Performance",
            "description": "Top performing sources by article volume and credibility",
            "sources": sources[:10],
        }

    def _build_keywords_section(
        self, articles: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Build keywords and insights section."""
        keywords = self._extract_keywords(articles, top_k=20)
        return {
            "title": "Key Topics & Keywords",
            "description": "Most frequently mentioned topics",
            "keywords": keywords,
        }

    def _build_summaries_section(
        self, articles: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Build summaries digest section with multilingual support."""
        summaries = []
        for a in articles[:10]:
            raw = a.get("summary") or a.get("text") or ""
            clean = self.deduplicate_text(raw, max_sentences=3)
            summary_text = clean or "No summary available."
            
            # Get translations if available
            translations = a.get("translations", {})
            if not translations:
                translations = {"en": summary_text[:400], "fr": summary_text[:400], "ar": summary_text[:400]}
            
            summaries.append({
                "title": a.get("title", "Untitled"),
                "source": a.get("source", "Unknown"),
                "sport": a.get("sport", "General"),
                "summary": summary_text[:400],
                # Multilingual summaries for UI tabs
                "translations": {
                    "en": translations.get("en", summary_text[:400]) or "",
                    "fr": translations.get("fr", summary_text[:400]) or "",
                    "ar": translations.get("ar", summary_text[:400]) or "",
                },
                "importance": a.get("importance_score", 0),
                "image_url": a.get("image_url"),
            })
        return {
            "title": "Article Summaries",
            "description": "AI-generated summaries of today's most important articles",
            "items": summaries,
        }

    def _build_executive_summary(
        self, articles: List[Dict[str, Any]], lang: str = "en"
    ) -> Dict[str, Any]:
        """Generate an AI-powered executive summary from structured article data."""
        if not articles:
            return {"title": "Executive Summary", "text": "No articles available.", "lang": lang}

        # Multilingual labels
        labels = self._get_labels(lang)

        sports_count = Counter(a.get("sport", "General") for a in articles)
        sources_count = Counter(a.get("source", "Unknown") for a in articles)
        top_sport = sports_count.most_common(1)[0] if sports_count else ("General", 0)
        top_source = sources_count.most_common(1)[0] if sources_count else ("Unknown", 0)

        # Top headlines for summary
        top_headlines = [a.get("title", "") for a in articles[:3]]
        headlines_text = "; ".join(top_headlines)

        # Build executive summary text
        if lang == "fr":
            text = (
                f"La revue de presse sportive du jour couvre {len(articles)} articles "
                f"provenant de {len(sources_count)} sources différentes, "
                f"répartis sur {len(sports_count)} catégories sportives. "
                f"Le sport dominant est {top_sport[0]} avec {top_sport[1]} articles. "
                f"La source la plus active est {top_source[0]}. "
                f"Parmi les titres majeurs : {headlines_text}."
            )
        elif lang == "ar":
            text = (
                f"تغطي المراجعة الصحفية الرياضية اليوم {len(articles)} مقالة "
                f"من {len(sources_count)} مصادر مختلفة، "
                f"موزعة على {len(sports_count)} فئات رياضية. "
                f"الرياضة الأبرز هي {top_sport[0]} بـ {top_sport[1]} مقالة. "
                f"المصدر الأكثر نشاطًا هو {top_source[0]}. "
            )
        else:  # English default
            text = (
                f"Today's sports press review covers {len(articles)} articles "
                f"from {len(sources_count)} distinct sources, "
                f"spanning {len(sports_count)} sport categories. "
                f"The dominant sport is {top_sport[0]} with {top_sport[1]} articles. "
                f"The most active source is {top_source[0]}. "
                f"Key headlines: {headlines_text}."
            )

        return {
            "title": labels.get("executive_summary", "Executive Summary"),
            "text": text,
            "lang": lang,
            "stats": {
                "total_articles": len(articles),
                "total_sources": len(sources_count),
                "total_sports": len(sports_count),
                "dominant_sport": top_sport[0],
                "top_source": top_source[0],
            },
        }

    @staticmethod
    def _get_labels(lang: str = "en") -> Dict[str, str]:
        """Return section labels in the requested language."""
        labels_map = {
            "en": {
                "executive_summary": "Executive Summary",
                "headlines": "Breaking Headlines",
                "summaries": "Article Summaries",
                "trends": "Today's Trends",
                "top_sources": "Source Performance",
                "keywords": "Key Topics & Keywords",
                "by_sport": "Articles by Sport",
            },
            "fr": {
                "executive_summary": "Résumé Exécutif",
                "headlines": "Titres Principaux",
                "summaries": "Résumés des Articles",
                "trends": "Tendances du Jour",
                "top_sources": "Performance des Sources",
                "keywords": "Sujets & Mots-clés",
                "by_sport": "Articles par Sport",
            },
            "ar": {
                "executive_summary": "ملخص تنفيذي",
                "headlines": "العناوين الرئيسية",
                "summaries": "ملخصات المقالات",
                "trends": "اتجاهات اليوم",
                "top_sources": "أداء المصادر",
                "keywords": "المواضيع والكلمات المفتاحية",
                "by_sport": "مقالات حسب الرياضة",
            },
        }
        return labels_map.get(lang, labels_map["en"])

    # ──────────────────────────────────────────────────────
    # REVIEW FORMATTING
    # ──────────────────────────────────────────────────────

    def format_review(self, articles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Format review data into comprehensive structured sections."""
        formatted_articles = []

        for art in articles:
            # Fix: Mapping fields from Person 3/4 pipeline output
            sport = art.get("sport_category") or art.get("sport") or "General"
            
            summary = art.get("summary") or art.get("content") or ""
            clean_summary = self.deduplicate_text(summary, max_sentences=3)
            if len(clean_summary) < 20:
                content = art.get("content", "")
                clean_summary = self.deduplicate_text(content, max_sentences=3) if content else "No summary available."

            # Extract or set default translations
            translations = art.get("translations", {})
            if not translations:
                # If translations are not available from pipeline, fallback to English text
                translations = {
                    "en": clean_summary[:400] or "No summary available.",
                    "fr": clean_summary[:400] or "No summary available.",
                    "ar": clean_summary[:400] or "No summary available."
                }

            formatted_art = {
                "id": str(uuid.uuid4()),
                "title": art.get("title", "Untitled"),
                "url": art.get("url", art.get("article_url", "#")),
                "source": art.get("source", "Unknown"),
                "published_date": art.get(
                    "published_date", datetime.date.today().isoformat()
                ),
                "sport": sport,
                "summary": (clean_summary or "No summary available.")[:400],
                "translations": translations,
                "full_content": art.get("content", ""),
                "keywords": art.get("keywords", [sport.lower()]),
                "importance_score": art.get("importance_score", 0.0),
                "credibility": art.get("credibility_score", art.get("credibility", 0.75)),
                "langue": art.get("language", "en"),
                "image_url": art.get("image_url") or None,
            }
            formatted_articles.append(formatted_art)

        today = datetime.date.today()
        review_id = str(uuid.uuid4())
        now_iso = datetime.datetime.now().isoformat()

        review_data = {
            "id": review_id,
            "title": f"Daily Sports Review — {today.strftime('%B %d, %Y')}",
            "date": today.isoformat(),
            "generated_at": now_iso,
            # ── Structured Sections ──
            "sections": {
                "executive_summary": self._build_executive_summary(formatted_articles),
                "headlines": self._build_headlines_section(formatted_articles),
                "summaries": self._build_summaries_section(formatted_articles),
                "by_sport": self._build_sports_sections(formatted_articles),
                "trends": self._build_trends_section(formatted_articles),
                "top_sources": self._build_sources_section(formatted_articles),
                "keywords": self._build_keywords_section(formatted_articles),
            },
            # ── Legacy fields for backward compatibility ──
            "highlights": [a["title"] for a in formatted_articles[:5]],
            "top_headlines": [a["title"] for a in formatted_articles[:5]],
            "categories": self._build_sports_sections(formatted_articles),
            "articles": formatted_articles,
            # ── Metadata & statistics ──
            "metadata": {
                "total_articles": len(formatted_articles),
                "sources_count": len(
                    set(a.get("source", "") for a in formatted_articles)
                ),
                "categories_count": len(
                    set(a.get("sport", "") for a in formatted_articles)
                ),
            },
            "pdf_path": f"review_{today.isoformat()}.pdf",
        }
        return review_data

    # ──────────────────────────────────────────────────────
    # GENERATION PIPELINE
    # ──────────────────────────────────────────────────────

    def generate_review(self, sport: Optional[str] = None) -> Dict[str, Any]:
        """Generate structured review from REAL scraped and filtered data."""
        logger.info("=" * 60)
        logger.info(f"📰 STARTING REVIEW GENERATION: {sport if sport else 'ALL SPORTS'}")
        logger.info("=" * 60)

        # ── Step 1: Article Retrieval ──
        # If sport is requested but we have no data, OR if no sport requested (Force refresh)
        if not self._all_processed_articles or not sport or sport.lower() == "all sports":
            logger.info("Step 1/3 — Running full scraping & NLP pipeline...")
            # This calls Persons 1, 2, 3, 4 modules automatically
            self._all_processed_articles = run_scraping_pipeline()
        else:
            logger.info("Step 1/3 — Using cached processed articles for sport filtering...")

        articles_to_process = self._all_processed_articles

        if not articles_to_process:
            logger.error("❌ No articles available in pipeline.")
            return {}

        # ── Step 2: Sport Filtering (Backend Level) ──
        if sport and sport.lower() != "all sports":
            # Match against 'sport_category' (Person 3 output)
            available_sports = set(a.get("sport_category", "Unknown") for a in articles_to_process)
            logger.info(f"📊 Available sports in data: {available_sports}")
            
            target = sport.lower().strip()
            filtered = []
            for a in articles_to_process:
                cat = a.get("sport_category", "").lower().strip()
                # Ultra-flexible match
                is_match = (
                    cat == target or 
                    (target == "football" and cat in ["foot", "soccer", "football"]) or
                    (target == "basketball" and cat in ["basket", "basketball"]) or
                    (target == "e-sport" and cat in ["esport", "gaming", "e-sport"]) or
                    (len(cat) >= 4 and cat[:4] == target[:4]) # Matches "Tennis" and "TENN"
                )
                if is_match:
                    filtered.append(a)
            
            logger.info(f"🎯 Filtered to {len(filtered)} articles for sport: {sport}")
            articles_to_process = filtered

        # ── Step 3: Selection & Formatting ──
        logger.info(f"✅ Processing {len(articles_to_process)} articles")
        logger.info("Step 2/3 — Selecting and ranking top articles...")
        top_articles = self.select_top_articles(articles_to_process, limit=25)

        logger.info("Step 3/3 — Structuring review into sections...")
        review = self.format_review(top_articles)
        
        # ── Caching & Metadata ──
        if sport and sport.lower() != "all sports":
            review["title"] = f"Revue de presse : {sport}"
            self._sport_reviews[sport.lower()] = review
        else:
            self._latest_review = review
            # Clear sport cache on full refresh to ensure consistency
            self._sport_reviews = {}

        # Track history (only for full reviews)
        if not sport or sport.lower() == "all sports":
            today = datetime.date.today().isoformat()
            self._review_cache[today] = review
            self._generation_count += 1
            self._last_generated_at = datetime.datetime.now().isoformat()

            history_entry = {
                "id": review["id"],
                "title": review["title"],
                "date": review["date"],
                "generated_at": review["generated_at"],
                "total_articles": review["metadata"]["total_articles"],
                "sources_count": review["metadata"]["sources_count"],
                "categories_count": review["metadata"]["categories_count"],
            }
            self._review_history.insert(0, history_entry)
            self._review_history = self._review_history[:30]

        total = review.get("metadata", {}).get("total_articles", 0)
        
        # DEBUG: Log all categories found
        all_cats = Counter(a.get("sport_category", "Unknown") for a in (self._all_processed_articles or []))
        logger.info(f"📊 SYSTEM-WIDE SPORT DISTRIBUTION: {dict(all_cats)}")
        
        logger.info(f"✅ Review ready: {total} articles")
        logger.info("=" * 60)

        return review

    # ──────────────────────────────────────────────────────
    # GETTERS
    # ──────────────────────────────────────────────────────

    def get_latest_review(self, sport: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """Get the cached latest review (optionally for a specific sport)."""
        if sport and sport.lower() != "all sports":
            return self._sport_reviews.get(sport.lower())
        return self._latest_review

    def get_review_by_date(self, date_str: str) -> Optional[Dict[str, Any]]:
        """Get review for a specific date if cached."""
        return self._review_cache.get(date_str)

    def get_review_history(self) -> List[Dict[str, Any]]:
        """Get list of all generated reviews (metadata only)."""
        return self._review_history

    def get_generation_stats(self) -> Dict[str, Any]:
        """Get review generation statistics."""
        return {
            "total_generations": self._generation_count,
            "last_generated_at": self._last_generated_at,
            "cached_dates": list(self._review_cache.keys()),
            "history_count": len(self._review_history),
        }
