#ifndef WIFIHANDLER_H
#define WIFIHANDLER_H

#include "WifiCredentials.h"
#include <ESP8266WiFi.h>
#include <EEPROM.h>

#define EEPROM_START 0

class WifiHandler {
public:
  WifiHandler() {
    EEPROM.begin(sizeof(WifiCredentials));
  }

  void connect(WifiCredentials credentials) {
    WiFi.begin(credentials.ssid, credentials.password);
  }

  WifiCredentials getStoredCredentials() {
    WifiCredentials credentials = {"", ""}; // Initialize with empty strings
    EEPROM.get(EEPROM_START, credentials);
    return credentials;
  }

  void storeCredentials(WifiCredentials credentials) {
    EEPROM.put(0, credentials);
    EEPROM.commit();
  }
};

#endif