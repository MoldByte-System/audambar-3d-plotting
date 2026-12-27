"""Protected Admin API routes (JWT-authenticated) with live WebSocket sync."""

import csv
import io
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.auth import create_access_token, get_current_admin, verify_password
from backend.config import get_settings
from backend.database import get_db
from backend.models import AdminUser, AuditLog, Plot
from backend.routes.public import _compute_stats
from backend.schemas import (
    AdminProfile,
    AuditLogOut,
    BulkPlotUpdateRequest,
    LoginRequest,
    PlotAdminOut,
    PlotPublicOut,
    PlotSummaryStats,
    PlotUpdateRequest,
    TokenResponse,
)
from backend.ws_manager import ws_manager

router = APIRouter(prefix="/api/admin", tags=["admin"])


def _safe_csv_cell(value: object) -> str:
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


@router.post("/login", response_model=TokenResponse)
def admin_login(body: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    user = db.query(AdminUser).filter(AdminUser.username == body.username.strip()).first()
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )
    settings = get_settings()
    token = create_access_token(user)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=settings.jwt_expire_minutes,
        username=user.username,
        full_name=user.full_name,
        role=user.role,
    )


@router.get("/me", response_model=AdminProfile)
def get_me(admin: AdminUser = Depends(get_current_admin)) -> AdminProfile:
    return AdminProfile(username=admin.username, full_name=admin.full_name, role=admin.role)


