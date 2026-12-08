# ESP32 Firmware Libraries & Dependencies

The ESP32 DevKit V1 Smart Parking firmware requires the following official Arduino libraries.
All libraries can be installed via the **Arduino IDE Library Manager** (Sketch -> Include Library -> Manage Libraries...) or via PlatformIO.

| Library Name | Recommended Version | Author | Purpose |
|---|---|---|---|
| **MFRC522** | `1.4.11` (or latest) | GithubCommunity / Miguel Balboa | Driver for MFRC522 RFID reader over hardware SPI |
| **LiquidCrystal** | `1.0.7` (Built-in standard) | Arduino | Driver for 16x2 Parallel LCD (JHD162A) via 4-bit parallel bus |
| **ESP32Servo** | `3.0.5` (or latest) | Kevin Harrington | High-resolution hardware PWM servo motor driver for ESP32 |
| **ArduinoJson** | `6.21.3` (or `7.x`) | Benoit Blanchon | Serialization and deserialization of JSON REST payloads |
| **WiFi** | Built-in (ESP32 Arduino Core) | Espressif Systems | 802.11 b/g/n Wi-Fi connectivity and station management |
| **HTTPClient** | Built-in (ESP32 Arduino Core) | Espressif Systems | Lightweight REST API client for HTTP POST requests |
| **SPI** | Built-in (ESP32 Arduino Core) | Espressif Systems | Hardware SPI bus controller for high-speed RFID communication |

## Arduino IDE Board Configuration:
- Board: `DOIT ESP32 DEVKIT V1` (or `ESP32 Dev Module`)
- Upload Speed: `921600` or `115200`
- CPU Frequency: `240MHz (WiFi/BT)`
- Flash Frequency: `80MHz`
- Flash Mode: `QIO`
- Flash Size: `4MB (32Mb)`
- Partition Scheme: `Default 4MB with spiffs (1.2MB APP/1.5MB SPIFFS)`
- Core Debug Level: `None` or `Info`
