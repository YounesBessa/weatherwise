// WiFi helper for ESP8266 boards (NodeMCU, Wemos D1 mini...).
// Credentials can be saved in EEPROM so they don't have to be hard-coded.
#ifndef WIFIHANDLER_H
#define WIFIHANDLER_H

#include "WifiCredentials.h"
#include <ESP8266WiFi.h>
#include <EEPROM.h>

#define EEPROM_START 0

class WifiHandler {
public:
  void begin() {
    EEPROM.begin(sizeof(WifiCredentials));
    WiFi.mode(WIFI_STA);
    WiFi.setAutoReconnect(true);
  }

  void connect(const WifiCredentials &credentials) {
    WiFi.disconnect();
    WiFi.begin(credentials.ssid, credentials.password);
  }

  bool isConnected() {
    return WiFi.status() == WL_CONNECTED;
  }

  // Returns true and fills `credentials` if valid credentials are stored in EEPROM.
  bool getStoredCredentials(WifiCredentials &credentials) {
    EEPROM.get(EEPROM_START, credentials);
    credentials.ssid[sizeof(credentials.ssid) - 1] = '\0';
    credentials.password[sizeof(credentials.password) - 1] = '\0';
    // A blank EEPROM reads as 0xFF bytes.
    unsigned char first = credentials.ssid[0];
    return first != 0 && first != 0xFF;
  }

  void storeCredentials(const WifiCredentials &credentials) {
    EEPROM.put(EEPROM_START, credentials);
    EEPROM.commit();
  }

  void clearCredentials() {
    WifiCredentials empty = {};
    storeCredentials(empty);
  }
};

#endif
