# System Architecture & Technical Design

## 1. High-Level Architecture Overview

ParkPulse is an IoT SaaS smart parking platform designed with a decoupled, modular n-tier architecture. The system links physical IoT edge nodes (ESP32 microcontrollers, ultrasonic sensors, RFID readers, and servo motors) to a centralized Python REST API backend and an interactive React TypeScript dashboard.

```
+-------------------------------------------------------------------------------+
|                             Physical Edge Layer                               |
|                                                                               |
|   +-------------------+   +--------------------+   +-----------------------+  |
|   | HC-SR04 Slot 1    |   | HC-SR04 Slot 2     |   | MFRC522 RFID Reader   |  |
|   | Trig:27 Echo:34   |   | Trig:14 Echo:35    |   | SPI: 5, 18, 19, 23, 4 |  |
|   +---------+---------+   +---------+----------+   +-----------+-----------+  |
|             |                       |                          |              |
|   +---------v-----------------------v--------------------------v-----------+  |
|   |                         ESP32 DevKit V1 Controller                     |  |
|   |   - Parallel 16x2 LCD (21, 22, 32, 33, 25, 26)                         |  |
|   |   - SG90 Servo Gate (GPIO 13, External 5V Regulated Supply)            |  |
|   |   - WiFi.h / HTTPClient.h / ArduinoJson Non-Blocking Loop              |  |
|   +---------------------------------+--------------------------------------+  |
+-------------------------------------|-----------------------------------------+
                                      | Wi-Fi (HTTP / REST JSON)
                                      v
+-------------------------------------------------------------------------------+
|                             Central SaaS Backend                              |
|                                                                               |
|   +-----------------------------------------------------------------------+   |
|   |                        Flask Application Gateway                      |   |
|   |    CORS Headers | JWT Token Manager | Device API Key Authentication   |   |
|   +-----------------------------------+-----------------------------------+   |
|                                       |                                       |
|   +-----------------------------------v-----------------------------------+   |
|   |                        REST API Routing Controllers                   |   |
|   |   /api/v1/auth        /api/v1/parking         /api/v1/rfid            |   |
|   |   /api/v1/devices     /api/v1/sessions        /api/v1/analytics       |   |
|   |   /api/v1/dashboard   /api/v1/health          /api/v1/demo            |   |
|   +-----------------------------------+-----------------------------------+   |
|                                       |                                       |
|   +-----------------------------------v-----------------------------------+   |
|   |                         Business Service Layer                        |   |
|   |   ParkingService      RFIDService             DeviceService           |   |
|   |   AnalyticsService    DemoService             AuthDecorators          |   |
|   +-----------------------------------+-----------------------------------+   |
|                                       |                                       |
|   +-----------------------------------v-----------------------------------+   |
|   |                 Relational Data Store (SQLAlchemy ORM)                |   |
|   |       SQLite (Development) / PostgreSQL (Production Compatible)       |   |
|   |       Users, Lots, Slots, Devices, RFIDCards, Sessions, Logs          |   |
|   +-----------------------------------+-----------------------------------+   |
+---------------------------------------|---------------------------------------+
                                        | JSON / HTTPS (Local: Port 5001)
                                        v
+-------------------------------------------------------------------------------+
|                            Frontend SaaS Dashboard                            |
|                                                                               |
|   +-----------------------------------------------------------------------+   |
|   |                         React 18 + TypeScript                         |   |
|   |   - Vite Build Engine                                                 |   |
|   |   - Tailwind CSS White & Blue Professional SaaS Design System         |   |
|   |   - React Router v6 Client-Side Routing                               |   |
|   |   - Recharts Data Visualization (Occupancy, Revenue, Peak Concurrency)|   |
|   |   - Lucide React Iconography                                          |   |
|   |   - Real-Time Live Polling Engine & Interactive Hardware Simulator    |   |
|   +-----------------------------------------------------------------------+   |
+-------------------------------------------------------------------------------+
```

## 2. Key Components & Responsibilities

### 2.1 Physical IoT Controller (ESP32 DevKit V1)
- Reads HC-SR04 ultrasonic sensors using safe trigger-echo cycles with 60 ms acoustic stabilization between bays.
- Evaluates distance threshold: `< 10 cm` -> `OCCUPIED`, `>= 10 cm` -> `AVAILABLE`.
- Transmits telemetry JSON to `POST /api/v1/devices/{device_id}/telemetry`.
- Polls MFRC522 RFID reader over hardware SPI; passes scanned UID to `POST /api/v1/rfid/scan`.
- Actuates the SG90 gate servo only upon explicit backend authorization (`action == "OPEN_GATE"`).
- Automatically resets servo to closed position (0°) after a 3-second non-blocking timer.
- Displays live status, local IP, and access decisions on the JHD162A 16x2 parallel LCD.
- Fail-Safe Policy: If the central backend or Wi-Fi network cannot be reached, the controller denies gate access and keeps the gate closed.

### 2.2 Flask REST Backend
- Modular Flask application architecture using blueprints and application factories (`create_app()`).
- Role-Based Access Control (RBAC): Super Admin, Parking Administrator, Operator.
- Dual authentication channels:
  - User sessions authenticated via JWT access & refresh tokens in Authorization header.
  - IoT hardware authenticated via `X-API-Key` and `X-Device-UID` headers.
- Safe session lifecycle: Automated entry session generation and exit session closure with precise dwell duration calculation.
- Background health checks: Offline device detection when heartbeats exceed configured timeout.

### 2.3 React TypeScript Frontend
- Premium white-and-blue commercial SaaS UI (`#2563EB` primary, clean cards, subtle elevation).
- Real-time live parking monitoring with color-coded bay status indicators.
- CRUD management interfaces for Facilities, Bays, RFID passes, and IoT controllers.
- Integrated hardware simulator allowing complete end-to-end testing without connected physical electronics.
