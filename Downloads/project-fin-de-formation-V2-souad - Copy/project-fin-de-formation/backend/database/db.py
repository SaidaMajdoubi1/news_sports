from __future__ import annotations

import os
import logging
from collections.abc import Generator
from urllib.parse import quote_plus

from sqlalchemy import create_engine, exc
from sqlalchemy.orm import Session, sessionmaker

from backend.database.models import Base

logger = logging.getLogger(__name__)

def _build_default_mysql_url() -> str:
    driver = os.getenv("MYSQL_DRIVER", "mysql+pymysql")
    host = os.getenv("MYSQL_HOST", "localhost")
    port = os.getenv("MYSQL_PORT", "3306")
    database = os.getenv("MYSQL_DATABASE", "veille_sportive")
    user = os.getenv("MYSQL_USER", "root")
    password = os.getenv("MYSQL_PASSWORD", "Cafe")
    charset = os.getenv("MYSQL_CHARSET", "utf8mb4")
    
    credentials = user
    if password:
        credentials = f"{user}:{quote_plus(password)}"

    return f"{driver}://{credentials}@{host}:{port}/{database}?charset={charset}"


def get_engine():
    # Priority 1: DATABASE_URL from env
    url = os.getenv("DATABASE_URL")
    if url:
        return create_engine(url, pool_pre_ping=True)
    
    # Priority 2: MySQL (default)
    mysql_url = _build_default_mysql_url()
    try:
        # Test connection briefly
        test_engine = create_engine(mysql_url, pool_pre_ping=True)
        with test_engine.connect() as conn:
            pass
        return test_engine
    except Exception as e:
        logger.warning(f"⚠️ MySQL connection failed: {e}")
        logger.warning("🔄 Falling back to SQLite (sqlite:///./veille_sportive.db)")
        
        # Priority 3: SQLite fallback
        sqlite_url = "sqlite:///./veille_sportive.db"
        return create_engine(sqlite_url, connect_args={"check_same_thread": False})


engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create missing tables for local/dev usage."""
    try:
        Base.metadata.create_all(bind=engine)
        logger.info(f"✅ Database tables initialized on: {engine.url}")
    except Exception as e:
        logger.error(f"❌ Failed to initialize database: {e}")
        # Re-raise if it's a critical failure we can't recover from
        if "sqlite" not in str(engine.url):
             raise e