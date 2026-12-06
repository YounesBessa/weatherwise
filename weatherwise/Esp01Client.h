// Minimal HTTP client for an Arduino Uno talking to an ESP-01 running the
// Espressif AT firmware over SoftwareSerial.
#ifndef ESP01CLIENT_H
#define ESP01CLIENT_H

#include <SoftwareSerial.h>

class Esp01Client {
public:
  Esp01Client(uint8_t rxPin, uint8_t txPin) : esp(rxPin, txPin) {}

  bool begin(long baud) {
    esp.begin(baud);
    delay(500);
    if (!command(F("AT"), "OK", 2000)) return false;
    command(F("ATE0"), "OK", 1000);               // no echo
    return command(F("AT+CWMODE=1"), "OK", 2000); // station mode
  }

  bool joinWifi(const char *ssid, const char *password) {
    esp.print(F("AT+CWJAP=\""));
    esp.print(ssid);
    esp.print(F("\",\""));
    esp.print(password);
    esp.println('"');
    joined = waitFor("OK", 20000);
    return joined;
  }

  bool isJoined() const { return joined; }

  // Sends `body` as JSON. Returns the HTTP status code, or -1 on a network error.
  int postJson(const char *host, int port, bool tls, const char *path,
               const char *apiKey, const String &body) {
    if (tls) command(F("AT+CIPSSLSIZE=4096"), "OK", 1000);

    esp.print(F("AT+CIPSTART=\""));
    esp.print(tls ? F("SSL") : F("TCP"));
    esp.print(F("\",\""));
    esp.print(host);
    esp.print(F("\","));
    esp.println(port);
    if (!waitFor("OK", 10000)) {
      joined = false; // most likely lost WiFi: rejoin before the next attempt
      return -1;
    }

    String request = String(F("POST ")) + path + F(" HTTP/1.1\r\nHost: ") + host +
                     F("\r\nContent-Type: application/json\r\nConnection: close\r\n");
    if (apiKey && apiKey[0]) request += String(F("x-api-key: ")) + apiKey + F("\r\n");
    request += String(F("Content-Length: ")) + body.length() + F("\r\n\r\n") + body;

    esp.print(F("AT+CIPSEND="));
    esp.println(request.length());
    if (!waitFor(">", 3000)) {
      close();
      return -1;
    }
    esp.print(request);

    int status = -1;
    if (waitFor("HTTP/1.1 ", 10000)) {
      status = esp.parseInt();
    }
    close();
    return status;
  }

private:
  SoftwareSerial esp;
  bool joined = false;

  bool command(const __FlashStringHelper *cmd, const char *expect, unsigned long timeout) {
    esp.println(cmd);
    return waitFor(expect, timeout);
  }

  void close() {
    command(F("AT+CIPCLOSE"), "OK", 2000);
  }

  // Reads from the ESP-01 until `expect` appears or `timeout` ms have passed.
  bool waitFor(const char *expect, unsigned long timeout) {
    size_t matched = 0;
    const size_t length = strlen(expect);
    unsigned long start = millis();
    while (millis() - start < timeout) {
      while (esp.available()) {
        char c = esp.read();
        if (c == expect[matched]) {
          if (++matched == length) return true;
        } else {
          matched = (c == expect[0]) ? 1 : 0;
        }
      }
    }
    return false;
  }
};

#endif
