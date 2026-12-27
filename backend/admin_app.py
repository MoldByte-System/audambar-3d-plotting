"""Standalone Admin Website server (port 8001) connecting to the shared FastAPI API."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles

from backend.config import get_settings

BASE_DIR = Path(__file__).resolve().parent.parent
ADMIN_DIR = BASE_DIR / "admin"


def create_admin_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Audambar Admin Portal",
        version="1.0.0",
        description="Standalone management portal for Audambar Survey No. 77 plots",
    )

    @app.get("/health")
    def health() -> dict:
        return {
            "status": "ok",
            "service": "admin-portal",
            "api_url": settings.normalized_public_api_url,
        }

    @app.get("/config.js", include_in_schema=False)
    def runtime_config() -> Response:
        api_base = settings.normalized_public_api_url
        js = (
            f"window.AUDAMBAR_CONFIG = {{\n"
            f'  API_BASE: "{api_base}",\n'
            f'  EXPLORER_URL: "{api_base}/",\n'
            f'  PROJECT_NAME: "AUDAMBAR",\n'
            f'  SURVEY_NO: "77"\n'
            f"}};\n"
        )
        return Response(content=js, media_type="application/javascript")

    if ADMIN_DIR.exists():
        app.mount("/css", StaticFiles(directory=str(ADMIN_DIR / "css")), name="admin-css")
        app.mount("/js", StaticFiles(directory=str(ADMIN_DIR / "js")), name="admin-js")

        @app.get("/", include_in_schema=False)
        def serve_admin() -> FileResponse:
            return FileResponse(str(ADMIN_DIR / "index.html"))

    return app


app = create_admin_app()
