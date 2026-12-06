
import axios from 'axios';
import { URL } from './config';

const config = {
    withCredentials: true,
    headers:{
        'Content-Type': 'application/json',
    }
}

export const userRegister = async (user) => {

    try{
        const{ data } = await axios.post(`${URL}/register`, user, config)

        localStorage.setItem('authToken', data.token);

        return data

    }catch(error){

        return error

    }

}

export const userLogin = async (user)=>{
    try{
        const{ data } = await axios.post(`${URL}/login`, user, config)

        localStorage.setItem('authToken', data.token);

        return data

    }catch(error){

        return error
    }
}
