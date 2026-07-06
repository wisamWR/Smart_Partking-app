from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from datetime import datetime

from backend.config import settings
from backend.database import engine, Base, SessionLocal
from backend.routers.parking import router as parking_router
from backend.routers.ingest import router as ingest_router
from backend.routers.auth import router as auth_router
from backend.routers.reports import router as reports_router
from backend.routers.slots import router as slots_router
from backend.routers.zones import router as zones_router
from backend.services.websocket_manager import manager
from backend.models.parking import ParkingSlot

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables automatically if they do not exist
    Base.metadata.create_all(bind=engine)

    # Lightweight migration: add columns that may be missing in older DBs.
    from sqlalchemy import inspect, text
    insp = inspect(engine)
    if "zones" in insp.get_table_names():
        cols = {c["name"] for c in insp.get_columns("zones")}
        if "stream_url" not in cols:
            with engine.connect() as conn:
                conn.execute(text("ALTER TABLE zones ADD COLUMN stream_url TEXT"))
                # Backfill stream_url for existing case-1 zone
                conn.execute(text(
                    "UPDATE zones SET stream_url = 'http://192.168.55.10:9090/stream' WHERE id = 'case-1'"
                ))
                conn.commit()

    # Seed zones + slots if empty (Case 1 only — real data, no demo simulator).
    from backend.services.seed import seed_zones_and_slots
    _seed_db = SessionLocal()
    try:
        seed_zones_and_slots(_seed_db)
    except Exception as _seed_err:
        print(f"[startup] seed_zones_and_slots skipped: {_seed_err}")
    finally:
        _seed_db.close()

    yield

app = FastAPI(
    title="Smart Parking Detection API",
    description="Backend API for Smart Parking Detection System, supporting Jetson Nano ingestion, WebSocket real-time updates, and administrative control panels.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware configuration.
# Allow the configured origins plus any localhost/127.0.0.1 port in dev, so the
# Next dev server still works when it falls back to 3001/3002/etc.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(parking_router)
app.include_router(ingest_router)
app.include_router(auth_router)
app.include_router(reports_router)
app.include_router(slots_router)
app.include_router(zones_router)

@app.get("/")
async def root():
    from backend.database import is_sqlite
    return {
        "app": "Smart Parking Detection API",
        "version": "1.0.0",
        "status": "healthy",
        "database_type": "SQLite (Development Fallback)" if is_sqlite else "PostgreSQL"
    }

@app.get("/api/health")
async def health():
    return {"status": "ok"}

@app.websocket("/ws/parking")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    
    # Push the current state of slots immediately to the newly connected client
    try:
        from backend.services.snapshot import build_snapshot
        db = SessionLocal()
        try:
            initial_payload = build_snapshot(db)
        finally:
            db.close()
        await websocket.send_json(initial_payload)
        
        # Keep client connection open to receive broadcasts
        while True:
            await websocket.receive_text()
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket session error: {e}")
        manager.disconnect(websocket)
