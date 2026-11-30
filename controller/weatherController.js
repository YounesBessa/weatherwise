
const { createError } = require("../error.js")
const forecastWeatherModel = require('../models/forecastWeatherModel.js')
const currentWeatherModel = require('../models/currentWeatherModel.js')

// Stores a daily summary (day name + light, temperature, humidity) in the history.
module.exports.weatherInput = async (req, res, next)=>{

    const {dayname ,lighting , temperature, humidity} = req.body;

    try{
        const weatherSave = await forecastWeatherModel.create({
         dayname, lighting, temperature, humidity
        })
        res.status(201).json({weatherSave})

    }catch(error){
        console.log(error)
        next(createError(500, 'Internal Server Error'))
    }
}

// Returns the last 7 daily summaries, oldest first ("Last week's history" screen).
module.exports.forecastWeather = async(req, res, next)=>{

    try{
        const data = await forecastWeatherModel.find().sort({_id: -1}).limit(7)
        res.json({data: data.reverse()})
    }catch(error){
        console.log(error)
        next(createError(500, 'Internal Server Error'))
    }
}

// Stores a live reading sent by the sensor device.
module.exports.currentWeatherInput = async (req, res, next)=>{

    const {lighting , temperature, humidity} = req.body;

    try{
        const weatherSave = await currentWeatherModel.create({
            lighting, temperature, humidity
        })
        res.status(201).json({weatherSave})

    }catch(error){
        console.log(error)
        next(createError(500, 'Internal Server Error'))
    }
}

// Returns the most recent live reading (as a one-element array).
module.exports.currentWeather = async(req, res, next)=>{
    try{

        const data = await currentWeatherModel.find().sort({_id: -1}).limit(1);
        res.json({data: data})

    }catch(error){
        console.log(error)
        next(createError(500, 'Internal Server Error'))
    }
}
