import asyncio
import random
from datetime import datetime
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.services.websocket_manager import manager

SLOT_IDS = [f"A{i}" for i in range(1, 11)]  # A1 to A10

def seed_parking_slots(db: Session):
    """Seed the database with default slots A1 to A10 if empty."""
    existing_count = db.query(ParkingSlot).count()
    if existing_count == 0:
        print("Seeding database with default slots A1 - A10...")
        for slot_id in SLOT_IDS:
            slot = ParkingSlot(
                slot_id=slot_id,
                status="available",
                updated_at=datetime.utcnow()
            )
            db.add(slot)
        db.commit()
        print("Database seeding completed successfully.")

async def start_dummy_data_generator():
    """Asynchronous background loop simulating Jetson Nano slot occupancy updates every 5 seconds."""
    await asyncio.sleep(2)  # Warmup delay for system startup
    
    # Establish single session to seed
    db = SessionLocal()
    try:
        seed_parking_slots(db)
    except Exception as e:
        print(f"Error seeding database on startup: {e}")
    finally:
        db.close()

    while True:
        try:
            db = SessionLocal()
            slots = db.query(ParkingSlot).all()
            if not slots:
                db.close()
                await asyncio.sleep(5)
                continue

            # Pick 1 to 3 random slots to toggle
            num_toggles = random.randint(1, 3)
            slots_to_toggle = random.sample(slots, num_toggles)
            
            timestamp = datetime.utcnow()

            for slot in slots_to_toggle:
                new_status = "occupied" if slot.status == "available" else "available"
                # Update slot in db
                slot.status = new_status
                slot.updated_at = timestamp

                # Log the change to history table
                log_entry = ParkingHistory(
                    slot_id=slot.slot_id,
                    status=new_status,
                    timestamp=timestamp
                )
                db.add(log_entry)

            db.commit()

            # Fetch all slots ordered by slot_id for broadcast
            all_slots = db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()
            
            # Format payload EXACTLY as the Jetson Nano API Contract
            payload = {
                "device_id": "simulated-jetson-nano",
                "timestamp": timestamp.isoformat() + "Z",
                "slots": [
                    {"slot_id": s.slot_id, "status": s.status}
                    for s in all_slots
                ]
            }

            db.close()

            # Broadcast update via Websocket Manager
            print(f"[Simulated Update] Toggled: {[f'{s.slot_id}->{s.status}' for s in slots_to_toggle]}")
            await manager.broadcast(payload)

        except Exception as e:
            print(f"Error in dummy data generator cycle: {e}")
        
        await asyncio.sleep(5)
