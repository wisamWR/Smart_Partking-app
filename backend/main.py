from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import asyncio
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
from backend.services.dummy_data import start_dummy_data_generator
from backend.models.parking import ParkingSlot

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables automatically if they do not exist
    Base.metadata.create_all(bind=engine)

    # Seed zones + slots if empty
    from backend.services.seed import seed_zones_and_slots
    _seed_db = SessionLocal()
    try:
        seed_zones_and_slots(_seed_db)
    except Exception as _seed_err:
        print(f"[startup] seed_zones_and_slots skipped: {_seed_err}")
    finally:
        _seed_db.close()

    # Launch background dummy data generator
    dummy_task = asyncio.create_task(start_dummy_data_generator())
    
    yield
    
    # Shutdown: Clean up background tasks
    dummy_task.cancel()
    try:
        await dummy_task
    except asyncio.CancelledError:
        pass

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
        from backend.models.zone import Zone
        from backend.services.derive import zone_summary, is_online
        from backend.models.device import DeviceStatus
        db = SessionLocal()
        try:
            zones = db.query(Zone).order_by(Zone.id).all()
            snapshot = []
            for z in zones:
                zslots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == z.id).order_by(ParkingSlot.slot_id).all()
                dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == z.device_id).first()
                snapshot.append({
                    "zone_id": z.id,
                    "summary": zone_summary(zslots, z.capacity),
                    "online": is_online(dev.last_seen if dev else None),
                    "slots": [{"id": s.slot_id, "status": s.status} for s in zslots],
                })
        finally:
            db.close()
        initial_payload = {"type": "snapshot", "zones": snapshot,
                           "timestamp": datetime.utcnow().isoformat() + "Z"}
        await websocket.send_json(initial_payload)
        
        # Keep client connection open to receive broadcasts
        while True:
            await websocket.receive_text()
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket session error: {e}")
        manager.disconnect(websocket)
