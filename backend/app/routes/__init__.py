from app.routes.auth import auth_bp
from app.routes.dashboard import dashboard_bp
from app.routes.parking import parking_bp
from app.routes.devices import devices_bp
from app.routes.rfid import rfid_bp
from app.routes.sessions import sessions_bp
from app.routes.analytics import analytics_bp
from app.routes.health import health_bp
from app.routes.demo import demo_bp

__all__ = [
    "auth_bp",
    "dashboard_bp",
    "parking_bp",
    "devices_bp",
    "rfid_bp",
    "sessions_bp",
    "analytics_bp",
    "health_bp",
    "demo_bp",
]
