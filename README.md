# REST API-Driven Dynamic Smart Parking Network

**An IoT-Based Intelligent Parking Management and Vehicle Access Control System**

*(Dashboard brand: **ParkPulse**)*

---

## 1. Project Overview

**REST API-Driven Dynamic Smart Parking Network (ParkPulse)** is a full-stack IoT smart parking management and automated vehicle access control system. It connects an **ESP32 DevKit V1** edge hardware node to a centralized **Flask REST API** backend, a **SQLAlchemy** relational database (SQLite for local development, PostgreSQL-compatible for production), and a **React + TypeScript** web dashboard.

### How the System Works Together
1. **Ultrasonic Slot Sensing**: Two **HC-SR04** ultrasonic sensors mounted over parking bays measure vehicle proximity. Distances below `10.0 cm` mark a bay `OCCUPIED`; distances `>= 10.0 cm` (within `2.0–300.0 cm`) mark it `AVAILABLE`; timeouts or out-of-range readings report `SENSOR_ERROR` / `UNKNOWN` rather than falsely reporting `AVAILABLE`.
2. **RFID Vehicle Identification**: When a driver taps a card on the **MFRC522** RFID reader, the ESP32 reads the card UID over hardware SPI and sends a verification request to `POST /api/v1/rfid/scan`.
3. **Centralized Access Decision & Gate Control**: The Flask backend validates the card in the database, starts or completes a parking session, logs the event, and responds with `OPEN_GATE` or `DENY_ACCESS`. Only upon explicit backend approval does the ESP32 actuate the **SG90** servo barrier to `90°` for `3` seconds before closing it back to `0°`.
4. **Local LCD Feedback**: A **JHD162A 16x2 parallel LCD** displays live bay availability, gate state (`[OPN]` / `[CLS]`), Wi-Fi status, and transient RFID access messages.
5. **Web Dashboard & Simulator**: Operators and administrators monitor live bay occupancy, devices, RFID credentials, parking sessions, activity logs, and analytics charts in real time via a white-and-blue React dashboard—and can test the full workflow using the built-in **Demo Simulator** even when physical ESP32 hardware is disconnected.

---

## 2. Key Features

