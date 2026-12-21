const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { ObjectId } = require("mongodb");
const Busboy = require("busboy");
const fs = require("fs");
const path = require("path");

// TEMPORARY LOGIN SESSIONS
const adminSessions = new Map();
const supplierSessions = new Map();
const customerSessions = new Map();

// CREATE UPLOAD FOLDER
const uploadFolder = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

// SEND JSON RESPONSE
function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "http://localhost:3000",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
    });

    res.end(JSON.stringify(data));
}

// READ JSON REQUEST BODY
function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", chunk => {
            body += chunk;

            if (body.length > 100000) {
                reject(new Error("Request too large"));
                req.destroy();
            }
        });

        req.on("end", () => {
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error("Invalid JSON"));
            }
        });

        req.on("error", reject);
    });
}

// READ IMAGE AND FORM DATA
function readMultipart(req) {
    return new Promise((resolve, reject) => {
        let fields = {};
        let imageName = null;
        let fileError = null;
        let writePromises = [];

        let busboy;

        try {
            busboy = Busboy({
                headers: req.headers,
                limits: {
                    fileSize: 5 * 1024 * 1024,
                    files: 1
                }
            });
        } catch (error) {
            return reject(error);
        }

        busboy.on("field", (name, value) => {
            fields[name] = value;
        });

        busboy.on("file", (fieldName, file, info) => {
            if (fieldName !== "image") {
                file.resume();
                return;
            }

            const allowedTypes = {
                "image/jpeg": ".jpg",
                "image/png": ".png",
                "image/webp": ".webp",
                "image/gif": ".gif"
            };

            const extension = allowedTypes[info.mimeType];

            if (!extension) {
                fileError = "Only JPG, PNG, WEBP and GIF images are allowed.";
                file.resume();
                return;
            }

            imageName = crypto.randomUUID() + extension;

            const imagePath = path.join(uploadFolder, imageName);
            const output = fs.createWriteStream(imagePath);

            const writePromise = new Promise((resolveWrite, rejectWrite) => {
                output.on("finish", resolveWrite);
                output.on("error", rejectWrite);
                file.on("error", rejectWrite);
            });

            writePromises.push(writePromise);

            file.on("limit", () => {
                fileError = "Image size must not exceed 5 MB.";
            });

            file.pipe(output);
        });

        busboy.on("filesLimit", () => {
            fileError = "Only one image can be uploaded.";
        });

        busboy.on("error", reject);

        busboy.on("close", async () => {
            try {
                await Promise.all(writePromises);

                if (fileError) {
                    if (imageName) {
                        const imagePath = path.join(uploadFolder, imageName);

                        if (fs.existsSync(imagePath)) {
                            fs.unlinkSync(imagePath);
                        }
                    }

                    return reject(new Error(fileError));
                }

                resolve({
                    fields,
                    image: imageName
                });

            } catch (error) {
                reject(error);
            }
        });

        req.pipe(busboy);
    });
}

// CHECK ADMIN LOGIN TOKEN
async function getAdmin(req, db) {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
        return null;
    }

    const token = authorization.substring(7);
    const session = adminSessions.get(token);

    if (!session || session.expiresAt < Date.now()) {
        adminSessions.delete(token);
        return null;
    }

    const admin = await db.collection("login").findOne({
        _id: new ObjectId(session.loginId),
        role: "admin"
    });

    return admin;
}

// CHECK SUPPLIER LOGIN TOKEN
async function getSupplier(req, db) {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
        return null;
    }

    const token = authorization.substring(7);
    const session = supplierSessions.get(token);

    if (!session || session.expiresAt < Date.now()) {
        supplierSessions.delete(token);
        return null;
    }

    return await db.collection("login").findOne({
        _id: new ObjectId(session.loginId),
        role: "supplier",
        status: "Approved"
    });
}

// CHECK CUSTOMER LOGIN TOKEN
async function getCustomer(req, db) {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
        return null;
    }

    const token = authorization.substring(7);
    const session = customerSessions.get(token);

    if (!session || session.expiresAt < Date.now()) {
        customerSessions.delete(token);
        return null;
    }

    return await db.collection("login").findOne({
        _id: new ObjectId(session.loginId),
        role: "customer",
        status: "Approved"
    });
}

// CHECK MONGODB ID
function validId(id) {
    return typeof id === "string" && ObjectId.isValid(id);
}

// ESCAPE TEXT FOR REGULAR EXPRESSIONS
function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// CHECK WHETHER AN OFFER IS CURRENTLY ACTIVE
function isOfferCurrentlyActive(offer) {
    if (!offer || offer.status !== "Active") {
        return false;
    }

    const today = new Date();
    const startDate = new Date(offer.start_date);
    const endDate = new Date(offer.end_date);

    if (
        isNaN(startDate.getTime()) ||
        isNaN(endDate.getTime())
    ) {
        return false;
    }

    endDate.setHours(23, 59, 59, 999);

    return startDate <= today && endDate >= today;
}

// VALIDATE SELECTED OFFER
async function getSelectedOffer(db, offerId) {
    if (!offerId || offerId.trim() === "") {
        return null;
    }

    if (!validId(offerId)) {
        throw new Error("Invalid offer selected.");
    }

    const offer = await db.collection("offers").findOne({
        _id: new ObjectId(offerId)
    });

    if (!offer) {
        throw new Error("Selected offer does not exist.");
    }

    if (!isOfferCurrentlyActive(offer)) {
        throw new Error("Selected offer is not currently active.");
    }

    return offer._id;
}

