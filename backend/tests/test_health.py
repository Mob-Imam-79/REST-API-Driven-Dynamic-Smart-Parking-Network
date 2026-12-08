def test_health_check(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.get_json()["data"]["status"] == "healthy"

def test_database_health_check(client):
    res = client.get("/api/v1/health/database")
    assert res.status_code == 200
    assert res.get_json()["data"]["database"] == "connected"
