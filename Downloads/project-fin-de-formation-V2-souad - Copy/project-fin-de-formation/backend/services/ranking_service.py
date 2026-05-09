from ai_agent.ranking import score_importance

def get_article_score(article_data: dict):
    """
    Calculates a real journalistic score for an article.
    Expects a dict with 'title' and 'content'.
    """
    if isinstance(article_data, str):
        # Fallback if raw text is passed
        article_data = {"title": "", "content": article_data}
        
    score = score_importance(article_data)

    return {
        "success": True,
        "score": score,
        "label": "High Importance" if score > 75 else "Standard"
    }

    #hafsa