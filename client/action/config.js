import axios from 'axios';

// Base URL of the WeatherWise API, set at build time (static export) with NEXT_PUBLIC_API_URL.
export const URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

// The session is an httpOnly cookie set by the API: the browser sends it on every request
// (withCredentials) and scripts on the page never see the token.
export const api = axios.create({
    baseURL: URL,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
});

// Turns an axios error into a readable message.
export const errorMessage = (error) =>
    error?.response?.data?.errorMessage
    || (error?.request && !error?.response ? 'Cannot reach the WeatherWise API, please try again later' : null)
    || error?.message
    || 'Something went wrong';

// Runs a request and returns { data } or { error, status } instead of throwing.
export const call = async (request) => {
    try {
        const { data } = await request;
        return { data };
    } catch (error) {
        return { error: errorMessage(error), status: error?.response?.status };
    }
};
