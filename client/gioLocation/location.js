import axios from 'axios';

// Approximate location (city / country) of the visitor, resolved from their IP address
// with the free ipapi.co service (no API key required). Returns null if unavailable.
export const getGeoLocation = async() => {
    try{
        const { data } = await axios.get('https://ipapi.co/json/')
        if(!data || data.error){
            return null
        }
        return { city: data.city, country: data.country_name }
    }catch(error){
        return null
    }
}
