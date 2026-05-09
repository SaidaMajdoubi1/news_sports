import sys
import os

# Add the current directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from backend.database.db import SessionLocal
from backend.database.models import User, UserRole

def update_role(email, new_role):
    db: Session = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            print(f"User with email {email} not found.")
            return

        # Map string role to enum
        role_enum = None
        for r in UserRole:
            if r.value == new_role.lower():
                role_enum = r
                break
        
        if not role_enum:
            print(f"Invalid role: {new_role}. Use 'admin' or 'journaliste'.")
            return

        user.role = role_enum
        db.commit()
        print(f"Role for user '{email}' updated to '{new_role}' successfully!")
        
    except Exception as e:
        db.rollback()
        print(f"Error updating role: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Update user role.")
    parser.add_argument("--email", required=True, help="Email")
    parser.add_argument("--role", required=True, help="New Role (admin or journaliste)")
    
    args = parser.parse_args()
    update_role(args.email, args.role)
