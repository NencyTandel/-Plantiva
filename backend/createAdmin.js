
const connectDB = require("./db");
const bcrypt = require("bcryptjs");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, answer => resolve(answer.trim()));
    });
}

async function createAdmin() {
    let db;

    try {
        db = await connectDB();

        console.log("\n===== PLANTIVA ADMIN ACCOUNT =====\n");

        const name = await ask("Enter Admin Name: ");
        const email = (await ask("Enter Admin Email: ")).toLowerCase();
        const phone = await ask("Enter Phone Number: ");
        const address = await ask("Enter Address: ");
        const password = await ask("Enter Admin Password: ");

        if (!name || !email || !password) {
            console.log("Name, email and password are required.");
            return;
        }

        if (password.length < 8) {
            console.log("Password must contain at least 8 characters.");
            return;
        }

        const loginCollection = db.collection("login");

        const existingAdmin = await loginCollection.findOne({
            email: email,
            role: "admin"
        });

        if (existingAdmin) {
            console.log("Admin account already exists!");
            return;
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const loginResult = await loginCollection.insertOne({
            email: email,
            password: passwordHash,
            register_id: null,
            role: "admin",
            status: "Approved",
            phone: phone,
            created_at: new Date()
        });

        try {
            const adminResult = await db.collection("admin").insertOne({
                login_id: loginResult.insertedId,
                name: name,
                email: email,
                phone: phone,
                address: address
            });

            await loginCollection.updateOne(
                { _id: loginResult.insertedId },
                {
                    $set: {
                        register_id: adminResult.insertedId
                    }
                }
            );

            console.log("\nAdmin account created successfully!");
            console.log("You can now log in as admin.");

        } catch (error) {
            await loginCollection.deleteOne({
                _id: loginResult.insertedId
            });

            throw error;
        }

    } catch (error) {
        console.log("Error:", error.message);

    } finally {
        rl.close();

        if (db) {
            await db.client?.close();
        }
    }
}

createAdmin();
