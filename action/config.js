// Base URL of the Weatherwise REST API (see https://github.com/YounesBessa/weatherwise-api).
// Configure it with NEXT_PUBLIC_API_URL in .env.local; defaults to a local API instance.
export const URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

// Request config that sends the JWT stored at login/registration to the API.
export const authConfig = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
    return {
        withCredentials: true,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    };
};
