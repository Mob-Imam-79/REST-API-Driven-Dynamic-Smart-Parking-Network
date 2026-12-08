from datetime import datetime, timezone, timedelta
from app.extensions import db
from app.models.device import Device
from app.models.parking_slot import ParkingSlot
from app.models.activity_log import ActivityLog
from app.services.parking_service import ParkingService

class DeviceService:
    @staticmethod
    def register_device(device_name: str, device_uid: str, parking_lot_id: int = None, firmware_version: str = "1.0.0", is_demo: bool = False):
        device = Device.query.filter_by(device_uid=device_uid).first()
        raw_key = Device.generate_api_key()
        
        if device:
            device.device_name = device_name
            if parking_lot_id:
                device.parking_lot_id = parking_lot_id
            device.firmware_version = firmware_version
            device.status = "ONLINE"
            device.last_seen = datetime.now(timezone.utc)
            device.set_api_key(raw_key)
        else:
            device = Device(
                device_name=device_name,
                device_uid=device_uid,
                parking_lot_id=parking_lot_id,
                firmware_version=firmware_version,
                status="ONLINE",
                last_seen=datetime.now(timezone.utc),
                is_demo=is_demo
            )
            device.set_api_key(raw_key)
            db.session.add(device)

        act = ActivityLog(
            event_type="DEVICE_REGISTERED",
            title=f"Device Registered: {device_name}",
            description=f"Device {device_uid} provisioned with firmware {firmware_version}",
            severity="info",
            device_uid=device_uid,
            is_demo=is_demo,
        )
        db.session.add(act)
        db.session.commit()
        return device, raw_key

    @staticmethod
    def record_heartbeat(device_uid: str, ip_address: str = None, firmware_version: str = None, is_demo: bool = False):
        device = Device.query.filter_by(device_uid=device_uid).first()
        now = datetime.now(timezone.utc)
        
        if not device:
            # Auto-register device
            device, _ = DeviceService.register_device(
                device_name=f"ESP32 Controller ({device_uid})",
                device_uid=device_uid,
                firmware_version=firmware_version or "1.0.0",
                is_demo=is_demo
            )

        was_offline = device.status == "OFFLINE"
        device.status = "ONLINE"
        device.last_seen = now
        if ip_address:
            device.ip_address = ip_address
        if firmware_version:
            device.firmware_version = firmware_version

        if was_offline:
            act = ActivityLog(
                event_type="DEVICE_ONLINE",
                title=f"Device Back Online: {device.device_name}",
                description=f"Heartbeat received from {device_uid} ({ip_address or 'IP Unknown'})",
                severity="success",
                device_uid=device_uid,
                is_demo=device.is_demo,
            )
            db.session.add(act)

        db.session.commit()
        return device

    @staticmethod
    def check_offline_devices(timeout_seconds: int = 60):
        threshold = datetime.now(timezone.utc) - timedelta(seconds=timeout_seconds)
        online_devices = Device.query.filter(Device.status == "ONLINE", Device.last_seen < threshold).all()
        changed = []
        for dev in online_devices:
            dev.status = "OFFLINE"
            act = ActivityLog(
                event_type="DEVICE_OFFLINE",
                title=f"Device Went Offline: {dev.device_name}",
                description=f"No heartbeat received from {dev.device_uid} for over {timeout_seconds}s",
                severity="warning",
                device_uid=dev.device_uid,
                is_demo=dev.is_demo,
            )
            db.session.add(act)
            changed.append(dev)
        if changed:
            db.session.commit()
        return changed

    @staticmethod
    def process_telemetry(device_uid: str, parking_lot_id: int, slots_data: list, ip_address: str = None):
        device = Device.query.filter_by(device_uid=device_uid).first()
        now = datetime.now(timezone.utc)
        
        if not device:
            device, _ = DeviceService.register_device(
                device_name=f"ESP32 ({device_uid})",
                device_uid=device_uid,
                parking_lot_id=parking_lot_id,
            )

        device.status = "ONLINE"
        device.last_seen = now
        if ip_address:
            device.ip_address = ip_address
        if parking_lot_id and not device.parking_lot_id:
            device.parking_lot_id = parking_lot_id

        updated_slots = []
        for slot_info in slots_data:
            slot_num = slot_info.get("slot_number")
            dist = slot_info.get("distance_cm")
            raw_status = slot_info.get("status")
            sensor_status = slot_info.get("sensor_status", "OK")

            # Validate occupancy logic:
            # Below 10 cm = OCCUPIED
            # At or above 10 cm = AVAILABLE
            # Sensor timeout / out of range = SENSOR_ERROR or UNKNOWN
            if sensor_status != "OK" or dist is None or dist < 0:
                final_status = "SENSOR_ERROR" if sensor_status in ("ERROR", "TIMEOUT") else "UNKNOWN"
            else:
                final_status = "OCCUPIED" if dist < 10.0 else "AVAILABLE"

            slot = ParkingService.update_slot_telemetry(
                parking_lot_id=parking_lot_id,
                slot_number=slot_num,
                distance_cm=dist,
                status=final_status,
                sensor_status=sensor_status,
                device=device
            )
            updated_slots.append(slot.to_dict())

        db.session.commit()
        return updated_slots
