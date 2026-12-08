from datetime import datetime, timezone
from app.extensions import db
from app.models.parking_lot import ParkingLot
from app.models.parking_slot import ParkingSlot
from app.models.sensor_log import SensorLog
from app.models.activity_log import ActivityLog

class ParkingService:
    @staticmethod
    def get_lots():
        return ParkingLot.query.all()

    @staticmethod
    def get_lot_by_id(lot_id):
        return db.session.get(ParkingLot, lot_id)

    @staticmethod
    def create_lot(name, location, description=None, total_slots=0):
        lot = ParkingLot(
            name=name,
            location=location,
            description=description,
            total_slots=total_slots,
            is_active=True
        )
        db.session.add(lot)
        db.session.commit()
        return lot

    @staticmethod
    def update_lot(lot_id, **kwargs):
        lot = db.session.get(ParkingLot, lot_id)
        if not lot:
            return None
        for key, val in kwargs.items():
            if hasattr(lot, key) and val is not None:
                setattr(lot, key, val)
        db.session.commit()
        return lot

    @staticmethod
    def delete_lot(lot_id):
        lot = db.session.get(ParkingLot, lot_id)
        if not lot:
            return False
        db.session.delete(lot)
        db.session.commit()
        return True

    @staticmethod
    def get_slots(lot_id=None, status=None):
        query = ParkingSlot.query
        if lot_id:
            query = query.filter_by(parking_lot_id=lot_id)
        if status:
            query = query.filter_by(status=status.upper())
        return query.order_by(ParkingSlot.slot_number.asc()).all()

    @staticmethod
    def update_slot_telemetry(parking_lot_id, slot_number, distance_cm, status, sensor_status="OK", device=None):
        slot = ParkingSlot.query.filter_by(parking_lot_id=parking_lot_id, slot_number=slot_number).first()
        if not slot:
            slot_name = f"Slot #{slot_number}"
            slot = ParkingSlot(
                parking_lot_id=parking_lot_id,
                slot_number=slot_number,
                slot_name=slot_name,
                status=status,
                sensor_device_id=device.id if device else None,
                last_distance_cm=distance_cm,
            )
            db.session.add(slot)
            db.session.flush()

        prev_status = slot.status
        slot.status = status
        slot.last_distance_cm = distance_cm
        slot.last_updated = datetime.now(timezone.utc)
        if device:
            slot.sensor_device_id = device.id

        sensor_log = SensorLog(
            device_id=device.id if device else None,
            parking_slot_id=slot.id,
            measured_distance=distance_cm,
            detected_status=status,
            sensor_status=sensor_status,
            timestamp=datetime.now(timezone.utc)
        )
        db.session.add(sensor_log)

        if prev_status != status:
            event = "SLOT_OCCUPIED" if status == "OCCUPIED" else ("SLOT_AVAILABLE" if status == "AVAILABLE" else "SENSOR_ERROR")
            sev = "warning" if status == "OCCUPIED" else ("success" if status == "AVAILABLE" else "error")
            act = ActivityLog(
                event_type=event,
                title=f"Slot #{slot.slot_number} is now {status}",
                description=f"Sensor reported distance: {distance_cm:.1f} cm (Status: {sensor_status})",
                severity=sev,
                device_uid=device.device_uid if device else "SYSTEM",
                slot_number=slot.slot_number,
                is_demo=device.is_demo if device else False,
            )
            db.session.add(act)

        db.session.commit()
        return slot

    @staticmethod
    def get_availability(lot_id=None):
        lots = ParkingLot.query.filter_by(is_active=True).all() if not lot_id else [db.session.get(ParkingLot, lot_id)]
        lots = [l for l in lots if l]
        
        result = []
        for lot in lots:
            total = lot.slots.count()
            avail = lot.slots.filter_by(status="AVAILABLE").count()
            occ = lot.slots.filter_by(status="OCCUPIED").count()
            err = lot.slots.filter(ParkingSlot.status.in_(["UNKNOWN", "SENSOR_ERROR"])).count()
            pct = round((occ / total * 100), 1) if total > 0 else 0.0
            result.append({
                "lot_id": lot.id,
                "lot_name": lot.name,
                "location": lot.location,
                "total_slots": total,
                "available_slots": avail,
                "occupied_slots": occ,
                "error_slots": err,
                "occupancy_rate": pct
            })
        return result
