"""Automated tests for Audambar Survey No. 77 API, auth, survey math, and live updates."""

import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["ADMIN_USERNAME"] = "testadmin"
os.environ["ADMIN_PASSWORD"] = "TestPass@123"
os.environ["JWT_SECRET"] = "test-secret-key-for-pytest-only-123456"

from backend import database  # noqa: E402
from backend.admin_app import create_admin_app  # noqa: E402
from backend.main import create_app  # noqa: E402
from backend.seed import init_db_and_seed  # noqa: E402
from backend.survey_data import _RAW_TABLE, SOLD_PLOT_NUMBERS  # noqa: E402


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    TestingSession = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)

    from backend import main as main_mod

    database.engine = test_engine
    database.SessionLocal = TestingSession
    main_mod.SessionLocal = TestingSession

    db = TestingSession()
    init_db_and_seed(db)
    db.close()

    def override_get_db():
        s = TestingSession()
        try:
            yield s
        finally:
            s.close()

    app = create_app()
    app.dependency_overrides[database.get_db] = override_get_db
    with TestClient(app) as tc:
        yield tc


def _login_headers(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/admin/login",
        json={"username": "testadmin", "password": "TestPass@123"},
    )
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_survey_table_exact_totals():
    assert len(_RAW_TABLE) == 84
    total_gross = round(sum(r[1] for r in _RAW_TABLE), 2)
    total_road = round(sum(r[2] for r in _RAW_TABLE), 2)
    total_net = round(sum(r[3] for r in _RAW_TABLE), 2)
    assert total_gross == 14408.27
    assert total_road == 3075.73
    assert total_net == 17484.0
    assert total_net + 150.0 == 17634.0
    for plot_no, gross, road, net in _RAW_TABLE:
        assert round(gross + road, 2) == round(net, 2), f"Plot {plot_no} mismatch"


def test_public_endpoints_and_meta(client: TestClient):
    assert client.get("/api/health").json()["plots_count"] == 84

    meta = client.get("/api/project-meta").json()
    assert meta["survey_no"] == "77"
    assert meta["plus_code"] == "HPCH+98W Man, Maharashtra"
    assert meta["contact"]["whatsapp"] == "919850335848"

    plots = client.get("/api/plots").json()
    assert len(plots) == 84
    assert plots[0]["net_area_sqm"] == 520.0
    assert plots[83]["net_area_sqm"] == 564.0
    sold_nos = {p["plot_no"] for p in plots if p["status"] == "sold"}
    assert sold_nos == SOLD_PLOT_NUMBERS

    summary = client.get("/api/plots/summary").json()
    assert summary["sold"] == len(SOLD_PLOT_NUMBERS)
    assert summary["available"] == 84 - len(SOLD_PLOT_NUMBERS)

    assert client.get("/api/plots/999").status_code == 404


def test_admin_auth_and_updates_and_csv(client: TestClient):
    assert client.get("/api/admin/plots").status_code == 401
    bad_login = client.post("/api/admin/login", json={"username": "testadmin", "password": "wrong"})
    assert bad_login.status_code == 401

    headers = _login_headers(client)
    me = client.get("/api/admin/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["username"] == "testadmin"

    # Update Plot 42 from available -> sold
    patch = client.patch(
        "/api/admin/plots/42",
        headers=headers,
        json={"status": "sold", "rate_per_sqft": 3400, "buyer_name": "=FORMULA_TEST"},
    )
    assert patch.status_code == 200
    assert patch.json()["status"] == "sold"
    assert patch.json()["rate_per_sqft"] == 3400

    # Verify public endpoint reflects change
    pub = client.get("/api/plots/42").json()
    assert pub["status"] == "sold"

    # Bulk update plots 31, 32 -> on_hold
    bulk = client.post(
        "/api/admin/plots/bulk",
        headers=headers,
        json={"plot_numbers": [31, 32], "status": "on_hold"},
    )
    assert bulk.status_code == 200
    assert all(p["status"] == "on_hold" for p in bulk.json())

    # Audit log contains both actions
    audit = client.get("/api/admin/audit", headers=headers).json()
    actions = [a["action"] for a in audit]
    assert "plot_updated" in actions
    assert "bulk_update" in actions

    # CSV export neutralizes formula injection
    csv_res = client.get("/api/admin/export.csv", headers=headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "'=FORMULA_TEST" in csv_res.text


def test_admin_portal_serves_config():
    admin_app = create_admin_app()
    with TestClient(admin_app) as tc:
        assert tc.get("/health").status_code == 200
        cfg = tc.get("/config.js")
        assert cfg.status_code == 200
        assert "window.AUDAMBAR_CONFIG" in cfg.text
        assert tc.get("/").status_code == 200
