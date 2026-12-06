// Copy this file to config.h (ignored by git) and fill in your values.
#ifndef CONFIG_H
#define CONFIG_H

// --- WiFi --------------------------------------------------------------------
// On an ESP8266 board these are only the defaults: credentials saved over the
// serial monitor (see README) are stored in EEPROM and take precedence.
#define WIFI_SSID     "your-network"
#define WIFI_PASSWORD "your-password"

// --- WeatherWise API ---------------------------------------------------------
#define API_HOST      "weatherwise-api.example.com"  // host name only, no https://
#define API_PORT      443                             // 443 for HTTPS, 80 or 5000 for HTTP
#define API_USE_TLS   1                               // 1 = HTTPS, 0 = plain HTTP
#define API_PATH      "/api/v1/current-weather"
// Device key shown once when you add the device in the dashboard (Settings > Devices).
#define DEVICE_API_KEY "ww_..."

// ESP8266 board + HTTPS only: SHA-1 fingerprint of the API's certificate, e.g.
// "AB:CD:EF:...". When set, the board refuses any other certificate. When empty, the
// connection is encrypted but the server is not verified. Get it with:
//   openssl s_client -connect weatherwise-api.example.com:443 </dev/null | openssl x509 -noout -fingerprint -sha1
// Update it when the certificate is renewed (every 90 days with Let's Encrypt).
#define API_TLS_FINGERPRINT ""

// --- Sensors -----------------------------------------------------------------
#define DHT_PIN       2           // DHT11 data pin (GPIO2 = D4 on NodeMCU / Wemos D1 mini)
#define LIGHT_PIN     A0          // light sensor analog pin

// Light: converts the photoresistor (LDR) reading to an approximate illuminance in lux.
// Defaults are for a GL5528 LDR with a 10 kOhm resistor, LDR between VCC and A0 and the
// resistor between A0 and GND (A0 goes up with light). For a module whose value goes
// down with light, set LDR_ON_HIGH_SIDE to 0. Calibrate LDR_R10 against a lux meter
// (or a phone app) if you need better accuracy.
#define LDR_FIXED_RESISTOR 10000.0  // ohms
#define LDR_R10            15000.0  // LDR resistance at 10 lux, ohms (datasheet: 8-20 k)
#define LDR_GAMMA          0.7      // slope of the LDR's log(R)/log(lux) curve
#define LDR_ON_HIGH_SIDE   1

// How often a reading is taken, in milliseconds.
#define SEND_INTERVAL_MS 60000UL
// Wait this long before retrying after a failed upload.
#define RETRY_INTERVAL_MS 30000UL

// --- Arduino Uno + ESP-01 only -----------------------------------------------
// The ESP-01 (AT firmware) is wired to these pins through SoftwareSerial.
#define ESP01_RX_PIN  10          // Uno pin connected to the ESP-01 TX
#define ESP01_TX_PIN  11          // Uno pin connected to the ESP-01 RX (use a level shifter)
#define ESP01_BAUD    9600        // set once on the ESP-01 with AT+UART_DEF=9600,8,1,0,0

// Readings kept while the API is unreachable (oldest dropped when full). Defaults:
// 120 (2 hours) on an ESP8266, 12 on the Uno (2 KB of RAM).
// #define READING_BUFFER_SIZE 60

#endif
