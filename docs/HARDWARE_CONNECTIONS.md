# Hardware Wiring & Electrical Safety Guide

This document specifies the exact hardware connections, electrical constraints, and voltage protection requirements for the ESP32 DevKit V1 Smart Parking System.

## 1. Components Overview

| Item | Component | Operating Voltage | Connection Interface |
|---|---|---|---|
| 1 | ESP32 DevKit V1 | 3.3V Logic / 5V USB | Micro-USB / VIN |
| 2 | MFRC522 RFID Reader | **3.3V ONLY** | Hardware SPI Bus |
| 3 | HC-SR04 Ultrasonic Sensor 1 | 5V VCC / 5V Echo | Digital Trigger & Echo |
| 4 | HC-SR04 Ultrasonic Sensor 2 | 5V VCC / 5V Echo | Digital Trigger & Echo |
| 5 | JHD162A 16x2 LCD Display | 5V VCC / 5V Logic | 4-bit Parallel Bus |
| 6 | SG90 Micro Servo Motor | **5V External Regulated Supply** | PWM (50Hz) |
| 7 | Resistors (Voltage Divider) | 1KΩ (x2), 2KΩ (x2) | Carbon / Metal Film |
| 8 | Potentiometer | 10KΩ linear | LCD Contrast Wiper |

---

## 2. Pin Mapping & Connections

### 2.1 RFID MFRC522 Reader (SPI)
> [!CAUTION]
> The MFRC522 IC is strictly a **3.3V device**. Connecting VCC to 5V will permanently destroy the chip.

| MFRC522 Pin | ESP32 GPIO | Description |
|---|---|---|
| **SDA / SS** | **GPIO 5** | SPI Slave Select |
| **SCK** | **GPIO 18** | SPI Clock |
| **MOSI** | **GPIO 23** | Master Out Slave In |
| **MISO** | **GPIO 19** | Master In Slave Out |
| **RST** | **GPIO 4** | Hardware Reset |
| **IRQ** | Not Connected | Interrupt pin (not required) |
| **3.3V** | **ESP32 3.3V** | Regulated 3.3V logic power |
| **GND** | **ESP32 GND** | Ground |

---

### 2.2 HC-SR04 Ultrasonic Sensors & Voltage Divider Safety

> [!WARNING]
> HC-SR04 sensors are powered by 5V and their **ECHO outputs generate 5V pulses**. ESP32 GPIO inputs are **NOT 5V tolerant** (maximum 3.6V). You **MUST** install a voltage divider between each ECHO output and the ESP32 GPIO pin.

#### Voltage Divider Circuit Diagram:
```
           HC-SR04 ECHO (5V Peak)
                    |
                 [ 1KΩ ]
                    |
                    +------------> To ESP32 GPIO (3.3V Peak Safe Node)
                    |
                 [ 2KΩ ]
                    |
                   GND
```
$$\text{Output Voltage} = 5.0\text{V} \times \frac{2\text{K}\Omega}{1\text{K}\Omega + 2\text{K}\Omega} = 3.33\text{V}$$

#### Sensor Pinout:
| Sensor | Pin | ESP32 Pin | Connection Details |
|---|---|---|---|
| **Slot 1 (Bay 1)** | VCC | ESP32 VIN (5V) | 5V Power |
| | GND | ESP32 GND | Common Ground |
| | TRIG | **GPIO 27** | Direct digital output |
| | ECHO | **GPIO 34** | **Via 1K/2K Voltage Divider** |
| **Slot 2 (Bay 2)** | VCC | ESP32 VIN (5V) | 5V Power |
| | GND | ESP32 GND | Common Ground |
| | TRIG | **GPIO 14** | Direct digital output |
| | ECHO | **GPIO 35** | **Via 1K/2K Voltage Divider** |

*Note: GPIO 34 and GPIO 35 are input-only pins on the ESP32, which is ideal for receiving ultrasonic echo signals.*

---

### 2.3 Parallel 16x2 LCD (JHD162A)
The LCD uses a standard 16-pin parallel interface in 4-bit nibble mode:

| LCD Pin | Function | Connection |
|---|---|---|
| 1 (VSS) | Ground | ESP32 GND |
| 2 (VDD / VCC) | Power | 5V / VIN |
| 3 (V0 / VEE) | Contrast | 10K Potentiometer Wiper (Center Pin) |
| 4 (RS) | Register Select | **GPIO 21** |
| 5 (RW) | Read / Write | **ESP32 GND** (Permanent Write mode) |
| 6 (E) | Enable Strobe | **GPIO 22** |
| 7–10 (DB0–DB3) | Low Data Bits | Not Connected (4-bit mode) |
| 11 (DB4) | Data Bit 4 | **GPIO 32** |
| 12 (DB5) | Data Bit 5 | **GPIO 33** |
| 13 (DB6) | Data Bit 6 | **GPIO 25** |
| 14 (DB7) | Data Bit 7 | **GPIO 26** |
| 15 (LED+) | Backlight Anode | 5V via 220Ω current-limiting resistor |
| 16 (LED-) | Backlight Cathode | ESP32 GND |

---

### 2.4 SG90 Servo Motor (Gate Barrier)

> [!CAUTION]
> **NEVER power the SG90 servo motor from the ESP32 3.3V rail or the onboard 5V regulator.** Motor inductive current spikes during gate rotation will cause brownout resets on the ESP32. Use an external regulated 5V (1A to 2A) power supply.

| Servo Wire | Connection |
|---|---|
| **Brown (GND)** | **External 5V Power Supply GND** AND **ESP32 GND** (Shared common ground) |
| **Red (VCC)** | **External Regulated +5V Supply** |
| **Yellow (PWM)** | **ESP32 GPIO 13** |

Servo Positions:
- **0°**: Gate Closed (Barrier Horizontal)
- **90°**: Gate Open (Barrier Vertical)
