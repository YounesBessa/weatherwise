const bcrypt = require('bcrypt');

const userModel = require('../models/userModel.js');
const { createError } = require('../error.js');
const { publicUser } = require('./authUserController.js');
const { isDemoAccount } = require('../lib/demo.js');

const homeJson = (home) => ({
    id: String(home._id),
    name: home.name,
    city: home.city,
    country: home.country,
    timezone: home.timezone,
});

module.exports.homeJson = homeJson;

// GET /me: the signed-in user and their home.
module.exports.me = async (req, res, next) => {
    try {
        const user = await userModel.findById(req.user.id);
        if (!user) return next(createError(401, 'This account no longer exists'));
        res.json({ user: publicUser(user), home: homeJson(req.home), demo: isDemoAccount(user) });
    } catch (error) {
        next(error);
    }
};

// PUT /me: change the user name and/or email. The password has its own route.
module.exports.updateMe = async (req, res, next) => {
    try {
        const user = await userModel.findById(req.user.id);
        if (!user) return next(createError(404, 'User not found'));

        const { userName, email } = req.body;
        if (userName === undefined && email === undefined) {
            return next(createError(400, 'Nothing to update'));
        }
        if (email !== undefined && String(email).trim().toLowerCase() !== user.email && isDemoAccount(user)) {
            return next(createError(403, 'Changing the email of the demo account is disabled'));
        }
        if (userName !== undefined) user.userName = String(userName).trim();
        if (email !== undefined) user.email = String(email).trim();
        await user.save();
        res.json({ success: true, successMessage: 'Profile updated', user: publicUser(user) });
    } catch (error) {
        if (error.code === 11000) {
            return next(createError(409, 'This email is already used by another account'));
        }
        if (error.name === 'ValidationError') {
            return next(createError(400, 'Please check your name and email'));
        }
        next(error);
    }
};

// PUT /me/password
module.exports.updatePassword = async (req, res, next) => {
    try {
        const { password, newPassword } = req.body;
        if (!password || !newPassword || typeof newPassword !== 'string') {
            return next(createError(400, 'Please provide your current and new password'));
        }
        if (newPassword.length < 8) {
            return next(createError(400, 'Your new password must be at least 8 characters long'));
        }
        const user = await userModel.findById(req.user.id).select('+password');
        if (!user) return next(createError(404, 'User not found'));
        if (isDemoAccount(user)) {
            return next(createError(403, 'Changing the password of the demo account is disabled'));
        }
        if (!(await bcrypt.compare(String(password), user.password))) {
            return next(createError(400, 'Your current password is incorrect'));
        }
        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.json({ success: true, successMessage: 'Password updated' });
    } catch (error) {
        next(error);
    }
};
