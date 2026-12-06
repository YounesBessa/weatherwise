# WeatherWise – API

Express 5 + MongoDB (Mongoose 9) REST API of WeatherWise: user accounts, homes and their devices, sensor ingestion with per-device keys, live readings and daily history.

## Data model

| Collection | Content |
| --- | --- |
| `users` | name, email (unique), bcrypt password hash, terms acceptance date |
| `homes` | owner (user), name, city, country, time zone. Created at sign-up. |
| `devices` | home, name, SHA-256 hash of its API key, key prefix, last reading time |
| `readings` | home, device, `lighting` (approx. lux), `lightRaw`, `temperature`, `humidity`, `measuredAt`. Kept `READINGS_RETENTION_DAYS` (TTL index). |
| `histories` | one per home and day (home's time zone): sums, sample count, min/max, updated atomically |

## API reference

All routes are prefixed with `/api/v1`. Errors: `{ "success": false, "status": <code>, "errorMessage": "..." }`. Bodies must be JSON.

**Auth** (the session is a signed httpOnly `authToken` cookie, never returned in the body)

| Method | Route | Notes |
| --- | --- | --- |
| POST | `/register` | `userName`, `email`, `password` (≥ 8), `confirmPassword`, `acceptTerms: true`. Creates the user's home. Rate limited. |
| POST | `/login` | `email`, `password`. Failed attempts are rate limited. |
| POST | `/logout` | Clears the cookie. |

**Account, home and devices** (cookie required, always the signed-in user's own data)

| Method | Route | Notes |
| --- | --- | --- |
| GET / PUT | `/me` | `{ user, home, demo }` / change `userName`, `email` |
| PUT | `/me/password` | `password`, `newPassword` |
| GET / PUT | `/home` | `name`, `city`, `country`, `timezone` (IANA) |
| GET / POST | `/devices` | list / add (`name`) → `{ device, apiKey }`, the key is shown once |
| POST | `/devices/:id/rotate-key` | new key, the old one stops working |
| DELETE | `/devices/:id` | readings already sent stay in the history |

**Climate data** (cookie required, signed-in user's home only)

| Method | Route | Response |
| --- | --- | --- |
| GET | `/current-weather` | `{ data: [latestReading], device }` |
| GET | `/readings?hours=24` | 15-minute averages (1-hour beyond 48 h), max 168 h |
| GET | `/forecast-weather?days=7` | daily summaries, oldest first (max 90): averages, min/max temperature, samples |

**Sensors** (`x-api-key: <device key>`)

| Method | Route | Body |
| --- | --- | --- |
| POST | `/current-weather` | `lighting` (lux), `temperature` (°C), `humidity` (%), optional `lightRaw`, optional `age` (seconds since the reading was taken, for buffered readings, max 7 days) |
| POST | `/weather-input` | a whole day's summary: `lighting`, `temperature`, `humidity`, optional `date` (YYYY-MM-DD) |

Values outside realistic ranges, `NaN` (failed DHT11 read) or missing fields are rejected with `400`.

```bash
curl -X POST http://localhost:5000/api/v1/current-weather \
  -H "Content-Type: application/json" -H "x-api-key: ww_..." \
  -d '{"lighting":320,"temperature":22.5,"humidity":48}'
```

## Security

- Passwords hashed with bcrypt; same error for unknown email and wrong password.
- JWT only in a signed httpOnly cookie. `COOKIE_SAMESITE=lax` (default) when the client and the API are on the same site; `none` (forces `Secure`, HTTPS only) when they are not.
- CSRF: only JSON bodies are parsed (no form or text/plain), and cookie-authenticated writes from an `Origin` outside `CLIENT_URL` are rejected.
- Rate limiting (express-rate-limit): failed logins per IP (`LOGIN_RATE_LIMIT` / 15 min), sign-ups per IP (`REGISTER_RATE_LIMIT` / hour), readings per device key (`INGEST_RATE_LIMIT` / min). Set `TRUST_PROXY` behind a reverse proxy.
- Device keys are random (32 bytes), stored hashed, can be rotated.
- Demo mode (`APP_DEMO=1`): the demo account's email, password and device can't be changed, so the public demo keeps working.

## Scripts

```bash
npm install
cp .env.example .env      # DB_URL, SECRET_KEY
npm run dev               # node --watch, http://localhost:5000
npm test                  # vitest + supertest on an in-memory MongoDB (mongodb-memory-server)
npm run seed              # WIPES the database, creates the demo account + 30 days of readings (APP_DEMO=1 or --force)
npm run demo:reset        # same, for the nightly cron
npm run simulate          # simulated sensor: one realistic reading per minute (daily cycle)
```

The simulator posts as the demo device by default (`DEVICE_API_KEY` to use another device, `SIMULATOR_API_URL`, `SIMULATOR_INTERVAL`). `GET /healthz` reports the database connection.

## Configuration

See [`.env.example`](.env.example).

| Variable | Description | Default |
| --- | --- | --- |
| `DB_URL`, `DB_NAME` | MongoDB connection string and database | –, `weatherwisedb` |
| `SECRET_KEY` | Signs the JWTs (and cookies unless `COOKIE_SECRET`) | – |
| `TOKEN_EXP`, `COOKIE_EXP` | Session lifetime (JWT format / days) | `1d`, `1` |
| `CLIENT_URL` | Comma-separated client origins (CORS + CSRF check) | `http://localhost:3000` |
| `COOKIE_SAMESITE`, `COOKIE_SECURE` | Cookie mode, see Security | `lax`, – |
| `TRUST_PROXY` | Number of trusted reverse proxies | – |
| `LOGIN_RATE_LIMIT`, `REGISTER_RATE_LIMIT`, `INGEST_RATE_LIMIT` | Rate limits | `10`, `5`, `120` |
| `TIMEZONE` | Default time zone of new homes | `Europe/Paris` |
| `READINGS_RETENTION_DAYS` | How long raw readings are kept | `35` |
| `APP_DEMO`, `DEMO_EMAIL`, `DEMO_PASSWORD`, `DEMO_DEVICE_KEY` | Demo mode and seeded account | –, `demo@example.com`, `demo-password`, fixed demo key |
| `PORT` | HTTP port | `5000` |

Upgrading from the first version (one shared set of readings, no homes): the old `currentweathers` collection is no longer used and old `histories` documents have no home, so drop them (`npm run seed -- --force` wipes and reseeds).
