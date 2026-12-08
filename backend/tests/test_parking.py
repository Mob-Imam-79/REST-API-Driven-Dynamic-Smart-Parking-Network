def test_get_parking_lots_and_slots(client):
    res = client.get("/api/v1/parking/lots")
    assert res.status_code == 200
    lots = res.get_json()["data"]
    assert len(lots) >= 1
    lot_id = lots[0]["id"]

    res_slots = client.get(f"/api/v1/parking/lots/{lot_id}/slots")
    assert res_slots.status_code == 200
    slots = res_slots.get_json()["data"]
    assert len(slots) >= 2

def test_create_and_update_lot(client, admin_token, operator_token):
    # Operator cannot create lot (requires Admin)
    res_forbidden = client.post("/api/v1/parking/lots", 
        json={"name": "Forbidden Lot", "location": "No Entry"},
        headers={"Authorization": f"Bearer {operator_token}"}
    )
    assert res_forbidden.status_code == 403

    # Admin creates lot
    res_create = client.post("/api/v1/parking/lots", 
        json={"name": "North Annex", "location": "456 North Rd", "total_slots": 5},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_create.status_code == 201
    new_lot = res_create.get_json()["data"]
    new_id = new_lot["id"]

    # Update lot
    res_update = client.put(f"/api/v1/parking/lots/{new_id}",
        json={"description": "Updated description"},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_update.status_code == 200
    assert res_update.get_json()["data"]["description"] == "Updated description"

def test_availability_endpoint(client):
    res = client.get("/api/v1/parking/availability")
    assert res.status_code == 200
    data = res.get_json()["data"]
    assert len(data) >= 1
    assert "available_slots" in data[0]

def test_create_slot_updates_total_slots_accurately(client, admin_token):
    res = client.post(
        "/api/v1/parking/slots",
        json={"parking_lot_id": 1, "slot_number": 3, "slot_name": "Bay 3"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 201
    res_lot = client.get("/api/v1/parking/lots/1")
    assert res_lot.status_code == 200
    assert res_lot.get_json()["data"]["total_slots"] == 3
