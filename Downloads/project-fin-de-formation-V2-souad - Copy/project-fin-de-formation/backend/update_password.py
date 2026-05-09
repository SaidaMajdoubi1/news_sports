import sys
import os

# Add the current directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from backend.database.db import SessionLocal
from backend.database.models import User
from backend.core.security import hash_password

def update_password(email, new_password):
    db: Session = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            print(f"User with email {email} not found.")
            return

        user.password_hash = hash_password(new_password)
        db.commit()
        print(f"Password for user '{email}' updated successfully!")
        
    except Exception as e:
        db.rollback()
        print(f"Error updating password: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Update user password.")
    parser.add_argument("--email", required=True, help="Email")
    parser.add_argument("--password", required=True, help="New Password")
    
    args = parser.parse_args()
    update_password(args.email, args.password)