// MAIN REQUEST HANDLER
async function handleRequest(req, res, db) {

    // BROWSER PREFLIGHT
    if (req.method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": "http://localhost:3000",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
        });

        return res.end();
    }

    const requestURL = new URL(req.url, "http://localhost:5000");
    const pathname = requestURL.pathname;

    // SERVE UPLOADED IMAGES
    if (req.method === "GET" && pathname.startsWith("/uploads/")) {
        const imageName = path.basename(pathname);
        const imagePath = path.join(uploadFolder, imageName);

        if (!fs.existsSync(imagePath)) {
            return sendJSON(res, 404, {
                message: "Image not found."
            });
        }

        const extension = path.extname(imageName).toLowerCase();

        const contentTypes = {
            ".jpg": "image/jpeg",
            ".png": "image/png",
            ".webp": "image/webp",
            ".gif": "image/gif"
        };

        res.writeHead(200, {
            "Content-Type": contentTypes[extension] || "application/octet-stream",
            "Access-Control-Allow-Origin": "http://localhost:3000"
        });

        return fs.createReadStream(imagePath).pipe(res);
    }

    // BACKEND TEST
    if (req.method === "GET" && pathname === "/") {
        return sendJSON(res, 200, {
            message: "PLANTIVA Backend is Working!"
        });
    }

    // CUSTOMER AND SUPPLIER REGISTRATION
    if (req.method === "POST" && pathname === "/register") {
        let loginId;

        try {
            const data = await readBody(req);
            const { name, email, password, role } = data;

            if (!name || !email || !password || !role) {
                return sendJSON(res, 400, {
                    message: "All required fields are required."
                });
            }

            if (!["customer", "supplier"].includes(role)) {
                return sendJSON(res, 400, {
                    message: "Invalid registration role."
                });
            }

            if (typeof password !== "string" || password.length < 8) {
                return sendJSON(res, 400, {
                    message: "Password must contain at least 8 characters."
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const loginCollection = db.collection("login");

            const existingUser = await loginCollection.findOne({
                email: normalizedEmail
            });

            if (existingUser) {
                return sendJSON(res, 409, {
                    message: "Email is already registered."
                });
            }

            const passwordHash = await bcrypt.hash(password, 10);

            const accountStatus =
                role === "supplier" ? "Pending" : "Approved";

            const loginResult = await loginCollection.insertOne({
                email: normalizedEmail,
                password: passwordHash,
                register_id: null,
                role,
                status: accountStatus,
                phone: data.phone || "",
                created_at: new Date()
            });

            loginId = loginResult.insertedId;

            const profileCollection =
                role === "customer"
                    ? db.collection("customer")
                    : db.collection("supplier");

            const profileResult = await profileCollection.insertOne({
                login_id: loginId,
                name: name.trim(),
                email: normalizedEmail,
                phone: data.phone || "",
                address: data.address || ""
            });

            await loginCollection.updateOne(
                { _id: loginId },
                {
                    $set: {
                        register_id: profileResult.insertedId
                    }
                }
            );

            return sendJSON(res, 201, {
                message: role === "supplier"
                    ? "Supplier registration submitted. Please wait for admin approval."
                    : "Customer registration successful!",
                status: accountStatus
            });

        } catch (error) {
            console.log("Registration Error:", error.message);

            if (loginId) {
                await db.collection("login").deleteOne({
                    _id: loginId
                });
            }

            return sendJSON(res, 500, {
                message: "Unable to register. Please try again."
            });
        }
    }

    // CUSTOMER, SUPPLIER AND ADMIN LOGIN
    if (req.method === "POST" && pathname === "/login") {
        try {
            const data = await readBody(req);
            const { email, password, role } = data;

            if (!email || !password || !role) {
                return sendJSON(res, 400, {
                    message: "All fields are required."
                });
            }

            if (!["customer", "supplier", "admin"].includes(role)) {
                return sendJSON(res, 400, {
                    message: "Invalid login role."
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const user = await db.collection("login").findOne({
                email: normalizedEmail,
                role
            });

            if (!user) {
                return sendJSON(res, 401, {
                    message: "Invalid email or password."
                });
            }

            if (role === "supplier" && user.status === "Pending") {
                return sendJSON(res, 403, {
                    message: "Your account is waiting for admin approval."
                });
            }

            if (role === "supplier" && user.status === "Rejected") {
                return sendJSON(res, 403, {
                    message: "Your supplier registration has been rejected."
                });
            }

            if (user.status !== "Approved") {
                return sendJSON(res, 403, {
                    message: "Your account is not active."
                });
            }

            const passwordMatch = await bcrypt.compare(
                password,
                user.password
            );

            if (!passwordMatch) {
                return sendJSON(res, 401, {
                    message: "Invalid email or password."
                });
            }

            const collectionName = {
                customer: "customer",
                supplier: "supplier",
                admin: "admin"
            }[role];

            const profile = await db.collection(collectionName).findOne({
                _id: user.register_id,
                login_id: user._id
            });

            if (!profile) {
                return sendJSON(res, 401, {
                    message: "User profile not found."
                });
            }

            const responseData = {
                message: "Login successful!",
                user: {
                    id: profile._id,
                    loginId: user._id,
                    name: profile.name,
                    email: user.email,
                    role: user.role
                }
            };

            // CREATE TOKEN FOR ALL THREE ROLES
            const token = crypto.randomBytes(32).toString("hex");

            const sessionData = {
                loginId: user._id.toString(),
                expiresAt: Date.now() + (8 * 60 * 60 * 1000)
            };

            if (role === "admin") {
                adminSessions.set(token, sessionData);
            } else if (role === "supplier") {
                supplierSessions.set(token, sessionData);
            } else {
                customerSessions.set(token, sessionData);
            }

            responseData.token = token;

            return sendJSON(res, 200, responseData);

        } catch (error) {
            console.log("Login Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to login."
            });
        }
    }

    // ADMIN: VIEW PENDING SUPPLIERS
    if (req.method === "GET" && pathname === "/admin/pending-suppliers") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const pendingLogins = await db.collection("login")
                .find({
                    role: "supplier",
                    status: "Pending"
                })
                .toArray();

            const suppliers = [];

            for (const login of pendingLogins) {
                const profile = await db.collection("supplier").findOne({
                    _id: login.register_id,
                    login_id: login._id
                });

                if (profile) {
                    suppliers.push({
                        id: profile._id,
                        name: profile.name,
                        email: profile.email,
                        phone: profile.phone,
                        address: profile.address,
                        status: login.status
                    });
                }
            }

            return sendJSON(res, 200, { suppliers });

        } catch (error) {
            console.log("Pending Suppliers Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load suppliers."
            });
        }
    }

    // ADMIN: APPROVE OR REJECT SUPPLIER
    if (req.method === "POST" && pathname === "/admin/supplier-status") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const data = await readBody(req);
            const { supplierId, status } = data;

            if (!validId(supplierId)) {
                return sendJSON(res, 400, {
                    message: "Invalid supplier ID."
                });
            }

            if (!["Approved", "Rejected"].includes(status)) {
                return sendJSON(res, 400, {
                    message: "Invalid supplier status."
                });
            }

            const result = await db.collection("login").updateOne(
                {
                    register_id: new ObjectId(supplierId),
                    role: "supplier",
                    status: "Pending"
                },
                {
                    $set: { status }
                }
            );

            if (result.matchedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Pending supplier not found."
                });
            }

            return sendJSON(res, 200, {
                message: status === "Approved"
                    ? "Supplier approved successfully!"
                    : "Supplier rejected successfully!"
            });

        } catch (error) {
            console.log("Supplier Status Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to update supplier status."
            });
        }
    }

    // ADMIN: VIEW ALL CATEGORIES
    if (req.method === "GET" && pathname === "/admin/categories") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const categories = await db.collection("category")
                .find({})
                .sort({ _id: -1 })
                .toArray();

            return sendJSON(res, 200, { categories });

        } catch (error) {
            console.log("Categories Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load categories."
            });
        }
    }

    // SUPPLIER: GET CATEGORIES FOR DROPDOWN
    if (req.method === "GET" && pathname === "/categories") {
        try {
            const categories = await db.collection("category")
                .find({})
                .sort({ category_name: 1 })
                .toArray();

            return sendJSON(res, 200, { categories });

        } catch (error) {
            console.log("Categories Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load categories."
            });
        }
    }

    // ADMIN: ADD CATEGORY
    if (req.method === "POST" && pathname === "/admin/categories") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const data = await readBody(req);
            const categoryName = (data.category_name || "").trim();
            const description = (data.description || "").trim();

            if (!categoryName) {
                return sendJSON(res, 400, {
                    message: "Category name is required."
                });
            }

            const existing = await db.collection("category").findOne({
                category_name: {
                    $regex: "^" + escapeRegex(categoryName) + "$",
                    $options: "i"
                }
            });

            if (existing) {
                return sendJSON(res, 409, {
                    message: "Category already exists."
                });
            }

            const result = await db.collection("category").insertOne({
                category_name: categoryName,
                description,
                status: "Active",
                created_at: new Date()
            });

            return sendJSON(res, 201, {
                message: "Category added successfully!",
                categoryId: result.insertedId
            });

        } catch (error) {
            console.log("Add Category Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to add category."
            });
        }
    }

    // ADMIN: EDIT CATEGORY
    if (req.method === "PUT" && pathname.startsWith("/admin/categories/")) {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const categoryId = pathname.split("/").pop();

            if (!validId(categoryId)) {
                return sendJSON(res, 400, {
                    message: "Invalid category ID."
                });
            }

            const data = await readBody(req);
            const categoryName = (data.category_name || "").trim();
            const description = (data.description || "").trim();

            if (!categoryName) {
                return sendJSON(res, 400, {
                    message: "Category name is required."
                });
            }

            const existing = await db.collection("category").findOne({
                _id: { $ne: new ObjectId(categoryId) },
                category_name: {
                    $regex: "^" + escapeRegex(categoryName) + "$",
                    $options: "i"
                }
            });

            if (existing) {
                return sendJSON(res, 409, {
                    message: "Another category already has this name."
                });
            }

            const result = await db.collection("category").updateOne(
                { _id: new ObjectId(categoryId) },
                {
                    $set: {
                        category_name: categoryName,
                        description,
                        updated_at: new Date()
                    }
                }
            );

            if (result.matchedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Category not found."
                });
            }

            return sendJSON(res, 200, {
                message: "Category updated successfully!"
            });

        } catch (error) {
            console.log("Edit Category Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to update category."
            });
        }
    }

    // ADMIN: DELETE CATEGORY
    if (req.method === "DELETE" && pathname.startsWith("/admin/categories/")) {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const categoryId = pathname.split("/").pop();

            if (!validId(categoryId)) {
                return sendJSON(res, 400, {
                    message: "Invalid category ID."
                });
            }

            const categoryObjectId = new ObjectId(categoryId);

            const usedByPlant = await db.collection("plant").findOne({
                category_id: categoryObjectId
            });

            if (usedByPlant) {
                return sendJSON(res, 400, {
                    message: "This category is used by plants and cannot be deleted."
                });
            }

            const result = await db.collection("category").deleteOne({
                _id: categoryObjectId
            });

            if (result.deletedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Category not found."
                });
            }

            return sendJSON(res, 200, {
                message: "Category deleted successfully!"
            });

        } catch (error) {
            console.log("Delete Category Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to delete category."
            });
        }
    }

    // SUPPLIER: VIEW OWN PLANTS
    if (req.method === "GET" && pathname === "/supplier/plants") {
        try {
            const supplierLogin = await getSupplier(req, db);

            if (!supplierLogin) {
                return sendJSON(res, 401, {
                    message: "Approved supplier login required."
                });
            }

            const plants = await db.collection("plant")
                .find({
                    supplier_id: supplierLogin.register_id
                })
                .sort({ _id: -1 })
                .toArray();

            return sendJSON(res, 200, { plants });

        } catch (error) {
            console.log("Supplier Plants Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load plants."
            });
        }
    }

    // SUPPLIER: ADD PLANT WITH IMAGE AND OFFER
    if (req.method === "POST" && pathname === "/supplier/plants") {
        let uploadedImage = null;

        try {
            const supplierLogin = await getSupplier(req, db);

            if (!supplierLogin) {
                return sendJSON(res, 401, {
                    message: "Approved supplier login required."
                });
            }

            const upload = await readMultipart(req);
            uploadedImage = upload.image;

            const {
                plant_name,
                category_id,
                description,
                price,
                stock_quantity,
                offer_id
            } = upload.fields;

            if (
                !plant_name ||
                !category_id ||
                !description ||
                price === undefined ||
                stock_quantity === undefined ||
                !uploadedImage
            ) {
                throw new Error("Please provide all plant details and an image.");
            }

            if (!validId(category_id)) {
                throw new Error("Invalid category.");
            }

            const numericPrice = Number(price);
            const numericStock = Number(stock_quantity);

            if (
                !Number.isFinite(numericPrice) ||
                numericPrice <= 0 ||
                !Number.isInteger(numericStock) ||
                numericStock < 0
            ) {
                throw new Error("Enter a valid price and stock quantity.");
            }

            const category = await db.collection("category").findOne({
                _id: new ObjectId(category_id)
            });

            if (!category) {
                throw new Error("Selected category does not exist.");
            }

            const selectedOfferId = await getSelectedOffer(db, offer_id);

            const result = await db.collection("plant").insertOne({
                supplier_id: supplierLogin.register_id,
                category_id: new ObjectId(category_id),
                offer_id: selectedOfferId,
                plant_name: plant_name.trim(),
                description: description.trim(),
                price: numericPrice,
                stock_quantity: numericStock,
                image: "/uploads/" + uploadedImage,
                status: "Pending",
                created_at: new Date()
            });

            return sendJSON(res, 201, {
                message: "Plant submitted successfully. Wait for admin approval.",
                plantId: result.insertedId
            });

        } catch (error) {
            console.log("Add Plant Error:", error.message);

            if (uploadedImage) {
                const imagePath = path.join(uploadFolder, uploadedImage);

                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }

            return sendJSON(res, 400, {
                message: error.message || "Unable to add plant."
            });
        }
    }

    // SUPPLIER: EDIT OWN PLANT
    if (req.method === "PUT" && pathname.startsWith("/supplier/plants/")) {
        let uploadedImage = null;

        try {
            const supplierLogin = await getSupplier(req, db);

            if (!supplierLogin) {
                return sendJSON(res, 401, {
                    message: "Approved supplier login required."
                });
            }

            const plantId = pathname.split("/").pop();

            if (!validId(plantId)) {
                return sendJSON(res, 400, {
                    message: "Invalid plant ID."
                });
            }

            const plant = await db.collection("plant").findOne({
                _id: new ObjectId(plantId),
                supplier_id: supplierLogin.register_id
            });

            if (!plant) {
                return sendJSON(res, 404, {
                    message: "Plant not found."
                });
            }

            const upload = await readMultipart(req);
            uploadedImage = upload.image;

            const fields = upload.fields;
            const updateData = {};

            if (fields.plant_name !== undefined) {
                updateData.plant_name = fields.plant_name.trim();
            }

            if (fields.description !== undefined) {
                updateData.description = fields.description.trim();
            }

            if (fields.price !== undefined) {
                const price = Number(fields.price);

                if (!Number.isFinite(price) || price <= 0) {
                    throw new Error("Enter a valid price.");
                }

                updateData.price = price;
            }

            if (fields.stock_quantity !== undefined) {
                const stock = Number(fields.stock_quantity);

                if (!Number.isInteger(stock) || stock < 0) {
                    throw new Error("Enter a valid stock quantity.");
                }

                updateData.stock_quantity = stock;
            }

            if (fields.category_id !== undefined) {
                if (!validId(fields.category_id)) {
                    throw new Error("Invalid category.");
                }

                const category = await db.collection("category").findOne({
                    _id: new ObjectId(fields.category_id)
                });

                if (!category) {
                    throw new Error("Selected category does not exist.");
                }

                updateData.category_id = new ObjectId(fields.category_id);
            }

            if (fields.offer_id !== undefined) {
                const selectedOfferId = await getSelectedOffer(
                    db,
                    fields.offer_id
                );

                updateData.offer_id = selectedOfferId;
            }

            if (uploadedImage) {
                updateData.image = "/uploads/" + uploadedImage;
            }

            if (Object.keys(updateData).length === 0) {
                throw new Error("No changes provided.");
            }

            updateData.status = "Pending";
            updateData.updated_at = new Date();

            await db.collection("plant").updateOne(
                {
                    _id: new ObjectId(plantId),
                    supplier_id: supplierLogin.register_id
                },
                {
                    $set: updateData
                }
            );

            return sendJSON(res, 200, {
                message: "Plant updated. It is waiting for admin approval again."
            });

        } catch (error) {
            console.log("Edit Plant Error:", error.message);

            if (uploadedImage) {
                const imagePath = path.join(uploadFolder, uploadedImage);

                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }

            return sendJSON(res, 400, {
                message: error.message || "Unable to update plant."
            });
        }
    }

    // SUPPLIER: DELETE OWN PLANT
    if (req.method === "DELETE" && pathname.startsWith("/supplier/plants/")) {
        try {
            const supplierLogin = await getSupplier(req, db);

            if (!supplierLogin) {
                return sendJSON(res, 401, {
                    message: "Approved supplier login required."
                });
            }

            const plantId = pathname.split("/").pop();

            if (!validId(plantId)) {
                return sendJSON(res, 400, {
                    message: "Invalid plant ID."
                });
            }

            const result = await db.collection("plant").deleteOne({
                _id: new ObjectId(plantId),
                supplier_id: supplierLogin.register_id
            });

            if (result.deletedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Plant not found."
                });
            }

            return sendJSON(res, 200, {
                message: "Plant deleted successfully."
            });

        } catch (error) {
            console.log("Delete Plant Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to delete plant."
            });
        }
    }

    // ADMIN: VIEW ALL PLANTS
    if (req.method === "GET" && pathname === "/admin/plants") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const plants = await db.collection("plant")
                .find({})
                .sort({ _id: -1 })
                .toArray();

            for (const plant of plants) {
                const supplier = await db.collection("supplier").findOne({
                    _id: plant.supplier_id
                });

                const category = await db.collection("category").findOne({
                    _id: plant.category_id
                });

                plant.supplier_name = supplier ? supplier.name : "Unknown";
                plant.category_name = category
                    ? category.category_name
                    : "Unknown";
            }

            return sendJSON(res, 200, { plants });

        } catch (error) {
            console.log("Admin Plants Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load plants."
            });
        }
    }

    // ADMIN: APPROVE OR REJECT PLANT
    if (req.method === "POST" && pathname === "/admin/plant-status") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const data = await readBody(req);
            const { plantId, status } = data;

            if (!validId(plantId)) {
                return sendJSON(res, 400, {
                    message: "Invalid plant ID."
                });
            }

            if (!["Approved", "Rejected"].includes(status)) {
                return sendJSON(res, 400, {
                    message: "Invalid plant status."
                });
            }

            const result = await db.collection("plant").updateOne(
                {
                    _id: new ObjectId(plantId),
                    status: "Pending"
                },
                {
                    $set: {
                        status,
                        reviewed_at: new Date()
                    }
                }
            );

            if (result.matchedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Pending plant not found."
                });
            }

            return sendJSON(res, 200, {
                message: status === "Approved"
                    ? "Plant approved successfully!"
                    : "Plant rejected successfully!"
            });

        } catch (error) {
            console.log("Plant Status Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to update plant status."
            });
        }
    }

    // CUSTOMER: VIEW APPROVED PLANTS ONLY
    if (req.method === "GET" && pathname === "/plants") {
        try {
            const plants = await db.collection("plant")
                .find({
                    status: "Approved"
                })
                .sort({ _id: -1 })
                .toArray();

            for (const plant of plants) {
                const category = await db.collection("category").findOne({
                    _id: plant.category_id
                });

                plant.category_name = category
                    ? category.category_name
                    : "Unknown";

                plant.original_price = plant.price;
                plant.discounted_price = plant.price;
                plant.discount_amount = 0;
                plant.offer_name = null;
                plant.discount_type = null;
                plant.discount_value = null;

                if (plant.offer_id) {
                    const offer = await db.collection("offers").findOne({
                        _id: plant.offer_id
                    });

                    if (isOfferCurrentlyActive(offer)) {
                        let discountAmount = 0;

                        if (offer.discount_type === "Percentage") {
                            discountAmount =
                                plant.price * offer.discount_value / 100;
                        } else if (offer.discount_type === "Fixed") {
                            discountAmount = offer.discount_value;
                        }

                        discountAmount = Math.min(
                            plant.price,
                            Math.max(0, discountAmount)
                        );

                        discountAmount =
                            Math.round(discountAmount * 100) / 100;

                        plant.discount_amount = discountAmount;
                        plant.discounted_price =
                            Math.round((plant.price - discountAmount) * 100) / 100;

                        plant.offer_name = offer.offer_name;
                        plant.discount_type = offer.discount_type;
                        plant.discount_value = offer.discount_value;
                    }
                }

                plant.price = plant.discounted_price;
            }

            return sendJSON(res, 200, { plants });

        } catch (error) {
            console.log("Customer Plants Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load plants."
            });
        }
    }

    // ADMIN: VIEW ALL OFFERS
    if (req.method === "GET" && pathname === "/admin/offers") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const offers = await db.collection("offers")
                .find({})
                .sort({ _id: -1 })
                .toArray();

            return sendJSON(res, 200, { offers });

        } catch (error) {
            console.log("Admin Offers Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load offers."
            });
        }
    }

    // SUPPLIER: VIEW ACTIVE OFFERS
    if (req.method === "GET" && pathname === "/offers") {
        try {
            const offers = await db.collection("offers")
                .find({ status: "Active" })
                .sort({ _id: -1 })
                .toArray();

            const activeOffers = offers.filter(offer =>
                isOfferCurrentlyActive(offer)
            );

            return sendJSON(res, 200, {
                offers: activeOffers
            });

        } catch (error) {
            console.log("Active Offers Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load active offers."
            });
        }
    }

    // ADMIN: ADD OFFER
    if (req.method === "POST" && pathname === "/admin/offers") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const data = await readBody(req);

            const offerName = (data.offer_name || "").trim();
            const description = (data.description || "").trim();
            const discountType = data.discount_type;
            const discountValue = Number(data.discount_value);
            const startDate = new Date(data.start_date);
            const endDate = new Date(data.end_date);
            const status = data.status || "Active";

            if (
                !offerName ||
                !data.start_date ||
                !data.end_date ||
                !Number.isFinite(discountValue)
            ) {
                return sendJSON(res, 400, {
                    message: "Please fill all required offer details."
                });
            }

            if (!["Percentage", "Fixed"].includes(discountType)) {
                return sendJSON(res, 400, {
                    message: "Select a valid discount type."
                });
            }

            if (discountValue <= 0) {
                return sendJSON(res, 400, {
                    message: "Discount value must be greater than zero."
                });
            }

            if (discountType === "Percentage" && discountValue > 100) {
                return sendJSON(res, 400, {
                    message: "Percentage discount cannot exceed 100%."
                });
            }

            if (
                isNaN(startDate.getTime()) ||
                isNaN(endDate.getTime()) ||
                endDate < startDate
            ) {
                return sendJSON(res, 400, {
                    message: "Please enter valid offer dates."
                });
            }

            if (!["Active", "Inactive"].includes(status)) {
                return sendJSON(res, 400, {
                    message: "Invalid offer status."
                });
            }

            const existing = await db.collection("offers").findOne({
                offer_name: {
                    $regex: "^" + escapeRegex(offerName) + "$",
                    $options: "i"
                }
            });

            if (existing) {
                return sendJSON(res, 409, {
                    message: "Offer name already exists."
                });
            }

            const result = await db.collection("offers").insertOne({
                offer_name: offerName,
                description,
                discount_type: discountType,
                discount_value: discountValue,
                start_date: startDate,
                end_date: endDate,
                status,
                created_at: new Date()
            });

            return sendJSON(res, 201, {
                message: "Offer added successfully!",
                offerId: result.insertedId
            });

        } catch (error) {
            console.log("Add Offer Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to add offer."
            });
        }
    }

    // ADMIN: EDIT OFFER
    if (req.method === "PUT" && pathname.startsWith("/admin/offers/")) {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const offerId = pathname.split("/").pop();

            if (!validId(offerId)) {
                return sendJSON(res, 400, {
                    message: "Invalid offer ID."
                });
            }

            const data = await readBody(req);

            const offerName = (data.offer_name || "").trim();
            const description = (data.description || "").trim();
            const discountType = data.discount_type;
            const discountValue = Number(data.discount_value);
            const startDate = new Date(data.start_date);
            const endDate = new Date(data.end_date);
            const status = data.status;

            if (
                !offerName ||
                !data.start_date ||
                !data.end_date ||
                !Number.isFinite(discountValue)
            ) {
                return sendJSON(res, 400, {
                    message: "Please fill all required offer details."
                });
            }

            if (!["Percentage", "Fixed"].includes(discountType)) {
                return sendJSON(res, 400, {
                    message: "Select a valid discount type."
                });
            }

            if (discountValue <= 0) {
                return sendJSON(res, 400, {
                    message: "Discount value must be greater than zero."
                });
            }

            if (discountType === "Percentage" && discountValue > 100) {
                return sendJSON(res, 400, {
                    message: "Percentage discount cannot exceed 100%."
                });
            }

            if (
                isNaN(startDate.getTime()) ||
                isNaN(endDate.getTime()) ||
                endDate < startDate
            ) {
                return sendJSON(res, 400, {
                    message: "Please enter valid offer dates."
                });
            }

            if (!["Active", "Inactive"].includes(status)) {
                return sendJSON(res, 400, {
                    message: "Invalid offer status."
                });
            }

            const existing = await db.collection("offers").findOne({
                _id: { $ne: new ObjectId(offerId) },
                offer_name: {
                    $regex: "^" + escapeRegex(offerName) + "$",
                    $options: "i"
                }
            });

            if (existing) {
                return sendJSON(res, 409, {
                    message: "Another offer already has this name."
                });
            }

            const result = await db.collection("offers").updateOne(
                { _id: new ObjectId(offerId) },
                {
                    $set: {
                        offer_name: offerName,
                        description,
                        discount_type: discountType,
                        discount_value: discountValue,
                        start_date: startDate,
                        end_date: endDate,
                        status,
                        updated_at: new Date()
                    }
                }
            );

            if (result.matchedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Offer not found."
                });
            }

            return sendJSON(res, 200, {
                message: "Offer updated successfully!"
            });

        } catch (error) {
            console.log("Edit Offer Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to update offer."
            });
        }
    }

    // ADMIN: DELETE OFFER
    if (req.method === "DELETE" && pathname.startsWith("/admin/offers/")) {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const offerId = pathname.split("/").pop();

            if (!validId(offerId)) {
                return sendJSON(res, 400, {
                    message: "Invalid offer ID."
                });
            }

            const offerObjectId = new ObjectId(offerId);

            const usedByPlant = await db.collection("plant").findOne({
                offer_id: offerObjectId
            });

            if (usedByPlant) {
                return sendJSON(res, 400, {
                    message: "This offer is assigned to a plant. Remove it from the plant before deleting."
                });
            }

            const result = await db.collection("offers").deleteOne({
                _id: offerObjectId
            });

            if (result.deletedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Offer not found."
                });
            }

            return sendJSON(res, 200, {
                message: "Offer deleted successfully!"
            });

        } catch (error) {
            console.log("Delete Offer Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to delete offer."
            });
        }
    }

    // --------------------------------------------------
    // CUSTOMER: PLACE ORDER
    // --------------------------------------------------

    if (req.method === "POST" && pathname === "/customer/place-order") {
        const updatedStocks = [];
        let orderId = null;

        try {
            // CHECK CUSTOMER LOGIN
            const customerLogin = await getCustomer(req, db);

            if (!customerLogin) {
                return sendJSON(res, 401, {
                    message: "Customer login required. Please login again."
                });
            }

            // READ CART ITEMS
            const data = await readBody(req);

            if (!Array.isArray(data.items) || data.items.length === 0) {
                return sendJSON(res, 400, {
                    message: "Your cart is empty."
                });
            }

            // GET CUSTOMER PROFILE
            const customer = await db.collection("customer").findOne({
                _id: customerLogin.register_id,
                login_id: customerLogin._id
            });

            if (!customer) {
                return sendJSON(res, 404, {
                    message: "Customer profile not found."
                });
            }

            const shippingAddress =
                typeof customer.address === "string"
                    ? customer.address.trim()
                    : "";

            if (!shippingAddress) {
                return sendJSON(res, 400, {
                    message: "Please add your address before placing an order."
                });
            }

            // COMBINE DUPLICATE PLANTS IN CART
            const quantityMap = new Map();

            for (const item of data.items) {
                if (
                    !validId(item.plantId) ||
                    !Number.isInteger(Number(item.quantity)) ||
                    Number(item.quantity) <= 0
                ) {
                    return sendJSON(res, 400, {
                        message: "Invalid plant or quantity in your cart."
                    });
                }

                const plantId = item.plantId;
                const quantity = Number(item.quantity);

                quantityMap.set(
                    plantId,
                    (quantityMap.get(plantId) || 0) + quantity
                );
            }

            const orderItems = [];
            let totalAmount = 0;

            // CHECK PLANTS, STOCK AND CURRENT OFFER PRICES
            for (const [plantId, quantity] of quantityMap.entries()) {
                const plant = await db.collection("plant").findOne({
                    _id: new ObjectId(plantId),
                    status: "Approved"
                });

                if (!plant) {
                    throw new Error(
                        "One of the plants in your cart is no longer available."
                    );
                }

                if (
                    !Number.isInteger(plant.stock_quantity) ||
                    plant.stock_quantity < quantity
                ) {
                    throw new Error(
                        "Insufficient stock for " + plant.plant_name + "."
                    );
                }

                const originalPrice = Number(plant.price);

                if (!Number.isFinite(originalPrice) || originalPrice <= 0) {
                    throw new Error(
                        "Invalid price for " + plant.plant_name + "."
                    );
                }

                let finalPrice = originalPrice;

                // APPLY CURRENT ACTIVE OFFER
                if (plant.offer_id) {
                    const offer = await db.collection("offers").findOne({
                        _id: plant.offer_id
                    });

                    if (isOfferCurrentlyActive(offer)) {
                        let discountAmount = 0;

                        if (offer.discount_type === "Percentage") {
                            discountAmount =
                                originalPrice * Number(offer.discount_value) / 100;
                        } else if (offer.discount_type === "Fixed") {
                            discountAmount = Number(offer.discount_value);
                        }

                        discountAmount = Math.min(
                            originalPrice,
                            Math.max(0, discountAmount)
                        );

                        finalPrice = Math.round(
                            (originalPrice - discountAmount) * 100
                        ) / 100;
                    }
                }

                const subtotal = Math.round(
                    finalPrice * quantity * 100
                ) / 100;

                totalAmount = Math.round(
                    (totalAmount + subtotal) * 100
                ) / 100;

                orderItems.push({
                    plantId: plant._id,
                    supplierId: plant.supplier_id,
                    quantity,
                    price: finalPrice,
                    subtotal,
                    plantName: plant.plant_name
                });
            }

            // REDUCE STOCK SAFELY
            for (const item of orderItems) {
                const stockResult = await db.collection("plant").updateOne(
                    {
                        _id: item.plantId,
                        status: "Approved",
                        stock_quantity: { $gte: item.quantity }
                    },
                    {
                        $inc: {
                            stock_quantity: -item.quantity
                        }
                    }
                );

                if (stockResult.modifiedCount === 0) {
                    throw new Error(
                        "Stock changed for " + item.plantName +
                        ". Please refresh your cart and try again."
                    );
                }

                updatedStocks.push(item);
            }

            // SAVE MAIN ORDER
            const masterResult = await db.collection("order_mast").insertOne({
                customer_id: customer._id,
                order_date: new Date(),
                total_amount: totalAmount,
                shipping_address: shippingAddress,
                order_status: "Pending"
            });

            orderId = masterResult.insertedId;

            // SAVE ORDER DETAILS
            const orderDetails = orderItems.map(item => ({
                order_id: orderId,
                plant_id: item.plantId,
                supplier_id: item.supplierId,
                quantity: item.quantity,
                price: item.price,
                subtotal: item.subtotal
            }));

            await db.collection("order_detail").insertMany(orderDetails);

            return sendJSON(res, 201, {
                message: "Your order has been placed successfully!",
                orderId: orderId,
                totalAmount: totalAmount
            });

        } catch (error) {
            console.log("Place Order Error:", error.message);

            // RESTORE STOCK IF ORDER FAILED
            for (const item of updatedStocks) {
                try {
                    await db.collection("plant").updateOne(
                        { _id: item.plantId },
                        {
                            $inc: {
                                stock_quantity: item.quantity
                            }
                        }
                    );
                } catch (restoreError) {
                    console.log(
                        "Stock Restore Error:",
                        restoreError.message
                    );
                }
            }

            // REMOVE PARTIALLY SAVED ORDER
            if (orderId) {
                try {
                    await db.collection("order_detail").deleteMany({
                        order_id: orderId
                    });

                    await db.collection("order_mast").deleteOne({
                        _id: orderId
                    });
                } catch (deleteError) {
                    console.log(
                        "Order Cleanup Error:",
                        deleteError.message
                    );
                }
            }

            return sendJSON(res, 400, {
                message: error.message || "Unable to place your order."
            });
        }
    }

    
    // --------------------------------------------------
    // ADMIN: VIEW ALL CUSTOMER ORDERS
    // --------------------------------------------------

    if (req.method === "GET" && pathname === "/admin/orders") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const orders = await db.collection("order_mast")
                .find({})
                .sort({ order_date: -1 })
                .toArray();

            for (const order of orders) {
                // GET CUSTOMER DETAILS
                const customer = await db.collection("customer").findOne({
                    _id: order.customer_id
                });

                order.customer_name = customer
                    ? customer.name
                    : "Unknown Customer";

                order.customer_email = customer
                    ? customer.email
                    : "";

                order.customer_phone = customer
                    ? customer.phone
                    : "";

                // GET ITEMS IN THIS ORDER
                const details = await db.collection("order_detail")
                    .find({ order_id: order._id })
                    .toArray();

                order.items = [];

                for (const detail of details) {
                    const plant = await db.collection("plant").findOne({
                        _id: detail.plant_id
                    });

                    order.items.push({
                        plant_id: detail.plant_id,
                        plant_name: plant
                            ? plant.plant_name
                            : "Plant no longer available",
                        supplier_id: detail.supplier_id,
                        quantity: detail.quantity,
                        price: detail.price,
                        subtotal: detail.subtotal
                    });
                }
            }

            return sendJSON(res, 200, { orders });

        } catch (error) {
            console.log("Admin Orders Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load orders."
            });
        }
    }


    // --------------------------------------------------
    // ADMIN: APPROVE OR REJECT CUSTOMER ORDER
    // --------------------------------------------------

    if (req.method === "POST" && pathname === "/admin/order-status") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const data = await readBody(req);
            const { orderId, status } = data;

            if (!validId(orderId)) {
                return sendJSON(res, 400, {
                    message: "Invalid order ID."
                });
            }

            if (!["Approved", "Rejected"].includes(status)) {
                return sendJSON(res, 400, {
                    message: "Invalid order status."
                });
            }

            const orderObjectId = new ObjectId(orderId);

            // CHECK WHETHER ORDER IS STILL PENDING
            const order = await db.collection("order_mast").findOne({
                _id: orderObjectId,
                order_status: "Pending"
            });

            if (!order) {
                return sendJSON(res, 404, {
                    message: "Pending order not found. It may already be processed."
                });
            }

            // UPDATE ORDER STATUS ONLY IF IT IS STILL PENDING
            const result = await db.collection("order_mast").updateOne(
                {
                    _id: orderObjectId,
                    order_status: "Pending"
                },
                {
                    $set: {
                        order_status: status,
                        reviewed_at: new Date()
                    }
                }
            );

            if (result.modifiedCount === 0) {
                return sendJSON(res, 409, {
                    message: "This order has already been processed."
                });
            }

            // IF REJECTED, RESTORE THE RESERVED PLANT STOCK
            if (status === "Rejected") {
                const orderDetails = await db.collection("order_detail")
                    .find({ order_id: orderObjectId })
                    .toArray();

                for (const item of orderDetails) {
                    await db.collection("plant").updateOne(
                        { _id: item.plant_id },
                        {
                            $inc: {
                                stock_quantity: item.quantity
                            }
                        }
                    );
                }
            }

            return sendJSON(res, 200, {
                message: status === "Approved"
                    ? "Order approved successfully! Suppliers can now see their order items."
                    : "Order rejected successfully! Plant stock has been restored."
            });

        } catch (error) {
            console.log("Order Status Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to update order status."
            });
        }
    }


    // --------------------------------------------------
    // SUPPLIER: VIEW OWN ITEMS FROM APPROVED ORDERS
    // --------------------------------------------------

    if (req.method === "GET" && pathname === "/supplier/orders") {
        try {
            const supplierLogin = await getSupplier(req, db);

            if (!supplierLogin) {
                return sendJSON(res, 401, {
                    message: "Approved supplier login required."
                });
            }

            // GET ONLY THIS SUPPLIER'S ORDER ITEMS
            const orderDetails = await db.collection("order_detail")
                .find({
                    supplier_id: supplierLogin.register_id
                })
                .toArray();

            const supplierOrders = [];

            for (const detail of orderDetails) {
                // SHOW ITEMS ONLY WHEN THE ADMIN HAS APPROVED THE ORDER
                const order = await db.collection("order_mast").findOne({
                _id: detail.order_id
                });

                if (!order) {
                    continue;
                }

                const customer = await db.collection("customer").findOne({
                    _id: order.customer_id
                });

                const plant = await db.collection("plant").findOne({
                    _id: detail.plant_id
                });

                supplierOrders.push({
                    order_id: order._id,
                    order_date: order.order_date,
                    order_status: order.order_status,
                    total_amount: order.total_amount,
                    shipping_address: order.shipping_address,

                    customer_name: customer
                        ? customer.name
                        : "Unknown Customer",

                    customer_phone: customer
                        ? customer.phone
                        : "",

                    plant_id: detail.plant_id,

                    plant_name: plant
                        ? plant.plant_name
                        : "Plant no longer available",

                    quantity: detail.quantity,
                    price: detail.price,
                    subtotal: detail.subtotal
                });
            }

            supplierOrders.sort((a, b) =>
                new Date(b.order_date) - new Date(a.order_date)
            );

            return sendJSON(res, 200, {
                orders: supplierOrders
            });

        } catch (error) {
            console.log("Supplier Orders Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load supplier orders."
            });
        }
    }

    
