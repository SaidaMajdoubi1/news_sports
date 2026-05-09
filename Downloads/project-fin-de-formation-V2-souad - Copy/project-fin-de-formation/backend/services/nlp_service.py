from typing import List, Dict, Optional
import re
from langdetect import detect
from collections import Counter
from .summarize_service import summarize_text as ai_summarize_text
from .summarize_service import summarize_text_multilingual as ai_summarize_multilingual

def detect_language(text: str) -> str:
    """Détecte la langue du texte (fr, en, ar, etc.)."""
    try:
        if not text or len(text) < 20:
            return "unknown"
        return detect(text)
    except:
        return "unknown"

def summarize_text(text: str, sentences_count: int = 3) -> str:
    """Relaye la demande au service de résumé IA."""
    return ai_summarize_text(text)

def summarize_text_multilingual(text: str) -> Dict[str, str]:
    """Génère des résumés multilingues (EN, FR, AR)."""
    return ai_summarize_multilingual(text)

def extract_keywords(text: str, top_n: int = 5) -> List[str]:
    """Extrait les mots-clés les plus fréquents."""
    if not text:
        return []
    
    words = re.findall(r'\w+', text.lower())
    stop_words = {"plus", "fait", "être", "avoir", "cette", "après", "selon", "dont", "avec", "pour", "dans"}
    
    filtered_words = [w for w in words if w not in stop_words and len(w) > 3]
    counts = Counter(filtered_words)
    return [word for word, count in counts.most_common(top_n)]

def classify_sport(text: str, title: str = "") -> str:
    """
    Classe l'article avec gestion du multi-langue (FR, EN, AR) 
    et résolution des ambiguïtés (Football/Soccer/Rugby/Golf).
    Analyse le titre et le contenu pour plus de précision.
    """
    # 1. Nettoyage et préparation
    full_text = f"{title} {text}".lower()
    text = full_text
    
    categories = {
        "Football": [
            "football", "foot", "soccer", "calcio", "fútbol", "futebol", "psg", "real madrid", "barcelona", "juventus", "milan", "benfica", "bayern", 
            "ligue 1", "la liga", "premier league", "serie a", "bundesliga", "champions league", "coupe du monde", "world cup", "copa del mundo", "coppa del mondo", "copa do mundo",
            "fifa", "uefa", "mercato", "match", "goal", "gol", "كرة القدم", "مباراة", "منتخب", "كأس العالم", "هداف", "نادي", "البطولة"
        ],
        "Tennis": [
            "tennis", "atp", "wta", "roland garros", "wimbledon", "raquette", "racket", "racchetta", "raqueta", "set", "tie-break", "grand chelem", "grand slam", "كرة المضرب"
        ],
        "Basketball": [
            "basketball", "basket-ball", "basket", "nba", "baloncesto", "pallacanestro", "basquetebol", "fiba", "dunk", "lebron", "curry", "panier", "basket", "كرة السلة"
        ],
        "Rugby": [
            "rugby", "top 14", "all blacks", "xv", "nfl", "super bowl", "touchdown", "quarterback", "american football", "fútbol americano", "football americano", "futebol americano", "الرغبي", "كرة القدم الأمريكية"
        ],
        "Cyclisme": [
            "cyclisme", "cycling", "ciclismo", "vélo", "bike", "bicicleta", "tour de france", "giro", "vuelta", "peloton", "vtt", "mtb", "سباق الدراجات"
        ],
        "Athlétisme": [
            "athlétisme", "athletics", "atletica", "atletismo", "marathon", "maratón", "maratona", "100m", "saut", "jump", "salto", "ألعاب القوى", "سباق", "ماراثون"
        ],
        "Natation": [
            "natation", "swimming", "nuoto", "natación", "natacao", "piscine", "pool", "piscina", "nage", "swim", "سباحة", "حوض سباحة"
        ],
        "Handball": [
            "handball", "pallamano", "balonmano", "andebol", "hand", "pivot", "كرة اليد"
        ],
        "Volleyball": [
            "volleyball", "volley", "pallavolo", "voleibol", "smash", "الكرة الطائرة"
        ],
        "Sports Mécaniques": [
            "f1", "formule 1", "formula 1", "grand prix", "gp", "ferrari", "moto", "motogp", "rallye", "dakar", "سباق فورمولا", "سباق الدراجات النارية"
        ],
        "Combat": [
            "boxe", "boxing", "mma", "ufc", "fight", "combat", "lotta", "lucha", "luta", "judo", "karate", "ملاكمة", "نزال", "فنون قتالية"
        ],
        "Golf": [
            "golf", "putt", "green", "swing", "birdie", "masters", "dp world tour", "غولف"
        ],
        "Hockey": [
            "hockey", "nhl", "puck", "ice", "hielo", "ghiaccio", "gelo", "هوكي"
        ],
        "Équitation": [
            "équitation", "equestrian", "ippica", "hípica", "cheval", "horse", "cavallo", "caballo", "cavalo", "jockey", "hippisme", "turf", "ascot", "longchamp", "guineas", "classic", "hippique", "فروسية", "سباق الخيل", "خيل", "جوكى"
        ],
        "E-sport": [
            "e-sport", "esports", "gaming", "league of legends", "valorant", "fifa", "twitch", "streaming", "رياضة إلكترونية"
        ],
        "Ski": [
            "ski", "sci", "esquí", "neige", "snow", "neve", "nieve", "slalom", "تزلج", "تزحلق"
        ]
    }
    
    scores = {cat: 0 for cat in categories}
    for cat, keywords in categories.items():
        for kw in keywords:
            # Recherche de mots entiers avec \b pour plus de précision
            # Note: \b fonctionne moins bien avec l'arabe, donc on check l'existence simple pour l'arabe
            is_arabic = any('\u0600' <= c <= '\u06FF' for c in kw)
            
            if is_arabic:
                if kw in text:
                    scores[cat] += text.count(kw) * 2 # On sur-pondère l'arabe si présent
            else:
                if re.search(rf'\b{re.escape(kw)}\b', text):
                    scores[cat] += text.count(kw)
    
    best_cat = max(scores, key=scores.get)
    return best_cat if scores[best_cat] > 0 else "Autre"

