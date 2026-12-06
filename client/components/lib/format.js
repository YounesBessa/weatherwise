// Display helpers for readings.

// Qualitative description of an (approximate) illuminance in lux.
export const lightLabel = (lux) => {
    if (lux === null || lux === undefined || Number.isNaN(Number(lux))) return '';
    if (lux < 10) return 'Dark';
    if (lux < 100) return 'Dim';
    if (lux < 300) return 'Soft light';
    if (lux < 1000) return 'Bright';
    return 'Very bright';
};

export const comfortLabel = (temperature, humidity) => {
    if (temperature === undefined || temperature === null) return '';
    if (temperature < 18) return 'Chilly';
    if (temperature > 26) return 'Warm';
    if (humidity !== undefined && humidity !== null) {
        if (humidity < 30) return 'Dry air';
        if (humidity > 65) return 'Humid';
    }
    return 'Comfortable';
};

export const formatNumber = (value, digits = 0) =>
    value === null || value === undefined || Number.isNaN(Number(value)) ? '--' : Number(value).toFixed(digits);

// "just now", "5 min ago", "3 h ago", "2 days ago"
export const timeAgo = (date, now = new Date()) => {
    if (!date) return '';
    const seconds = Math.max(0, Math.round((now - new Date(date)) / 1000));
    if (seconds < 60) return 'just now';
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 48) return `${hours} h ago`;
    return `${Math.round(hours / 24)} days ago`;
};

// A reading older than this is shown as stale (the sensor sends one per minute).
export const STALE_AFTER_MINUTES = 10;

export const isStale = (date, now = new Date()) =>
    !date || now - new Date(date) > STALE_AFTER_MINUTES * 60 * 1000;

export const placeLabel = (home) => [home?.city, home?.country].filter(Boolean).join(', ');
