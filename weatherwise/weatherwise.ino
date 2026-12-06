// WeatherWise firmware: reads temperature, humidity and light, and sends them to
// the WeatherWise API (POST /api/v1/current-weather) at a fixed interval.
//
// Two supported setups:
//   - an ESP8266 board (NodeMCU, Wemos D1 mini...) on its own, using its built-in WiFi;
//   - an Arduino Uno with an ESP-01 module running the AT firmware.
// Copy config.example.h to config.h and fill it in before uploading.

#include "DHT.h"

#if __has_include("config.h")
#include "config.h"
#else
#error "Copy config.example.h to config.h and fill in your WiFi and API settings."
#endif

#if defined(ESP8266)
#include "WifiHandler.h"
#include <ESP8266HTTPClient.h>
#include <WiFiClientSecure.h>
WifiHandler wifi;
WifiCredentials pending = {};
#else
#include "Esp01Client.h"
Esp01Client esp01(ESP01_RX_PIN, ESP01_TX_PIN);
#endif

DHT dht(DHT_PIN, DHT11);
unsigned long lastSend = 0;
bool firstSend = true;

struct Reading {
  float temperature; // degrees Celsius
  float humidity;    // %
  int light;         // raw analog value, 0-1023
};

bool readSensors(Reading &r) {
  r.humidity = dht.readHumidity();
  r.temperature = dht.readTemperature();
  r.light = analogRead(LIGHT_PIN);
  return !isnan(r.humidity) && !isnan(r.temperature);
}

void printReading(const Reading &r) {
  Serial.print(F("Humidity: "));
  Serial.print(r.humidity);
  Serial.print(F(" %  Temperature: "));
  Serial.print(r.temperature);
  Serial.print(F(" C  Light: "));
  Serial.println(r.light);
}

String toJson(const Reading &r) {
  return String(F("{\"lighting\":")) + r.light +
         F(",\"temperature\":") + String(r.temperature, 1) +
         F(",\"humidity\":") + String(r.humidity, 1) + '}';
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
  secure.setInsecure(); // no certificate check: see "Limitations" in the README
  WiFiClient &client = API_USE_TLS ? static_cast<WiFiClient &>(secure) : plain;

  HTTPClient http;
  if (!http.begin(client, API_HOST, API_PORT, API_PATH, API_USE_TLS)) return -1;
  http.addHeader(F("Content-Type"), F("application/json"));
  if (strlen(SENSOR_API_KEY)) http.addHeader(F("x-api-key"), SENSOR_API_KEY);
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
  return esp01.postJson(API_HOST, API_PORT, API_USE_TLS, API_PATH, SENSOR_API_KEY, body);
}

#endif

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

  if (firstSend) {
    // The DHT11 needs about 2 s after power-up before its first reading.
    if (millis() < 3000) return;
  } else if (millis() - lastSend < SEND_INTERVAL_MS) {
    return;
  }
  firstSend = false;
  lastSend = millis();

  Reading reading;
  if (!readSensors(reading)) {
    Serial.println(F("Failed to read the DHT11, skipping this reading"));
    return;
  }
  printReading(reading);

  int status = postReading(toJson(reading));
  if (status == 201) {
    Serial.println(F("Sent to the API"));
  } else {
    Serial.print(F("Upload failed, status "));
    Serial.println(status);
  }
}
