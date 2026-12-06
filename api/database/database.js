const mongoose = require('mongoose');

const databaseConnecte = () =>{
    if(!process.env.DB_URL){
        console.error('DB_URL is not set, see .env.example');
        process.exit(1);
    }
    mongoose.connect(process.env.DB_URL, {
        dbName: process.env.DB_NAME || 'weatherwisedb'
    }).then( ()=>{
        console.log('MongoDB Database connected...')
    }).catch( (error)=>{
        console.log(error)
    })
}

module.exports = databaseConnecte;
