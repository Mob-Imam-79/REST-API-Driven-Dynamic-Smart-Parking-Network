from datetime import datetime, timezone
from app.extensions import db
from app.models.rfid_card import RFIDCard
from app.models.parking_session import ParkingSession
from app.models.parking_slot import ParkingSlot
from app.models.activity_log import ActivityLog
from app.models.device import Device

class RFIDService:
    @staticmethod
    def process_scan(device_uid: str, raw_uid: str, event_type: str = "ENTRY_REQUEST"):
        clean_uid = raw_uid.strip().upper()
        device = Device.query.filter_by(device_uid=device_uid).first()
        is_demo = device.is_demo if device else False

        # Find card
        card = RFIDCard.query.filter_by(uid=clean_uid).first()

        # Check if unregistered
        if not card:
            act = ActivityLog(
                event_type="ENTRY_DENIED",
                title=f"Unregistered RFID Card Scanned ({clean_uid})",
                description=f"Device {device_uid} rejected unauthorized card {clean_uid}",
                severity="error",
                device_uid=device_uid,
                card_uid=clean_uid,
                is_demo=is_demo,
            )
            db.session.add(act)
            db.session.commit()
            return {
                "success": True,
                "authorized": False,
                "message": "Unauthorized RFID card: Not registered in system",
                "action": "DENY_ACCESS",
                "card_uid": clean_uid,
                "card_name": None,
                "user_name": None,
            }

        # Check if inactive or unauthorized
        if not card.is_active or not card.is_authorized:
            reason = "Card is deactivated" if not card.is_active else "Card authorization has been revoked"
            act = ActivityLog(
                event_type="ENTRY_DENIED",
                title=f"Access Denied for Card '{card.card_name}'",
                description=f"{reason} (UID: {clean_uid}) at {device_uid}",
                severity="warning",
                device_uid=device_uid,
                card_uid=clean_uid,
                is_demo=is_demo,
            )
            db.session.add(act)
            db.session.commit()
            return {
                "success": True,
                "authorized": False,
                "message": f"Access denied: {reason}",
                "action": "DENY_ACCESS",
                "card_uid": clean_uid,
                "card_name": card.card_name,
                "user_name": card.user.name if card.user else "Driver",
            }

        # Authorized card: Handle session logic
        lot_id = device.parking_lot_id if device and device.parking_lot_id else 1
        active_session = ParkingSession.query.filter_by(
            rfid_card_id=card.id,
            status="ACTIVE"
        ).order_by(ParkingSession.entry_time.desc()).first()

        session_id = None
        action_note = "Entry granted"

        if active_session:
            # Vehicle is exiting!
            now = datetime.now(timezone.utc)
            active_session.exit_time = now
            active_session.status = "COMPLETED"
            active_session.calculate_duration()
            session_id = active_session.id
            action_note = f"Exit granted. Duration: {active_session.duration // 60}m {active_session.duration % 60}s"
            
            act = ActivityLog(
                event_type="EXIT_APPROVED",
                title=f"Vehicle Exit: {card.card_name}",
                description=f"{card.user.name if card.user else 'Driver'} exited via gate {device_uid}. Session completed.",
                severity="success",
                device_uid=device_uid,
                card_uid=clean_uid,
                is_demo=is_demo,
            )
            db.session.add(act)
        else:
            # Vehicle is entering: create active session
            new_session = ParkingSession(
                user_id=card.user_id,
                rfid_card_id=card.id,
                parking_lot_id=lot_id,
                entry_time=datetime.now(timezone.utc),
                status="ACTIVE"
            )
            db.session.add(new_session)
            db.session.flush()
            session_id = new_session.id
            
            act = ActivityLog(
                event_type="ENTRY_APPROVED",
                title=f"Access Granted: {card.card_name}",
                description=f"{card.user.name if card.user else 'Driver'} scanned at gate {device_uid}. Gate opened.",
                severity="success",
                device_uid=device_uid,
                card_uid=clean_uid,
                is_demo=is_demo,
            )
            db.session.add(act)

        # Gate opened log
        gate_act = ActivityLog(
            event_type="GATE_OPENED",
            title=f"Gate Opened by {device_uid}",
            description=f"Servo actuated to 90 degrees for {card.card_name} (3s timeout)",
            severity="info",
            device_uid=device_uid,
            card_uid=clean_uid,
            is_demo=is_demo,
        )
        db.session.add(gate_act)

        db.session.commit()

        return {
            "success": True,
            "authorized": True,
            "message": f"Access granted! {action_note}",
            "action": "OPEN_GATE",
            "card_uid": clean_uid,
            "card_name": card.card_name,
            "user_name": card.user.name if card.user else "Driver",
            "session_id": session_id,
        }