| # | Feature | Status | Implementation Notes |
|---|---|---|---|
| 1 | **Real-Time Slot Detection** | Implemented | Dual HC-SR04 ultrasonic sensors (`< 10 cm` = `OCCUPIED`, `>= 10 cm` = `AVAILABLE`, fault-safe `SENSOR_ERROR`/`UNKNOWN`), 60 ms acoustic separation, 4 s telemetry interval. |
| 2 | **RFID Identification and Authentication** | Implemented | Hardware SPI MFRC522 UID reading with 2.5 s duplicate-scan debounce and backend card lookup (`is_authorized` + `is_active`). |
| 3 | **Automatic Gate Control** | Implemented | Non-blocking SG90 PWM servo (`0°` closed, `90°` open for 3,000 ms) triggered only when backend returns `authorized: true` and `action: "OPEN_GATE"`. |
| 4 | **LCD Status Display** | Implemented | JHD162A 16x2 LCD via 4-bit parallel interface showing Bay 1 & Bay 2 status/distance, gate status, Wi-Fi IP, and access prompts. |
| 5 | **REST API Communication** | Implemented | JSON-over-HTTP client (`HTTPClient` + `ArduinoJson`) with 3.5 s timeout calling `/devices/heartbeat`, `/devices/{uid}/telemetry`, and `/rfid/scan`. |
| 6 | **Centralized Backend** | Implemented | Modular Flask application factory (`create_app`) with 9 `/api/v1/*` blueprints, service layer, standard JSON envelopes, and CORS support. |
| 7 | **Database and Data Storage** | Implemented | 8 SQLAlchemy models (`users`, `parking_lots`, `parking_slots`, `iot_devices`, `rfid_cards`, `parking_sessions`, `sensor_logs`, `activity_logs`) with SQLite default and PostgreSQL support. |
| 8 | **Web Dashboard** | Implemented | React 18 + TypeScript + Tailwind CSS white-and-blue SaaS interface with 13 routed views. |
| 9 | **Live Slot Monitoring** | Implemented | Real-time bay grid (`LiveParking`) with 3 s auto-polling, status filters (`ALL`, `AVAILABLE`, `OCCUPIED`, `SENSOR_ERROR`), and distance readouts. |
| 10 | **Device Monitoring and Health** | Implemented | Heartbeat tracking, automatic `ONLINE` -> `OFFLINE` transition after 60 s inactivity, device provisioning with hashed API keys. |
| 11 | **Parking Sessions and Activity Records** | Implemented | Automatic session creation on authorized RFID entry and completion/duration calculation on exit scan, manual entry/exit endpoints, CSV export, and searchable activity audit logs. |
| 12 | **Analytics and Charts** | Implemented (with baseline fallbacks) | Recharts visualizations for occupancy trends, duration distribution, peak hours, and revenue (`$2.50/hr`); falls back to baseline sample values when DB has no historical records, and 2 KPI cards on `Analytics.tsx` (`Avg Turnaround`, `Peak Dwell Window`) currently display static summary text. |
| 13 | **Authentication and Role-Based Access** | Implemented (partial hardening) | JWT access/refresh tokens (`POST /auth/login`, `/refresh`, `/me`) and `role_required` (`Super Admin`, `Parking Administrator`, `Operator`) on admin CRUD routes. Note: public `/auth/register` allows selecting a role, and `/devices/heartbeat`, `/telemetry`, `/rfid/scan`, and `/demo/*` do not strictly enforce device API keys yet to keep Demo Mode working seamlessly. |
| 14 | **RFID Card Management** | Implemented | Enroll, authorize, revoke, delete, and simulate-scan RFID cards from the dashboard. |
| 15 | **Activity Logging and Security Monitoring** | Implemented | Automatic audit logging of RFID approvals/denials, gate openings, bay state transitions, and device online/offline events. |
| 16 | **Network Failure Handling and Reconnection** | Implemented | ESP32 checks Wi-Fi every 10 s and reconnects automatically; fail-safe RFID logic keeps the gate closed if Wi-Fi or backend is unreachable. |
| 17 | **Scalable Multi-Parking Architecture** | Implemented (data model) / Planned (UI calibration) | Multi-lot & multi-device schema and CRUD APIs exist; however, `Settings.tsx` hardware calibration inputs currently show confirmation toasts without persisting back to server config or pushing OTA updates to ESP32 nodes. |
| 18 | **Demo Mode and Local Development** | Implemented | Interactive browser hardware simulator (`/demo`, `ESP32-DEMO-SIMULATOR`) and `seed.py` script for full testing without hardware connected. |

---

## 3. System Architecture

### Communication Flow

```
ESP32 DevKit V1 (HC-SR04 + MFRC522 + JHD162A LCD + SG90 Servo)
        │
        ▼  Wi-Fi (802.11 b/g/n)
REST API (HTTP / JSON over /api/v1)
        │
        ▼
Flask Backend (Blueprints → Services → Auth/Validators)
        │
        ▼
SQLAlchemy ORM Database (SQLite / PostgreSQL)
        │
        ▼  Polling REST API (JWT Auth)
React + TypeScript Dashboard
```

### Architecture Diagram

