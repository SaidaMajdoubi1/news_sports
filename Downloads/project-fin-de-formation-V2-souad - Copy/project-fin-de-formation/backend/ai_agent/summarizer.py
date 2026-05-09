from ..services.nlp_service import summarize_text, summarize_text_multilingual

def summarize_article(text: str, include_translations: bool = True) -> str:
    """
    Module faisant appel au service NLP pour résumer l'article.
    Returns the primary summary text.
    """
    return summarize_text(text)

def summarize_article_with_translations(text: str) -> dict:
    """
    Module faisant appel au service NLP pour résumer l'article avec traductions.
    Returns a dict with 'summary' (primary) and 'translations' (multilingual).
    """
    translations = summarize_text_multilingual(text)
    return {
        "summary": translations.get("en", ""),
        "translations": translations
    }