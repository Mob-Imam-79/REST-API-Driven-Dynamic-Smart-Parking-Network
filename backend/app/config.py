import os
from datetime import timedelta

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production-smart-parking-2026")
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///smart_parking.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # JWT Settings
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-key-change-in-production-2026")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_MINUTES", "60")))
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=int(os.getenv("JWT_REFRESH_TOKEN_EXPIRES_DAYS", "30")))
    JWT_TOKEN_LOCATION = ["headers"]
    JWT_HEADER_NAME = "Authorization"
    JWT_HEADER_TYPE = "Bearer"
    
    # System & Hardware Settings
    DEVICE_HEARTBEAT_TIMEOUT_SECONDS = int(os.getenv("DEVICE_HEARTBEAT_TIMEOUT_SECONDS", "60"))
    GATE_OPEN_DURATION_SECONDS = int(os.getenv("GATE_OPEN_DURATION_SECONDS", "3"))
    SLOT_OCCUPANCY_DISTANCE_THRESHOLD_CM = float(os.getenv("SLOT_OCCUPANCY_DISTANCE_THRESHOLD_CM", "10.0"))
    
    # Demo Mode
    ENABLE_DEMO_MODE = os.getenv("ENABLE_DEMO_MODE", "true").lower() in ("true", "1", "yes")
    DEMO_SIMULATION_INTERVAL_SECONDS = int(os.getenv("DEMO_SIMULATION_INTERVAL_SECONDS", "10"))

class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=15)
