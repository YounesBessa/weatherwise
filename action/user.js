import axios from 'axios';
import { URL, authConfig } from './config';

export const userUpdate = async (user, id)=>{
    try{
        const{ data } = await axios.put(`${URL}/user-update/`+id , user, authConfig())
        return data
    }catch(error){
        return(error)
    }
}

export const passUpdate = async (pass, id)=>{
    try{
        const{ data } = await axios.put(`${URL}/pass-update/`+id , pass, authConfig())
        return data
    }catch(error){
        return(error)
    }
}

export const findUser = async(id)=>{
    try{
        const{data} = await axios.get(`${URL}/`+id, authConfig())
        return data
    }catch(error){
        return(error)
    }
}
