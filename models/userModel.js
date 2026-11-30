const mongoose = require('mongoose');

const userModel = mongoose.Schema({
    userName: {
        type: String,
        required: true,
        min: 3,
        max: 20,
      },
      email: {
        type: String,
        required: true,
        max: 50,
        unique: true,
      },
      password: {
        type: String,
        required: true,
        min: 8,
        select: false,
      }
},{timestamps :true });

module.exports = mongoose.model('users', userModel);