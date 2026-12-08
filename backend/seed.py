import os
from datetime import datetime, timezone, timedelta
from app import create_app
from app.extensions import db
from app.models.user import User
from app.models.parking_lot import ParkingLot
from app.models.parking_slot import ParkingSlot
from app.models.device import Device
from app.models.rfid_card import RFIDCard
from app.models.parking_session import ParkingSession
from app.models.activity_log import ActivityLog
from app.services.device_service import DeviceService

def seed_database():
    app = create_app()
    with app.app_context():
        print("Creating all database tables...")
        db.create_all()

        # Seed Users
        if not User.query.filter_by(email="admin@smartparking.io").first():
            print("Seeding Users...")
            admin = User(name="Alex Rivera", email="admin@smartparking.io", role="Super Admin", is_active=True)
            admin.set_password("admin123")

            manager = User(name="Sarah Chen", email="manager@smartparking.io", role="Parking Administrator", is_active=True)
            manager.set_password("manager123")

            operator = User(name="Marcus Vance", email="operator@smartparking.io", role="Operator", is_active=True)
            operator.set_password("operator123")

            db.session.add_all([admin, manager, operator])
            db.session.commit()
            print("Users seeded: admin@smartparking.io / admin123")

        admin_user = User.query.filter_by(email="admin@smartparking.io").first()
        manager_user = User.query.filter_by(email="manager@smartparking.io").first()

        # Seed Parking Lots
        lot = ParkingLot.query.filter_by(name="Central Plaza Smart Garage").first()
        if not lot:
            print("Seeding Parking Lots...")
            lot = ParkingLot(
                name="Central Plaza Smart Garage",
                location="742 Evergreen Terrace, Sector 4",
                description="Flagship IoT-connected facility equipped with ESP32 controllers and ultrasonic sensors.",
                total_slots=4,
                is_active=True,
            )
            db.session.add(lot)
            db.session.commit()

        # Seed Physical IoT Device
        device_uid = "ESP32-PARKING-001"
        device = Device.query.filter_by(device_uid=device_uid).first()
        if not device:
            print(f"Seeding Hardware Controller {device_uid}...")
            device, raw_key = DeviceService.register_device(
                device_name="ESP32 DevKit V1 Main Controller",
                device_uid=device_uid,
                parking_lot_id=lot.id,
                firmware_version="1.2.0-esp32",
                is_demo=False
            )
            device.status = "ONLINE"
            device.ip_address = "192.168.1.150"
            db.session.commit()

        # Seed Parking Slots (Hardware Slots 1 & 2 matching HC-SR04 sensors)
        slots_data = [
            (1, "Bay 1 - HC-SR04 A (GPIO 27/34)", "AVAILABLE", 28.4),
            (2, "Bay 2 - HC-SR04 B (GPIO 14/35)", "AVAILABLE", 32.1),
            (3, "Bay 3 - Extended Bay", "OCCUPIED", 6.2),
            (4, "Bay 4 - EV Charging Bay", "AVAILABLE", 22.0),
        ]
        for slot_num, s_name, s_status, dist in slots_data:
            slot = ParkingSlot.query.filter_by(parking_lot_id=lot.id, slot_number=slot_num).first()
            if not slot:
                slot = ParkingSlot(
                    parking_lot_id=lot.id,
                    slot_number=slot_num,
                    slot_name=s_name,
                    status=s_status,
                    sensor_device_id=device.id if slot_num <= 2 else None,
                    last_distance_cm=dist,
                )
                db.session.add(slot)
        db.session.commit()

        # Seed RFID Cards
        cards_data = [
            ("A3B4219C", "VIP Executive Card", admin_user.id if admin_user else None, True, True),
            ("4C89D10A", "Facility Staff Permit", manager_user.id if manager_user else None, True, True),
            ("9F112233", "Suspended Access Card", None, False, False),
            ("E244B100", "Visitor Guest Card", None, True, True),
        ]
        for uid, cname, uid_owner, is_auth, is_act in cards_data:
            if not RFIDCard.query.filter_by(uid=uid).first():
                c = RFIDCard(
                    uid=uid,
                    card_name=cname,
                    user_id=uid_owner,
                    is_authorized=is_auth,
                    is_active=is_act,
                )
                db.session.add(c)
        db.session.commit()

        # Seed Initial Activity Logs
        if ActivityLog.query.count() == 0:
            print("Seeding sample Activity Logs...")
            logs = [
                ActivityLog(
                    event_type="DEVICE_ONLINE",
                    title="ESP32-PARKING-001 connected",
                    description="Hardware controller linked to local Wi-Fi and synchronized with REST API",
                    severity="success",
                    device_uid=device_uid,
                ),
                ActivityLog(
                    event_type="SLOT_AVAILABLE",
                    title="Slot #1 is now AVAILABLE",
                    description="Sensor distance measured: 28.4 cm (OK)",
                    severity="success",
                    slot_number=1,
                    device_uid=device_uid,
                ),
                ActivityLog(
                    event_type="ENTRY_APPROVED",
                    title="Access Granted: VIP Executive Card",
                    description="RFID UID A3B4219C verified. Servo gate actuated to 90 degrees.",
                    severity="success",
                    card_uid="A3B4219C",
                    device_uid=device_uid,
                ),
            ]
            db.session.add_all(logs)
            db.session.commit()

        # Seed an Active Session
        vip_card = RFIDCard.query.filter_by(uid="A3B4219C").first()
        slot_3 = ParkingSlot.query.filter_by(slot_number=3).first()
        if not ParkingSession.query.filter_by(status="ACTIVE").first():
            sess = ParkingSession(
                user_id=admin_user.id if admin_user else None,
                rfid_card_id=vip_card.id if vip_card else None,
                parking_lot_id=lot.id,
                parking_slot_id=slot_3.id if slot_3 else None,
                entry_time=datetime.now(timezone.utc) - timedelta(minutes=42),
                status="ACTIVE"
            )
            db.session.add(sess)
            db.session.commit()

        print("Database seeding completed successfully.")

if __name__ == "__main__":
    seed_database()
