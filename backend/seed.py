"""Idempotent database initializer and seeder."""

from sqlalchemy.orm import Session

from backend.auth import hash_password
from backend.config import get_settings
from backend.database import Base
from backend.models import AdminUser, AuditLog, Plot
from backend.survey_data import build_seed_plots


def init_db_and_seed(db: Session) -> dict[str, int]:
    """Create tables if missing and seed plots/admin user idempotently."""
    Base.metadata.create_all(bind=db.get_bind())
    settings = get_settings()

    created_plots = 0
    existing_count = db.query(Plot).count()
    if existing_count == 0:
        for row in build_seed_plots():
            db.add(Plot(**row))
            created_plots += 1
        db.add(
            AuditLog(
                plot_no=None,
                action="seed_initialized",
                old_value=None,
                new_value="Seeded 84 Survey No. 77 plots (yellow highlights = sold)",
                actor="system",
            )
        )

    created_admin = 0
    admin = db.query(AdminUser).filter(AdminUser.username == settings.admin_username).first()
    if admin is None:
        db.add(
            AdminUser(
                username=settings.admin_username,
                password_hash=hash_password(settings.admin_password),
                full_name=settings.admin_full_name,
                role="admin",
            )
        )
        created_admin = 1

    db.commit()
    return {"created_plots": created_plots, "created_admin": created_admin}
