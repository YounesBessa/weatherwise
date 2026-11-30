// Reads the JWT stored in localStorage and returns its payload if it has not expired.
// The signature is NOT verified here: the signing secret must stay on the API, which
// verifies the token on every protected request. This is only used for client-side routing.
const decodePayload = (token) => {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
        atob(padded)
            .split('')
            .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
    );
    return JSON.parse(json);
};

export const decodedToken = ()=>{

    try{
        const authToken = localStorage.getItem('authToken')
        if(!authToken){
            return null;
        }

        const decoded = decodePayload(authToken)

        if(decoded && decoded.id){
            if(decoded.exp && decoded.exp * 1000 < Date.now()){
                localStorage.removeItem('authToken');
                return null;
            }
            return decoded;
        }
        return null;
    }catch(error){
        return null
    }

}
