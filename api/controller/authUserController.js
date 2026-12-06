
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const { createError } = require("../error.js");
const userModel = require('../models/userModel.js')

// Signs the JWT and sends it both as a signed httpOnly cookie and in the JSON body
// (the client stores it in localStorage and sends it back as a Bearer token).
const sendToken = (res, user, statusCode, successMessage) => {
    const token = jwt.sign({
        id : user._id,
        userName : user.userName,
        email : user.email,
        registerTime : user.createdAt
    },process.env.SECRET_KEY,{expiresIn : process.env.TOKEN_EXP || '1d'})
    const options =  {
        expires : new Date(Date.now() + (Number(process.env.COOKIE_EXP) || 1)*24*60*60*1000),
        httpOnly: true,
        secure: true,
        signed:true,
        sameSite:"none"
    }
    res.status(statusCode).cookie("authToken", token, options).json({
        success: true,
        successMessage, token
    });
}

module.exports.userRegister = async (req, res, next)=>{

        const {userName, email, password, confirmPassword} = req.body;

        if(!userName){
            return next(createError(400, 'Please Provide your username!'))
        }
        if(!email){
            return next(createError(400, 'Please Provide your Email!'))
        }
        if(!password){
            return next(createError(400, 'Please Provide your Password!'))
        }
        if(!confirmPassword){
            return next(createError(400, 'please provide your Confirm-Password'))
        }
        if(password !== confirmPassword){
            return next(createError(400, 'Password and Confirm Password not Matched'))
        }
        if(password.length < 6 ){
            return next(createError(400, 'please provide minimum 6 characters'))
        }
        try{
            const checkUser = await userModel.findOne({email: email});
            if(checkUser){
                return next(createError(409, 'your email already existed'))
            }
            const userCreate = await userModel.create({
                userName,
                email,
                password: await bcrypt.hash(password,10)
            })
            sendToken(res, userCreate, 201, 'Register Successfully')
        }catch(err){
            console.log(err)
            next(createError(500, ' Internal Server Error'))
        }
}

module.exports.userLogin = async (req, res, next)=>{

    const {email, password} = req.body;

    if(!email){
        return next(createError(400, 'Please Provide your Email!'))
    }
    if(!password){
        return next(createError(400, 'Please Provide your password!'))
    }
    try{
        const checkUser = await userModel.findOne({email: email}).select('+password');

        if(!checkUser){
            return next(createError(400, 'Your Email Not Found'))
        }
        const matchedPassword = await bcrypt.compare(password,checkUser.password);

        if(!matchedPassword){
            return next(createError(400, 'Your password not valid'))
        }
        sendToken(res, checkUser, 200, 'Login Successfully')
    }catch(error){
        console.log(error)
        next(createError(500, ' Internal Server Error'))
    }
}
