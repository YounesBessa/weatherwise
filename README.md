# WeatherWise – firmware

The sensor side of **WeatherWise**, the smart-home climate monitoring project I presented to a jury to validate my bachelor's degree (July 2023). This Arduino sketch reads the room's **temperature**, **humidity** and **light level**.

The rest of the project:

- [`weatherwise-api`](https://github.com/YounesBessa/weatherwise-api): REST API (Express + MongoDB) that stores the readings
- [`weatherwise-client`](https://github.com/YounesBessa/weatherwise-client): web app (Next.js PWA) that shows them

## Hardware

| Part | Connection | Reads |
| --- | --- | --- |
| DHT11 temperature & humidity sensor | digital pin `2` | temperature (°C), relative humidity (%) |
| Light sensor (photoresistor / analog module) | analog pin `A0` | raw light level (0–1023) |

## What it does

Every 2.5 seconds, `weatherwise/weatherwise.ino` reads the three values and prints them to the serial monitor (9600 baud):

```
Humidité: 48.00
Température:21.40
Luminosité:612
```

`WifiHandler.h` and `WifiCredentials.h` are helpers for an ESP8266 board. They connect to WiFi and store the network credentials in EEPROM, so the password doesn't have to be hard-coded in the sketch.

## Build and upload

1. Install the [Arduino IDE](https://www.arduino.cc/en/software).
2. Install the **DHT sensor library** by Adafruit (Library Manager), plus its dependency **Adafruit Unified Sensor**.
3. For the WiFi helpers, add the ESP8266 board package (Boards Manager → *esp8266*).
4. Open `weatherwise/weatherwise.ino`, select your board and port, and upload.
5. Open the serial monitor at 9600 baud to see the readings.

## Status and limitations

- **The readings are not sent to the API yet.** The sketch only prints them over serial. The WiFi helpers exist but are not wired into the sketch. Uploading readings (the API accepts `POST /api/v1/current-weather` with `lighting`, `temperature` and `humidity`, see [`weatherwise-api`](https://github.com/YounesBessa/weatherwise-api)) was prototyped but never finished.
- The light value is the raw analog reading, not calibrated to lux.
- The DHT11 is a low-precision sensor (±2 °C, ±5 % RH).