```mermaid
flowchart LR
    subgraph Edge["Physical Edge Layer (ESP32 DevKit V1)"]
        US1["HC-SR04 Slot 1<br/>TRIG 27 / ECHO 34 (1k/2k Divider)"]
        US2["HC-SR04 Slot 2<br/>TRIG 14 / ECHO 35 (1k/2k Divider)"]
        RFID["MFRC522 RFID Reader<br/>SPI: SCK 18, MISO 19, MOSI 23, SS 5, RST 4"]
        ESP["ESP32 Controller<br/>WiFi + HTTPClient + ArduinoJson"]
        LCD["JHD162A 16x2 LCD<br/>4-bit: 21, 22, 32, 33, 25, 26"]
        SERVO["SG90 Servo Gate<br/>PWM GPIO 13 (Ext 5V)"]
        US1 --> ESP
        US2 --> ESP
        RFID --> ESP
        ESP --> LCD
        ESP --> SERVO
    end

    subgraph Backend["Central Backend (Flask / Python)"]
        GW["Flask App + CORS + JWT + Error Handlers"]
        BP["Blueprints (/api/v1/*)<br/>auth, parking, devices, rfid,<br/>sessions, analytics, dashboard, demo, health"]
        SVC["Services<br/>Parking, RFID, Device, Analytics, Demo"]
        GW --> BP --> SVC
    end

    subgraph DB["Relational Database"]
        SQL["SQLite (dev) / PostgreSQL (prod)<br/>8 SQLAlchemy Tables"]
    end

    subgraph Web["Frontend Web Dashboard (React + Vite)"]
        UI["White & Blue SaaS UI<br/>Overview, Live Bays, Lots, Slots,<br/>RFID, Sessions, Devices, Analytics, Demo"]
    end

    ESP -- "POST /devices/{uid}/telemetry<br/>POST /devices/heartbeat<br/>POST /rfid/scan" --> GW
    SVC <--> SQL
    UI <-- "REST JSON + JWT Bearer" --> GW
```

---

## 4. Hardware Components

| Component | Quantity | Role in System |
|---|---|---|
| **ESP32 DevKit V1** | 1 | Main Wi-Fi microcontroller reading sensors/RFID, driving LCD & servo, and calling REST APIs |
| **MFRC522 RFID Reader (+ RFID Tags/Cards)** | 1 | 13.56 MHz SPI RFID reader for vehicle/driver identification at the gate |
| **HC-SR04 Ultrasonic Sensors** | 2 | Non-contact distance sensors for Bay 1 and Bay 2 vehicle occupancy detection |
| **JHD162A 16x2 Parallel LCD** | 1 | Local status screen displaying bay availability, distance, gate state, and access results |
| **SG90 Micro Servo Motor** | 1 | Physical barrier arm actuator (`0°` closed, `90°` open) |
| **1 kΩ & 2 kΩ Resistors** | 2 pairs | Voltage dividers stepping 5V HC-SR04 `ECHO` signals down to 3.3V safe levels |
| **10 kΩ Potentiometer & 220 Ω Resistor** | 1 each | LCD contrast (`VEE`) adjustment and backlight (`LED+`) current limiting |
| **External Regulated 5V Power Supply** | 1 | Dedicated 5V power rail for the SG90 servo motor |
| **Breadboard & Jumper Wires** | — | Solderless prototyping board and Male-to-Male / Male-to-Female interconnects |

---

## 5. Hardware Connections & Electrical Safety

Verified GPIO pin mapping matching [`firmware/smart_parking/smart_parking.ino`](firmware/smart_parking/smart_parking.ino) and [`docs/HARDWARE_CONNECTIONS.md`](docs/HARDWARE_CONNECTIONS.md):

| Component | Module Pin | ESP32 GPIO / Rail | Notes |
|---|---|---|---|
| **MFRC522 RFID** | `SDA / SS` | `GPIO 5` | SPI Chip Select |
| | `SCK` | `GPIO 18` | SPI Clock |
| | `MOSI` | `GPIO 23` | SPI Data Out |
| | `MISO` | `GPIO 19` | SPI Data In |
| | `RST` | `GPIO 4` | Hardware Reset |
| | `VCC` / `GND` | `3.3V` / `GND` | **Strictly 3.3V** |
| **HC-SR04 Slot 1** | `TRIG` | `GPIO 27` | 10 µs trigger pulse output |
| | `ECHO` | `GPIO 34` (input-only) | **Via 1 kΩ / 2 kΩ voltage divider** |
| **HC-SR04 Slot 2** | `TRIG` | `GPIO 14` | 10 µs trigger pulse output |
| | `ECHO` | `GPIO 35` (input-only) | **Via 1 kΩ / 2 kΩ voltage divider** |
| **JHD162A 16x2 LCD** | `RS` / `E` | `GPIO 21` / `GPIO 22` | 4-bit parallel control |
| | `DB4–DB7` | `GPIO 32, 33, 25, 26` | 4-bit data nibble lines |
| | `RW` / `VSS` / `VDD` | `GND` / `GND` / `5V (VIN)` | Permanent write mode; `VEE` to 10 kΩ pot |
| **SG90 Servo Gate** | `PWM (Yellow)` | `GPIO 13` | 50 Hz PWM (`0°` closed, `90°` open) |
| | `VCC (Red)` | **External +5V Supply** | Dedicated regulated 5V supply |
| | `GND (Brown)` | **Shared GND** | Common ground with ESP32 |

