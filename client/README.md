# WeatherWise – client

Next.js dashboard (installable PWA) of WeatherWise: live readings, 24-hour chart, 7/30-day history, account, home and device settings. It is exported as static files and only talks to the [API](../api) from the browser.

## Pages

| Route | What it shows |
| --- | --- |
| `/` | Greeting, home name and city (from the home settings), latest temperature / humidity / light (approximate lux) with comfort hints, "live" or "last reading" status, 24-hour chart. Refreshes every minute. Empty state with a link to add a device. |
| `/history` | Daily averages over 7 or 30 days: chart (temperature shaded between the day's min and max) and table. |
| `/settings` | Profile, password, home (name, city, country, time zone), devices (add → key shown once, new key, remove), sign out. |
| `/login`, `/register`, `/terms` | Sign in (with the demo account hint when `NEXT_PUBLIC_DEMO=1`), sign up with the required terms checkbox, terms page. |

## Auth

The API keeps the session in a signed **httpOnly cookie**; the client never sees the token. Every request uses `withCredentials`, and `GET /me` tells the layout whether someone is signed in (redirect to `/login` otherwise). For the cookie to work, the client and the API must be on the **same site** (e.g. `localhost:3000` + `localhost:5000`, or `app.example.com` + `api.example.com`). If they are on different sites, set `COOKIE_SAMESITE=none` on the API (HTTPS required); some browsers block such third-party cookies, so same-site hosting is preferred.

## Scripts

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL
npm run dev     # http://localhost:3000 (Turbopack, no service worker)
npm run build   # static export to out/ (webpack + Serwist service worker)
npm test        # vitest + Testing Library
npm run lint
```

`out/` can be served by any static host. Cloudflare Pages: build command `npm run build`, output directory `out`, root directory `client`, variables `NEXT_PUBLIC_API_URL` (and `NEXT_PUBLIC_DEMO=1` for the public demo). The Docker image (`Dockerfile`) builds the same export and serves it with nginx.

| Variable | Description | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | API base URL including `/api/v1` (build time) | `http://localhost:5000/api/v1` |
| `NEXT_PUBLIC_DEMO` | `1` shows the demo account on the sign-in page | – |

## Structure

```
action/            API calls (axios instance with credentials, auth, user/home/devices, weather)
components/        Layouts, header + tab bar, dashboard, SVG line chart, auth card
components/lib/    Session context, formatting helpers, current-time hook, navigation links
nextToast/         Toast helpers (react-toastify)
pages/             Routes (see above) and the offline fallback page
styles/            Tailwind CSS 4 theme and shared component classes
worker/            Service worker source (Serwist)
test/              Vitest tests
```
