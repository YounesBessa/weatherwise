// WeatherWise firmware: reads temperature, humidity and light, and sends them to the
// WeatherWise API (POST /api/v1/current-weather) at a fixed interval.
//
// Two supported setups:
//   - an ESP8266 board (NodeMCU, Wemos D1 mini...) on its own, using its built-in WiFi;
//   - an Arduino Uno with an ESP-01 module running the AT firmware.
// Copy config.example.h to config.h and fill it in before uploading.
//
// Readings taken while the API is unreachable are kept in a ring buffer and sent later
// with their age in seconds, so the API can date them correctly.

#include "DHT.h"

#if __has_include("config.h")
#include "config.h"
#else
#error "Copy config.example.h to config.h and fill in your WiFi and API settings."
#endif

// Older config.h files used SENSOR_API_KEY.
#if !defined(DEVICE_API_KEY) && defined(SENSOR_API_KEY)
#define DEVICE_API_KEY SENSOR_API_KEY
#endif
#ifndef API_TLS_FINGERPRINT
#define API_TLS_FINGERPRINT ""
#endif
#ifndef RETRY_INTERVAL_MS
#define RETRY_INTERVAL_MS 30000UL
#endif
#ifndef LDR_FIXED_RESISTOR
#define LDR_FIXED_RESISTOR 10000.0
#define LDR_R10 15000.0
#define LDR_GAMMA 0.7
#define LDR_ON_HIGH_SIDE 1
#endif

#include "ReadingBuffer.h"

#if defined(ESP8266)
#include "WifiHandler.h"
#include <ESP8266HTTPClient.h>
#include <WiFiClientSecure.h>
WifiHandler wifi;
WifiCredentials pending = {};
#ifndef READING_BUFFER_SIZE
#define READING_BUFFER_SIZE 120
#endif
#else
#include "Esp01Client.h"
Esp01Client esp01(ESP01_RX_PIN, ESP01_TX_PIN);
#ifndef READING_BUFFER_SIZE
#define READING_BUFFER_SIZE 12
#endif
#endif

DHT dht(DHT_PIN, DHT11);
ReadingBuffer<READING_BUFFER_SIZE> pendingReadings;

unsigned long lastReading = 0;
bool firstReading = true;
unsigned long lastFailure = 0;
bool lastUploadFailed = false;

const float ADC_MAX = 1023.0;
const float MAX_LUX = 100000.0;

// Approximate illuminance (lux) from the raw analog value of the LDR voltage divider:
// LDR resistance from the divider, then the LDR's power law R = R10 * (lux / 10)^-gamma.
float rawToLux(uint16_t raw) {
  float value = constrain((float)raw, 1.0, ADC_MAX - 1.0);
  float ldr = LDR_ON_HIGH_SIDE ? LDR_FIXED_RESISTOR * (ADC_MAX - value) / value
                               : LDR_FIXED_RESISTOR * value / (ADC_MAX - value);
  float lux = 10.0 * pow(LDR_R10 / ldr, 1.0 / LDR_GAMMA);
  if (raw == 0) lux = LDR_ON_HIGH_SIDE ? 0 : MAX_LUX;
  return constrain(lux, 0.0, MAX_LUX);
}

bool readSensors(StoredReading &r) {
  r.humidity = dht.readHumidity();
  r.temperature = dht.readTemperature();
  r.lightRaw = analogRead(LIGHT_PIN);
  r.takenAt = millis();
  return !isnan(r.humidity) && !isnan(r.temperature);
}

void printReading(const StoredReading &r) {
  Serial.print(F("Humidity: "));
  Serial.print(r.humidity);
  Serial.print(F(" %  Temperature: "));
  Serial.print(r.temperature);
  Serial.print(F(" C  Light: ~"));
  Serial.print(rawToLux(r.lightRaw), 0);
  Serial.print(F(" lx (raw "));
  Serial.print(r.lightRaw);
  Serial.println(')');
}

String toJson(const StoredReading &r) {
  unsigned long ageSeconds = (millis() - r.takenAt) / 1000UL;
  return String(F("{\"lighting\":")) + String(rawToLux(r.lightRaw), 0) +
         F(",\"lightRaw\":") + r.lightRaw +
         F(",\"temperature\":") + String(r.temperature, 1) +
         F(",\"humidity\":") + String(r.humidity, 1) +
         F(",\"age\":") + ageSeconds + '}';
}

#if defined(ESP8266)

void connectWifi() {
  WifiCredentials credentials = {};
  if (wifi.getStoredCredentials(credentials)) {
    Serial.print(F("Using WiFi credentials saved in EEPROM for "));
  } else {
    strncpy(credentials.ssid, WIFI_SSID, sizeof(credentials.ssid) - 1);
    strncpy(credentials.password, WIFI_PASSWORD, sizeof(credentials.password) - 1);
    Serial.print(F("Using WiFi credentials from config.h for "));
  }
  Serial.println(credentials.ssid);
  wifi.connect(credentials);
}