### Mandatory Electrical Safety Rules
- **MFRC522 3.3V Power**: Never connect the MFRC522 `VCC` pin to 5V—it is strictly a 3.3V module and 5V can permanently damage the chip.
- **HC-SR04 ECHO Voltage Dividers**: HC-SR04 sensors operate at 5V and output 5V pulses on `ECHO`. ESP32 GPIOs (`34` and `35`) are not 5V tolerant (max 3.6V). Always place a `1 kΩ` (series) + `2 kΩ` (to GND) resistor divider on each `ECHO` line to step `5V` down to `3.33V`.
- **External Servo Supply**: Never power the SG90 servo from the ESP32 3.3V pin or onboard 5V regulator; inductive current spikes during rotation can cause ESP32 brownout resets.
- **Common Ground**: Connect the external 5V servo supply negative (`GND`) directly to the ESP32 `GND` rail so PWM reference levels match.

---

## 6. Technology Stack

- **Hardware**: ESP32 DevKit V1, MFRC522 RFID Reader, HC-SR04 Ultrasonic Sensors (x2), JHD162A 16x2 LCD, SG90 Servo Motor.
- **Firmware**: C++ (Arduino Framework), `WiFi.h`, `HTTPClient.h`, `SPI.h`, `MFRC522`, `LiquidCrystal`, `ESP32Servo`, `ArduinoJson` (`6.21.x`).
- **Backend**: Python 3, Flask 3.x, Flask-SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, Flask-CORS, Werkzeug, `python-dotenv`, `pytest`.
- **Frontend**: React 18, TypeScript 5, Vite 5, Tailwind CSS 3, React Router v6, Axios, Recharts, Lucide React.
- **Database**: SQLite (local development default) / PostgreSQL (production-compatible via `DATABASE_URL`).

---

## 7. Project Structure

```text
REST API-Driven Dynamic Smart Parking Network/
├── backend/
│   ├── app/
│   │   ├── models/                 # SQLAlchemy models (User, ParkingLot, ParkingSlot, Device, RFIDCard, ParkingSession, SensorLog, ActivityLog)
│   │   ├── routes/                 # Flask blueprints (/api/v1/auth, dashboard, parking, devices, rfid, sessions, analytics, health, demo)
│   │   ├── services/               # Business logic (parking, rfid, device, analytics, demo)
│   │   ├── utils/                  # Auth decorators, JSON response helpers, input validators
│   │   ├── __init__.py             # Flask app factory & error/JWT handlers
│   │   ├── config.py               # Config & TestConfig
│   │   └── extensions.py           # db, jwt, cors, migrate
│   ├── tests/                      # Pytest unit & integration test suites
│   ├── .env.example                # Backend environment template
│   ├── requirements.txt            # Python dependencies
│   ├── run.py                      # Local server entrypoint (port 5001)
│   └── seed.py                     # Database initializer & demo seeder
├── frontend/
│   ├── src/
│   │   ├── components/common/      # Badge, Header, Modal, Sidebar, StatCard
│   │   ├── context/                # AuthContext, ToastContext
│   │   ├── pages/                  # Overview, LiveParking, ParkingLots, ParkingSlots, RfidManagement, ParkingSessions, Devices, Analytics, ActivityLogs, DemoMode, Settings, Login, Register
│   │   ├── services/api.ts         # Axios client with JWT Bearer & token refresh
│   │   ├── types/index.ts          # TypeScript domain interfaces
│   │   ├── App.tsx                 # Routes & layout
│   │   ├── index.css               # Tailwind base styles
│   │   └── main.tsx                # React mount
│   ├── .env.example                # Frontend environment template
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
├── firmware/
│   ├── smart_parking/
│   │   ├── smart_parking.ino       # ESP32 C++ firmware
│   │   └── config.example.h        # Safe firmware configuration template
│   ├── libraries.md                # Arduino library requirements
│   └── README.md                   # Firmware wiring & flashing guide
├── docs/
│   ├── API_DOCUMENTATION.md        # Detailed REST API contract reference
│   ├── ARCHITECTURE.md             # System architecture & data flow
│   ├── DATABASE_SCHEMA.md          # ER diagram & table specifications
│   ├── DEPLOYMENT.md               # Production deployment guide
│   ├── HARDWARE_CONNECTIONS.md     # Wiring & electrical safety guide
│   └── TESTING.md                  # Test suite & verification report
├── Project's Images /              # Real hardware prototype photographs (4 JPEGs)
├── scripts/
│   ├── setup.sh                    # Automated venv, DB seed, and frontend build
│   ├── start.sh                    # Launch backend (5001) and frontend (5173)
│   └── test.sh                     # Run pytest and frontend production build
├── .gitignore
└── README.md
```