@router.get("/plots", response_model=list[PlotAdminOut])
def admin_list_plots(
    status_filter: str | None = Query(
        default=None, alias="status", pattern="^(available|sold|on_hold)$"
    ),
    side: str | None = Query(default=None, pattern="^(east|west)$"),
    search: str | None = Query(default=None, max_length=64),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> list[PlotAdminOut]:
    query = db.query(Plot)
    if status_filter:
        query = query.filter(Plot.status == status_filter)
    if side:
        query = query.filter(Plot.side == side)
    plots = query.order_by(Plot.plot_no.asc()).all()
    if search:
        needle = search.strip().lower()
        plots = [
            p
            for p in plots
            if needle in str(p.plot_no)
            or (p.buyer_name and needle in p.buyer_name.lower())
            or (p.buyer_phone and needle in p.buyer_phone.lower())
            or (p.notes and needle in p.notes.lower())
        ]
    return [PlotAdminOut.from_orm_plot(p) for p in plots]


@router.get("/summary", response_model=PlotSummaryStats)
def admin_summary(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> PlotSummaryStats:
    return _compute_stats(db.query(Plot).all())


@router.patch("/plots/{plot_no}", response_model=PlotAdminOut)
async def update_plot(
    plot_no: int,
    body: PlotUpdateRequest,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> PlotAdminOut:
    plot = db.query(Plot).filter(Plot.plot_no == plot_no).first()
    if plot is None:
        raise HTTPException(status_code=404, detail=f"Plot #{plot_no} not found")

    old_snapshot = {
        "status": plot.status,
        "rate_per_sqft": plot.rate_per_sqft,
        "buyer_name": plot.buyer_name,
        "buyer_phone": plot.buyer_phone,
        "notes": plot.notes,
    }
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        return PlotAdminOut.from_orm_plot(plot)

    for key, value in updates.items():
        setattr(plot, key, value)
    plot.updated_by = admin.username
    plot.updated_at = datetime.now(timezone.utc)

    new_snapshot = {
        "status": plot.status,
        "rate_per_sqft": plot.rate_per_sqft,
        "buyer_name": plot.buyer_name,
        "buyer_phone": plot.buyer_phone,
        "notes": plot.notes,
    }
    changed = {k: new_snapshot[k] for k in new_snapshot if new_snapshot[k] != old_snapshot[k]}
    if changed:
        db.add(
            AuditLog(
                plot_no=plot_no,
                action="plot_updated",
                old_value=json.dumps({k: old_snapshot[k] for k in changed}),
                new_value=json.dumps(changed),
                actor=admin.username,
            )
        )
    db.commit()
    db.refresh(plot)

    public_out = PlotPublicOut.from_orm_plot(plot).model_dump(mode="json")
    summary = _compute_stats(db.query(Plot).all()).model_dump(mode="json")
    await ws_manager.broadcast("plot_updated", {"plot": public_out, "summary": summary})
    return PlotAdminOut.from_orm_plot(plot)


@router.post("/plots/bulk", response_model=list[PlotAdminOut])
async def bulk_update_plots(
    body: BulkPlotUpdateRequest,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> list[PlotAdminOut]:
    if body.status is None and body.rate_per_sqft is None and body.notes is None:
        raise HTTPException(status_code=400, detail="Provide at least one field to update")

    plots = (
        db.query(Plot)
        .filter(Plot.plot_no.in_(body.plot_numbers))
        .order_by(Plot.plot_no.asc())
        .all()
    )
    if not plots:
        raise HTTPException(status_code=404, detail="No matching plots found")

    now = datetime.now(timezone.utc)
    updated_numbers: list[int] = []
    for plot in plots:
        if body.status is not None:
            plot.status = body.status
        if body.rate_per_sqft is not None:
            plot.rate_per_sqft = body.rate_per_sqft
        if body.notes is not None:
            plot.notes = body.notes
        plot.updated_by = admin.username
        plot.updated_at = now
        updated_numbers.append(plot.plot_no)

    db.add(
        AuditLog(
            plot_no=None,
            action="bulk_update",
            old_value=json.dumps({"count": len(updated_numbers)}),
            new_value=json.dumps(
                {
                    "plots": updated_numbers,
                    "status": body.status,
                    "rate_per_sqft": body.rate_per_sqft,
                }
            ),
            actor=admin.username,
        )
    )
    db.commit()

    all_plots = db.query(Plot).order_by(Plot.plot_no.asc()).all()
    public_updates = [PlotPublicOut.from_orm_plot(p).model_dump(mode="json") for p in plots]
    summary = _compute_stats(all_plots).model_dump(mode="json")
    await ws_manager.broadcast(
        "plots_bulk_updated", {"plots": public_updates, "summary": summary}
    )
    return [PlotAdminOut.from_orm_plot(p) for p in plots]


@router.get("/audit", response_model=list[AuditLogOut])
def get_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    plot_no: int | None = Query(default=None, ge=1, le=84),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> list[AuditLogOut]:
    query = db.query(AuditLog)
    if plot_no is not None:
        query = query.filter(AuditLog.plot_no == plot_no)
    logs = query.order_by(AuditLog.id.desc()).limit(limit).all()
    return [AuditLogOut.model_validate(log) for log in logs]


@router.get("/export.csv")
def export_plots_csv(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    plots = db.query(Plot).order_by(Plot.plot_no.asc()).all()
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Plot No",
            "Side",
            "Gross Area (sqm)",
            "Road Area (sqm)",
            "Net Area (sqm)",
            "Net Area (sqft)",
            "Guntha",
            "Facing",
            "Status",
            "Rate (INR/sqft)",
            "Est Price (INR)",
            "Buyer Name",
            "Buyer Phone",
            "Notes",
            "Updated By",
            "Updated At",
        ]
    )
    for plot in plots:
        out = PlotAdminOut.from_orm_plot(plot)
        writer.writerow(
            [
                out.plot_no,
                out.side,
                out.gross_area_sqm,
                out.road_area_sqm,
                out.net_area_sqm,
                out.net_area_sqft,
                out.guntha,
                out.facing,
                out.status,
                out.rate_per_sqft,
                out.est_price_inr,
                _safe_csv_cell(out.buyer_name),
                _safe_csv_cell(out.buyer_phone),
                _safe_csv_cell(out.notes),
                _safe_csv_cell(out.updated_by),
                out.updated_at.isoformat(),
            ]
        )

    buffer.seek(0)
    filename = f"audambar_survey77_plots_{datetime.now(timezone.utc).strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