def score_importance(article: Dict) -> int:
    """
    Calcul du score d'importance journalistique professionnel (0-100).
    Analyse le titre et le contenu pour déterminer la pertinence.
    """
    total_score = 0
    title = article.get("title", "").strip().lower()
    content = article.get("content", "").strip().lower()
    full_text = f"{title} {content}"
    
    # 1. Facteurs d'urgence (Max 30)
    urgent_keywords = {
        "urgent": 30, "breaking": 30, "alerte": 25, "officiel": 25, 
        "confiance": 10, "exclu": 20, "direct": 15, "live": 15
    }
    for kw, bonus in urgent_keywords.items():
        if kw in title: # Double bonus if in title
            total_score += bonus
            break
        elif kw in content[:200]:
            total_score += bonus / 2
            break

    # 2. Impact Sportif & Compétition (Max 30)
    impact_keywords = {
        "record": 10, "transfert": 20, "mercato": 15, "finale": 25, 
        "champion": 20, "victoire": 10, "défaite": 10, "médaille": 25,
        "jo 2024": 30, "olympiques": 25, "ballon d'or": 30
    }
    for kw, bonus in impact_keywords.items():
        if kw in full_text:
            total_score += bonus

    # 3. Notoriété des Entités (Max 25)
    famous = [
        "psg", "real madrid", "mbappe", "messi", "ronaldo", "om", 
        "nba", "lebron", "curry", "djokovic", "nadal", "alcaraz"
    ]
    entity_hits = sum(1 for entity in famous if entity in full_text)
    total_score += min(entity_hits * 7, 25)

    # 4. Qualité du Titre (Max 10)
    if "!" in title: total_score += 5
    if len(title) > 50: total_score += 5
    
    # 5. Richesse du contenu (Max 10)
    content_len = len(content)
    if content_len > 1500:
        total_score += 10
    elif content_len > 500:
        total_score += 5
    
    # Normalisation finale
    return int(min(total_score, 100))