---

## 8. Installation Requirements

- **Python**: 3.10+ (verified locally on Python 3.15.0)
- **Node.js & npm**: Node.js 18+ / 22+ and npm
- **Arduino IDE** (or PlatformIO) for flashing firmware
- **ESP32 Board Package**: `esp32` by Espressif Systems (`DOIT ESP32 DEVKIT V1`)
- **Required Arduino Libraries** (see [`firmware/libraries.md`](firmware/libraries.md)):
  - `MFRC522` (`1.4.11`+)
  - `LiquidCrystal` (built-in)
  - `ESP32Servo` (`3.0.5`+)
  - `ArduinoJson` (`6.21.x`)

---

## 9. Local Setup

### Option A: Automated Setup & Launch

```bash
git clone https://github.com/Mob-Imam-79/REST-API-Driven-Dynamic-Smart-Parking-Network.git
cd REST-API-Driven-Dynamic-Smart-Parking-Network

# Create backend venv, install Python & npm deps, seed DB, and build frontend
./scripts/setup.sh

# Start both Flask backend (port 5001) and Vite frontend (port 5173)
./scripts/start.sh
```

### Option B: Manual Setup

1. **Backend Setup**:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env   # Optional: customize SECRET_KEY, JWT_SECRET_KEY, DATABASE_URL
   python seed.py         # Creates SQLite tables & seeds demo users, lot, slots, device, RFID cards
   python run.py          # Starts API on http://0.0.0.0:5001/api/v1
   ```
   *(Port `5001` is used by default because macOS Control Center / AirPlay Receiver occupies port `5000`.)*

2. **Frontend Setup**:
   ```bash
   cd frontend
   npm install
   cp .env.example .env   # Uses http://localhost:5001/api/v1
   npm run dev            # Starts dashboard on http://localhost:5173
   ```

3. **Default Seeded Login Credentials**:
   - **Super Admin**: `admin@smartparking.io` / `admin123`
   - **Parking Administrator**: `manager@smartparking.io` / `manager123`
   - **Operator**: `operator@smartparking.io` / `operator123`

---

## 10. ESP32 Configuration

1. Copy the template header before opening the sketch:
   ```bash
   cp firmware/smart_parking/config.example.h firmware/smart_parking/config.h
   ```
2. Edit `firmware/smart_parking/config.h` (which is excluded from Git via `.gitignore`):
   - `WIFI_SSID` / `WIFI_PASSWORD`: Your 2.4 GHz Wi-Fi network credentials (ESP32 does not support 5 GHz Wi-Fi).
   - `API_SERVER_URL`: Your host machine's LAN IPv4 address on the same Wi-Fi network, e.g. `http://192.168.1.150:5001/api/v1` (never use `localhost` or `127.0.0.1` on the ESP32).
   - `DEVICE_UID`: e.g. `"ESP32-PARKING-001"`.
   - `DEVICE_API_KEY`: Device API key placeholder / provisioned key.
   - `PARKING_LOT_ID`: Target parking lot ID (`1` by default).
