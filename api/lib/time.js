// Day helpers: readings are grouped into days in the home's time zone.

const DEFAULT_TIMEZONE = () => process.env.TIMEZONE || 'Europe/Paris';

const isValidTimezone = (timezone) => {
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: timezone });
        return true;
    } catch {
        return false;
    }
};

// Calendar day (YYYY-MM-DD) and weekday name of `date` in `timezone`.
const dayOf = (date, timezone = DEFAULT_TIMEZONE()) => ({
    date: new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(date),
    dayname: new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'long' }).format(date),
});

// Weekday name of a YYYY-MM-DD string.
const daynameOf = (isoDate) =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' }).format(new Date(`${isoDate}T12:00:00Z`));

module.exports = { DEFAULT_TIMEZONE, isValidTimezone, dayOf, daynameOf };
