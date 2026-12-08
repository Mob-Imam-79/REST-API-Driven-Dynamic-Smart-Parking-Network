# ESP32 Smart Parking Firmware Guide

This directory contains the production-ready C++ firmware for the ESP32 DevKit V1 IoT controller.

## Features
- **Parallel 16x2 LCD Driver**: Direct 4-bit parallel interface controlling JHD162A without I2C backpack.
- **Hardware SPI RFID Driver**: Integrated MFRC522 communication with duplicate scan debouncing.
- **Dual Ultrasonic HC-SR04 Sensors**: Slot 1 and Slot 2 occupancy detection with 60ms acoustic separation.
- **SG90 Servo Gate Controller**: Safe 0° (Closed) to 90° (Open) gate operation powered via external 5V.
- **REST API Integration**: Automatic telemetry transmission, periodic heartbeats, and real-time backend authorization.
- **Safe Fallback**: If the central backend or Wi-Fi network is unavailable, access is safely denied and the gate stays firmly closed.

## Pinout Summary

| Component | Pin | ESP32 GPIO | Electrical Connection Notes |
|---|---|---|---|
| **RFID MFRC522** | SDA / SS | GPIO 5 | Direct 3.3V logic |
| | SCK | GPIO 18 | SPI Clock |
| | MOSI | GPIO 23 | SPI MOSI |
| | MISO | GPIO 19 | SPI MISO |
| | RST | GPIO 4 | Hardware reset |
| | VCC / GND | 3.3V / GND | **Do NOT connect to 5V** |
| **HC-SR04 Slot 1** | TRIG | GPIO 27 | Trigger pulse output |
| | ECHO | GPIO 34 | **Must use 1k/2k voltage divider** |
| **HC-SR04 Slot 2** | TRIG | GPIO 14 | Trigger pulse output |
| | ECHO | GPIO 35 | **Must use 1k/2k voltage divider** |
| **JHD162A 16x2 LCD** | RS | GPIO 21 | Register select |
| | E | GPIO 22 | Enable strobe |
| | DB4 | GPIO 32 | Data bit 4 |
| | DB5 | GPIO 33 | Data bit 5 |
| | DB6 | GPIO 25 | Data bit 6 |
| | DB7 | GPIO 26 | Data bit 7 |
| | RW / VSS | GND | Read/Write to ground |
| | VCC / LED+ | 5V / VIN | 5V logic & backlight |
| | VEE | Potentiometer wiper | 10k contrast adjustment |
| **SG90 Servo** | PWM (Yellow) | GPIO 13 | 50Hz PWM signal |
| | Power (Red) | External 5V | **External 5V regulated supply only** |
| | Ground (Brown) | Shared GND | **Must share common ground with ESP32** |

## How to Flash the Firmware
1. Open `firmware/smart_parking/smart_parking.ino` in Arduino IDE.
2. Duplicate `config.example.h` to `config.h` if not already present.
3. Edit `config.h` with:
   - Your local Wi-Fi SSID and password.
   - The host machine's LAN IP running the Flask API (e.g., `http://192.168.1.150:5001/api/v1`).
4. Select board `DOIT ESP32 DEVKIT V1` and the correct USB Serial port.
5. Click **Upload**.
