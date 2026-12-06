# WeatherWise API

REST API behind **WeatherWise**, a smart-home climate monitoring app that reports temperature, humidity and light level.

WeatherWise is the project I built and presented to a jury to validate my **bachelor's degree** (July 2023). This repository is the back end. It receives readings from the home sensors, stores them in MongoDB, and serves them with the user accounts to the web app.

| Repository | Role |
| --- | --- |
| [weatherwise-client](https://github.com/YounesBessa/weatherwise-client) | Next.js PWA used by the end user |
| **[weatherwise-api](https://github.com/YounesBessa/weatherwise-api)** (this repo) | Node.js / Express REST API + MongoDB |
| [weatherwise-firmware](https://github.com/YounesBessa/weatherwise-firmware) | Arduino / ESP8266 sketch that reads the sensors and sends the readings to this API |

## Features

- User accounts: registration and login with passwords hashed by **bcrypt** and **JWT** authentication (Bearer header or signed httpOnly cookie).
- Profile management: read your profile, change your username/email, change your password. Each user can only access their own account.
- **Live readings**: sensors post the current light / temperature / humidity, and the client reads the latest one.
- **Daily history**: every live reading is folded into the current day's entry (running average of light, temperature and humidity, grouped by day in the configured time zone). The client reads the last 7 days.
- Optional API key for the sensor ingestion endpoints.
- Configurable CORS for the front end, with a consistent JSON error format.

## Architecture

```
 Home sensors ──POST /api/v1/current-weather──▶ ┌────────────────────┐      ┌─────────┐
 (temp, humidity,  POST /api/v1/weather-input   │  weatherwise-api   │ ───▶ │ MongoDB │
  light)                                        │  Express (this)    │ ◀─── │         │
                                                └────────────────────┘      └─────────┘
                                                      ▲      │
                                     JWT (Bearer)     │      │ JSON
                                                      │      ▼
                                                weatherwise-client (Next.js PWA)
```

- `index.js` loads the environment, sets up CORS, JSON parsing, cookie parsing and the routes, then connects to MongoDB (Mongoose) and starts the server.
- Requests flow through `routes/` → `middleware/auth.js` (when protected) → `controller/` → Mongoose `models/`.
- The sensor device runs [weatherwise-firmware](https://github.com/YounesBessa/weatherwise-firmware), which posts a reading to `/current-weather` every minute. Any device or script that can send an HTTP POST with JSON can feed the API too (see [Sensor endpoints](#sensor-endpoints)).

### Data model (MongoDB, database `weatherwisedb` by default)

| Collection | Model | Fields |
| --- | --- | --- |
| `users` | `models/userModel.js` | `userName`, `email` (unique), `password` (bcrypt hash, never returned), timestamps |
| `currentweathers` | `models/currentWeatherModel.js` | `lighting`, `temperature`, `humidity`, timestamps |
| `histories` | `models/forecastWeatherModel.js` | `date` (YYYY-MM-DD), `dayname`, `lighting`, `temperature`, `humidity` (daily averages), `samples`, timestamps |

Measurements must be numbers (or numeric strings). They are stored as strings, as in the original schema.

## API reference

All routes are prefixed with `/api/v1`. Errors use the format `{ "success": false, "status": <code>, "errorMessage": "..." }`.

### Auth

| Method | Route | Body | Response |
| --- | --- | --- | --- |
| POST | `/register` | `userName`, `email`, `password`, `confirmPassword` (min. 6 chars) | `201 { success, successMessage, token }` + `authToken` cookie |
| POST | `/login` | `email`, `password` | `200 { success, successMessage, token }` + `authToken` cookie |

### Users (JWT required, only for your own `:id`)

Send `Authorization: Bearer <token>` (or the signed `authToken` cookie).

| Method | Route | Body | Response |
| --- | --- | --- | --- |
| GET | `/:id` | – | `{ user }` |
| PUT | `/user-update/:id` | `userName` and/or `email` | `{ success, successMessage, user }` |
| PUT | `/pass-update/:id` | `password` (current), `newPassword` | `{ success, successMessage }` |

### Climate data (public)

| Method | Route | Response |
| --- | --- | --- |
| GET | `/current-weather` | `{ data: [latestReading] }` |
| GET | `/forecast-weather` | `{ data: [...] }`: last 7 daily summaries, oldest first |

### Sensor endpoints

| Method | Route | Body |
| --- | --- | --- |
| POST | `/current-weather` | `lighting`, `temperature`, `humidity`: stores the reading and updates today's history entry |
| POST | `/weather-input` | `dayname`, `lighting`, `temperature`, `humidity` (optional `date`): adds a history entry by hand |

Non-numeric values (e.g. `NaN` from a failed sensor read) are rejected with `400`.

If `SENSOR_API_KEY` is set, these two routes require the header `x-api-key: <SENSOR_API_KEY>`. Without it, they stay open, as in the original prototype.

```bash
curl -X POST http://localhost:5000/api/v1/current-weather \
  -H "Content-Type: application/json" -H "x-api-key: $SENSOR_API_KEY" \
  -d '{"lighting":"320","temperature":"22.5","humidity":"48"}'

curl -X POST http://localhost:5000/api/v1/weather-input \
  -H "Content-Type: application/json" -H "x-api-key: $SENSOR_API_KEY" \
  -d '{"dayname":"Monday","lighting":"300","temperature":"21","humidity":"50"}'
```

## Tech stack

Node.js 22+, Express 5, MongoDB with Mongoose 9, jsonwebtoken 9, bcrypt 6, cookie-parser, cors, dotenv. Development auto-reload uses the built-in `node --watch` (no nodemon).

Dependencies were upgraded to their latest versions in December 2026; `npm audit` reports 0 vulnerabilities.

## Project structure

```
index.js                 App entry: env, CORS, middleware, routes, error handler, server start
database/database.js     MongoDB connection
routes/                  Route definitions (auth, user, weather), mounted under /api/v1
middleware/auth.js       JWT verification, "own account only" check, sensor API key
controller/              Request handlers
models/                  Mongoose schemas
error.js                 Error helper used by the central error handler
```

## Environment variables

Copy `.env.example` to `.env`:

| Variable | Required | Description | Default |
| --- | --- | --- | --- |
| `DB_URL` | yes | MongoDB connection string (local or Atlas) | – |
| `DB_NAME` | no | Database name | `weatherwisedb` |
| `SECRET_KEY` | yes | Secret used to sign JWTs | – |
| `TOKEN_EXP` | no | JWT lifetime (e.g. `1d`, `12h`) | `1d` |
| `COOKIE_EXP` | no | Auth cookie lifetime, in days | `1` |
| `COOKIE_SECRET` | no | Secret used to sign cookies | `SECRET_KEY` |
| `CLIENT_URL` | no | Comma-separated front-end origins allowed by CORS | `http://localhost:3000` |
| `SENSOR_API_KEY` | no | If set, required in `x-api-key` on sensor POST routes | – |
| `TIMEZONE` | no | IANA time zone used to group readings into days | `Europe/Paris` |
| `PORT` | no | HTTP port | `5000` |

## Getting started

Requirements: Node.js 22 or newer (current LTS; tested with Node 24) and MongoDB (local install, Docker or a free MongoDB Atlas cluster). Tested with MongoDB 8.

```bash
git clone https://github.com/YounesBessa/weatherwise-api.git
cd weatherwise-api
npm install
cp .env.example .env   # fill in DB_URL and SECRET_KEY
npm run dev            # node --watch (restarts on file changes), http://localhost:5000
# or
npm start
```

`GET /` returns `ok` as a health check. Then start the [client](https://github.com/YounesBessa/weatherwise-client) with `NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1`.

## Limitations and known issues

- The auth cookie is set with `Secure` + `SameSite=None` (for the cross-site Vercel deployment), so browsers only keep it over HTTPS or on `localhost`. The client uses the Bearer token anyway.
- The climate endpoints are public, and the data is not tied to a user or a home: one shared set of readings.
- No rate limiting on login, and no automated tests.

## Author

**Younes Bessa**: bachelor's degree final project, 2023.
