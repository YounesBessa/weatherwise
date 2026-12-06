const crypto = require('crypto');

// Device API keys look like "ww_<43 url-safe chars>". Only their SHA-256 hash is stored.
const generateDeviceKey = () => `ww_${crypto.randomBytes(32).toString('base64url')}`;

const hashDeviceKey = (key) => crypto.createHash('sha256').update(String(key)).digest('hex');

const keyPrefix = (key) => key.slice(0, 7);

module.exports = { generateDeviceKey, hashDeviceKey, keyPrefix };
