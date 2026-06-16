from backend.routers.parking import router as parking_router
from backend.routers.ingest import router as ingest_router
from backend.routers.auth import router as auth_router
from backend.routers.reports import router as reports_router
from backend.routers.slots import router as slots_router

__all__ = ["parking_router", "ingest_router", "auth_router", "reports_router", "slots_router"]
