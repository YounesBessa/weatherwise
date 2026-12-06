const express = require('express');

const { userRegister, userLogin, userLogout } = require('../controller/authUserController');
const { loginLimiter, registerLimiter } = require('../middleware/security');

module.exports = () => {
    const router = express.Router();
    router.post('/register', registerLimiter(), userRegister);
    router.post('/login', loginLimiter(), userLogin);
    router.post('/logout', userLogout);
    return router;
};
