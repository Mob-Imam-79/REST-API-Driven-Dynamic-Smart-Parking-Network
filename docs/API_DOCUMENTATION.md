# REST API Documentation

Base URL: `http://127.0.0.1:5001/api/v1`

All request and response payloads use `application/json`. Standard responses follow:
- Success: `{"success": true, "message": "...", "data": ...}`
- Error: `{"success": false, "message": "..."}`

---

## 1. Authentication (`/auth`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register user (`name`, `email`, `password`, optional `role`) and return JWT tokens |
| `POST` | `/auth/login` | Public | Authenticate user and return `access_token`, `refresh_token`, and `user` |
| `GET` | `/auth/me` | `Authorization: Bearer <access_token>` | Return current user profile |
| `POST` | `/auth/refresh` | `Authorization: Bearer <refresh_token>` | Issue a new `access_token` |
| `POST` | `/auth/logout` | `Authorization: Bearer <access_token>` | Acknowledge client-side logout |

### Example: Login (`POST /auth/login`)
```json
{
  "email": "admin@smartparking.io",
  "password": "admin123"
}
```
Response (`200 OK`):
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "name": "Alex Rivera",
      "email": "admin@smartparking.io",
      "role": "Super Admin",
      "is_active": true
    },
    "access_token": "eyJhbGciOi...",
    "refresh_token": "eyJhbGciOi..."
  }
}
```

---

## 2. Health Checks (`/health`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | API service liveness check |
| `GET` | `/health/database` | Public | Executes `SELECT 1` to verify DB connectivity |

---

## 3. IoT Devices (`/devices`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/devices` | Public | Checks 60 s heartbeat timeout, marks stale nodes `OFFLINE`, returns all devices |
| `GET` | `/devices/{device_id}` | Public | Fetch single device by numeric `id` |
| `POST` | `/devices/register` | Public | Provision device (`device_name`, `device_uid`, `parking_lot_id`, `firmware_version`); returns plaintext `api_key` once |
| `PUT` | `/devices/{device_id}` | Admin JWT (`Super Admin` / `Parking Administrator`) | Update `device_name`, `parking_lot_id`, or `status` |
| `POST` | `/devices/heartbeat` | Device payload | Update `last_seen`, `ip_address`, `firmware_version`, and mark `ONLINE` |
| `POST` | `/devices/{device_uid}/telemetry` | Device payload | Record ultrasonic readings for bay slots and log `SensorLog` / `ActivityLog` |

### Example: Telemetry (`POST /devices/ESP32-PARKING-001/telemetry`)
```json
{
  "device_id": "ESP32-PARKING-001",
  "parking_lot_id": 1,
  "slots": [
    {
      "slot_number": 1,
      "distance_cm": 5.4,
      "status": "OCCUPIED",
      "sensor_status": "OK"
    },
    {
      "slot_number": 2,
      "distance_cm": 25.8,
      "status": "AVAILABLE",
      "sensor_status": "OK"
    }
  ]
}
```
Response (`200 OK`):
```json
{
  "success": true,
  "message": "Telemetry recorded for 2 slots",
  "data": {
    "device_id": "ESP32-PARKING-001",
    "updated_slots": [ ... ]
  }
}
```

---

## 4. RFID Access Control (`/rfid`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/rfid/scan` | Device payload | Verify `card_uid`, create/complete `ParkingSession`, log gate event, return `OPEN_GATE` or `DENY_ACCESS` |
| `GET` | `/rfid/cards` | Public | List all registered RFID cards |
| `POST` | `/rfid/cards` | Admin JWT | Enroll a new RFID card (`uid`, `card_name`, `user_id`, `is_authorized`) |
| `PUT` | `/rfid/cards/{card_id}` | Admin JWT | Update card fields |
| `DELETE` | `/rfid/cards/{card_id}` | `Super Admin` JWT | Delete RFID card |
| `POST` | `/rfid/cards/{card_id}/authorize` | Admin JWT | Authorize and activate card |
| `POST` | `/rfid/cards/{card_id}/revoke` | Admin JWT | Revoke card authorization |

