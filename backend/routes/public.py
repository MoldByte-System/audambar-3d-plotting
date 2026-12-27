"""Public read-only API endpoints consumed by the 3D Plot Explorer."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.config import get_settings
from backend.database import get_db
from backend.models import Plot
from backend.schemas import PlotPublicOut, PlotSummaryStats
from backend.survey_data import PROJECT_META

router = APIRouter(prefix="/api", tags=["public"])


def _compute_stats(plots: list[Plot]) -> PlotSummaryStats:
    available = [p for p in plots if p.status == "available"]
    sold = [p for p in plots if p.status == "sold"]
    on_hold = [p for p in plots if p.status == "on_hold"]
    return PlotSummaryStats(
        total_plots=len(plots),
        available=len(available),
        sold=len(sold),
        on_hold=len(on_hold),
        available_net_sqm=round(sum(p.net_area_sqm for p in available), 2),
        sold_net_sqm=round(sum(p.net_area_sqm for p in sold), 2),
        on_hold_net_sqm=round(sum(p.net_area_sqm for p in on_hold), 2),
    )


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict:
    count = db.query(Plot).count()
    return {"status": "ok", "plots_count": count}


@router.get("/project-meta")
def get_project_meta() -> dict:
    settings = get_settings()
    return {
        **PROJECT_META,
        "admin_portal_url": settings.normalized_admin_portal_url,
        "contact": {
            "phone": settings.contact_phone,
            "phone_display": "+91 72193 31137",
            "whatsapp": settings.whatsapp_number,
        },
    }


@router.get("/plots", response_model=list[PlotPublicOut])
def list_plots(
    status: str | None = Query(default=None, pattern="^(available|sold|on_hold)$"),
    side: str | None = Query(default=None, pattern="^(east|west)$"),
    db: Session = Depends(get_db),
) -> list[PlotPublicOut]:
    query = db.query(Plot)
    if status:
        query = query.filter(Plot.status == status)
    if side:
        query = query.filter(Plot.side == side)
    plots = query.order_by(Plot.plot_no.asc()).all()
    return [PlotPublicOut.from_orm_plot(p) for p in plots]


@router.get("/plots/summary", response_model=PlotSummaryStats)
def get_plots_summary(db: Session = Depends(get_db)) -> PlotSummaryStats:
    plots = db.query(Plot).all()
    return _compute_stats(plots)


@router.get("/plots/{plot_no}", response_model=PlotPublicOut)
def get_plot(plot_no: int, db: Session = Depends(get_db)) -> PlotPublicOut:
    plot = db.query(Plot).filter(Plot.plot_no == plot_no).first()
    if plot is None:
        raise HTTPException(status_code=404, detail=f"Plot #{plot_no} not found")
    return PlotPublicOut.from_orm_plot(plot)
