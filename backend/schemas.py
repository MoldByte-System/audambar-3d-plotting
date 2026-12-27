"""Pydantic v2 request and response schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from backend.survey_data import SQM_TO_GUNTHA, SQM_TO_SQFT

PlotStatusLiteral = Literal["available", "sold", "on_hold"]


class PlotPublicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    plot_no: int
    side: str
    row_index: int
    gross_area_sqm: float
    road_area_sqm: float
    net_area_sqm: float
    gross_area_sqft: float
    road_area_sqft: float
    net_area_sqft: float
    guntha: float
    facing: str
    status: PlotStatusLiteral
    is_corner: bool
    updated_at: datetime

    @classmethod
    def from_orm_plot(cls, plot) -> "PlotPublicOut":
        return cls(
            plot_no=plot.plot_no,
            side=plot.side,
            row_index=plot.row_index,
            gross_area_sqm=round(plot.gross_area_sqm, 2),
            road_area_sqm=round(plot.road_area_sqm, 2),
            net_area_sqm=round(plot.net_area_sqm, 2),
            gross_area_sqft=round(plot.gross_area_sqm * SQM_TO_SQFT, 1),
            road_area_sqft=round(plot.road_area_sqm * SQM_TO_SQFT, 1),
            net_area_sqft=round(plot.net_area_sqm * SQM_TO_SQFT, 1),
            guntha=round(plot.net_area_sqm * SQM_TO_GUNTHA, 2),
            facing=plot.facing,
            status=plot.status,
            is_corner=plot.is_corner,
            updated_at=plot.updated_at,
        )


class PlotAdminOut(PlotPublicOut):
    rate_per_sqft: int
    est_price_inr: int
    buyer_name: str | None = None
    buyer_phone: str | None = None
    notes: str | None = None
    updated_by: str | None = None

    @classmethod
    def from_orm_plot(cls, plot) -> "PlotAdminOut":
        net_sqft = plot.net_area_sqm * SQM_TO_SQFT
        return cls(
            plot_no=plot.plot_no,
            side=plot.side,
            row_index=plot.row_index,
            gross_area_sqm=round(plot.gross_area_sqm, 2),
            road_area_sqm=round(plot.road_area_sqm, 2),
            net_area_sqm=round(plot.net_area_sqm, 2),
            gross_area_sqft=round(plot.gross_area_sqm * SQM_TO_SQFT, 1),
            road_area_sqft=round(plot.road_area_sqm * SQM_TO_SQFT, 1),
            net_area_sqft=round(net_sqft, 1),
            guntha=round(plot.net_area_sqm * SQM_TO_GUNTHA, 2),
            facing=plot.facing,
            status=plot.status,
            is_corner=plot.is_corner,
            rate_per_sqft=plot.rate_per_sqft,
            est_price_inr=round(net_sqft * plot.rate_per_sqft),
            buyer_name=plot.buyer_name,
            buyer_phone=plot.buyer_phone,
            notes=plot.notes,
            updated_by=plot.updated_by,
            updated_at=plot.updated_at,
        )


class PlotUpdateRequest(BaseModel):
    status: PlotStatusLiteral | None = None
    rate_per_sqft: int | None = Field(default=None, ge=500, le=50000)
    buyer_name: str | None = Field(default=None, max_length=120)
    buyer_phone: str | None = Field(default=None, max_length=32)
    notes: str | None = Field(default=None, max_length=1000)


class BulkPlotUpdateRequest(BaseModel):
    plot_numbers: list[int] = Field(min_length=1, max_length=84)
    status: PlotStatusLiteral | None = None
    rate_per_sqft: int | None = Field(default=None, ge=500, le=50000)
    notes: str | None = Field(default=None, max_length=1000)


class PlotSummaryStats(BaseModel):
    total_plots: int
    available: int
    sold: int
    on_hold: int
    available_net_sqm: float
    sold_net_sqm: float
    on_hold_net_sqm: float


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    username: str
    full_name: str
    role: str


class AdminProfile(BaseModel):
    username: str
    full_name: str
    role: str


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    plot_no: int | None
    action: str
    old_value: str | None
    new_value: str | None
    actor: str
    created_at: datetime
