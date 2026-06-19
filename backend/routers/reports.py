from fastapi import APIRouter, Depends, Query, Header, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import Annotated
from backend.database import get_db
from backend.models.history import ParkingHistory
from backend.models.parking import ParkingSlot
from backend.models.user import User
from backend.routers.auth import get_current_user
from backend.config import settings
from backend.services.derive import hourly_occupancy
from jose import jwt, JWTError
from datetime import datetime, time
import io
import csv

router = APIRouter(prefix="/api/reports", tags=["Reports"])

def verify_report_access(
    token: Annotated[str | None, Query(description="Optional JWT token passed in query string for downloads")] = None,
    authorization: Annotated[str | None, Header(description="Standard Authorization Bearer header")] = None,
    db: Annotated[Session, Depends(get_db)] = None
) -> User:
    """
    Security helper to validate JWT from either header or query string.
    Ensures safe direct window downloads for spreadsheet exports.
    Case-insensitive bearer support.
    """
    jwt_token = None
    if authorization and authorization.lower().startswith("bearer "):
        jwt_token = authorization.split(" ")[1]
    elif token:
        jwt_token = token
        
    if not jwt_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token otorisasi diperlukan untuk mengakses laporan",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    try:
        payload = jwt.decode(jwt_token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        email: str | None = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token tidak valid: sub claim hilang")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesi telah berakhir atau token tidak valid")
        
    user = db.query(User).filter(User.email == email).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Hak akses administrator ditolak")
    return user

@router.get("")
def get_parking_history_logs(
    start_date: Annotated[str | None, Query(description="Start date (YYYY-MM-DD)")] = None,
    end_date: Annotated[str | None, Query(description="End date (YYYY-MM-DD)")] = None,
    db: Annotated[Session, Depends(get_db)] = None,
    current_user: Annotated[User, Depends(get_current_user)] = None
):
    """
    Fetch history logs of slot status changes with optional start and end date filters.
    Requires administrator credentials.
    """
    query = db.query(ParkingHistory)
    
    if start_date:
        try:
            start_dt = datetime.combine(datetime.strptime(start_date, "%Y-%m-%d").date(), time.min)
            query = query.filter(ParkingHistory.timestamp >= start_dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Format start_date salah, wajib YYYY-MM-DD")
            
    if end_date:
        try:
            end_dt = datetime.combine(datetime.strptime(end_date, "%Y-%m-%d").date(), time.max)
            query = query.filter(ParkingHistory.timestamp <= end_dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Format end_date salah, wajib YYYY-MM-DD")
            
    logs = query.order_by(ParkingHistory.timestamp.desc()).limit(100).all()
    
    return [
        {
            "id": log.id,
            "slot_id": log.slot_id,
            "status": log.status,
            "timestamp": log.timestamp.isoformat() + "Z"
        }
        for log in logs
    ]

@router.get("/trend")
def get_occupancy_trends(
    db: Annotated[Session, Depends(get_db)] = None,
    current_user: Annotated[User, Depends(get_current_user)] = None
):
    """
    Real historical occupancy: average occupancy rate per hour-of-day,
    computed from ParkingHistory. Sparse until history accumulates.
    Requires administrator credentials.
    """
    total_slots = db.query(ParkingSlot).count()
    rows = (
        db.query(ParkingHistory)
        .order_by(ParkingHistory.timestamp.asc())
        .all()
    )
    return hourly_occupancy(rows, total_slots)

@router.get("/export")
def export_history_to_csv(
    start_date: Annotated[str | None, Query(description="Filter start date")] = None,
    end_date: Annotated[str | None, Query(description="Filter end date")] = None,
    db: Annotated[Session, Depends(get_db)] = None,
    current_user: Annotated[User, Depends(verify_report_access)] = None
):
    """
    Generates and streams a spreadsheet CSV log matching custom date filters.
    Requires verified JWT authentication token in header or query.
    """
    query = db.query(ParkingHistory)
    
    if start_date:
        try:
            start_dt = datetime.combine(datetime.strptime(start_date, "%Y-%m-%d").date(), time.min)
            query = query.filter(ParkingHistory.timestamp >= start_dt)
        except ValueError:
            pass
    if end_date:
        try:
            end_dt = datetime.combine(datetime.strptime(end_date, "%Y-%m-%d").date(), time.max)
            query = query.filter(ParkingHistory.timestamp <= end_dt)
        except ValueError:
            pass
            
    logs = query.order_by(ParkingHistory.timestamp.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID LOG", "SLOT ID", "STATUS", "WAKTU TRANSISI"])
    
    for log in logs:
        waktu_formatted = log.timestamp.strftime("%Y-%m-%d %H:%M:%S")
        writer.writerow([
            log.id,
            log.slot_id,
            "Terisi (Occupied)" if log.status == "occupied" else "Kosong (Available)",
            waktu_formatted
        ])
        
    output.seek(0)
    
    response = StreamingResponse(
        io.StringIO(output.getvalue()),
        media_type="text/csv"
    )
    response.headers["Content-Disposition"] = "attachment; filename=laporan-historis-parkir.csv"
    return response
