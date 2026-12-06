const bcrypt = require('bcrypt');

const { createError } = require('../error.js');
const userModel = require('../models/userModel.js');
const homeModel = require('../models/homeModel.js');
const { setAuthCookie, clearAuthCookie } = require('../lib/authCookie.js');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = (user) => ({
    id: String(user._id),
    userName: user.userName,
    email: user.email,
    createdAt: user.createdAt,
});

module.exports.publicUser = publicUser;

module.exports.userRegister = async (req, res, next) => {
    const { userName, email, password, confirmPassword, acceptTerms } = req.body;

    if (!userName || typeof userName !== 'string' || userName.trim().length < 2) {
        return next(createError(400, 'Please provide your name (at least 2 characters)'));
    }
    if (!email || typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
        return next(createError(400, 'Please provide a valid email address'));
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
        return next(createError(400, 'Your password must be at least 8 characters long'));
    }
    if (password !== confirmPassword) {
        return next(createError(400, 'The passwords do not match'));
    }
    if (acceptTerms !== true) {
        return next(createError(400, 'Please accept the terms and conditions'));
    }

    try {
        const existing = await userModel.findOne({ email: email.trim().toLowerCase() });
        if (existing) {
            return next(createError(409, 'An account already exists with this email'));
        }
        const user = await userModel.create({
            userName: userName.trim(),
            email,
            password: await bcrypt.hash(password, 10),
            termsAcceptedAt: new Date(),
        });
        await homeModel.create({ owner: user._id });
        setAuthCookie(req, res, user);
        res.status(201).json({ success: true, successMessage: 'Welcome to WeatherWise!', user: publicUser(user) });
    } catch (error) {
        next(error);
    }
};

module.exports.userLogin = async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
        return next(createError(400, 'Please provide your email and password'));
    }
    try {
        const user = await userModel.findOne({ email: email.trim().toLowerCase() }).select('+password');
        // Same message whether the email or the password is wrong.
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return next(createError(401, 'Incorrect email or password'));
        }
        setAuthCookie(req, res, user);
        res.status(200).json({ success: true, successMessage: 'Signed in', user: publicUser(user) });
    } catch (error) {
        next(error);
    }
};

module.exports.userLogout = (req, res) => {
    clearAuthCookie(req, res);
    res.status(200).json({ success: true, successMessage: 'Signed out' });
};