### Example: RFID Scan (`POST /rfid/scan`)
Request:
```json
{
  "device_id": "ESP32-PARKING-001",
  "card_uid": "A3B4219C",
  "event": "ENTRY_REQUEST"
}
```
Approved Response (`200 OK`):
```json
{
  "success": true,
  "message": "Access granted! Entry granted",
  "data": {
    "success": true,
    "authorized": true,
    "message": "Access granted! Entry granted",
    "action": "OPEN_GATE",
    "card_uid": "A3B4219C",
    "card_name": "VIP Executive Card",
    "user_name": "Alex Rivera",
    "session_id": 2
  }
}
```

---

## 5. Parking Facilities & Bays (`/parking`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/parking/lots` | Public | List all parking facilities |
| `POST` | `/parking/lots` | Admin JWT | Create parking facility |
| `GET` | `/parking/lots/{lot_id}` | Public | Get single parking facility |
| `PUT` | `/parking/lots/{lot_id}` | Admin JWT | Update facility metadata |
| `DELETE` | `/parking/lots/{lot_id}` | `Super Admin` JWT | Delete parking facility |
| `GET` | `/parking/lots/{lot_id}/slots` | Public | List bays in a specific lot |
| `GET` | `/parking/slots` | Public | List bays (optional `?lot_id=1&status=AVAILABLE`) |
| `POST` | `/parking/slots` | Admin JWT | Provision a new bay in a lot |
| `PUT` | `/parking/slots/{slot_id}` | Admin JWT | Update bay name, status, or assigned device |
| `GET` | `/parking/availability` | Public | Real-time slot counts & occupancy % per active lot |
| `GET` | `/parking/history` | Public | Latest `SensorLog` records (`?limit=50`) |

---

## 6. Parking Sessions (`/sessions`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/sessions` | Public | List sessions (`?status=ACTIVE\|COMPLETED&lot_id=1&limit=50`) |
| `GET` | `/sessions/{session_id}` | Public | Fetch single session |
| `POST` | `/sessions/entry` | Role JWT (`Super Admin`, `Parking Administrator`, `Operator`) | Manually initiate an `ACTIVE` parking session |
| `POST` | `/sessions/exit` | Role JWT (`Super Admin`, `Parking Administrator`, `Operator`) | End an `ACTIVE` session (`session_id`) and compute duration |

---

## 7. Dashboard & Analytics (`/dashboard`, `/analytics`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/dashboard/overview` | Public | Slot totals, occupancy rate, active sessions, online/total devices |
| `GET` | `/dashboard/recent-activity` | Public | Chronological `ActivityLog` items (`?limit=15&event_type=...`) |
| `GET` | `/dashboard/analytics` | Public | Combined overview KPIs and occupancy trends |
| `GET` | `/analytics/occupancy` | Public | 2-hour interval occupancy trends |
| `GET` | `/analytics/revenue` | Public | Completed session revenue calculation (`$2.50/hr` + baseline) |
| `GET` | `/analytics/parking-duration` | Public | Dwell duration distribution buckets |
| `GET` | `/analytics/peak-hours` | Public | Hourly session counts (`08:00–21:00`) |
| `GET` | `/analytics/device-health` | Public | Device inventory and status |

---

## 8. Demo Simulator (`/demo`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/demo/status` | Public | Current in-memory demo mode status |
| `POST` | `/demo/toggle` | Public | Toggle demo mode flag (`{"enabled": true\|false}`) |
| `POST` | `/demo/simulate-scan` | Public | Trigger simulated RFID scan via `ESP32-DEMO-SIMULATOR` |
| `POST` | `/demo/simulate-telemetry` | Public | Trigger randomized ultrasonic telemetry step across Lot 1 bays |
