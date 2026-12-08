# Database Schema Design

The ParkPulse database uses SQLAlchemy ORM and is designed to run seamlessly on SQLite for local rapid development and PostgreSQL in production environments.

```mermaid
erDiagram
    USERS ||--o{ RFID_CARDS : owns
    USERS ||--o{ PARKING_SESSIONS : attends
    PARKING_LOTS ||--o{ PARKING_SLOTS : contains
    PARKING_LOTS ||--o{ IOT_DEVICES : associates
    PARKING_LOTS ||--o{ PARKING_SESSIONS : hosts
    IOT_DEVICES ||--o{ PARKING_SLOTS : monitors
    IOT_DEVICES ||--o{ SENSOR_LOGS : records
    PARKING_SLOTS ||--o{ PARKING_SESSIONS : reserves
    PARKING_SLOTS ||--o{ SENSOR_LOGS : logs
    RFID_CARDS ||--o{ PARKING_SESSIONS : authenticates

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    PARKING_LOTS {
        int id PK
        string name
        string location
        text description
        int total_slots
        boolean is_active
        datetime created_at
    }

    PARKING_SLOTS {
        int id PK
        int parking_lot_id FK
        int slot_number
        string slot_name
        string status
        int sensor_device_id FK
        float last_distance_cm
        datetime last_updated
    }

    IOT_DEVICES {
        int id PK
        string device_name
        string device_uid UK
        int parking_lot_id FK
        string api_key_hash
        string status
        datetime last_seen
        string firmware_version
        string ip_address
        boolean is_demo
    }

    RFID_CARDS {
        int id PK
        string uid UK
        int user_id FK
        string card_name
        boolean is_authorized
        boolean is_active
        datetime created_at
    }

    PARKING_SESSIONS {
        int id PK
        int user_id FK
        int rfid_card_id FK
        int parking_lot_id FK
        int parking_slot_id FK
        datetime entry_time
        datetime exit_time
        int duration
        string status
    }

    SENSOR_LOGS {
        int id PK
        int device_id FK
        int parking_slot_id FK
        float measured_distance
        string detected_status
        string sensor_status
        datetime timestamp
    }

    ACTIVITY_LOGS {
        int id PK
        string event_type
        string title
        text description
        string severity
        string device_uid
        int slot_number
        string card_uid
        boolean is_demo
        datetime timestamp
    }
```

## Entity Details

### 1. `users`
- Stores system operators, facility managers, and administrators.
- Password hashes generated with PBKDF2/SHA256 (`werkzeug.security`).
- Role-based permissions: `Super Admin`, `Parking Administrator`, `Operator`.

### 2. `parking_lots`
- Represents a physical parking garage or parking facility.
- Maintains capacity constraints and active status.

### 3. `parking_slots`
- Represents individual parking bays monitored by ultrasonic sensors.
- Unique constraint: `(parking_lot_id, slot_number)`.
- Statuses: `AVAILABLE`, `OCCUPIED`, `UNKNOWN`, `SENSOR_ERROR`.

### 4. `iot_devices`
- Tracks ESP32 controllers in the network.
- Authentic API keys are hashed with PBKDF2; raw keys are revealed only once upon registration.
- Periodic heartbeats transition devices between `ONLINE` and `OFFLINE`.

### 5. `rfid_cards`
- Stores vehicle transponders and physical RFID cards.
- Statuses: `is_authorized` (access permission) and `is_active` (card status).

### 6. `parking_sessions`
- Tracks vehicle dwell cycles from entry scan to exit scan.
- Handles time duration calculation with UTC timezone safety.

### 7. `sensor_logs`
- Raw historical log of ultrasonic sensor distance readings.

### 8. `activity_logs`
- Global audit log of events across the network (e.g. gate operations, entry denials, device events).
