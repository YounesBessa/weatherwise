const express = require('express');

const authUser = require('./authUser');
const weather = require('./weather');
const user = require('./user');

// Builds the /api/v1 router. Rate limiters are created per app (fresh counters in tests).
module.exports = () => {
    const router = express.Router();
    router.use('/api/v1', authUser());
    router.use('/api/v1', weather());
    router.use('/api/v1', user);
    return router;
};
