def test_rfid_scan_authorized(client):
    res = client.post("/api/v1/rfid/scan", json={
        "device_id": "ESP32-TEST-001",
        "card_uid": "AUTH1234",
        "event": "ENTRY_REQUEST"
    })
    assert res.status_code == 200
    data = res.get_json()["data"]
    assert data["authorized"] is True
    assert data["action"] == "OPEN_GATE"
    assert "Access granted" in data["message"]

def test_rfid_scan_unauthorized_revoked(client):
    res = client.post("/api/v1/rfid/scan", json={
        "device_id": "ESP32-TEST-001",
        "card_uid": "REVOKED123",
        "event": "ENTRY_REQUEST"
    })
    assert res.status_code == 200
    data = res.get_json()["data"]
    assert data["authorized"] is False
    assert data["action"] == "DENY_ACCESS"

def test_rfid_scan_unregistered_card(client):
    res = client.post("/api/v1/rfid/scan", json={
        "device_id": "ESP32-TEST-001",
        "card_uid": "UNKNOWN9999",
        "event": "ENTRY_REQUEST"
    })
    assert res.status_code == 200
    data = res.get_json()["data"]
    assert data["authorized"] is False
    assert data["action"] == "DENY_ACCESS"

def test_rfid_authorize_and_revoke_flow(client, admin_token):
    # Register new card
    res_reg = client.post("/api/v1/rfid/cards", 
        json={"uid": "NEWCARD55", "card_name": "Temporary Visitor", "is_authorized": True},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_reg.status_code == 201
    card_id = res_reg.get_json()["data"]["id"]

    # Revoke authorization
    res_revoke = client.post(f"/api/v1/rfid/cards/{card_id}/revoke", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_revoke.status_code == 200
    assert res_revoke.get_json()["data"]["is_authorized"] is False

    # Scanning this card now must be denied
    res_scan = client.post("/api/v1/rfid/scan", json={"device_id": "ESP32-TEST-001", "card_uid": "NEWCARD55"})
    assert res_scan.get_json()["data"]["authorized"] is False
    assert res_scan.get_json()["data"]["action"] == "DENY_ACCESS"

    # Re-authorize
    res_auth = client.post(f"/api/v1/rfid/cards/{card_id}/authorize", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_auth.status_code == 200
    assert res_auth.get_json()["data"]["is_authorized"] is True

    # Scanning now succeeds
    res_scan_ok = client.post("/api/v1/rfid/scan", json={"device_id": "ESP32-TEST-001", "card_uid": "NEWCARD55"})
    assert res_scan_ok.get_json()["data"]["authorized"] is True
    assert res_scan_ok.get_json()["data"]["action"] == "OPEN_GATE"
