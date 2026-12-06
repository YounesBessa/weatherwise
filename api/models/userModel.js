const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    userName: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 40,
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        maxlength: 100,
        unique: true,
    },
    password: {
        type: String,
        required: true,
        select: false,
    },
    // When the user accepted the terms on the sign-up form.
    termsAcceptedAt: {
        type: Date,
    },
}, { timestamps: true });

module.exports = mongoose.model('users', userSchema);
