def test_register_and_login(client):
    # Register new user
    res = client.post("/api/v1/auth/register", json={
        "name": "Jane Doe",
        "email": "jane@example.com",
        "password": "securepassword123",
        "role": "Parking Administrator"
    })
    assert res.status_code == 201
    data = res.get_json()
    assert data["success"] is True
    assert "access_token" in data["data"]
    assert data["data"]["user"]["email"] == "jane@example.com"

    # Login with valid credentials
    res_login = client.post("/api/v1/auth/login", json={
        "email": "jane@example.com",
        "password": "securepassword123"
    })
    assert res_login.status_code == 200
    token = res_login.get_json()["data"]["access_token"]
    assert token is not None

    # Get /me with token
    res_me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res_me.status_code == 200
    assert res_me.get_json()["data"]["user"]["name"] == "Jane Doe"

def test_login_invalid_credentials(client):
    res = client.post("/api/v1/auth/login", json={
        "email": "admin@test.com",
        "password": "wrongpassword"
    })
    assert res.status_code == 401
    assert res.get_json()["success"] is False

def test_duplicate_registration(client):
    res = client.post("/api/v1/auth/register", json={
        "name": "Admin Dupe",
        "email": "admin@test.com",
        "password": "password123"
    })
    assert res.status_code == 409
