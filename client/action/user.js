import { api, call } from './config';

export const updateProfile = (fields) => call(api.put('/me', fields));

export const updatePassword = (passwords) => call(api.put('/me/password', passwords));

export const updateHome = (home) => call(api.put('/home', home));

export const listDevices = () => call(api.get('/devices'));

export const addDevice = (name) => call(api.post('/devices', { name }));

export const rotateDeviceKey = (id) => call(api.post(`/devices/${id}/rotate-key`));

export const removeDevice = (id) => call(api.delete(`/devices/${id}`));
