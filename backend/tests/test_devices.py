def test_device_heartbeat(client):
    res = client.post("/api/v1/devices/heartbeat", json={
        "device_id": "ESP32-TEST-001",
        "ip_address": "192.168.1.105",
        "firmware_version": "1.2.0"
    })
    assert res.status_code == 200
    assert res.get_json()["success"] is True
    assert res.get_json()["data"]["device"]["status"] == "ONLINE"

def test_device_telemetry_occupancy(client):
    # Telemetry where slot 1 distance < 10 cm (OCCUPIED) and slot 2 >= 10 cm (AVAILABLE)
    res = client.post("/api/v1/devices/ESP32-TEST-001/telemetry", json={
        "parking_lot_id": 1,
        "slots": [
            {"slot_number": 1, "distance_cm": 4.5, "status": "OCCUPIED", "sensor_status": "OK"},
            {"slot_number": 2, "distance_cm": 25.0, "status": "AVAILABLE", "sensor_status": "OK"}
        ]
    })
    assert res.status_code == 200
    data = res.get_json()["data"]["updated_slots"]
    assert len(data) == 2

    # Verify slot statuses reflected in parking API
    res_slots = client.get("/api/v1/parking/lots/1/slots")
    slots = {s["slot_number"]: s for s in res_slots.get_json()["data"]}
    assert slots[1]["status"] == "OCCUPIED"
    assert slots[2]["status"] == "AVAILABLE"

def test_device_telemetry_sensor_error_handling(client):
    # Sensor timeout / error should never be reported as AVAILABLE
    res = client.post("/api/v1/devices/ESP32-TEST-001/telemetry", json={
        "parking_lot_id": 1,
        "slots": [
            {"slot_number": 1, "distance_cm": -1.0, "status": "UNKNOWN", "sensor_status": "ERROR"}
        ]
    })
    assert res.status_code == 200
    res_slots = client.get("/api/v1/parking/lots/1/slots")
    slots = {s["slot_number"]: s for s in res_slots.get_json()["data"]}
    assert slots[1]["status"] in ("SENSOR_ERROR", "UNKNOWN")
    assert slots[1]["status"] != "AVAILABLE"
