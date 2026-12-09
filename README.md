# WeatherWise

A smart-home climate monitor: a small Wi-Fi sensor measures your room's temperature, humidity and light every minute, and a web dashboard shows them live and keeps the history.

**Live demo:** https://weatherwise.demo.younesbessa.com (demo account in “Run it locally”, data resets nightly)

![WeatherWise dashboard](docs/screenshots/main.png)

> Bachelor's degree final project (2023), presented to a jury, solo: sensor firmware, API and web app. Reworked in 2026.

## Features

- **Live dashboard**: latest temperature, humidity and light (approximate lux) with comfort hints, and a 24-hour chart.
- **History**: daily averages and min/max over the last 7 or 30 days, as a chart and a table.
- **Your home, your sensors**: each account has a home (name, city, time zone) and its own devices; data is private to its owner.
- **Real hardware**: Arduino firmware for an ESP8266 (or an Uno + ESP-01) with a DHT11 and a photoresistor; it buffers readings when the network is down.
- **Installable** on a phone (PWA), and a built-in sensor simulator for the demo.

| History | Mobile |
| --- | --- |
| ![30-day history chart and table](docs/screenshots/history.png) | <img src="docs/screenshots/mobile.png" alt="Dashboard on a phone" width="260"> |

## Tech stack

**Arduino C++ (ESP8266 / AVR) · Node.js 24 · Express 5 · MongoDB 8 · Next.js 16 · React 19 · Tailwind CSS 4 · Vitest · Docker**

## Run it locally

```bash
docker compose -f compose.demo.yaml up -d --build
```

Open http://localhost:3000 and sign in with **demo@example.com / demo-password**. The demo comes with 30 days of history and a simulated sensor posting a reading every minute. Without Docker: see [api/](api) and [client/](client) (`npm install`, `npm run dev`, `npm run seed`, `npm run simulate`).

## How it works

```
 ┌──────────────────────┐  POST /current-weather   ┌──────────────────┐        ┌─────────┐
 │ Sensor (ESP8266)     │  x-api-key: device key   │  API             │ ─────▶ │ MongoDB │
 │ DHT11 + LDR          │ ───────────────────────▶ │  Express 5       │ ◀───── │         │
 │ or simulator         │  every minute + backlog  │  /api/v1         │        └─────────┘
 └──────────────────────┘                          └──────────────────┘
                                                      ▲          │ JSON
                              httpOnly session cookie │          ▼
                                                   ┌──────────────────┐
                                                   │ Dashboard (PWA)  │
                                                   │ Next.js, static  │
                                                   └──────────────────┘
```

The sensor posts each reading with its device key; the API stores it for that device's home and adds it to the day's summary (in the home's time zone). The dashboard signs in with a session cookie and only ever sees its own home's data. Readings taken while the API is unreachable are kept on the board and sent later with their age. Wiring: [firmware/README.md](firmware/README.md).

<details><summary>Project structure</summary>

```
firmware/                 Arduino sketch (ESP8266 or Uno + ESP-01), wiring diagram   → firmware/README.md
api/                      Express + Mongoose API, tests, seed / reset / simulator      → api/README.md
client/                   Next.js dashboard (static export), tests                   → client/README.md
docs/screenshots/         README images
compose.demo.yaml         MongoDB + API + dashboard + seed + simulated sensor
.github/dependabot.yml    Monthly npm / Docker updates for api/ and client/
```

The three parts were separate repositories (`weatherwise-firmware`, `weatherwise-api`, `weatherwise-client`); their histories are merged here.
</details>

<details><summary>Configuration</summary>

`compose.demo.yaml` reads a `.env` file next to it (see [.env.example](.env.example)):

| Variable | Description | Default |
| --- | --- | --- |
| `SECRET_KEY` | Signs the session cookies, use a long random string | demo placeholder |
| `API_PORT`, `CLIENT_PORT` | Host ports | `5000`, `3000` |
| `PUBLIC_API_URL` | API URL as seen by browsers (baked into the client build) | `http://localhost:5000/api/v1` |
| `CLIENT_URL` | Dashboard origin(s) allowed by the API | `http://localhost:3000` |
| `COOKIE_SAMESITE` | `lax` when dashboard and API share a site (e.g. `app.` + `api.example.com`), `none` otherwise (HTTPS) | `lax` |
| `TRUST_PROXY` | Reverse proxies in front of the API (rate limiting by visitor IP) | – |
| `DEMO_DEVICE_KEY`, `SIMULATOR_INTERVAL` | Simulated sensor's key and period (ms) | demo key, `60000` |

Nightly demo reset (wipes and reseeds): `docker compose -f compose.demo.yaml run --rm seed npm run demo:reset`. All API variables are in [api/README.md](api/README.md); the firmware is configured in `firmware/weatherwise/config.h` (copied from `config.example.h`, never committed).
</details>

## Notes

- The DHT11 is a low-precision sensor (±2 °C, ±5 % RH) and the photoresistor gives an approximate lux value, not a calibrated measurement.
- On the Uno + ESP-01 setup, HTTPS (and certificate pinning) depends on the ESP-01's AT firmware; plain HTTP on the local network is the reliable option there.

## Team & credits

Built by **Younes Bessa** ([@YounesBessa](https://github.com/YounesBessa)). Libraries: Adafruit DHT sensor library, ESP8266 Arduino core, Express, Mongoose, Next.js, Serwist, react-icons, react-toastify.
