// Realistic indoor climate for the demo: used by the seed (30 days of history) and by the
// simulated sensor (one reading per minute). Values follow a daily cycle:
//   - temperature: ~19.5 °C at dawn, ~22.5 °C late afternoon, plus a per-day offset;
//   - humidity: moves opposite to temperature, around 45-55 %;
//   - light (lux): daylight through a window (cloudy days are darker), lamps in the
//     evening, near 0 at night.

const DEMO = {
    email: process.env.DEMO_EMAIL || 'demo@example.com',
    password: process.env.DEMO_PASSWORD || 'demo-password',
    userName: 'Camille',
    // DEMO_TIMEZONE: time zone of the demo home (e.g. to take daytime screenshots at night).
    home: { name: 'Demo apartment', city: 'Paris', country: 'France', timezone: process.env.DEMO_TIMEZONE || 'Europe/Paris' },
    deviceName: 'Living room sensor',
    // Fixed key so the simulator (compose service) can post without extra setup. Demo only:
    // real devices get a random key from the dashboard.
    deviceKey: process.env.DEMO_DEVICE_KEY || 'ww_demo-living-room-sensor-key-0000000000000',
};

// Deterministic pseudo-random number in [0, 1) for a given integer seed.
const random = (seed) => {
    const x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
};

// Local hour (0-24, fractional) and day number of `date` in `timezone`.
const localTime = (date, timezone) => {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-US', {
            timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit',
        }).formatToParts(date).map((p) => [p.type, p.value]),
    );
    const hour = Number(parts.hour) + Number(parts.minute) / 60;
    const day = Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000);
    return { hour, day };
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// One reading for `date`. `jitter` adds sensor noise (set to 0 for smooth values).
const climateAt = (date, timezone = DEMO.home.timezone, jitter = 1) => {
    const { hour, day } = localTime(date, timezone);
    const noise = (scale) => (Math.random() - 0.5) * 2 * scale * jitter;

    // Per-day weather: warmer/colder, more or less humid, sunny or cloudy.
    const warmth = (random(day) - 0.5) * 2.4;
    const damp = (random(day + 1000) - 0.5) * 10;
    const sunshine = 0.35 + random(day + 2000) * 0.65;

    const cycle = Math.sin((2 * Math.PI * (hour - 10)) / 24); // -1 at 4 am, +1 at 4 pm
    const temperature = 21 + warmth + 1.5 * cycle + noise(0.15);
    const humidity = clamp(50 + damp - 5 * cycle + noise(0.6), 25, 80);

    let light = 0;
    if (hour > 7.5 && hour < 19.5) {
        const sun = Math.sin((Math.PI * (hour - 7.5)) / 12) ** 1.4;
        // Passing clouds: a slow wobble on top of the day's sunshine.
        const clouds = 0.8 + 0.2 * Math.sin(hour * 3.1 + day);
        light = 750 * sun * sunshine * clouds;
    }
    if (hour >= 18.5 && hour < 23.2) light = Math.max(light, 170); // lamps on in the evening
    light = Math.max(0, light + noise(light > 10 ? 12 : 1.5));

    return {
        lighting: Math.round(light),
        temperature: Number(temperature.toFixed(1)),
        humidity: Number(humidity.toFixed(1)),
    };
};

module.exports = { DEMO, climateAt, localTime };
