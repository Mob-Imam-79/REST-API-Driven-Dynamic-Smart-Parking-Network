from datetime import datetime, timezone
from app.extensions import db, ModelInitMixin

class ActivityLog(ModelInitMixin, db.Model):
    __tablename__ = "activity_logs"

    id = db.Column(db.Integer, primary_key=True)
    event_type = db.Column(db.String(50), nullable=False)  # RFID_SCAN, ENTRY_APPROVED, ENTRY_DENIED, GATE_OPENED, GATE_CLOSED, SLOT_OCCUPIED, SLOT_AVAILABLE, DEVICE_HEARTBEAT, SENSOR_ERROR
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    severity = db.Column(db.String(20), default="info", nullable=False)  # info, success, warning, error
    device_uid = db.Column(db.String(100), nullable=True)
    slot_number = db.Column(db.Integer, nullable=True)
    card_uid = db.Column(db.String(50), nullable=True)
    is_demo = db.Column(db.Boolean, default=False, nullable=False)
    timestamp = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False, index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "event_type": self.event_type,
            "title": self.title,
            "description": self.description,
            "severity": self.severity,
            "device_uid": self.device_uid,
            "slot_number": self.slot_number,
            "card_uid": self.card_uid,
            "is_demo": self.is_demo,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
        }