3. Open `firmware/smart_parking/smart_parking.ino` in Arduino IDE, select **DOIT ESP32 DEVKIT V1**, and upload.

---

## 11. REST API Documentation

Base URL: `http://127.0.0.1:5001/api/v1` — See [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) for the complete endpoint reference.

| Method | Route | Purpose | Auth |
|---|---|---|---|
| `POST` | `/auth/register` | Register a user account | Public |
| `POST` | `/auth/login` | Authenticate & obtain JWT tokens | Public |
| `GET` | `/auth/me` | Fetch authenticated user profile | JWT Bearer |
| `POST` | `/auth/refresh` | Refresh JWT access token | JWT Refresh |
| `POST` | `/auth/logout` | Logout endpoint | JWT Bearer |
| `GET` | `/health` & `/health/database` | Service & DB health checks | Public |
| `GET` | `/dashboard/overview` | Summary KPIs | Public |
| `GET` | `/dashboard/recent-activity` | Activity log feed | Public |
| `POST` | `/devices/heartbeat` | Device keep-alive & IP update | Device Payload |
| `POST` | `/devices/{device_uid}/telemetry` | Ultrasonic slot readings | Device Payload |
| `GET/POST/PUT` | `/devices`, `/devices/register`, `/devices/{id}` | Device listing, provisioning, updates | Public / Admin JWT (`PUT`) |
| `POST` | `/rfid/scan` | Verify RFID card & trigger gate response | Device Payload |
| `GET/POST/PUT/DELETE` | `/rfid/cards`, `/rfid/cards/{id}/authorize\|revoke` | RFID card management | Public (`GET`) / Admin JWT |
| `GET/POST/PUT/DELETE` | `/parking/lots`, `/parking/slots`, `/parking/availability`, `/parking/history` | Facilities, bays, availability, sensor logs | Public (`GET`) / Admin JWT |
| `GET/POST` | `/sessions`, `/sessions/{id}`, `/sessions/entry`, `/sessions/exit` | Parking session lifecycle | Public (`GET`) / JWT |
| `GET` | `/analytics/occupancy`, `/revenue`, `/parking-duration`, `/peak-hours`, `/device-health` | Analytics series | Public |
| `GET/POST` | `/demo/status`, `/toggle`, `/simulate-scan`, `/simulate-telemetry` | Browser hardware simulator | Public |

### Example: ESP32 RFID Scan Request & Response

**Request** (`POST /api/v1/rfid/scan`):
```json
{
  "device_id": "ESP32-PARKING-001",
  "card_uid": "A3B4219C",
  "event": "ENTRY_REQUEST"
}
```

**Response** (`200 OK`):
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

## 12. Hardware Prototype Photographs

*(Note: Dashboard UI screenshots are not stored in the repository; the photographs below show the actual assembled ESP32 hardware prototype from `Project's Images /`.)*

| Hardware Overview | Top-Down Breadboard & Sensors |
|---|---|
| ![Hardware Prototype Overview](Project's%20Images%20/WhatsApp%20Image%202026-12-02%20at%2022.45.14%20(1).jpeg) | ![Top-Down ESP32 Wiring](Project's%20Images%20/WhatsApp%20Image%202026-12-02%20at%2022.45.14.jpeg) |
| *Assembled ESP32 DevKit V1 prototype with dual HC-SR04 bay sensors, JHD162A LCD, SG90 servo, and MFRC522 RFID reader.* | *Top-down wiring layout across breadboard rails.* |

| Active 16x2 LCD & SG90 Servo Gate | MFRC522 RFID & Ultrasonic Bay Layout |
|---|---|
| ![Active 16x2 LCD Display](Project's%20Images%20/WhatsApp%20Image%202026-12-02%20at%2022.45.17.jpeg) | ![RFID and Sensor Layout](Project's%20Images%20/WhatsApp%20Image%202026-12-02%20at%2022.45.19.jpeg) |
| *JHD162A 16x2 LCD displaying bay availability alongside SG90 servo and MFRC522 reader.* | *MFRC522 RFID module powered on next to servo actuator and dual HC-SR04 bays.* |

