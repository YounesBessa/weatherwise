import { api, call } from './config';

export const userRegister = (user) => call(api.post('/register', user));

export const userLogin = (credentials) => call(api.post('/login', credentials));

export const userLogout = () => call(api.post('/logout'));

// The signed-in user and their home, or { status: 401 } when signed out.
export const getSession = () => call(api.get('/me'));
