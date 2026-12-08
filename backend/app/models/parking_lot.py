from datetime import datetime, timezone
from app.extensions import db, ModelInitMixin

class ParkingLot(ModelInitMixin, db.Model):
    __tablename__ = "parking_lots"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    location = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=True)
    total_slots = db.Column(db.Integer, default=0, nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    slots = db.relationship("ParkingSlot", back_populates="parking_lot", cascade="all, delete-orphan", lazy="dynamic")
    devices = db.relationship("Device", back_populates="parking_lot", lazy="dynamic")
    sessions = db.relationship("ParkingSession", back_populates="parking_lot", cascade="all, delete-orphan", lazy="dynamic")

    def to_dict(self):
        available_count = self.slots.filter_by(status="AVAILABLE").count()
        occupied_count = self.slots.filter_by(status="OCCUPIED").count()
        return {
            "id": self.id,
            "name": self.name,
            "location": self.location,
            "description": self.description,
            "total_slots": self.total_slots,
            "available_slots": available_count,
            "occupied_slots": occupied_count,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
