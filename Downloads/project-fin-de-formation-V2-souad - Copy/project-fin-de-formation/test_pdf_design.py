"""Quick test: generate a sample PDF with mock data to validate the design."""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from backend.services.export_service import ExportService

# Mock review data matching the real structure
mock_review = {
    "id": "test-001",
    "title": "Daily Sports Review — May 05, 2026",
    "date": "2026-05-05",
    "generated_at": "2026-05-05T14:00:00",
    "metadata": {
        "total_articles": 18,
        "sources_count": 6,
        "categories_count": 4,
    },
    "highlights": [
        "Champions League: PSG advances to semifinals with dramatic late goal",
        "NBA Playoffs: Lakers defeat Celtics 112-108 in overtime thriller",
        "Roland Garros: Djokovic withdraws due to knee injury concerns",
        "Formula 1: Verstappen dominates Monaco GP qualifying",
        "Rugby World Cup: France announces squad for upcoming tournament",
    ],
    "sections": {
        "executive_summary": {
            "title": "Executive Summary",
            "text": (
                "Today's sports press review covers 18 articles from 6 distinct sources, "
                "spanning 4 sport categories. The dominant sport is Football with 8 articles. "
                "The most active source is L'Equipe. Key headlines: Champions League drama, "
                "NBA Playoffs update, and Roland Garros withdrawal news."
            ),
            "stats": {
                "total_articles": 18,
                "total_sources": 6,
                "total_sports": 4,
                "dominant_sport": "Football",
                "top_source": "L'Equipe",
            },
        },
        "trends": {
            "title": "Today's Trends",
            "trending_sports": [
                {"sport": "Football", "count": 8},
                {"sport": "Basketball", "count": 5},
                {"sport": "Tennis", "count": 3},
                {"sport": "Rugby", "count": 2},
            ],
            "trending_sources": [
                {"source": "L'Equipe", "count": 6},
                {"source": "ESPN", "count": 4},
                {"source": "BBC Sport", "count": 3},
                {"source": "The Athletic", "count": 3},
                {"source": "RMC Sport", "count": 2},
            ],
            "top_keywords": [
                {"keyword": "champions league", "count": 5},
                {"keyword": "playoffs", "count": 4},
                {"keyword": "transfer", "count": 3},
                {"keyword": "injury", "count": 3},
                {"keyword": "qualifying", "count": 2},
                {"keyword": "semifinals", "count": 2},
                {"keyword": "contract", "count": 2},
                {"keyword": "record", "count": 2},
                {"keyword": "victory", "count": 2},
                {"keyword": "debut", "count": 1},
            ],
        },
    },
    "categories": {
        "Football": [
            {
                "title": "Champions League: PSG advances with dramatic late winner",
                "source": "L'Equipe",
                "published_date": "2026-05-05",
                "importance_score": 0.95,
                "summary": "Paris Saint-Germain secured their place in the Champions League semifinals with a stunning 3-2 victory. A last-minute goal from Dembele sealed the dramatic comeback against Bayern Munich at the Parc des Princes.",
            },
            {
                "title": "Ligue 1: Marseille closes gap on leaders with crucial win",
                "source": "RMC Sport",
                "published_date": "2026-05-05",
                "importance_score": 0.72,
                "summary": "Olympique de Marseille moved within three points of the Ligue 1 leaders after a hard-fought 2-1 victory over Lyon at the Velodrome. The result keeps the title race alive heading into the final weeks.",
            },
            {
                "title": "Transfer Market: Real Madrid targets young French talent",
                "source": "The Athletic",
                "published_date": "2026-05-04",
                "importance_score": 0.65,
                "summary": "Real Madrid are reportedly in advanced negotiations to sign a promising young midfielder from the French academy system. The deal could be worth up to 80 million euros.",
            },
        ],
        "Basketball": [
            {
                "title": "NBA Playoffs: Lakers defeat Celtics 112-108 in overtime",
                "source": "ESPN",
                "published_date": "2026-05-05",
                "importance_score": 0.92,
                "summary": "The Los Angeles Lakers took a 2-1 series lead with a dramatic overtime victory against the Boston Celtics. LeBron James scored 38 points and delivered a clutch performance in the extra period.",
            },
            {
                "title": "EuroLeague: Barcelona dominates Olympiacos in semifinal",
                "source": "ESPN",
                "published_date": "2026-05-05",
                "importance_score": 0.68,
                "summary": "FC Barcelona Basketball cruised to a convincing 88-72 victory over Olympiacos in the EuroLeague semifinal, booking their place in the championship game.",
            },
        ],
        "Tennis": [
            {
                "title": "Roland Garros: Djokovic withdraws due to knee injury",
                "source": "BBC Sport",
                "published_date": "2026-05-05",
                "importance_score": 0.88,
                "summary": "Novak Djokovic has officially withdrawn from Roland Garros citing persistent knee problems. The Serbian star's absence opens up the draw significantly for other contenders.",
            },
        ],
        "Rugby": [
            {
                "title": "Rugby World Cup: France announces tournament squad",
                "source": "L'Equipe",
                "published_date": "2026-05-04",
                "importance_score": 0.75,
                "summary": "The French Rugby Federation has announced a 33-man squad for the upcoming Rugby World Cup. Several young players have been included alongside experienced veterans.",
            },
        ],
    },
    "articles": [],
}

if __name__ == "__main__":
    svc = ExportService(output_dir="static_exports")
    fname = svc.generate_pdf(mock_review, "test_design.pdf")
    path = svc.get_export_path(fname)
    print(f"\n[OK] PDF generated successfully: {path}")
    print(f"   File size: {os.path.getsize(path):,} bytes")
    print(f"\n   Open it to review the new design!")
