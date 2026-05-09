
import os
import sys

# Ajouter le dossier parent au path pour importer les modules backend
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from backend.database.db import SessionLocal
from backend.database.models import Article, Sport
from backend.services.nlp_service import classify_sport

def fix_all_classifications():
    db = SessionLocal()
    try:
        print("[FIX] Déchargement des sports existants...")
        sports = db.query(Sport).all()
        sports_map = {s.nom.lower(): s.id for s in sports}

        articles = db.query(Article).all()
        print(f"[FIX] {len(articles)} articles à vérifier.")

        updated_count = 0
        for art in articles:
            old_cat = art.sport_category
            new_cat = classify_sport(art.content or art.title)

            if new_cat != old_cat:
                # Vérifier si le nouveau sport existe en base, sinon le créer
                if new_cat.lower() not in sports_map:
                    print(f"[FIX] Création du sport : {new_cat}")
                    new_sport = Sport(nom=new_cat)
                    db.add(new_sport)
                    db.flush()
                    sports_map[new_cat.lower()] = new_sport.id
                
                art.sport_category = new_cat
                art.sport_id = sports_map[new_cat.lower()]
                updated_count += 1
                if updated_count % 50 == 0:
                    print(f"[FIX] {updated_count} articles mis à jour...")

        db.commit()
        print(f"[SUCCESS] Terminé ! {updated_count} articles ont été re-classés correctement.")

    except Exception as e:
        db.rollback()
        print(f"[ERROR] {e}")
    finally:
        db.close()

if __name__ == "__main__":
    fix_all_classifications()
