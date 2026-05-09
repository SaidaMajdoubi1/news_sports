from sqlalchemy.orm import Session
from backend.database.models import Article

class ArticleController:
    def __init__(self):
        pass

    def list_articles(self, db: Session, sport_cat: str = None):
        """Récupère la liste des articles avec filtrage optionnel par sport."""
        query = db.query(Article)
        if sport_cat:
            query = query.filter(Article.sport_category == sport_cat)
        return query.order_by(Article.collected_at.desc()).all()

    def get_article(self, db: Session, article_id: int):
        """Récupère un article spécifique par son ID."""
        return db.query(Article).filter(Article.id == article_id).first()

    def update_article_summary(self, db: Session, article_id: int, new_summary: str):
        """Met à jour le résumé d'un article spécifique."""
        article = self.get_article(db, article_id)
        if article:
            article.content = new_summary # Dans ce projet, 'content' semble être utilisé pour le résumé affiché
            db.commit()
            db.refresh(article)
            return article
        return None
