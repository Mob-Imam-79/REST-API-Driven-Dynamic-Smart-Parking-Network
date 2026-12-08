from datetime import datetime, timezone
from app.extensions import db, ModelInitMixin

class ParkingSession(ModelInitMixin, db.Model):
    __tablename__ = "parking_sessions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    rfid_card_id = db.Column(db.Integer, db.ForeignKey("rfid_cards.id", ondelete="SET NULL"), nullable=True)
    parking_lot_id = db.Column(db.Integer, db.ForeignKey("parking_lots.id", ondelete="CASCADE"), nullable=False)
    parking_slot_id = db.Column(db.Integer, db.ForeignKey("parking_slots.id", ondelete="SET NULL"), nullable=True)
    entry_time = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    exit_time = db.Column(db.DateTime, nullable=True)
    duration = db.Column(db.Integer, nullable=True)  # in seconds
    status = db.Column(db.String(20), default="ACTIVE", nullable=False)  # ACTIVE, COMPLETED

    # Relationships
    user = db.relationship("User", back_populates="parking_sessions")
    rfid_card = db.relationship("RFIDCard", back_populates="sessions")
    parking_lot = db.relationship("ParkingLot", back_populates="sessions")
    parking_slot = db.relationship("ParkingSlot", back_populates="sessions")

    def calculate_duration(self):
        if self.exit_time and self.entry_time:
            exit_dt = self.exit_time if self.exit_time.tzinfo else self.exit_time.replace(tzinfo=timezone.utc)
            entry_dt = self.entry_time if self.entry_time.tzinfo else self.entry_time.replace(tzinfo=timezone.utc)
            self.duration = max(0, int((exit_dt - entry_dt).total_seconds()))
        return self.duration

    def to_dict(self):
        current_duration = self.duration
        if not current_duration and self.status == "ACTIVE" and self.entry_time:
            now_utc = datetime.now(timezone.utc)
            entry_dt = self.entry_time if self.entry_time.tzinfo else self.entry_time.replace(tzinfo=timezone.utc)
            current_duration = max(0, int((now_utc - entry_dt).total_seconds()))

        return {
            "id": self.id,
            "user_id": self.user_id,
            "user_name": self.user.name if self.user else "Guest/Driver",
            "rfid_card_id": self.rfid_card_id,
            "rfid_card_uid": self.rfid_card.uid if self.rfid_card else None,
            "card_name": self.rfid_card.card_name if self.rfid_card else None,
            "parking_lot_id": self.parking_lot_id,
            "parking_lot_name": self.parking_lot.name if self.parking_lot else None,
            "parking_slot_id": self.parking_slot_id,
            "slot_number": self.parking_slot.slot_number if self.parking_slot else None,
            "slot_name": self.parking_slot.slot_name if self.parking_slot else None,
            "entry_time": self.entry_time.isoformat() if self.entry_time else None,
            "exit_time": self.exit_time.isoformat() if self.exit_time else None,
            "duration": current_duration,
            "status": self.status,
        }
