# WeatherWise – firmware

Arduino sketch for the WeatherWise sensor: it reads the room's **temperature**, **humidity** (DHT11) and **light level** (photoresistor) and sends them to the [WeatherWise API](../api) every minute. Readings taken while the API is unreachable are buffered and sent later.

## Supported hardware

The same sketch builds for two setups:

| Setup | WiFi | Serial monitor |
| --- | --- | --- |
| **ESP8266 board** (NodeMCU, Wemos D1 mini…) on its own | built-in, credentials can be saved in EEPROM | 115200 baud |
| **Arduino Uno + ESP-01** (ESP8266 module with the Espressif AT firmware) | ESP-01 driven with AT commands over SoftwareSerial | 9600 baud |

### Wiring

![Wiring of a NodeMCU with a DHT11 and a photoresistor](docs/wiring-esp8266.svg)

| Part | ESP8266 board | Arduino Uno |
| --- | --- | --- |
| DHT11 data | GPIO2 (`D4` on NodeMCU / D1 mini) | pin `2` |
| DHT11 VCC / GND | `3V3` / `GND` | `5V` / `GND` |
| Photoresistor (LDR) | between `3V3` and `A0`, plus 10 kΩ from `A0` to `GND` | between `5V` and `A0`, plus 10 kΩ from `A0` to `GND` |
| ESP-01 TX → | – | pin `10` |
| ESP-01 RX ← | – | pin `11` (through a 5 V → 3.3 V level shifter or divider) |
| ESP-01 VCC, CH_PD / GND | – | 3.3 V supply (~300 mA) / `GND` |

Uno + ESP-01:

```
          Arduino Uno                         ESP-01 (AT firmware)
        ┌──────────────┐                    ┌──────────────────┐
  DHT11 │ 2        10 ◀├────────── TX ──────┤ TX           VCC ├── 3.3 V (≥300 mA)
  LDR   │ A0       11  ├──[divider]─ RX ───▶┤ RX         CH_PD ├── 3.3 V
        │ 5V   GND     │                    │ GND              ├── GND (shared with Uno)
        └──────────────┘                    └──────────────────┘
```

The Uno's 3.3 V pin is often too weak for the ESP-01. All pins can be changed in `config.h`.

## Setup

1. Install the [Arduino IDE](https://www.arduino.cc/en/software) or [arduino-cli](https://arduino.github.io/arduino-cli/).
2. Install the libraries **DHT sensor library** (Adafruit) and **Adafruit Unified Sensor** from the Library Manager.
3. For an ESP8266 board, add the ESP8266 core (Boards Manager URL `https://arduino.esp8266.com/stable/package_esp8266com_index.json`, then install *esp8266*).
4. In the dashboard, open **Settings → Devices**, add a device and copy its key (shown once).
5. Copy `weatherwise/config.example.h` to `weatherwise/config.h` (ignored by git) and fill in:
   - `WIFI_SSID` / `WIFI_PASSWORD`
   - `API_HOST`, `API_PORT`, `API_USE_TLS`: where the API runs (e.g. `192.168.1.20`, `5000`, `0` on your network, or your host with `443` and `1`)
   - `DEVICE_API_KEY`: the key from step 4
   - optional: `API_TLS_FINGERPRINT` (see below), the LDR calibration values
6. Select your board and port, then upload `weatherwise/weatherwise.ino`.

```bash
arduino-cli compile --fqbn esp8266:esp8266:nodemcuv2 weatherwise   # or arduino:avr:uno
arduino-cli upload  --fqbn esp8266:esp8266:nodemcuv2 -p COM3 weatherwise
```

**Arduino Uno + ESP-01, one-time baud rate change:** ESP-01 modules usually ship at 115200 baud, too fast for SoftwareSerial. Connect to the module once (USB-serial adapter or a pass-through sketch) and send `AT+UART_DEF=9600,8,1,0,0`.

## What it does

Every `SEND_INTERVAL_MS` (60 s by default) the sketch reads the sensors, prints the values and adds them to a ring buffer. On each loop it sends the oldest buffered reading:

```json
POST /api/v1/current-weather   x-api-key: ww_...
{"lighting":215,"lightRaw":508,"temperature":21.4,"humidity":48.0,"age":0}
```

- **Light**: `lighting` is an approximate illuminance in **lux**, computed from the LDR voltage divider (`R = R10 · (lux/10)^-γ`, GL5528 defaults: R10 = 15 kΩ, γ = 0.7). `lightRaw` is the analog value (0–1023). For better accuracy, compare with a lux meter or phone app and adjust `LDR_R10`.
- **Offline buffer**: if the WiFi or the API is down, readings stay in the buffer (120 on an ESP8266 ≈ 2 hours, 12 on the Uno) and are sent once it's back, with `age` = seconds since the reading was taken, so the API dates them correctly. When the buffer is full, the oldest reading is dropped. After a failure, the sketch waits `RETRY_INTERVAL_MS` (30 s) before retrying.
- Failed DHT11 reads are skipped. WiFi reconnects automatically.

```
WeatherWise firmware
Using WiFi credentials from config.h for my-network
Humidity: 48.00 %  Temperature: 21.40 C  Light: ~215 lx (raw 508)
Upload failed (status -1), 1 reading(s) buffered
...
Sent to the API, 4 buffered reading(s) left
```

### HTTPS certificate pinning (ESP8266)

With `API_USE_TLS 1` and an empty `API_TLS_FINGERPRINT`, the connection is encrypted but the server is not verified. Set the SHA-1 fingerprint of the API's certificate to pin it:

```bash
openssl s_client -connect weatherwise-api.example.com:443 </dev/null | openssl x509 -noout -fingerprint -sha1
# sha1 Fingerprint=AB:CD:...   → #define API_TLS_FINGERPRINT "AB:CD:..."
```

The fingerprint changes when the certificate is renewed (every ~90 days with Let's Encrypt), so update `config.h` and re-flash then, or use plain HTTP on your local network.

### Changing the WiFi network without re-flashing (ESP8266 board)

Open the serial monitor at 115200 baud (line ending: newline) and send `ssid=MyNetwork`, `password=MyPassword`, then `save`. The credentials are stored in EEPROM and take precedence over `config.h`. Send `forget` to erase them.

## Files

```
weatherwise/weatherwise.ino     Main sketch: sensors, lux conversion, buffer, upload
weatherwise/config.example.h    Settings template (copy to config.h)
weatherwise/ReadingBuffer.h     Ring buffer of readings waiting to be sent
weatherwise/WifiHandler.h       ESP8266 WiFi connection + EEPROM credential storage
weatherwise/WifiCredentials.h   Credential struct stored in EEPROM
weatherwise/Esp01Client.h       AT-command HTTP client for the Uno + ESP-01 setup
docs/wiring-esp8266.svg         Wiring diagram
```

## Notes

- The DHT11 is a low-precision sensor (±2 °C, ±5 % RH); a DHT22 or SHT31 would be more accurate. The LDR gives an approximate lux value, not a calibrated measurement.
- On the Uno + ESP-01, HTTPS (and therefore certificate pinning) depends on the AT firmware: plain HTTP to an API on your local network is the most reliable option. The buffer is kept in RAM, so it is lost on power loss.
