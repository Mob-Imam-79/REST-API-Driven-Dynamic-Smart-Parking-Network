from datetime import datetime, timezone
from app.extensions import db, ModelInitMixin

class SensorLog(ModelInitMixin, db.Model):
    __tablename__ = "sensor_logs"

    id = db.Column(db.Integer, primary_key=True)
    device_id = db.Column(db.Integer, db.ForeignKey("iot_devices.id", ondelete="SET NULL"), nullable=True)
    parking_slot_id = db.Column(db.Integer, db.ForeignKey("parking_slots.id", ondelete="SET NULL"), nullable=True)
    measured_distance = db.Column(db.Float, nullable=True)
    detected_status = db.Column(db.String(20), nullable=False)  # OCCUPIED, AVAILABLE, UNKNOWN, SENSOR_ERROR
    sensor_status = db.Column(db.String(20), default="OK", nullable=False)  # OK, TIMEOUT, OUT_OF_RANGE, ERROR
    timestamp = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False, index=True)

    # Relationships
    device = db.relationship("Device", back_populates="sensor_logs")
    parking_slot = db.relationship("ParkingSlot", back_populates="sensor_logs")

    def to_dict(self):
        return {
            "id": self.id,
            "device_id": self.device_id,
            "device_uid": self.device.device_uid if self.device else None,
            "parking_slot_id": self.parking_slot_id,
            "slot_number": self.parking_slot.slot_number if self.parking_slot else None,
            "measured_distance": self.measured_distance,
            "detected_status": self.detected_status,
            "sensor_status": self.sensor_status,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
        }