---

## 13. Testing

Run all automated backend and frontend checks:

```bash
./scripts/test.sh
```

- **Backend & API Integration Tests**: Executed via `pytest -v` in `backend/` using an in-memory SQLite database (`TestConfig`), covering authentication, health checks, parking lots/slots, device heartbeat/telemetry, RFID authorization/revocation, sessions, analytics, and 6 end-to-end integration scenarios.
- **Frontend Verification**: Executed via `tsc && vite build` in `frontend/` to validate TypeScript strict compilation and Vite production bundling.
- **Firmware Compilation**: Cannot be executed in this environment because `arduino-cli` and `pio` (PlatformIO) are not installed; verify compilation in Arduino IDE against `DOIT ESP32 DEVKIT V1`.
- **Physical Hardware Tests**: The physical prototype was built and photographed (see Section 12), while live physical bench execution was not performed in this automated verification session.

See [`docs/TESTING.md`](docs/TESTING.md) for exact command outputs.

---

## 14. Troubleshooting

- **ESP32 upload failure**: Hold the `BOOT` button on the ESP32 DevKit V1 while clicking Upload if auto-reset fails, verify USB data cable (not charge-only), and confirm CP210x/CH340 serial drivers are installed.
- **Wi-Fi connection failure**: ESP32 supports **2.4 GHz Wi-Fi only** (not 5 GHz). Confirm `WIFI_SSID` and `WIFI_PASSWORD` in `config.h`.
- **Backend connection failure / Incorrect API URL**: Ensure the ESP32 and host machine are on the same subnet, use your host LAN IP (not `localhost`), and use port `5001` (`http://<LAN_IP>:5001/api/v1`). Check macOS Firewall settings if incoming LAN connections are blocked.
- **RFID initialization failure**: Verify SPI wiring (`SCK=18, MISO=19, MOSI=23, SS=5, RST=4`) and ensure MFRC522 `VCC` is connected to `3.3V`, not `5V`.
- **Ultrasonic sensor `TIMEOUT` / No Echo**: Verify 5V on sensor `VCC`, common `GND`, and check the `1 kΩ / 2 kΩ` voltage divider orientation on `ECHO` (`GPIO 34` / `GPIO 35`).
- **LCD blank or faint blocks**: Adjust the `10 kΩ` potentiometer on `VEE` (pin 3), ensure `RW` (pin 5) is tied to `GND`, and verify 5V backlight supply (`LED+` via `220 Ω` resistor).
- **Servo brownout / ESP32 rebooting**: Power the SG90 servo from an external 5V supply (1–2 A) rather than the ESP32 board, and tie both grounds together.
- **Frontend API connection error**: Verify Flask is running on port `5001` and `frontend/.env` (`VITE_API_BASE_URL`) points to `http://localhost:5001/api/v1`.

---

## 15. Future Scope

- Multi-facility gateway management with strict per-device API key enforcement and HTTPS/mTLS transport
- Persistent backend storage for system calibration thresholds (occupancy threshold, gate duration, heartbeat timeout) pushed to edge nodes
- Driver mobile application with live bay navigation and advance slot reservations
- Automated tariff billing and online payment integration
- Time-series forecasting / AI-based parking demand prediction
- Cloud deployment with PostgreSQL, Gunicorn, and Nginx reverse proxy (see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md))

---

## 16. License

No `LICENSE` file has been added to this repository yet. Please contact the author or add a license file (e.g., MIT, Apache-2.0, or GPL-3.0) before redistributing.

---

## 17. Author / Project Information

- **Author**: `[Your Name / Team Name]`
- **GitHub**: [Mob-Imam-79](https://github.com/Mob-Imam-79)
- **Repository**: [REST-API-Driven-Dynamic-Smart-Parking-Network](https://github.com/Mob-Imam-79/REST-API-Driven-Dynamic-Smart-Parking-Network)
- **Institution / Course**: `[Optional Academic Institution / Department]`
