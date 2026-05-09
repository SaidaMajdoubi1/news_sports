import sys
import os

# Add the current directory to sys.path to allow importing from backend
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from backend.database.db import SessionLocal, init_db
from backend.database.models import User, UserRole
from backend.core.security import hash_password

def create_admin(username, email, password):
    db: Session = SessionLocal()
    try:
        # Check if user already exists
        existing_user = db.query(User).filter((User.email == email) | (User.username == username)).first()
        if existing_user:
            print(f"User with email {email} or username {username} already exists.")
            return

        # Create admin user
        admin_user = User(
            username=username,
            email=email,
            password_hash=hash_password(password),
            role=UserRole.ADMIN.value,
            is_active=True
        )
        
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        print(f"Admin user '{username}' created successfully!")
        
    except Exception as e:
        db.rollback()
        print(f"Error creating admin user: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Create an admin user.")
    parser.add_argument("--username", required=True, help="Username for the admin")
    parser.add_argument("--email", required=True, help="Email for the admin")
    parser.add_argument("--password", required=True, help="Password for the admin")
    
    args = parser.parse_args()
    
    # Ensure tables are created
    init_db()
    
    create_admin(args.username, args.email, args.password)
