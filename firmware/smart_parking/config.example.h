#ifndef CONFIG_H
#define CONFIG_H

// ==========================================
// Wi-Fi Credentials
// Copy this file to config.h and fill in your local values.
// config.h is excluded from Git tracking via .gitignore.
// ==========================================
#define WIFI_SSID "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

// ==========================================
// Central Backend REST API Configuration
// Replace with your host machine's LAN IP address on Wi-Fi (e.g., 192.168.1.150)
// The ESP32 CANNOT connect to 'localhost' or '127.0.0.1'
// ==========================================
#define API_SERVER_URL "http://<YOUR_HOST_LAN_IP>:5001/api/v1"
#define DEVICE_UID "ESP32-PARKING-001"
#define DEVICE_API_KEY "YOUR_DEVICE_API_KEY"
#define PARKING_LOT_ID 1

// ==========================================
// Timing & Operational Parameters (milliseconds)
// ==========================================
#define TELEMETRY_INTERVAL_MS 4000    // Telemetry report interval
#define HEARTBEAT_INTERVAL_MS 25000   // Device heartbeat interval
#define GATE_OPEN_DURATION_MS 3000    // Gate servo open duration
#define HTTP_REQUEST_TIMEOUT_MS 3500  // HTTP timeout to prevent loop freezing
#define SENSOR_STABILIZATION_MS 60    // Interval between ultrasonic sensor triggers

// ==========================================
// Ultrasonic Distance Thresholds (cm)
// ==========================================
#define OCCUPANCY_THRESHOLD_CM 10.0   // Distance < 10.0 cm indicates OCCUPIED
#define SENSOR_MAX_DISTANCE_CM 300.0  // Maximum reliable range for HC-SR04
#define SENSOR_MIN_DISTANCE_CM 2.0    // Minimum reliable range

#endif // CONFIG_H
