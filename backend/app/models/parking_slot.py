from datetime import datetime, timezone
from app.extensions import db, ModelInitMixin

class ParkingSlot(ModelInitMixin, db.Model):
    __tablename__ = "parking_slots"

    id = db.Column(db.Integer, primary_key=True)
    parking_lot_id = db.Column(db.Integer, db.ForeignKey("parking_lots.id", ondelete="CASCADE"), nullable=False, index=True)
    slot_number = db.Column(db.Integer, nullable=False)
    slot_name = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default="AVAILABLE", nullable=False)  # AVAILABLE, OCCUPIED, UNKNOWN, SENSOR_ERROR
    sensor_device_id = db.Column(db.Integer, db.ForeignKey("iot_devices.id", ondelete="SET NULL"), nullable=True)
    last_distance_cm = db.Column(db.Float, nullable=True)
    last_updated = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    __table_args__ = (
        db.UniqueConstraint("parking_lot_id", "slot_number", name="uq_lot_slot_number"),
    )

    # Relationships
    parking_lot = db.relationship("ParkingLot", back_populates="slots")
    sensor_device = db.relationship("Device", back_populates="slots")
    sessions = db.relationship("ParkingSession", back_populates="parking_slot", lazy="dynamic")
    sensor_logs = db.relationship("SensorLog", back_populates="parking_slot", cascade="all, delete-orphan", lazy="dynamic")

    def to_dict(self):
        return {
            "id": self.id,
            "parking_lot_id": self.parking_lot_id,
            "parking_lot_name": self.parking_lot.name if self.parking_lot else None,
            "slot_number": self.slot_number,
            "slot_name": self.slot_name,
            "status": self.status,
            "sensor_device_id": self.sensor_device_id,
            "device_uid": self.sensor_device.device_uid if self.sensor_device else None,
            "last_distance_cm": self.last_distance_cm,
            "last_updated": self.last_updated.isoformat() if self.last_updated else None,
        }
