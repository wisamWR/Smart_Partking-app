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

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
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
        db = SessionLocal()
        slots = db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()
        db.close()
        
        initial_payload = {
            "device_id": "simulated-jetson-nano",
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "slots": [
                {"slot_id": s.slot_id, "status": s.status}
                for s in slots
            ]
        }
        await websocket.send_json(initial_payload)
        
        # Keep client connection open to receive broadcasts
        while True:
            await websocket.receive_text()
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket session error: {e}")
        manager.disconnect(websocket)
