import axios from 'axios';
import { URL } from './config';

export const forecastWeather = async()=>{
    try{
        const{data} = await axios.get(`${URL}/forecast-weather`)
        return data
    }catch(error){
        return(error)
    }
}

export const currentWeather = async()=>{
    try{
        const {data} = await axios.get(`${URL}/current-weather`)
        return data

    }catch(error){
        return error
    }
}
