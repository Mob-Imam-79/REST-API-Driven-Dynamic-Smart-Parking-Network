import random
from datetime import datetime, timezone
from app.extensions import db
from app.models.device import Device
from app.models.parking_slot import ParkingSlot
from app.models.rfid_card import RFIDCard
from app.models.activity_log import ActivityLog
from app.services.device_service import DeviceService
from app.services.rfid_service import RFIDService

class DemoService:
    DEMO_DEVICE_UID = "ESP32-DEMO-SIMULATOR"

    @classmethod
    def get_or_create_demo_device(cls):
        device = Device.query.filter_by(device_uid=cls.DEMO_DEVICE_UID).first()
        if not device:
            device, _ = DeviceService.register_device(
                device_name="Demo Virtual ESP32",
                device_uid=cls.DEMO_DEVICE_UID,
                parking_lot_id=1,
                firmware_version="1.0.0-demo",
                is_demo=True
            )
            device.is_demo = True
            db.session.commit()
        return device

    @classmethod
    def simulate_telemetry_step(cls):
        device = cls.get_or_create_demo_device()
        device.status = "ONLINE"
        device.last_seen = datetime.now(timezone.utc)

        slots = ParkingSlot.query.filter_by(parking_lot_id=1).all()
        if not slots:
            return []

        telemetry_slots = []
        for slot in slots:
            # Randomly flip or maintain state
            is_occupied = random.random() < 0.5
            dist = round(random.uniform(3.0, 8.5), 1) if is_occupied else round(random.uniform(15.0, 45.0), 1)
            telemetry_slots.append({
                "slot_number": slot.slot_number,
                "distance_cm": dist,
                "status": "OCCUPIED" if dist < 10.0 else "AVAILABLE",
                "sensor_status": "OK"
            })

        return DeviceService.process_telemetry(
            device_uid=cls.DEMO_DEVICE_UID,
            parking_lot_id=1,
            slots_data=telemetry_slots,
            ip_address="192.168.1.199 (Simulated)"
        )

    @classmethod
    def simulate_rfid_scan(cls, card_uid: str = None):
        device = cls.get_or_create_demo_device()
        if not card_uid:
            # Pick a registered card or unauthorized card
            cards = RFIDCard.query.all()
            if cards and random.random() < 0.7:
                card_uid = random.choice(cards).uid
            else:
                card_uid = f"UNAUTH-{random.randint(1000, 9999):X}"

        return RFIDService.process_scan(
            device_uid=cls.DEMO_DEVICE_UID,
            raw_uid=card_uid,
            event_type="ENTRY_REQUEST"
        )
