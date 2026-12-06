const { createError } = require('../error.js');
const { isValidTimezone } = require('../lib/time.js');
const { homeJson } = require('./userController.js');

module.exports.getHome = (req, res) => {
    res.json({ home: homeJson(req.home) });
};

// PUT /home: name, city, country (shown on the dashboard) and time zone (used to group
// readings into days).
module.exports.updateHome = async (req, res, next) => {
    const { name, city, country, timezone } = req.body;
    try {
        if (timezone !== undefined) {
            if (typeof timezone !== 'string' || !isValidTimezone(timezone)) {
                return next(createError(400, 'Unknown time zone (use an IANA name such as Europe/Paris)'));
            }
            req.home.timezone = timezone;
        }
        for (const [field, value] of Object.entries({ name, city, country })) {
            if (value !== undefined) req.home[field] = String(value).trim();
        }
        if (!req.home.name) req.home.name = 'My home';
        await req.home.save();
        res.json({ success: true, successMessage: 'Home updated', home: homeJson(req.home) });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return next(createError(400, 'One of the fields is too long'));
        }
        next(error);
    }
};
