from datetime import datetime, timezone
from app.extensions import db, ModelInitMixin

class RFIDCard(ModelInitMixin, db.Model):
    __tablename__ = "rfid_cards"

    id = db.Column(db.Integer, primary_key=True)
    uid = db.Column(db.String(50), unique=True, nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    card_name = db.Column(db.String(100), nullable=False)
    is_authorized = db.Column(db.Boolean, default=True, nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    user = db.relationship("User", back_populates="rfid_cards")
    sessions = db.relationship("ParkingSession", back_populates="rfid_card", lazy="dynamic")

    def to_dict(self):
        return {
            "id": self.id,
            "uid": self.uid,
            "user_id": self.user_id,
            "user_name": self.user.name if self.user else "Unassigned",
            "card_name": self.card_name,
            "is_authorized": self.is_authorized,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
