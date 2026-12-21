
const http = require("http");
const connectDB = require("./db");
const handleRequest = require("./routes");

const PORT = 5000;

async function startServer() {
    try {
        const db = await connectDB();

        const server = http.createServer((req, res) => {
            handleRequest(req, res, db);
        });

        server.listen(PORT, () => {
            console.log(
                `PLANTIVA server running at http://localhost:${PORT}`
            );
        });
    } catch (error) {
        console.log("Unable to start PLANTIVA:", error.message);
    }
}

startServer();
