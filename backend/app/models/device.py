from datetime import datetime, timezone
import secrets
from werkzeug.security import generate_password_hash, check_password_hash
from app.extensions import db, ModelInitMixin

class Device(ModelInitMixin, db.Model):
    __tablename__ = "iot_devices"

    id = db.Column(db.Integer, primary_key=True)
    device_name = db.Column(db.String(100), nullable=False)
    device_uid = db.Column(db.String(100), unique=True, nullable=False, index=True)
    parking_lot_id = db.Column(db.Integer, db.ForeignKey("parking_lots.id", ondelete="SET NULL"), nullable=True)
    api_key_hash = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(20), default="ONLINE", nullable=False)  # ONLINE, OFFLINE, ERROR
    last_seen = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    firmware_version = db.Column(db.String(50), default="1.0.0", nullable=False)
    ip_address = db.Column(db.String(50), nullable=True)
    is_demo = db.Column(db.Boolean, default=False, nullable=False)

    # Relationships
    parking_lot = db.relationship("ParkingLot", back_populates="devices")
    slots = db.relationship("ParkingSlot", back_populates="sensor_device", lazy="dynamic")
    sensor_logs = db.relationship("SensorLog", back_populates="device", cascade="all, delete-orphan", lazy="dynamic")

    @staticmethod
    def generate_api_key() -> str:
        return "esp32_" + secrets.token_hex(16)

    def set_api_key(self, api_key: str):
        self.api_key_hash = generate_password_hash(api_key)

    def check_api_key(self, api_key: str) -> bool:
        return check_password_hash(self.api_key_hash, api_key)

    def to_dict(self):
        return {
            "id": self.id,
            "device_name": self.device_name,
            "device_uid": self.device_uid,
            "parking_lot_id": self.parking_lot_id,
            "parking_lot_name": self.parking_lot.name if self.parking_lot else None,
            "status": self.status,
            "last_seen": self.last_seen.isoformat() if self.last_seen else None,
            "firmware_version": self.firmware_version,
            "ip_address": self.ip_address,
            "is_demo": self.is_demo,
        }