// ========================================
// SUPPLIER UPDATE ORDER STATUS
// ========================================

if (req.method === "POST" && pathname === "/supplier/order-status") {

    const supplierLogin = await getSupplier(req, db);

    if (!supplierLogin) {
        return sendJSON(res, 401, {
            message: "Supplier login required"
        });
    }

    const body = await readBody(req);

    const { orderId, status } = body;

    if (!validId(orderId)) {
        return sendJSON(res, 400, {
            message: "Invalid order ID"
        });
    }

    const nextStatuses = {
        Approved: "Processing",
        Processing: "Shipped",
        Shipped: "Delivered"
    };

    if (!Object.values(nextStatuses).includes(status)) {
        return sendJSON(res, 400, {
            message: "Invalid order status"
        });
    }

    const orderObjectId = new ObjectId(orderId);

    // Check whether this order contains this supplier's plant
    const supplierOrderItem = await db.collection("order_detail").findOne({
        order_id: orderObjectId,
        supplier_id: supplierLogin.register_id
    });

    if (!supplierOrderItem) {
        return sendJSON(res, 403, {
            message: "You cannot update this order"
        });
    }

    // Find the complete customer order
    const order = await db.collection("order_mast").findOne({
        _id: orderObjectId
    });

    if (!order) {
        return sendJSON(res, 404, {
            message: "Order not found"
        });
    }

    // Check the correct status sequence
    if (nextStatuses[order.order_status] !== status) {
        return sendJSON(res, 400, {
            message: "You can only move the order to its next status"
        });
    }

    // Update the entire order
    const result = await db.collection("order_mast").updateOne(
        {
            _id: orderObjectId,
            order_status: order.order_status
        },
        {
            $set: {
                order_status: status,
                updated_at: new Date()
            }
        }
    );

    if (result.modifiedCount === 0) {
        return sendJSON(res, 400, {
            message: "Order status could not be updated. Please refresh."
        });
    }

    return sendJSON(res, 200, {
        message: "Order status updated successfully",
        status: status
    });
}

