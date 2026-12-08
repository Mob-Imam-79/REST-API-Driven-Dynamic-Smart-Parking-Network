from flask import Blueprint, request, current_app
from app.services.demo_service import DemoService
from app.utils.responses import success_response, error_response

demo_bp = Blueprint("demo", __name__)

# In-memory toggle state
_demo_active = True

@demo_bp.route("/status", methods=["GET"])
def demo_status():
    global _demo_active
    return success_response(data={
        "demo_mode_enabled": _demo_active,
        "simulated_device": DemoService.DEMO_DEVICE_UID
    })

@demo_bp.route("/toggle", methods=["POST"])
def toggle_demo():
    global _demo_active
    data = request.get_json() or {}
    if "enabled" in data:
        _demo_active = bool(data["enabled"])
    else:
        _demo_active = not _demo_active

    return success_response(
        data={"demo_mode_enabled": _demo_active},
        message=f"Demo simulation {'enabled' if _demo_active else 'disabled'}"
    )

@demo_bp.route("/simulate-scan", methods=["POST"])
def simulate_scan():
    data = request.get_json() or {}
    card_uid = data.get("card_uid")
    result = DemoService.simulate_rfid_scan(card_uid=card_uid)
    return success_response(data=result, message="Simulated RFID scan executed")

@demo_bp.route("/simulate-telemetry", methods=["POST"])
def simulate_telemetry():
    slots = DemoService.simulate_telemetry_step()
    return success_response(data={"slots": slots}, message="Simulated ultrasonic telemetry step executed")
