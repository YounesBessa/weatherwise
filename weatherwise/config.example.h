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
#define SENSOR_API_KEY ""                             // value of SENSOR_API_KEY on the API, or ""

// --- Sensors -----------------------------------------------------------------
#define DHT_PIN       2           // DHT11 data pin (GPIO2 = D4 on NodeMCU / Wemos D1 mini)
#define LIGHT_PIN     A0          // light sensor analog pin

// How often a reading is sent to the API, in milliseconds.
#define SEND_INTERVAL_MS 60000UL

// --- Arduino Uno + ESP-01 only -----------------------------------------------
// The ESP-01 (AT firmware) is wired to these pins through SoftwareSerial.
#define ESP01_RX_PIN  10          // Uno pin connected to the ESP-01 TX
#define ESP01_TX_PIN  11          // Uno pin connected to the ESP-01 RX (use a level shifter)
#define ESP01_BAUD    9600        // set once on the ESP-01 with AT+UART_DEF=9600,8,1,0,0

#endif
