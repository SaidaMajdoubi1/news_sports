from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import List, Dict
from backend.database.db import get_db
from backend.database.models import Article, Source, Sport

router = APIRouter(prefix="/stats", tags=["stats"])

@router.get("/")
def get_dashboard_stats(db: Session = Depends(get_db)):
    """
    Récupère les statistiques réelles pour le dashboard Admin.
    """
    try:
        # 1. Total articles
        total_articles = db.query(func.count(Article.id)).scalar() or 0

        # 2. Sources actives
        active_sources = db.query(func.count(Source.id)).filter(Source.is_active == True).scalar() or 0

        # 3. Score IA Moyen
        avg_score = db.query(func.avg(Article.importance_score)).scalar() or 0.0
        # On arrondit pour un affichage propre (ex: 75.5)
        average_ai_score = round(float(avg_score), 1)

        # 4. Sports couverts
        covered_sports = db.query(func.count(func.distinct(Article.sport_category))).scalar() or 0

        # 5. Articles collectés sur les 7 derniers jours
        articles_last_7_days = []
        today = datetime.now().date()
        
        for i in range(6, -1, -1):
            target_date = today - timedelta(days=i)
            # Comptage des articles pour cette date spécifique
            count = db.query(func.count(Article.id))\
                      .filter(func.date(Article.collected_at) == target_date)\
                      .scalar() or 0
            
            articles_last_7_days.append({
                "date": target_date.strftime("%Y-%m-%d"),
                "count": count
            })

        return {
            "total_articles": total_articles,
            "active_sources": active_sources,
            "average_ai_score": average_ai_score,
            "covered_sports": covered_sports,
            "articles_last_7_days": articles_last_7_days
        }

    except Exception as e:
        return {
            "error": f"Erreur lors du calcul des stats : {str(e)}",
            "total_articles": 0,
            "active_sources": 0,
            "average_ai_score": 0,
            "covered_sports": 0,
            "articles_last_7_days": []
        }
