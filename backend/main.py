"""Main FastAPI application: Public API + WebSocket + 3D Plot Explorer (port 8000)."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.config import get_settings
from backend.database import SessionLocal
from backend.routes import admin, public
from backend.seed import init_db_and_seed
from backend.ws_manager import ws_manager

BASE_DIR = Path(__file__).resolve().parent.parent
EXPLORER_DIR = BASE_DIR / "explorer"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db = SessionLocal()
    try:
        init_db_and_seed(db)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Audambar 3D Plot Explorer API",
        version="1.0.0",
        description=(
            "Real-time plotting API & WebGL 3D explorer for Survey No. 77, Mauje Maan, Pune"
        ),
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=settings.cors_origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(public.router)
    app.include_router(admin.router)

    @app.websocket("/ws/plots")
    async def plots_websocket(websocket: WebSocket) -> None:
        await ws_manager.connect(websocket)
        try:
            while True:
                # Keep socket open; clients can send lightweight ping frames
                data = await websocket.receive_text()
                if data == "ping":
                    await websocket.send_text('{"event":"pong"}')
        except WebSocketDisconnect:
            await ws_manager.disconnect(websocket)
        except Exception:
            await ws_manager.disconnect(websocket)

    if EXPLORER_DIR.exists():
        app.mount("/css", StaticFiles(directory=str(EXPLORER_DIR / "css")), name="explorer-css")
        app.mount("/js", StaticFiles(directory=str(EXPLORER_DIR / "js")), name="explorer-js")

        @app.get("/", include_in_schema=False)
        def serve_explorer() -> FileResponse:
            return FileResponse(str(EXPLORER_DIR / "index.html"))

    return app


app = create_app()
