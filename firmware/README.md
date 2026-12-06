# WeatherWise – firmware

The sensor side of **WeatherWise**, the smart-home climate monitoring project I presented to a jury to validate my bachelor's degree (July 2023). This sketch reads the room's **temperature**, **humidity** and **light level** and sends them to the WeatherWise API every minute.

The rest of the project:

- [`weatherwise-api`](https://github.com/YounesBessa/weatherwise-api): REST API (Express + MongoDB) that stores the readings and builds the daily history
- [`weatherwise-client`](https://github.com/YounesBessa/weatherwise-client): web app (Next.js PWA) that shows them

## Supported hardware

The same sketch builds for two setups:

| Setup | WiFi | Serial monitor |
| --- | --- | --- |
| **ESP8266 board** (NodeMCU, Wemos D1 mini…) on its own | built-in, credentials can be saved in EEPROM | 115200 baud |
| **Arduino Uno + ESP-01** (ESP8266 module with the Espressif AT firmware) | ESP-01 driven with AT commands over SoftwareSerial | 9600 baud |

### Wiring

| Part | ESP8266 board | Arduino Uno |
| --- | --- | --- |
| DHT11 data | GPIO2 (`D4` on NodeMCU / D1 mini) | pin `2` |
| Light sensor (photoresistor / analog module) | `A0` | `A0` |
| ESP-01 TX → | – | pin `10` |
| ESP-01 RX ← | – | pin `11` (through a 5 V → 3.3 V level shifter or divider) |

Power the ESP-01 from a 3.3 V supply that can deliver ~300 mA; the Uno's 3.3 V pin is often too weak. All pins can be changed in `config.h`.

## Setup

1. Install the [Arduino IDE](https://www.arduino.cc/en/software) or [arduino-cli](https://arduino.github.io/arduino-cli/).
2. Install the libraries **DHT sensor library** (Adafruit) and **Adafruit Unified Sensor** from the Library Manager.
3. For an ESP8266 board, add the ESP8266 core (Boards Manager URL `https://arduino.esp8266.com/stable/package_esp8266com_index.json`, then install *esp8266*).
4. Copy `weatherwise/config.example.h` to `weatherwise/config.h` (ignored by git) and fill in:
   - `WIFI_SSID` / `WIFI_PASSWORD`
   - `API_HOST`, `API_PORT`, `API_USE_TLS`: where your [weatherwise-api](https://github.com/YounesBessa/weatherwise-api) runs (e.g. `192.168.1.20`, `5000`, `0` for a local API, or your deployed host with `443` and `1`)
   - `SENSOR_API_KEY`: the same value as the API's `SENSOR_API_KEY`, or `""` if the API doesn't use one
5. Select your board and port, then upload `weatherwise/weatherwise.ino`.

With arduino-cli:

```bash
arduino-cli compile --fqbn esp8266:esp8266:nodemcuv2 weatherwise   # or arduino:avr:uno
arduino-cli upload  --fqbn esp8266:esp8266:nodemcuv2 -p COM3 weatherwise
```

### Arduino Uno + ESP-01: one-time baud rate change

ESP-01 modules usually ship at 115200 baud, which is too fast for SoftwareSerial. Connect to the module once (USB-serial adapter, or a pass-through sketch) and send:

```
AT+UART_DEF=9600,8,1,0,0
```

## What it does

Every `SEND_INTERVAL_MS` (60 s by default) the sketch:

1. reads humidity and temperature from the DHT11 and the light level from `A0`, and prints them on the serial monitor;
2. skips the reading if the DHT11 returned an error;
3. sends `POST /api/v1/current-weather` with `{"lighting": 612, "temperature": 21.4, "humidity": 48.0}` and the `x-api-key` header if configured;
4. reconnects to WiFi automatically when the connection drops.

The API stores the reading as the current value and folds it into today's average, which feeds the client's "last week's history" screen.

```
WeatherWise firmware
Using WiFi credentials from config.h for my-network
Humidity: 48.00 %  Temperature: 21.40 C  Light: 612
Sent to the API
```

### Changing the WiFi network without re-flashing (ESP8266 board)

Open the serial monitor at 115200 baud (line ending: newline) and send:

```
ssid=MyNetwork
password=MyPassword
save
```

The credentials are stored in EEPROM and take precedence over `config.h`. Send `forget` to erase them.

## Files

```
weatherwise/weatherwise.ino     Main sketch: sensors, timing, upload
weatherwise/config.example.h    Settings template (copy to config.h)
weatherwise/WifiHandler.h       ESP8266 WiFi connection + EEPROM credential storage
weatherwise/WifiCredentials.h   Credential struct stored in EEPROM
weatherwise/Esp01Client.h       AT-command HTTP client for the Uno + ESP-01 setup
```

## Limitations

- The light value is the raw analog reading (0–1023), not calibrated to lux, even though the client labels it "lx".
- The DHT11 is a low-precision sensor (±2 °C, ±5 % RH).
- HTTPS is used without certificate verification (`setInsecure()` on ESP8266, `SSL` connection on the ESP-01), so the connection is encrypted but the server isn't authenticated. Pinning the API's certificate fingerprint would fix this.
- On the Uno + ESP-01, HTTPS depends on the AT firmware version; plain HTTP to an API on your local network is the most reliable option.
- Readings taken while the API is unreachable are not buffered.
