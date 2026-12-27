"""Database ORM models for Audambar Plot Explorer."""

from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from backend.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class PlotStatus(str, Enum):
    AVAILABLE = "available"
    SOLD = "sold"
    ON_HOLD = "on_hold"


class Plot(Base):
    __tablename__ = "plots"

    plot_no: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    side: Mapped[str] = mapped_column(String(8), nullable=False)  # "east" (1-42) or "west" (43-84)
    row_index: Mapped[int] = mapped_column(Integer, nullable=False)  # 0 (gate) .. 41 (river)
    gross_area_sqm: Mapped[float] = mapped_column(Float, nullable=False)
    road_area_sqm: Mapped[float] = mapped_column(Float, nullable=False)
    net_area_sqm: Mapped[float] = mapped_column(Float, nullable=False)
    facing: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), nullable=False, default=PlotStatus.AVAILABLE.value, index=True
    )
    rate_per_sqft: Mapped[int] = mapped_column(Integer, nullable=False, default=3800)
    buyer_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    buyer_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_corner: Mapped[bool] = mapped_column(default=False, nullable=False)
    updated_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class AdminUser(Base):
    __tablename__ = "admin_users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="admin", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    plot_no: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(48), nullable=False)
    old_value: Mapped[str | None] = mapped_column(Text, nullable=True)
    new_value: Mapped[str | None] = mapped_column(Text, nullable=True)
    actor: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False, index=True
    )
