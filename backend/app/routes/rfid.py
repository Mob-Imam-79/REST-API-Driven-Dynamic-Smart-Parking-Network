from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from app.extensions import db
from app.models.rfid_card import RFIDCard
from app.models.activity_log import ActivityLog
from app.services.rfid_service import RFIDService
from app.utils.responses import success_response, error_response
from app.utils.validators import validate_rfid_uid
from app.utils.auth_decorators import role_required

rfid_bp = Blueprint("rfid", __name__)

@rfid_bp.route("/scan", methods=["POST"])
def scan_rfid():
    data = request.get_json() or {}
    device_id = data.get("device_id") or data.get("device_uid") or "ESP32-PARKING-001"
    card_uid = data.get("card_uid")
    event = data.get("event", "ENTRY_REQUEST")

    if not card_uid:
        return error_response("card_uid is required", status_code=400)

    result = RFIDService.process_scan(
        device_uid=device_id,
        raw_uid=card_uid,
        event_type=event
    )

    return success_response(data=result, message=result.get("message"))

@rfid_bp.route("/cards", methods=["GET"])
def get_cards():
    cards = RFIDCard.query.all()
    return success_response(data=[c.to_dict() for c in cards])

@rfid_bp.route("/cards", methods=["POST"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def register_card():
    data = request.get_json() or {}
    raw_uid = data.get("uid", "")
    card_name = data.get("card_name", "").strip()
    user_id = data.get("user_id")
    is_authorized = data.get("is_authorized", True)

    valid_uid, cleaned_uid = validate_rfid_uid(raw_uid)
    if not valid_uid:
        return error_response(cleaned_uid, status_code=400)
    if not card_name:
        return error_response("Card name or vehicle plate description is required", status_code=400)

    existing = RFIDCard.query.filter_by(uid=cleaned_uid).first()
    if existing:
        return error_response(f"RFID card with UID {cleaned_uid} already exists", status_code=409)

    card = RFIDCard(
        uid=cleaned_uid,
        card_name=card_name,
        user_id=user_id,
        is_authorized=is_authorized,
        is_active=True
    )
    db.session.add(card)

    act = ActivityLog(
        event_type="CARD_REGISTERED",
        title=f"New RFID Card Registered: {card_name}",
        description=f"UID {cleaned_uid} enrolled into system",
        severity="info",
        card_uid=cleaned_uid,
    )
    db.session.add(act)
    db.session.commit()

    return success_response(data=card.to_dict(), message="Card registered successfully", status_code=201)

@rfid_bp.route("/cards/<int:card_id>", methods=["PUT"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def update_card(card_id):
    data = request.get_json() or {}
    card = db.session.get(RFIDCard, card_id)
    if not card:
        return error_response("Card not found", status_code=404)

    if "card_name" in data:
        card.card_name = data["card_name"]
    if "user_id" in data:
        card.user_id = data["user_id"]
    if "is_authorized" in data:
        card.is_authorized = bool(data["is_authorized"])
    if "is_active" in data:
        card.is_active = bool(data["is_active"])

    db.session.commit()
    return success_response(data=card.to_dict(), message="Card updated")

@rfid_bp.route("/cards/<int:card_id>", methods=["DELETE"])
@jwt_required()
@role_required("Super Admin")
def delete_card(card_id):
    card = db.session.get(RFIDCard, card_id)
    if not card:
        return error_response("Card not found", status_code=404)

    db.session.delete(card)
    db.session.commit()
    return success_response(message="Card deleted successfully")

@rfid_bp.route("/cards/<int:card_id>/authorize", methods=["POST"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def authorize_card(card_id):
    card = db.session.get(RFIDCard, card_id)
    if not card:
        return error_response("Card not found", status_code=404)
    card.is_authorized = True
    card.is_active = True
    db.session.commit()
    return success_response(data=card.to_dict(), message=f"Card '{card.card_name}' authorized successfully")

@rfid_bp.route("/cards/<int:card_id>/revoke", methods=["POST"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def revoke_card(card_id):
    card = db.session.get(RFIDCard, card_id)
    if not card:
        return error_response("Card not found", status_code=404)
    card.is_authorized = False
    db.session.commit()
    return success_response(data=card.to_dict(), message=f"Access revoked for card '{card.card_name}'")
