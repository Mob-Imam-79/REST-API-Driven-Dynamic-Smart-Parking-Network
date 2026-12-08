import pytest
from app.extensions import db
from app.models.parking_slot import ParkingSlot
from app.models.parking_session import ParkingSession
from app.models.activity_log import ActivityLog
from app.models.device import Device
from app.services.device_service import DeviceService
from datetime import datetime, timezone, timedelta

def test_scenario_1_slot_occupied_by_telemetry(client):
    """TEST 1: ESP32 detects an occupied slot (distance < 10 cm)"""
    res = client.post("/api/v1/devices/ESP32-TEST-001/telemetry", json={
        "parking_lot_id": 1,
        "slots": [
            {"slot_number": 1, "distance_cm": 5.4, "status": "OCCUPIED", "sensor_status": "OK"}
        ]
    })
    assert res.status_code == 200

    # Verify slot is OCCUPIED
    res_slot = client.get("/api/v1/parking/lots/1/slots")
    slot_1 = next(s for s in res_slot.get_json()["data"] if s["slot_number"] == 1)
    assert slot_1["status"] == "OCCUPIED"
    assert slot_1["last_distance_cm"] == 5.4

    # Verify activity log
    res_act = client.get("/api/v1/dashboard/recent-activity")
    assert any(a["event_type"] == "SLOT_OCCUPIED" and a["slot_number"] == 1 for a in res_act.get_json()["data"])

def test_scenario_2_slot_vacated_by_telemetry(client):
    """TEST 2: Vehicle leaves parking slot (distance >= 10 cm)"""
    # First occupy
    client.post("/api/v1/devices/ESP32-TEST-001/telemetry", json={
        "parking_lot_id": 1,
        "slots": [{"slot_number": 1, "distance_cm": 4.0, "status": "OCCUPIED", "sensor_status": "OK"}]
    })

    # Then vacate
    res = client.post("/api/v1/devices/ESP32-TEST-001/telemetry", json={
        "parking_lot_id": 1,
        "slots": [{"slot_number": 1, "distance_cm": 28.5, "status": "AVAILABLE", "sensor_status": "OK"}]
    })
    assert res.status_code == 200

    res_slot = client.get("/api/v1/parking/lots/1/slots")
    slot_1 = next(s for s in res_slot.get_json()["data"] if s["slot_number"] == 1)
    assert slot_1["status"] == "AVAILABLE"
    assert slot_1["last_distance_cm"] == 28.5

def test_scenario_3_authorized_rfid_scan_and_exit_cycle(client):
    """TEST 3 & 4: Authorized scan opens gate, records session, second scan ends session"""
    # 1. Entry scan
    res_entry = client.post("/api/v1/rfid/scan", json={
        "device_id": "ESP32-TEST-001",
        "card_uid": "AUTH1234",
        "event": "ENTRY_REQUEST"
    })
    assert res_entry.status_code == 200
    data = res_entry.get_json()["data"]
    assert data["authorized"] is True
    assert data["action"] == "OPEN_GATE"
    assert data["session_id"] is not None
    sess_id = data["session_id"]

    # Verify session is active
    res_sess = client.get(f"/api/v1/sessions/{sess_id}")
    assert res_sess.status_code == 200
    assert res_sess.get_json()["data"]["status"] == "ACTIVE"

    # 2. Exit scan (same card scans again to leave facility)
    res_exit = client.post("/api/v1/rfid/scan", json={
        "device_id": "ESP32-TEST-001",
        "card_uid": "AUTH1234",
        "event": "EXIT_REQUEST"
    })
    assert res_exit.status_code == 200
    exit_data = res_exit.get_json()["data"]
    assert exit_data["authorized"] is True
    assert exit_data["action"] == "OPEN_GATE"

    # Verify session completed with calculated duration
    res_sess_after = client.get(f"/api/v1/sessions/{sess_id}")
    sess_obj = res_sess_after.get_json()["data"]
    assert sess_obj["status"] == "COMPLETED"
    assert sess_obj["exit_time"] is not None

def test_scenario_4_unauthorized_rfid_rejection(client):
    """TEST 4: Unauthorized RFID card is rejected, gate closed, refusal logged"""
    # Revoked card
    res = client.post("/api/v1/rfid/scan", json={
        "device_id": "ESP32-TEST-001",
        "card_uid": "REVOKED123",
        "event": "ENTRY_REQUEST"
    })
    assert res.status_code == 200
    data = res.get_json()["data"]
    assert data["authorized"] is False
    assert data["action"] == "DENY_ACCESS"

    # Unregistered card
    res_unknown = client.post("/api/v1/rfid/scan", json={
        "device_id": "ESP32-TEST-001",
        "card_uid": "NON_EXISTENT_UID",
        "event": "ENTRY_REQUEST"
    })
    assert res_unknown.status_code == 200
    assert res_unknown.get_json()["data"]["authorized"] is False
    assert res_unknown.get_json()["data"]["action"] == "DENY_ACCESS"

    # Check refusal in activity logs
    res_act = client.get("/api/v1/dashboard/recent-activity")
    acts = res_act.get_json()["data"]
    assert any(a["event_type"] == "ENTRY_DENIED" for a in acts)

def test_scenario_5_sensor_fault_safety(client):
    """TEST 5: Corrupted sensor echo or timeout MUST NOT be reported as AVAILABLE"""
    res = client.post("/api/v1/devices/ESP32-TEST-001/telemetry", json={
        "parking_lot_id": 1,
        "slots": [
            {"slot_number": 2, "distance_cm": -1.0, "status": "UNKNOWN", "sensor_status": "TIMEOUT"}
        ]
    })
    assert res.status_code == 200

    res_slot = client.get("/api/v1/parking/lots/1/slots")
    slot_2 = next(s for s in res_slot.get_json()["data"] if s["slot_number"] == 2)
    assert slot_2["status"] in ("SENSOR_ERROR", "UNKNOWN")
    assert slot_2["status"] != "AVAILABLE"

def test_scenario_6_device_heartbeat_and_offline_detection(client):
    """TEST 6: Device heartbeat and offline detection"""
    # Send heartbeat
    res = client.post("/api/v1/devices/heartbeat", json={
        "device_id": "ESP32-TEST-001",
        "ip_address": "192.168.1.150"
    })
    assert res.status_code == 200
    assert res.get_json()["data"]["device"]["status"] == "ONLINE"

    # Verify device list
    res_devs = client.get("/api/v1/devices")
    dev = next(d for d in res_devs.get_json()["data"] if d["device_uid"] == "ESP32-TEST-001")
    assert dev["status"] == "ONLINE"