// ========================================
// CUSTOMER: VIEW MY ORDERS
// ========================================

if (req.method === "GET" && pathname === "/customer/orders") {
    try {
        // CHECK CUSTOMER LOGIN
        const customerLogin = await getCustomer(req, db);

        if (!customerLogin) {
            return sendJSON(res, 401, {
                message: "Customer login required."
            });
        }

        // FIND THIS CUSTOMER'S ORDERS ONLY
        const customerOrders = await db.collection("order_mast")
            .find({
                customer_id: customerLogin.register_id
            })
            .sort({ order_date: -1 })
            .toArray();

        const orders = [];

        // GET ITEMS FOR EACH ORDER
        for (const order of customerOrders) {

            const orderDetails = await db.collection("order_detail")
                .find({
                    order_id: order._id
                })
                .toArray();

            const items = [];

            // GET PLANT DETAILS
            for (const detail of orderDetails) {

                const plant = await db.collection("plant").findOne({
                    _id: detail.plant_id
                });

                items.push({
                    plant_id: detail.plant_id,

                    plant_name: plant
                        ? plant.plant_name
                        : "Plant no longer available",

                    image: plant
                        ? plant.image
                        : "",

                    quantity: detail.quantity,
                    price: detail.price,
                    subtotal: detail.subtotal
                });
            }

            orders.push({
                _id: order._id,
                order_date: order.order_date,
                total_amount: order.total_amount,
                shipping_address: order.shipping_address,
                order_status: order.order_status,
                items: items
            });
        }

        return sendJSON(res, 200, {
            orders: orders
        });

    } catch (error) {
        console.log("Customer Orders Error:", error.message);

        return sendJSON(res, 500, {
            message: "Unable to load customer orders."
        });
    }
}


    // --------------------------------------------------
    // ADMIN: VIEW ALL CUSTOMERS
    // --------------------------------------------------

    if (req.method === "GET" && pathname === "/admin/customers") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const customerLogins = await db.collection("login")
                .find({ role: "customer" })
                .toArray();

            const customers = [];

            for (const login of customerLogins) {
                const profile = await db.collection("customer").findOne({
                    _id: login.register_id,
                    login_id: login._id
                });

                if (profile) {
                    customers.push({
                        id: profile._id,
                        name: profile.name || "",
                        email: login.email || profile.email || "",
                        phone: profile.phone || login.phone || "",
                        address: profile.address || "",
                        status: login.status || "Approved"
                    });
                }
            }

            return sendJSON(res, 200, {
                customers
            });

        } catch (error) {
            console.log("Manage Customers Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load customers."
            });
        }
    }


    // --------------------------------------------------
    // ADMIN: BLOCK OR UNBLOCK CUSTOMER
    // --------------------------------------------------

    if (req.method === "POST" && pathname === "/admin/customer-status") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const data = await readBody(req);
            const { customerId, status } = data;

            if (!customerId || !ObjectId.isValid(customerId)) {
                return sendJSON(res, 400, {
                    message: "Invalid customer ID."
                });
            }

            if (!["Approved", "Blocked"].includes(status)) {
                return sendJSON(res, 400, {
                    message: "Invalid customer status."
                });
            }

            const result = await db.collection("login").updateOne(
                {
                    register_id: new ObjectId(customerId),
                    role: "customer"
                },
                {
                    $set: {
                        status: status
                    }
                }
            );

            if (result.matchedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Customer not found."
                });
            }

            return sendJSON(res, 200, {
                message: status === "Blocked"
                    ? "Customer blocked successfully!"
                    : "Customer unblocked successfully!"
            });

        } catch (error) {
            console.log("Customer Status Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to update customer status."
            });
        }
    }