void setupNetwork() {
  wifi.begin();
  connectWifi();
  if (API_USE_TLS && !strlen(API_TLS_FINGERPRINT)) {
    Serial.println(F("Warning: API_TLS_FINGERPRINT is empty, the server certificate is not verified"));
  }
}

// Serial commands (115200 baud on ESP8266 boards):
//   ssid=<network>   password=<password>   save   forget
void handleSerial() {
  if (!Serial.available()) return;
  String line = Serial.readStringUntil('\n');
  line.trim();
  if (line.startsWith(F("ssid="))) {
    line.substring(5).toCharArray(pending.ssid, sizeof(pending.ssid));
    Serial.println(F("SSID set. Send password=<password>, then save."));
  } else if (line.startsWith(F("password="))) {
    line.substring(9).toCharArray(pending.password, sizeof(pending.password));
    Serial.println(F("Password set. Send save to store it and reconnect."));
  } else if (line == F("save")) {
    wifi.storeCredentials(pending);
    Serial.println(F("Credentials saved, reconnecting..."));
    connectWifi();
  } else if (line == F("forget")) {
    wifi.clearCredentials();
    Serial.println(F("Saved credentials erased, falling back to config.h."));
    connectWifi();
  } else if (line.length()) {
    Serial.println(F("Commands: ssid=<network>, password=<password>, save, forget"));
  }
}

int postReading(const String &body) {
  if (!wifi.isConnected()) return -1;

  WiFiClient plain;
  WiFiClientSecure secure;
  if (strlen(API_TLS_FINGERPRINT)) {
    secure.setFingerprint(API_TLS_FINGERPRINT); // certificate pinning
  } else {
    secure.setInsecure(); // encrypted, but the server is not authenticated
  }
  WiFiClient &client = API_USE_TLS ? static_cast<WiFiClient &>(secure) : plain;

  HTTPClient http;
  if (!http.begin(client, API_HOST, API_PORT, API_PATH, API_USE_TLS)) return -1;
  http.addHeader(F("Content-Type"), F("application/json"));
  http.addHeader(F("x-api-key"), DEVICE_API_KEY);
  int status = http.POST(body);
  http.end();
  return status;
}

#else // Arduino Uno + ESP-01

void setupNetwork() {
  if (!esp01.begin(ESP01_BAUD)) {
    Serial.println(F("ESP-01 not responding: check wiring and baud rate"));
    return;
  }
  if (esp01.joinWifi(WIFI_SSID, WIFI_PASSWORD)) {
    Serial.println(F("WiFi connected"));
  } else {
    Serial.println(F("WiFi connection failed"));
  }
}

void handleSerial() {}

int postReading(const String &body) {
  if (!esp01.isJoined() && !esp01.joinWifi(WIFI_SSID, WIFI_PASSWORD)) return -1;
  return esp01.postJson(API_HOST, API_PORT, API_USE_TLS, API_PATH, DEVICE_API_KEY, body);
}

#endif

// Sends the oldest buffered reading. Called on every loop while readings are waiting;
// after a failure, waits RETRY_INTERVAL_MS before trying again.
void sendPendingReading() {
  if (pendingReadings.isEmpty()) return;
  if (lastUploadFailed && millis() - lastFailure < RETRY_INTERVAL_MS) return;

  int status = postReading(toJson(pendingReadings.oldest()));
  if (status >= 200 && status < 300) {
    pendingReadings.pop();
    lastUploadFailed = false;
    Serial.print(F("Sent to the API"));
    if (!pendingReadings.isEmpty()) {
      Serial.print(F(", "));
      Serial.print(pendingReadings.size());
      Serial.print(F(" buffered reading(s) left"));
    }
    Serial.println();
  } else if (status == 400) {
    // Rejected as invalid: retrying would not help.
    pendingReadings.pop();
    Serial.println(F("Reading rejected by the API (400), dropped"));
  } else {
    lastUploadFailed = true;
    lastFailure = millis();
    Serial.print(F("Upload failed (status "));
    Serial.print(status);
    Serial.print(F("), "));
    Serial.print(pendingReadings.size());
    Serial.println(F(" reading(s) buffered"));
  }
}

void setup() {
#if defined(ESP8266)
  Serial.begin(115200);
#else
  Serial.begin(9600);
#endif
  Serial.println();
  Serial.println(F("WeatherWise firmware"));
  dht.begin();
  setupNetwork();
}

void loop() {
  handleSerial();

  // The DHT11 needs about 2 s after power-up before its first reading.
  bool due = firstReading ? millis() >= 3000 : millis() - lastReading >= SEND_INTERVAL_MS;
  if (due) {
    firstReading = false;
    lastReading = millis();

    StoredReading reading;
    if (readSensors(reading)) {
      printReading(reading);
      if (!pendingReadings.push(reading)) {
        Serial.println(F("Buffer full, oldest reading dropped"));
      }
    } else {
      Serial.println(F("Failed to read the DHT11, skipping this reading"));
    }
  }

  sendPendingReading();
}
