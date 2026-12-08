def test_analytics_endpoints(client):
    endpoints = [
        "/api/v1/analytics/occupancy",
        "/api/v1/analytics/revenue",
        "/api/v1/analytics/parking-duration",
        "/api/v1/analytics/peak-hours",
        "/api/v1/analytics/device-health",
        "/api/v1/dashboard/overview",
        "/api/v1/dashboard/recent-activity",
    ]
    for ep in endpoints:
        res = client.get(ep)
        assert res.status_code == 200, f"Endpoint {ep} failed with {res.status_code}"
        assert res.get_json()["success"] is True
