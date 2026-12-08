import pytest
from app import create_app
from app.config import TestConfig
from app.extensions import db
from app.models.user import User
from app.models.parking_lot import ParkingLot
from app.models.parking_slot import ParkingSlot
from app.models.device import Device
from app.models.rfid_card import RFIDCard
from app.services.device_service import DeviceService

@pytest.fixture(scope="session")
def app():
    app = create_app(TestConfig)
    return app

@pytest.fixture(autouse=True)
def client(app):
    with app.app_context():
        db.create_all()

        # Create test admin
        admin = User(name="Admin Tester", email="admin@test.com", role="Super Admin", is_active=True)
        admin.set_password("adminpass")
        db.session.add(admin)

        # Create test operator
        operator = User(name="Operator Tester", email="operator@test.com", role="Operator", is_active=True)
        operator.set_password("operatorpass")
        db.session.add(operator)

        # Create test parking lot
        lot = ParkingLot(name="Test Garage", location="123 Test St", total_slots=2, is_active=True)
        db.session.add(lot)
        db.session.flush()

        # Create slots
        s1 = ParkingSlot(parking_lot_id=lot.id, slot_number=1, slot_name="Slot 1", status="AVAILABLE")
        s2 = ParkingSlot(parking_lot_id=lot.id, slot_number=2, slot_name="Slot 2", status="AVAILABLE")
        db.session.add_all([s1, s2])

        # Create test device
        dev, dev_key = DeviceService.register_device(
            device_name="Test ESP32",
            device_uid="ESP32-TEST-001",
            parking_lot_id=lot.id,
        )

        # Create test cards
        card_auth = RFIDCard(uid="AUTH1234", card_name="Authorized Card", user_id=admin.id, is_authorized=True, is_active=True)
        card_revoked = RFIDCard(uid="REVOKED123", card_name="Revoked Card", user_id=None, is_authorized=False, is_active=True)
        db.session.add_all([card_auth, card_revoked])

        db.session.commit()

        yield app.test_client()

        db.session.remove()
        db.drop_all()

@pytest.fixture
def admin_token(client):
    res = client.post("/api/v1/auth/login", json={"email": "admin@test.com", "password": "adminpass"})
    return res.get_json()["data"]["access_token"]

@pytest.fixture
def operator_token(client):
    res = client.post("/api/v1/auth/login", json={"email": "operator@test.com", "password": "operatorpass"})
    return res.get_json()["data"]["access_token"]