// ========================================
// SUPPLIER: VIEW MY BILL
// ========================================

if (req.method === "GET" && pathname === "/supplier/bill") {
    try {
        const supplierLogin = await getSupplier(req, db);

        if (!supplierLogin) {
            return sendJSON(res, 401, {
                message: "Supplier login required."
            });
        }

        const supplierId = supplierLogin.register_id;

        // GET THIS SUPPLIER'S ORDER ITEMS
        const orderDetails = await db.collection("order_detail")
            .find({
                supplier_id: supplierId
            })
            .toArray();

        let totalSales = 0;
        const orderIds = new Set();
        const salesDetails = [];

        // CALCULATE TOTAL SALES
        for (const detail of orderDetails) {

            const order = await db.collection("order_mast").findOne({
                _id: detail.order_id
            });

            if (!order) {
                continue;
            }

            // COUNT ONLY APPROVED AND COMPLETED ORDERS
            if (![
                "Approved",
                "Processing",
                "Shipped",
                "Delivered"
            ].includes(order.order_status)) {
                continue;
            }

            const subtotal = Number(detail.subtotal) || 0;

            totalSales += subtotal;
            orderIds.add(order._id.toString());

            salesDetails.push({
                order_id: order._id,
                order_date: order.order_date,
                plant_name: (
                    await db.collection("plant").findOne({
                        _id: detail.plant_id
                    })
                )?.plant_name || "Plant no longer available",
                quantity: detail.quantity,
                subtotal: subtotal,
                order_status: order.order_status
            });
        }

        totalSales = Math.round(totalSales * 100) / 100;

        // GET ADMIN PAYMENTS
        const payments = await db.collection("supplier_payments")
            .find({
                supplier_id: supplierId
            })
            .sort({ payment_date: -1 })
            .toArray();

        let paidAmount = 0;

        for (const payment of payments) {
            paidAmount += Number(payment.amount) || 0;
        }

        paidAmount = Math.round(paidAmount * 100) / 100;

        const pendingPayment = Math.max(
            0,
            Math.round((totalSales - paidAmount) * 100) / 100
        );

        let paymentStatus = "Unpaid";

        if (paidAmount > 0 && pendingPayment > 0) {
            paymentStatus = "Partially Paid";
        } else if (totalSales > 0 && pendingPayment === 0) {
            paymentStatus = "Paid";
        }

        return sendJSON(res, 200, {
            totalSales,
            totalOrders: orderIds.size,
            paidAmount,
            pendingPayment,
            paymentStatus,
            salesDetails,
            payments
        });

    } catch (error) {
        console.log("Supplier Bill Error:", error.message);

        return sendJSON(res, 500, {
            message: "Unable to load supplier bill."
        });
    }
}


