from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.controllers.article_controller import ArticleController
from backend.database.db import get_db

router = APIRouter(prefix="/articles", tags=["articles"])
controller = ArticleController()


@router.get("")
def get_articles(sport: str = None, db: Session = Depends(get_db)):
    return {"articles": controller.list_articles(db, sport_cat=sport)}

@router.put("/{article_id}/summary")
def update_summary(article_id: int, summary_data: dict, db: Session = Depends(get_db)):
    new_summary = summary_data.get("summary")
    updated = controller.update_article_summary(db, article_id, new_summary)
    if not updated:
        return {"status": "error", "message": "Article not found"}
    return {"status": "success", "article": updated}
