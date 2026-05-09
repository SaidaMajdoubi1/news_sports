"""
Dashboard Analytics Service — Person 5 Module (Upgraded)
Provides KPI metrics, charts data, trending analysis, filtering capabilities,
review timeline, and export history analytics for the press review dashboard.
"""

import logging
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from collections import Counter, defaultdict

logger = logging.getLogger(__name__)


class DashboardService:
    """Aggregates analytics and KPI data from reviews and articles."""

    _instance = None

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._cached_stats = {}
        self._cache_timestamp = None
        self._cache_ttl_seconds = 300  # 5 minute cache
        self._initialized = True

    def _is_cache_valid(self) -> bool:
        """Check if cached data is still valid."""
        if not self._cache_timestamp:
            return False
        age = (datetime.now() - self._cache_timestamp).total_seconds()
        return age < self._cache_ttl_seconds

    # ──────────────────────────────────────────────────────
    # KPI CARDS
    # ──────────────────────────────────────────────────────

    def get_kpi_cards(self, articles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Generate KPI card data for dashboard display."""
        if not articles:
            return {
                "total_articles": 0,
                "active_sources": 0,
                "top_sport": "N/A",
                "categories_count": 0,
            }

        sources = set(a.get("source", "Unknown") for a in articles)
        sports = Counter(a.get("sport", "General") for a in articles)

        return {
            "total_articles": len(articles),
            "active_sources": len(sources),
            "top_sport": sports.most_common(1)[0][0] if sports else "General",
            "categories_count": len(sports),
        }

    # ──────────────────────────────────────────────────────
    # ARTICLE VOLUME STATS
    # ──────────────────────────────────────────────────────

    def get_article_volume_stats(
        self,
        articles: List[Dict[str, Any]],
        time_window: str = "today",
    ) -> Dict[str, Any]:
        """Generate article volume statistics over time."""
        if not articles:
            return {
                "total": 0,
                "by_hour": {},
                "by_source": {},
                "trend": "stable",
            }

        by_source = Counter(a.get("source", "Unknown") for a in articles)

        by_hour: Dict[str, int] = defaultdict(int)
        for article in articles:
            try:
                pub_date = article.get("published_date", "")
                if pub_date:
                    day = pub_date.split("T")[0] if "T" in pub_date else pub_date
                    by_hour[day] += 1
            except Exception:
                pass

        return {
            "total": len(articles),
            "by_source": dict(by_source.most_common(10)),
            "by_hour": dict(sorted(by_hour.items())),
            "time_window": time_window,
            "trend": "increasing" if len(articles) > 5 else "stable",
        }

    # ──────────────────────────────────────────────────────
    # SOURCE DISTRIBUTION
    # ──────────────────────────────────────────────────────

    def get_source_distribution(
        self, articles: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Generate source distribution analytics for charts."""
        if not articles:
            return {
                "total_sources": 0,
                "sources": [],
                "avg_articles_per_source": 0,
            }

        sources_count = Counter(a.get("source", "Unknown") for a in articles)

        sources_data = []
        for source, count in sources_count.most_common(15):
            source_articles = [a for a in articles if a.get("source") == source]
            avg_cred = sum(a.get("credibility", 0.75) for a in source_articles) / len(source_articles)
            
            sources_data.append({
                "name": source,
                "article_count": count,
                "percentage": round((count / len(articles)) * 100, 1),
                "credibility": round(avg_cred * 100, 1),
            })

        return {
            "total_sources": len(sources_count),
            "sources": sources_data,
            "avg_articles_per_source": (
                round(len(articles) / len(sources_count), 1) if sources_count else 0
            ),
        }

    # ──────────────────────────────────────────────────────
    # TRENDING TOPICS
    # ──────────────────────────────────────────────────────

    def get_trending_topics(
        self, articles: List[Dict[str, Any]], top_k: int = 15
    ) -> Dict[str, Any]:
        """Extract trending topics and keywords from articles."""
        if not articles:
            return {
                "trending_keywords": [],
                "trending_entities": [],
                "total_unique_keywords": 0,
            }

        keyword_freq: Counter = Counter()
        entities: Counter = Counter()

        for article in articles:
            # Use pre-extracted keywords from NLP (Person 3)
            keywords = article.get("keywords", [])
            if isinstance(keywords, list):
                for kw in keywords:
                    if isinstance(kw, str) and len(kw) > 2:
                        keyword_freq[kw.lower()] += 1

            # Extract from title (entities)
            title = article.get("title", "").lower()
            words = title.split()
            for word in words:
                clean_word = word.strip(".,;:!?\"'()")
                if len(clean_word) > 4 and clean_word not in {
                    "sports", "today", "match", "game", "news",
                    "about", "their", "after", "which", "could",
                }:
                    entities[clean_word] += 1

        trending_keywords = [
            {"keyword": k, "frequency": v}
            for k, v in keyword_freq.most_common(top_k)
        ]

        trending_entities = [
            {"entity": e, "mentions": v}
            for e, v in entities.most_common(top_k)
        ]

        return {
            "trending_keywords": trending_keywords,
            "trending_entities": trending_entities,
            "total_unique_keywords": len(keyword_freq),
        }

    # ──────────────────────────────────────────────────────
    # SPORT ANALYTICS
    # ──────────────────────────────────────────────────────

    def get_sport_analytics(
        self, articles: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Generate sport category analytics."""
        if not articles:
            return {"total_sports": 0, "sports": [], "distribution": {}}

        sports_count = Counter(a.get("sport", "General") for a in articles)

        sports_data = []
        for sport, count in sports_count.most_common():
            sport_articles = [a for a in articles if a.get("sport") == sport]
            sports_data.append({
                "sport": sport,
                "article_count": count,
                "percentage": round((count / len(articles)) * 100, 1),
                "top_sources": [
                    list(item)
                    for item in Counter(
                        a.get("source", "Unknown") for a in sport_articles
                    ).most_common(3)
                ],
            })

        return {
            "total_sports": len(sports_count),
            "sports": sports_data,
            "distribution": dict(sports_count),
        }


    # ──────────────────────────────────────────────────────
    # FILTERS DATA
    # ──────────────────────────────────────────────────────

    def get_filters_data(self, articles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Get available filter options."""
        if not articles:
            return {
                "available_sources": [],
                "available_sports": [],
                "date_range": {"min": "", "max": ""},
            }

        sources = sorted(set(a.get("source", "Unknown") for a in articles if a.get("source")))
        sports = sorted(set((a.get("sport") or a.get("sport_category") or "Général") for a in articles))

        dates: List[str] = []
        for article in articles:
            date = article.get("published_date", "")
            if date:
                dates.append(date.split("T")[0] if "T" in date else date)
        dates = sorted(set(dates))

        credibility_scores = [a.get("credibility", 0.75) for a in articles]

        return {
            "available_sources": sources,
            "available_sports": sports,
            "date_range": {
                "min": dates[0] if dates else "",
                "max": dates[-1] if dates else "",
            },
        }

    # ──────────────────────────────────────────────────────
    # COMPLETE DASHBOARD DATA
    # ──────────────────────────────────────────────────────

    def get_credibility_distribution(self, articles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Categorize articles by credibility levels."""
        dist = {"high": 0, "medium": 0, "low": 0}
        for a in articles:
            score = a.get("credibility", 0.75)
            if score >= 0.8: dist["high"] += 1
            elif score >= 0.5: dist["medium"] += 1
            else: dist["low"] += 1
        return {"distribution": dist}

    # ──────────────────────────────────────────────────────
    # COMPLETE DASHBOARD DATA
    # ──────────────────────────────────────────────────────

    def get_dashboard_data(self, review_data: Dict[str, Any]) -> Dict[str, Any]:
        """Generate complete dashboard data from a review."""
        articles = review_data.get("articles", [])

        logger.info(
            f"Generating dashboard data for {len(articles)} articles..."
        )

        dashboard_data = {
            "timestamp": datetime.now().isoformat(),
            "article_count": len(articles),
            # KPI Cards
            "kpis": self.get_kpi_cards(articles),
            # Charts data
            "article_volume": self.get_article_volume_stats(articles),
            "source_distribution": self.get_source_distribution(articles),
            "sport_analytics": self.get_sport_analytics(articles),
            "credibility": self.get_credibility_distribution(articles),
            # Analytics
            "trending": self.get_trending_topics(articles),
            # Filters
            "filters": self.get_filters_data(articles),
            # Summary
            "summary": {
                "generated_date": review_data.get("date", ""),
                "total_sources": review_data.get("metadata", {}).get(
                    "sources_count", 0
                ),
                "total_categories": review_data.get("metadata", {}).get(
                    "categories_count", 0
                ),
            },
            # Add recent articles for the dashboard table
            "recent_articles": articles[:50]
        }

        return dashboard_data

    # ──────────────────────────────────────────────────────
    # FILTER ARTICLES
    # ──────────────────────────────────────────────────────

    def filter_articles(
        self,
        articles: List[Dict[str, Any]],
        source: Optional[str] = None,
        sport: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Filter articles based on criteria."""
        filtered = articles
        if source:
            filtered = [
                a for a in filtered if a.get("source") == source
            ]
        if sport:
            filtered = [
                a for a in filtered if (a.get("sport") == sport or a.get("sport_category") == sport)
            ]
        return filtered
