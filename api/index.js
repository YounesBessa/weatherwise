const dotenv = require('dotenv');
// quiet: dotenv 17+ prints a startup line by default
dotenv.config({ quiet: true });

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser')

const databaseConnecte = require('./database/database');
const routes = require('./routes/index.js')

if(!process.env.SECRET_KEY){
    console.error('SECRET_KEY is not set, see .env.example');
    process.exit(1);
}

const app = express()

// Comma-separated list of front-end origins allowed to call the API (with cookies)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim());

app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Origin', 'X-Requested-With', 'Accept', 'x-client-key', 'x-client-token', 'x-client-secret', 'x-api-key', 'Authorization'],
    credentials: true
}))

app.use(express.json({
    type:['application/json','text/plain','application/x-www-form-urlencoded']
}));
// Express 5 leaves req.body undefined when no body was parsed. The handlers expect an
// object (as in Express 4), so missing fields still get the usual 400 messages.
app.use((req, res, next) => {
    if (req.body === undefined) req.body = {};
    next();
});
app.use(cookieParser(process.env.COOKIE_SECRET || process.env.SECRET_KEY));

app.use(routes);


app.get('/', (req,res)=>{
    res.send('ok');
})

app.use((err, req, res, next)=>{
    const status = err.status || 500;
    const errorMessage = err.errorMessage || "Somthing went wrong! ";
    return res.status(status).json({
        success: false,
        status,
        errorMessage
    })
})

databaseConnecte();
const PORT = process.env.PORT || 5000 ;

app.listen(PORT, (error)=>{
    // Express 5 passes listen errors (e.g. port already in use) to this callback
    if (error) throw error;
    console.log(`Server is Running on PORT ${PORT}`)
})
