from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from datetime import datetime, timezone
from app.extensions import db
from app.models.parking_session import ParkingSession
from app.utils.responses import success_response, error_response
from app.utils.auth_decorators import role_required

sessions_bp = Blueprint("sessions", __name__)

@sessions_bp.route("", methods=["GET"])
def get_sessions():
    status = request.args.get("status")
    lot_id = request.args.get("lot_id", type=int)
    limit = request.args.get("limit", default=50, type=int)

    query = ParkingSession.query
    if status:
        query = query.filter_by(status=status.upper())
    if lot_id:
        query = query.filter_by(parking_lot_id=lot_id)

    sessions = query.order_by(ParkingSession.entry_time.desc()).limit(limit).all()
    return success_response(data=[s.to_dict() for s in sessions])

@sessions_bp.route("/<int:session_id>", methods=["GET"])
def get_session(session_id):
    session = db.session.get(ParkingSession, session_id)
    if not session:
        return error_response("Session not found", status_code=404)
    return success_response(data=session.to_dict())

@sessions_bp.route("/entry", methods=["POST"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator", "Operator")
def manual_entry():
    data = request.get_json() or {}
    lot_id = data.get("parking_lot_id", 1)
    slot_id = data.get("parking_slot_id")
    user_id = data.get("user_id")
    card_id = data.get("rfid_card_id")

    session = ParkingSession(
        user_id=user_id,
        rfid_card_id=card_id,
        parking_lot_id=lot_id,
        parking_slot_id=slot_id,
        entry_time=datetime.now(timezone.utc),
        status="ACTIVE"
    )
    db.session.add(session)
    db.session.commit()
    return success_response(data=session.to_dict(), message="Parking session initiated", status_code=201)

@sessions_bp.route("/exit", methods=["POST"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator", "Operator")
def manual_exit():
    data = request.get_json() or {}
    session_id = data.get("session_id")
    if not session_id:
        return error_response("session_id is required", status_code=400)

    session = db.session.get(ParkingSession, session_id)
    if not session:
        return error_response("Parking session not found", status_code=404)

    if session.status == "COMPLETED":
        return error_response("Session is already completed", status_code=400)

    session.exit_time = datetime.now(timezone.utc)
    session.status = "COMPLETED"
    session.calculate_duration()
    db.session.commit()

    return success_response(data=session.to_dict(), message="Parking session ended")
