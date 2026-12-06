
const bcrypt = require('bcrypt');

const userModel = require('../models/userModel.js');
const { createError } = require("../error.js");

// Only the profile fields below can be changed here; the password has its own route.
module.exports.updateUser = async (req, res, next)=>{
    try{
        const id = req.params.id;
        const update = {};
        if(req.body.userName) update.userName = req.body.userName;
        if(req.body.email) update.email = req.body.email;
        if(Object.keys(update).length === 0){
            return next(createError(400, 'Nothing to update'))
        }
        const userData = await userModel.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true });
        if(userData){
            res.status(200).json({success: true, successMessage : 'User Update Successfull', user: userData})
        }else{
            next(createError(404, 'User Not Found'))
        }
    }catch(error){
        if(error.code === 11000){
            return next(createError(409, 'This email is already used by another account'))
        }
        console.log(error)
        next(createError(500, ' Internal Server Error'))
    }
}

module.exports.passUpdate = async(req, res, next)=>{
    try{

        const id = req.params.id;
        const {password, newPassword} = req.body;

        if(!password || !newPassword){
            return next(createError(400, 'Please provide your old and new password'))
        }
        if(newPassword.length < 6){
            return next(createError(400, 'please provide minimum 6 characters'))
        }

        const user = await userModel.findById(id).select('+password')

        if(!user){
            return next(createError(404, 'User Not Found'))
        }
        const matchPass = await bcrypt.compare(password, user.password)

        if(!matchPass){
            return next(createError(400, 'Old Password is Not Matched'))
        }
        const bcryptPass = await bcrypt.hash(newPassword,10)

        await userModel.findByIdAndUpdate(id, {password: bcryptPass} );
        res.status(200).json({success : true, successMessage : 'Password Update Successfull'})
    }catch(error){
        console.log(error)
        next(createError(500, ' Internal Server Error'))
    }

}

module.exports.findUser = async(req, res, next)=>{
    try{
        const id = req.params.id
        const user = await userModel.findById(id)
        if(!user){
            return next(createError(404, 'User Not Found'))
        }
        res.status(200).json({user})

    }catch(error){
        next(createError(500, 'Internal Server Error'))
    }
}