// ========================================
// ADMIN: RECORD SUPPLIER PAYMENT
// ========================================

if (req.method === "POST" && pathname === "/admin/supplier-payment") {
    try {
        const admin = await getAdmin(req, db);

        if (!admin) {
            return sendJSON(res, 401, {
                message: "Admin login required."
            });
        }

        const data = await readBody(req);

        const { supplierId, amount, note } = data;

        if (!validId(supplierId)) {
            return sendJSON(res, 400, {
                message: "Invalid supplier ID."
            });
        }

        const paymentAmount = Number(amount);

        if (
            !Number.isFinite(paymentAmount) ||
            paymentAmount <= 0
        ) {
            return sendJSON(res, 400, {
                message: "Enter a valid payment amount."
            });
        }

        // CHECK SUPPLIER
        const supplier = await db.collection("supplier").findOne({
            _id: new ObjectId(supplierId)
        });

        if (!supplier) {
            return sendJSON(res, 404, {
                message: "Supplier not found."
            });
        }

        // CALCULATE APPROVED SALES
        const orderDetails = await db.collection("order_detail")
            .find({
                supplier_id: new ObjectId(supplierId)
            })
            .toArray();

        let totalSales = 0;

        for (const detail of orderDetails) {
            const order = await db.collection("order_mast").findOne({
                _id: detail.order_id
            });

            if (
                order &&
                [
                    "Approved",
                    "Processing",
                    "Shipped",
                    "Delivered"
                ].includes(order.order_status)
            ) {
                totalSales += Number(detail.subtotal) || 0;
            }
        }

        // GET PREVIOUS PAYMENTS
        const previousPayments = await db.collection("supplier_payments")
            .find({
                supplier_id: new ObjectId(supplierId)
            })
            .toArray();

        let alreadyPaid = 0;

        for (const payment of previousPayments) {
            alreadyPaid += Number(payment.amount) || 0;
        }

        const pendingAmount = Math.round(
            (totalSales - alreadyPaid) * 100
        ) / 100;

        // PREVENT OVERPAYMENT
        if (paymentAmount > pendingAmount) {
            return sendJSON(res, 400, {
                message: "Payment cannot exceed pending amount.",
                pendingAmount
            });
        }

        // SAVE PAYMENT
        await db.collection("supplier_payments").insertOne({
            supplier_id: new ObjectId(supplierId),
            amount: Math.round(paymentAmount * 100) / 100,
            note: typeof note === "string" ? note.trim() : "",
            payment_date: new Date(),
            admin_id: admin._id
        });

        return sendJSON(res, 201, {
            message: "Supplier payment recorded successfully!"
        });

    } catch (error) {
        console.log("Supplier Payment Error:", error.message);

        return sendJSON(res, 500, {
            message: "Unable to record supplier payment."
        });
    }
}

    // ========================================
    // CUSTOMER: SUBMIT REVIEW
    // ========================================

    if (req.method === "POST" && pathname === "/customer/reviews") {
        try {
            // VERIFY CUSTOMER LOGIN
            const customerLogin = await getCustomer(req, db);

            if (!customerLogin) {
                return sendJSON(res, 401, {
                    message: "Customer login required. Please login again."
                });
            }

            // READ REVIEW DETAILS
            const data = await readBody(req);

            const rating = Number(data.rating);
            const reviewText = typeof data.review === "string"
                ? data.review.trim()
                : "";

            // VALIDATE RATING
            if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
                return sendJSON(res, 400, {
                    message: "Please select a valid rating between 1 and 5."
                });
            }

            // VALIDATE REVIEW
            if (!reviewText) {
                return sendJSON(res, 400, {
                    message: "Please write your review."
                });
            }

            if (reviewText.length > 1000) {
                return sendJSON(res, 400, {
                    message: "Review cannot exceed 1000 characters."
                });
            }

            // GET CUSTOMER PROFILE
            const customerProfile = await db.collection("customer").findOne({
                _id: customerLogin.register_id,
                login_id: customerLogin._id
            });

            if (!customerProfile) {
                return sendJSON(res, 404, {
                    message: "Customer profile not found."
                });
            }

            // SAVE REVIEW IN MONGODB
            await db.collection("reviews").insertOne({
                customer_id: customerProfile._id,
                customer_name: customerProfile.name,
                customer_email: customerProfile.email,
                rating: rating,
                review: reviewText,
                created_at: new Date()
            });

            return sendJSON(res, 201, {
                message: "Thank you! Your review has been submitted successfully."
            });

        } catch (error) {
            console.log("Customer Review Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to submit review. Please try again."
            });
        }
    }

    // ========================================
    // ADMIN: VIEW ALL CUSTOMER REVIEWS
    // ========================================

    if (req.method === "GET" && pathname === "/admin/reviews") {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const reviews = await db.collection("reviews")
                .find({})
                .sort({ created_at: -1 })
                .toArray();

            return sendJSON(res, 200, {
                reviews
            });

        } catch (error) {
            console.log("Admin Reviews Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to load customer reviews."
            });
        }
    }


    // ========================================
    // ADMIN: DELETE CUSTOMER REVIEW
    // ========================================

    if (
        req.method === "DELETE" &&
        pathname.startsWith("/admin/reviews/")
    ) {
        try {
            const admin = await getAdmin(req, db);

            if (!admin) {
                return sendJSON(res, 401, {
                    message: "Admin login required."
                });
            }

            const reviewId = pathname.split("/").pop();

            if (!validId(reviewId)) {
                return sendJSON(res, 400, {
                    message: "Invalid review ID."
                });
            }

            const result = await db.collection("reviews").deleteOne({
                _id: new ObjectId(reviewId)
            });

            if (result.deletedCount === 0) {
                return sendJSON(res, 404, {
                    message: "Review not found."
                });
            }

            return sendJSON(res, 200, {
                message: "Review deleted successfully!"
            });

        } catch (error) {
            console.log("Delete Review Error:", error.message);

            return sendJSON(res, 500, {
                message: "Unable to delete review."
            });
        }
    }



    // API NOT FOUND
    return sendJSON(res, 404, {
        message: "API endpoint not found."
    });

}

module.exports = handleRequest;
