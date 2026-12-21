
const { MongoClient } = require("mongodb");

const URL = "mongodb://127.0.0.1:27017";
const client = new MongoClient(URL);

async function connectDB() {
    try {
        await client.connect();

        console.log("MongoDB Connected Successfully!");

        const database = client.db("plantiva");

        return database;
    } catch (error) {
        console.log("MongoDB Connection Failed!");
        throw error;
    }
}

module.exports = connectDB;
