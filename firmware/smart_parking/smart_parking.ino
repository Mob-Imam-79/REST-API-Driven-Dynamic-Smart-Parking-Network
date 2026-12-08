/**
 * REST API-Driven Dynamic Smart Parking Network - ESP32 Firmware
 * Hardware Architecture: ESP32 DevKit V1
 *
 * Hardware Peripherals:
 *  - MFRC522 RFID Reader (SPI: SCK 18, MISO 19, MOSI 23, SS 5, RST 4)
 *  - HC-SR04 Slot 1 (TRIG 27, ECHO 34 via 1k/2k voltage divider)
 *  - HC-SR04 Slot 2 (TRIG 14, ECHO 35 via 1k/2k voltage divider)
 *  - JHD162A 16x2 Parallel LCD (RS 21, E 22, DB4 32, DB5 33, DB6 25, DB7 26)
 *  - SG90 Servo Motor (PWM: GPIO 13, powered via external regulated 5V)
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <LiquidCrystal.h>
#include <ESP32Servo.h>
#include <ArduinoJson.h>

#include "config.h"

// ==========================================
// PIN DEFINITIONS (EXACT HARDWARE MAPPING)
// ==========================================
// RFID MFRC522 (SPI)
#define PIN_RFID_SS    5
#define PIN_RFID_RST   4
#define PIN_SPI_SCK   18
#define PIN_SPI_MISO  19
#define PIN_SPI_MOSI  23

// HC-SR04 Ultrasonic Sensor 1 (Slot 1)
#define PIN_TRIG_1    27
#define PIN_ECHO_1    34

// HC-SR04 Ultrasonic Sensor 2 (Slot 2)
#define PIN_TRIG_2    14
#define PIN_ECHO_2    35

// JHD162A 16x2 Parallel LCD
#define PIN_LCD_RS    21
#define PIN_LCD_E     22
#define PIN_LCD_D4    32
#define PIN_LCD_D5    33
#define PIN_LCD_D6    25
#define PIN_LCD_D7    26

// Servo SG90 Gate
#define PIN_SERVO_GATE 13

// Servo Angles
#define SERVO_GATE_CLOSED 0
#define SERVO_GATE_OPEN   90

// ==========================================
// HARDWARE INSTANCES
// ==========================================
MFRC522 rfid(PIN_RFID_SS, PIN_RFID_RST);
LiquidCrystal lcd(PIN_LCD_RS, PIN_LCD_E, PIN_LCD_D4, PIN_LCD_D5, PIN_LCD_D6, PIN_LCD_D7);
Servo gateServo;

// ==========================================
// STATE VARIABLES & TIMERS
// ==========================================
unsigned long lastTelemetryTime = 0;
unsigned long lastHeartbeatTime = 0;
unsigned long lastWiFiCheckTime = 0;
unsigned long gateOpenedTimestamp = 0;
unsigned long lcdMessageResetTime = 0;

bool isGateOpen = false;
bool isLcdTemporaryMessage = false;

struct SlotData {
    int slot_number;
    float distance_cm;
    String status;        // "AVAILABLE", "OCCUPIED", "UNKNOWN", "SENSOR_ERROR"
    String sensor_status; // "OK", "TIMEOUT", "ERROR"
};

SlotData slot1 = {1, -1.0, "UNKNOWN", "OK"};
SlotData slot2 = {2, -1.0, "UNKNOWN", "OK"};

String lastScannedCardUID = "";
unsigned long lastScanTimestamp = 0;
const unsigned long RFID_COOLDOWN_MS = 2500; // Prevent duplicate rapid re-triggering

// ==========================================
// FORWARD DECLARATIONS
// ==========================================
void connectWiFi();
void checkWiFiConnection();
float measureDistance(int trigPin, int echoPin, String &sensorStatus);
void readSensors();
void sendTelemetry();
void sendHeartbeat();
void handleRFID();
void openGateSafely();
void updateGateTimer();
void updateLCDDefault();
void displayLCDMessage(const String &line1, const String &line2, unsigned long durationMs = 3000);

// ==========================================
// SETUP
// ==========================================
void setup() {
    Serial.begin(115200);
    delay(500);
    Serial.println("\n==============================================");
    Serial.println("  REST API Smart Parking Network - ESP32 V1.2 ");
    Serial.println("==============================================");

    // 1. Initialize LCD
    lcd.begin(16, 2);
    lcd.clear();
    displayLCDMessage("Smart Parking", "Initializing...", 2000);

    // 2. Configure Sensor Pins
    pinMode(PIN_TRIG_1, OUTPUT);
    pinMode(PIN_ECHO_1, INPUT);
    pinMode(PIN_TRIG_2, OUTPUT);
    pinMode(PIN_ECHO_2, INPUT);
    digitalWrite(PIN_TRIG_1, LOW);
    digitalWrite(PIN_TRIG_2, LOW);

    // 3. Configure Gate Servo
    gateServo.setPeriodHertz(50); // Standard 50Hz servo
    gateServo.attach(PIN_SERVO_GATE, 500, 2400); // SG90 pulse range
    gateServo.write(SERVO_GATE_CLOSED);
    isGateOpen = false;
    Serial.println("[SERVO] Gate initialized in CLOSED position (0 deg).");

    // 4. Initialize SPI & MFRC522 RFID
    SPI.begin(PIN_SPI_SCK, PIN_SPI_MISO, PIN_SPI_MOSI, PIN_RFID_SS);
    rfid.PCD_Init();
    delay(50);
    byte v = rfid.PCD_ReadRegister(MFRC522::VersionReg);
    Serial.printf("[RFID] MFRC522 Firmware Version: 0x%02X\n", v);
    if (v == 0x00 || v == 0xFF) {
        Serial.println("[WARNING] MFRC522 communication failed! Verify wiring on GPIO 5, 18, 19, 23, 4.");
    } else {
        Serial.println("[RFID] MFRC522 reader initialized successfully.");
    }

    // 5. Connect to Wi-Fi
    displayLCDMessage("Connecting WiFi", WIFI_SSID, 2000);
    connectWiFi();

    // 6. Initial Handshake & Telemetry
    if (WiFi.status() == WL_CONNECTED) {
        sendHeartbeat();
        readSensors();
        sendTelemetry();
    }
}

// ==========================================
// MAIN LOOP
// ==========================================
void loop() {
    unsigned long currentMillis = millis();

    // Check Wi-Fi state every 10 seconds
    if (currentMillis - lastWiFiCheckTime >= 10000) {
        lastWiFiCheckTime = currentMillis;
        checkWiFiConnection();
    }

    // 1. Check for RFID cards
    handleRFID();

    // 2. Update gate closure timer (non-blocking)
    updateGateTimer();

    // 3. Periodic sensor reading and telemetry
    if (currentMillis - lastTelemetryTime >= TELEMETRY_INTERVAL_MS) {
        lastTelemetryTime = currentMillis;
        readSensors();
        if (WiFi.status() == WL_CONNECTED) {
            sendTelemetry();
        }
    }

    // 4. Periodic heartbeat
    if (currentMillis - lastHeartbeatTime >= HEARTBEAT_INTERVAL_MS) {
        lastHeartbeatTime = currentMillis;
        if (WiFi.status() == WL_CONNECTED) {
            sendHeartbeat();
        }
    }

    // 5. Update LCD display
    if (isLcdTemporaryMessage && currentMillis >= lcdMessageResetTime) {
        isLcdTemporaryMessage = false;
        updateLCDDefault();
    }
}

// ==========================================
// WI-FI MANAGEMENT
// ==========================================
void connectWiFi() {
    Serial.printf("[WIFI] Connecting to '%s'...\n", WIFI_SSID);
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
        delay(500);
        Serial.print(".");
        attempts++;
    }
    Serial.println();

    if (WiFi.status() == WL_CONNECTED) {
        Serial.printf("[WIFI] Connected! IP Address: %s\n", WiFi.localIP().toString().c_str());
        displayLCDMessage("WiFi Connected", WiFi.localIP().toString(), 2500);
    } else {
        Serial.println("[WIFI] Connection failed. Will retry in background loop.");
        displayLCDMessage("WiFi Failed", "Offline Mode", 2500);
    }
}

void checkWiFiConnection() {
    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("[WIFI] Connection lost! Reconnecting...");
        WiFi.disconnect();
        WiFi.reconnect();
    }
}

// ==========================================
// ULTRASONIC SENSOR MEASUREMENT
// ==========================================
float measureDistance(int trigPin, int echoPin, String &sensorStatus) {
    digitalWrite(trigPin, LOW);
    delayMicroseconds(4);
    digitalWrite(trigPin, HIGH);
    delayMicroseconds(10);
    digitalWrite(trigPin, LOW);

    // 25ms timeout corresponds to ~4.3 meters
    long duration = pulseIn(echoPin, HIGH, 25000);

    if (duration == 0) {
        sensorStatus = "TIMEOUT";
        return -1.0;
    }

    float distance = (duration * 0.0343) / 2.0;

    if (distance < SENSOR_MIN_DISTANCE_CM || distance > SENSOR_MAX_DISTANCE_CM) {
        sensorStatus = "OUT_OF_RANGE";
        return distance;
    }

    sensorStatus = "OK";
    return distance;
}

void readSensors() {
    // Measure Sensor 1
    slot1.distance_cm = measureDistance(PIN_TRIG_1, PIN_ECHO_1, slot1.sensor_status);
    if (slot1.sensor_status == "OK") {
        slot1.status = (slot1.distance_cm < OCCUPANCY_THRESHOLD_CM) ? "OCCUPIED" : "AVAILABLE";
    } else {
        slot1.status = "SENSOR_ERROR";
    }

    // Delay between sensors to prevent acoustic cross-interference
    delay(SENSOR_STABILIZATION_MS);

    // Measure Sensor 2
    slot2.distance_cm = measureDistance(PIN_TRIG_2, PIN_ECHO_2, slot2.sensor_status);
    if (slot2.sensor_status == "OK") {
        slot2.status = (slot2.distance_cm < OCCUPANCY_THRESHOLD_CM) ? "OCCUPIED" : "AVAILABLE";
    } else {
        slot2.status = "SENSOR_ERROR";
    }

    if (!isLcdTemporaryMessage) {
        updateLCDDefault();
    }
}

// ==========================================
// TELEMETRY POST TO BACKEND REST API
// ==========================================
void sendTelemetry() {
    if (WiFi.status() != WL_CONNECTED) return;

    HTTPClient http;
    String endpoint = String(API_SERVER_URL) + "/devices/" + String(DEVICE_UID) + "/telemetry";
    http.begin(endpoint);
    http.setTimeout(HTTP_REQUEST_TIMEOUT_MS);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-API-Key", DEVICE_API_KEY);
    http.addHeader("X-Device-UID", DEVICE_UID);

    StaticJsonDocument<512> doc;
    doc["device_id"] = DEVICE_UID;
    doc["parking_lot_id"] = PARKING_LOT_ID;

    JsonArray slotsArray = doc.createNestedArray("slots");

    JsonObject s1 = slotsArray.createNestedObject();
    s1["slot_number"] = slot1.slot_number;
    s1["distance_cm"] = (slot1.distance_cm >= 0) ? slot1.distance_cm : 0.0;
    s1["status"] = slot1.status;
    s1["sensor_status"] = slot1.sensor_status;

    JsonObject s2 = slotsArray.createNestedObject();
    s2["slot_number"] = slot2.slot_number;
    s2["distance_cm"] = (slot2.distance_cm >= 0) ? slot2.distance_cm : 0.0;
    s2["status"] = slot2.status;
    s2["sensor_status"] = slot2.sensor_status;

    String jsonPayload;
    serializeJson(doc, jsonPayload);

    int httpCode = http.POST(jsonPayload);
    if (httpCode == HTTP_CODE_OK || httpCode == HTTP_CODE_CREATED) {
        // Serial.printf("[TELEMETRY] Sent OK: S1=%s (%.1fcm) S2=%s (%.1fcm)\n",
        //               slot1.status.c_str(), slot1.distance_cm, slot2.status.c_str(), slot2.distance_cm);
    } else {
        Serial.printf("[TELEMETRY] Failed! HTTP Code: %d, Response: %s\n", httpCode, http.getString().c_str());
    }
    http.end();
}

// ==========================================
// HEARTBEAT POST
// ==========================================
void sendHeartbeat() {
    if (WiFi.status() != WL_CONNECTED) return;

    HTTPClient http;
    String endpoint = String(API_SERVER_URL) + "/devices/heartbeat";
    http.begin(endpoint);
    http.setTimeout(HTTP_REQUEST_TIMEOUT_MS);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-API-Key", DEVICE_API_KEY);

    StaticJsonDocument<256> doc;
    doc["device_id"] = DEVICE_UID;
    doc["ip_address"] = WiFi.localIP().toString();
    doc["firmware_version"] = "1.2.0-esp32";

    String payload;
    serializeJson(doc, payload);

    int httpCode = http.POST(payload);
    if (httpCode == HTTP_CODE_OK) {
        // Serial.println("[HEARTBEAT] Acknowledged by central backend.");
    } else {
        Serial.printf("[HEARTBEAT] Warning: HTTP %d (%s)\n", httpCode, http.getString().c_str());
    }
    http.end();
}

// ==========================================
// RFID CARD SCAN & AUTHORIZATION
// ==========================================
void handleRFID() {
    // Look for new cards
    if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
        return;
    }

    // Read Card UID in Hex format
    String cardUID = "";
    for (byte i = 0; i < rfid.uid.size; i++) {
        if (rfid.uid.uidByte[i] < 0x10) cardUID += "0";
        cardUID += String(rfid.uid.uidByte[i], HEX);
    }
    cardUID.toUpperCase();

    // Prevent immediate duplicate reading
    unsigned long now = millis();
    if (cardUID == lastScannedCardUID && (now - lastScanTimestamp < RFID_COOLDOWN_MS)) {
        rfid.PICC_HaltA();
        rfid.PCD_StopCrypto1();
        return;
    }
    lastScannedCardUID = cardUID;
    lastScanTimestamp = now;

    Serial.printf("\n[RFID] Scanned Card UID: %s\n", cardUID.c_str());
    displayLCDMessage("Card Detected", cardUID, 1000);

    // Check Wi-Fi connectivity
    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("[RFID] ERROR: Backend unavailable (Wi-Fi disconnected). Access DENIED for safety.");
        displayLCDMessage("Network Error", "Access Denied", 2500);
        rfid.PICC_HaltA();
        rfid.PCD_StopCrypto1();
        return;
    }

    // Call Central Backend Authorization API
    HTTPClient http;
    String endpoint = String(API_SERVER_URL) + "/rfid/scan";
    http.begin(endpoint);
    http.setTimeout(HTTP_REQUEST_TIMEOUT_MS);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-API-Key", DEVICE_API_KEY);

    StaticJsonDocument<256> reqDoc;
    reqDoc["device_id"] = DEVICE_UID;
    reqDoc["card_uid"] = cardUID;
    reqDoc["event"] = "ENTRY_REQUEST";

    String reqPayload;
    serializeJson(reqDoc, reqPayload);

    int httpCode = http.POST(reqPayload);

    if (httpCode == HTTP_CODE_OK) {
        String respPayload = http.getString();
        StaticJsonDocument<512> respDoc;
        DeserializationError err = deserializeJson(respDoc, respPayload);

        if (!err && respDoc["success"] == true) {
            JsonObject data = respDoc["data"];
            bool authorized = data["authorized"] | false;
            String action = data["action"] | "DENY_ACCESS";
            String msg = data["message"] | "";
            String userName = data["user_name"] | "Driver";

            if (authorized && action == "OPEN_GATE") {
                Serial.printf("[RFID] APPROVED: %s. Opening gate...\n", msg.c_str());
                displayLCDMessage("Access Granted!", userName.length() > 0 ? userName : "Welcome", 3000);
                openGateSafely();
            } else {
                Serial.printf("[RFID] REJECTED: %s. Gate remains CLOSED.\n", msg.c_str());
                displayLCDMessage("Access Denied", "Unauthorized", 3000);
            }
        } else {
            Serial.println("[RFID] JSON parse failure or backend returned failure.");
            displayLCDMessage("Auth Error", "Access Denied", 2500);
        }
    } else {
        // Safe fallback: Server error or timeout -> Deny access
        Serial.printf("[RFID] HTTP Request Failed (%d). Fail-safe triggered: DENY ACCESS.\n", httpCode);
        displayLCDMessage("Server Offline", "Access Denied", 3000);
    }

    http.end();
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
}

// ==========================================
// SERVO GATE CONTROL
// ==========================================
void openGateSafely() {
    if (!isGateOpen) {
        gateServo.write(SERVO_GATE_OPEN);
        isGateOpen = true;
        gateOpenedTimestamp = millis();
        Serial.println("[GATE] Gate opened (90 deg).");
    } else {
        // Reset closure timer if already open
        gateOpenedTimestamp = millis();
    }
}

void updateGateTimer() {
    if (isGateOpen && (millis() - gateOpenedTimestamp >= GATE_OPEN_DURATION_MS)) {
        gateServo.write(SERVO_GATE_CLOSED);
        isGateOpen = false;
        Serial.println("[GATE] Gate closed safely (0 deg).");
        if (!isLcdTemporaryMessage) {
            updateLCDDefault();
        }
    }
}

// ==========================================
// LCD DISPLAY FUNCTIONS
// ==========================================
void updateLCDDefault() {
    lcd.clear();
    // Line 1: S1 Status & Distance
    lcd.setCursor(0, 0);
    if (slot1.status == "OCCUPIED") {
        lcd.print("S1:OCCUPIED");
    } else if (slot1.status == "AVAILABLE") {
        lcd.print("S1:AVAIL ");
        lcd.print((int)slot1.distance_cm);
        lcd.print("cm");
    } else {
        lcd.print("S1:ERR/CHK");
    }

    // Line 2: S2 Status & Gate Status
    lcd.setCursor(0, 1);
    if (slot2.status == "OCCUPIED") {
        lcd.print("S2:OCC ");
    } else if (slot2.status == "AVAILABLE") {
        lcd.print("S2:AV ");
        lcd.print((int)slot2.distance_cm);
        lcd.print("cm ");
    } else {
        lcd.print("S2:ERR ");
    }

    // Show Gate state on the right
    lcd.setCursor(12, 1);
    lcd.print(isGateOpen ? "[OPN]" : "[CLS]");
}

void displayLCDMessage(const String &line1, const String &line2, unsigned long durationMs) {
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print(line1.substring(0, 16));
    lcd.setCursor(0, 1);
    lcd.print(line2.substring(0, 16));

    isLcdTemporaryMessage = true;
    lcdMessageResetTime = millis() + durationMs;
}
