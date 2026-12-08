from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from app.models.device import Device
from app.services.device_service import DeviceService
from app.utils.responses import success_response, error_response
from app.utils.auth_decorators import role_required, device_auth_required
from app.extensions import db

devices_bp = Blueprint("devices", __name__)

@devices_bp.route("/register", methods=["POST"])
def register_device():
    data = request.get_json() or {}
    device_name = data.get("device_name", "").strip()
    device_uid = data.get("device_uid", "").strip()
    parking_lot_id = data.get("parking_lot_id")
    firmware_version = data.get("firmware_version", "1.0.0")

    if not device_name or not device_uid:
        return error_response("device_name and device_uid are required", status_code=400)

    device, api_key = DeviceService.register_device(
        device_name=device_name,
        device_uid=device_uid,
        parking_lot_id=parking_lot_id,
        firmware_version=firmware_version,
    )

    return success_response(
        data={
            "device": device.to_dict(),
            "api_key": api_key,
        },
        message="Device registered successfully. Keep your api_key safe as it is hashed.",
        status_code=201
    )

@devices_bp.route("/heartbeat", methods=["POST"])
def heartbeat():
    data = request.get_json() or {}
    device_uid = data.get("device_id") or data.get("device_uid")
    if not device_uid:
        return error_response("device_id/device_uid is required", status_code=400)

    ip_address = request.remote_addr or data.get("ip_address")
    firmware_version = data.get("firmware_version", "1.0.0")
    
    device = DeviceService.record_heartbeat(
        device_uid=device_uid,
        ip_address=ip_address,
        firmware_version=firmware_version
    )

    return success_response(
        data={"device": device.to_dict(), "server_time": device.last_seen.isoformat()},
        message="Heartbeat acknowledged"
    )

@devices_bp.route("", methods=["GET"])
def get_devices():
    DeviceService.check_offline_devices(timeout_seconds=60)
    devices = Device.query.all()
    return success_response(data=[d.to_dict() for d in devices])

@devices_bp.route("/<int:device_id>", methods=["GET"])
def get_device(device_id):
    device = db.session.get(Device, device_id)
    if not device:
        return error_response("Device not found", status_code=404)
    return success_response(data=device.to_dict())

@devices_bp.route("/<int:device_id>", methods=["PUT"])
@jwt_required()
@role_required("Super Admin", "Parking Administrator")
def update_device(device_id):
    data = request.get_json() or {}
    device = db.session.get(Device, device_id)
    if not device:
        return error_response("Device not found", status_code=404)

    if "device_name" in data:
        device.device_name = data["device_name"]
    if "parking_lot_id" in data:
        device.parking_lot_id = data["parking_lot_id"]
    if "status" in data:
        device.status = data["status"]

    db.session.commit()
    return success_response(data=device.to_dict(), message="Device updated")

@devices_bp.route("/<string:device_uid>/telemetry", methods=["POST"])
def post_telemetry(device_uid):
    data = request.get_json() or {}
    parking_lot_id = data.get("parking_lot_id", 1)
    slots = data.get("slots", [])
    
    if not isinstance(slots, list):
        return error_response("'slots' must be a list of slot measurements", status_code=400)

    ip_address = request.remote_addr or data.get("ip_address")
    updated = DeviceService.process_telemetry(
        device_uid=device_uid,
        parking_lot_id=parking_lot_id,
        slots_data=slots,
        ip_address=ip_address
    )

    return success_response(
        data={"updated_slots": updated, "device_id": device_uid},
        message=f"Telemetry recorded for {len(updated)} slots"
    )
