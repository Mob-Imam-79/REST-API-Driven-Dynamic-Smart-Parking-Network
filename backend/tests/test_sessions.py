def test_parking_sessions_entry_and_exit(client, admin_token):
    # Manual entry
    res = client.post("/api/v1/sessions/entry", 
        json={"parking_lot_id": 1, "parking_slot_id": 1},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res.status_code == 201
    sess = res.get_json()["data"]
    sess_id = sess["id"]
    assert sess["status"] == "ACTIVE"

    # Fetch sessions
    res_list = client.get("/api/v1/sessions")
    assert res_list.status_code == 200
    assert any(s["id"] == sess_id for s in res_list.get_json()["data"])

    # Manual exit
    res_exit = client.post("/api/v1/sessions/exit",
        json={"session_id": sess_id},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_exit.status_code == 200
    assert res_exit.get_json()["data"]["status"] == "COMPLETED"
