#ifndef WIFICREDENTIALS_H
#define WIFICREDENTIALS_H

struct WifiCredentials {
  char ssid[33];      // 32 chars max + terminator
  char password[65];  // 64 chars max + terminator
};

#endif
