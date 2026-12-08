from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from app.extensions import db
from app.models.parking_lot import ParkingLot
from app.models.parking_slot import ParkingSlot
from app.models.sensor_log import SensorLog
from app.services.parking_service import ParkingService
from app.utils.responses import success_response, error_response
from app.utils.auth_decorators import role_required

parking_bp = Blueprint("parking", __name__)

@parking_bp.route("/lots", methods=["GET"])
def get_lots():
    lots = ParkingService.get_lots()
    return success_response(data=[lot.to_dict() for lot in lots])

@parking_bp.route("/lots", methods=["POST"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def create_lot():
    data = request.get_json() or {}
    name = data.get("name", "").strip()
    location = data.get("location", "").strip()
    description = data.get("description", "").strip()
    total_slots = data.get("total_slots", 0)

    if not name or not location:
        return error_response("Name and location are required", status_code=400)

    lot = ParkingService.create_lot(name=name, location=location, description=description, total_slots=total_slots)
    return success_response(data=lot.to_dict(), message="Parking lot created successfully", status_code=201)

@parking_bp.route("/lots/<int:lot_id>", methods=["GET"])
def get_lot(lot_id):
    lot = ParkingService.get_lot_by_id(lot_id)
    if not lot:
        return error_response("Parking lot not found", status_code=404)
    return success_response(data=lot.to_dict())

@parking_bp.route("/lots/<int:lot_id>", methods=["PUT"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def update_lot(lot_id):
    data = request.get_json() or {}
    lot = ParkingService.update_lot(lot_id, **data)
    if not lot:
        return error_response("Parking lot not found", status_code=404)
    return success_response(data=lot.to_dict(), message="Parking lot updated")

@parking_bp.route("/lots/<int:lot_id>", methods=["DELETE"])
@jwt_required()
@role_required("Super Admin")
def delete_lot(lot_id):
    success = ParkingService.delete_lot(lot_id)
    if not success:
        return error_response("Parking lot not found", status_code=404)
    return success_response(message="Parking lot deleted successfully")

@parking_bp.route("/lots/<int:lot_id>/slots", methods=["GET"])
def get_lot_slots(lot_id):
    slots = ParkingService.get_slots(lot_id=lot_id)
    return success_response(data=[s.to_dict() for s in slots])

@parking_bp.route("/slots", methods=["GET"])
def get_all_slots():
    lot_id = request.args.get("lot_id", type=int)
    status = request.args.get("status", type=str)
    slots = ParkingService.get_slots(lot_id=lot_id, status=status)
    return success_response(data=[s.to_dict() for s in slots])

@parking_bp.route("/slots", methods=["POST"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def create_slot():
    data = request.get_json() or {}
    lot_id = data.get("parking_lot_id")
    slot_number = data.get("slot_number")
    slot_name = data.get("slot_name", f"Slot #{slot_number}")
    status = data.get("status", "AVAILABLE")

    if not lot_id or slot_number is None:
        return error_response("parking_lot_id and slot_number are required", status_code=400)

    lot = db.session.get(ParkingLot, lot_id)
    if not lot:
        return error_response("Parking lot not found", status_code=404)

    existing = ParkingSlot.query.filter_by(parking_lot_id=lot_id, slot_number=slot_number).first()
    if existing:
        return error_response(f"Slot {slot_number} already exists in this lot", status_code=409)

    slot = ParkingSlot(
        parking_lot_id=lot_id,
        slot_number=slot_number,
        slot_name=slot_name,
        status=status,
    )
    db.session.add(slot)
    db.session.flush()
    lot.total_slots = ParkingSlot.query.filter_by(parking_lot_id=lot_id).count()
    db.session.commit()

    return success_response(data=slot.to_dict(), message="Parking slot created", status_code=201)

@parking_bp.route("/slots/<int:slot_id>", methods=["PUT"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def update_slot(slot_id):
    data = request.get_json() or {}
    slot = db.session.get(ParkingSlot, slot_id)
    if not slot:
        return error_response("Parking slot not found", status_code=404)

    if "slot_name" in data:
        slot.slot_name = data["slot_name"]
    if "status" in data:
        slot.status = data["status"]
    if "sensor_device_id" in data:
        slot.sensor_device_id = data["sensor_device_id"]

    db.session.commit()
    return success_response(data=slot.to_dict(), message="Slot updated")

@parking_bp.route("/availability", methods=["GET"])
def availability():
    lot_id = request.args.get("lot_id", type=int)
    results = ParkingService.get_availability(lot_id=lot_id)
    return success_response(data=results)

@parking_bp.route("/history", methods=["GET"])
def history():
    limit = request.args.get("limit", default=50, type=int)
    logs = SensorLog.query.order_by(SensorLog.timestamp.desc()).limit(limit).all()
    return success_response(data=[l.to_dict() for l in logs])
