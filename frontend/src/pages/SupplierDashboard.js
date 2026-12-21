
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./SupplierDashboard.css";

const API = "http://localhost:5000";

// SUPPLIER SIDEBAR
function SupplierSidebar({ user, active, navigate, handleLogout }) {
    return (
        <aside className="supplier-sidebar">
            <div className="supplier-sidebar-logo">
                <h2>PLANTIVA<span>.</span></h2>
                <p>SUPPLIER PANEL</p>
            </div>

            <p className="supplier-menu-title">MENU</p>

            <button
                className={`supplier-menu-item ${active === "dashboard" ? "active" : ""}`}
                onClick={() => navigate("/supplier-dashboard")}
            >
                <span>⌂</span> Dashboard
            </button>

            <button
                className={`supplier-menu-item ${active === "plants" ? "active" : ""}`}
                onClick={() => navigate("/supplier-plants")}
            >
                <span>🌿</span> My Plants
            </button>

            <button
                className={`supplier-menu-item ${active === "add" ? "active" : ""}`}
                onClick={() => navigate("/add-plant")}
            >
                <span>＋</span> Add New Plant
            </button>

            <button
                className="supplier-menu-item"
                onClick={() => navigate("/supplier-orders")}
            >
                <span>▤</span> Manage Orders
            </button>

            <button
                className="supplier-menu-item"
                onClick={() => navigate("/supplier-bills")}
            >
                <span>▧</span> My Bills
            </button>

            <div className="supplier-sidebar-bottom">
                <div className="supplier-sidebar-message">
                    🌱 Grow Green.<br />Live Better.
                </div>

                <button
                    className="supplier-sidebar-logout"
                    onClick={handleLogout}
                >
                    ↪ Logout
                </button>
            </div>
        </aside>
    );
}

// COMMON LOGOUT FUNCTION
function logoutSupplier(navigate) {
    localStorage.removeItem("plantivaUser");
    localStorage.removeItem("plantivaSupplierToken");
    navigate("/");
}

// COMMON LOGIN CHECK
function LoginRequired() {
    const navigate = useNavigate();

    return (
        <div className="supplier-page">
            <div className="supplier-card">
                <h2>Supplier Login Required</h2>
                <button onClick={() => navigate("/supplier-login")}>
                    Go to Supplier Login
                </button>
            </div>
        </div>
    );
}

// SUPPLIER DASHBOARD
function SupplierDashboard() {
    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    function handleLogout() {
        logoutSupplier(navigate);
    }

    if (!user || user.role !== "supplier") {
        return <LoginRequired />;
    }

    return (
        <div className="supplier-layout">

            <SupplierSidebar
                user={user}
                active="dashboard"
                navigate={navigate}
                handleLogout={handleLogout}
            />

            <main className="supplier-dashboard-content">

                <div className="supplier-dashboard-topbar">
                    <div>
                        <p>SUPPLIER PANEL</p>
                        <h2>Supplier Dashboard</h2>
                    </div>

                    <div className="supplier-dashboard-user">
                        👤 {user.name}
                    </div>
                </div>

                <section className="supplier-welcome">
                    <p>WELCOME TO PLANTIVA</p>
                    <h2>Welcome, {user.name}!</h2>
                    <span>
                        Manage your plants, orders and business from one place.
                    </span>
                </section>

                <h2 className="supplier-section-title">
                    Manage Your Business
                </h2>

                <div className="supplier-grid">

                    <div className="supplier-option">
                        <div className="supplier-icon">🌿</div>
                        <h3>My Plants</h3>
                        <p>View and manage your listed plants.</p>
                        <button onClick={() => navigate("/supplier-plants")}>
                            View Plants →
                        </button>
                    </div>

                    <div className="supplier-option">
                        <div className="supplier-icon">🪴</div>
                        <h3>Add New Plant</h3>
                        <p>Add new plants with price and stock details.</p>
                        <button onClick={() => navigate("/add-plant")}>
                            Add Plant →
                        </button>
                    </div>

                    <div className="supplier-option">
                        <div className="supplier-icon">📦</div>
                        <h3>Manage Orders</h3>
                        <p>View customer orders and update order status.</p>
                        <button onClick={() => navigate("/supplier-orders")}>
                            View Orders →
                        </button>
                    </div>

                    <div className="supplier-option">
                        <div className="supplier-icon">🧾</div>
                        <h3>My Bills</h3>
                        <p>Check your bills and payment information.</p>
                        <button onClick={() => navigate("/supplier-bills")}>
                            View Bills →
                        </button>
                    </div>

                </div>

                <footer className="supplier-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>
        </div>
    );
}

// MY PLANTS PAGE
export function SupplierPlants() {
    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    const token = localStorage.getItem("plantivaSupplierToken");

    const [plants, setPlants] = useState([]);
    const [offers, setOffers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [editingPlant, setEditingPlant] = useState(null);

    const [editForm, setEditForm] = useState({
        plant_name: "",
        description: "",
        price: "",
        stock_quantity: "",
        offer_id: ""
    });

    const [newImage, setNewImage] = useState(null);
    const [saving, setSaving] = useState(false);

    // LOAD SUPPLIER PLANTS
    async function loadPlants() {
        try {
            setLoading(true);

            const response = await fetch(`${API}/supplier/plants`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.status === 401) {
                logoutSupplier(navigate);
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to load plants.");
                return;
            }

            setPlants(data.plants || []);
            setMessage("");

        } catch (error) {
            setMessage("Unable to connect to server.");
        } finally {
            setLoading(false);
        }
    }

    // LOAD ACTIVE OFFERS
    async function loadOffers() {
        try {
            const response = await fetch(`${API}/offers`);
            const data = await response.json();

            if (response.ok) {
                setOffers(data.offers || []);
            }
        } catch (error) {
            console.log("Unable to load offers:", error);
        }
    }

    useEffect(() => {
        if (user && user.role === "supplier" && token) {
            loadPlants();
            loadOffers();
        } else {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // OPEN EDIT FORM
    function startEdit(plant) {
        setEditingPlant(plant);

        setEditForm({
            plant_name: plant.plant_name || "",
            description: plant.description || "",
            price: plant.price ?? "",
            stock_quantity: plant.stock_quantity ?? "",
            offer_id: plant.offer_id ? String(plant.offer_id) : ""
        });

        setNewImage(null);
    }

    // HANDLE EDIT INPUTS
    function handleEditChange(e) {
        setEditForm({
            ...editForm,
            [e.target.name]: e.target.value
        });
    }

    // UPDATE PLANT
    async function saveEdit(e) {
        e.preventDefault();

        if (!editingPlant) return;

        try {
            setSaving(true);

            const formData = new FormData();

            formData.append("plant_name", editForm.plant_name);
            formData.append("description", editForm.description);
            formData.append("price", editForm.price);
            formData.append("stock_quantity", editForm.stock_quantity);
            formData.append("offer_id", editForm.offer_id);

            if (newImage) {
                formData.append("image", newImage);
            }

            const response = await fetch(
                `${API}/supplier/plants/${editingPlant._id}`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Unable to update plant.");
                return;
            }

            alert(data.message);
            setEditingPlant(null);
            setNewImage(null);
            loadPlants();

        } catch (error) {
            alert("Unable to connect to server.");
        } finally {
            setSaving(false);
        }
    }

    // DELETE PLANT
    async function deletePlant(plantId) {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this plant?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(
                `${API}/supplier/plants/${plantId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Unable to delete plant.");
                return;
            }

            alert(data.message);
            loadPlants();

        } catch (error) {
            alert("Unable to connect to server.");
        }
    }

    function handleLogout() {
        logoutSupplier(navigate);
    }

    if (!user || user.role !== "supplier" || !token) {
        return <LoginRequired />;
    }

    const statusStyle = {
        Approved: {
            background: "#e2f5e8",
            color: "#237342"
        },
        Pending: {
            background: "#fff2d6",
            color: "#9a6500"
        },
        Rejected: {
            background: "#fde5e5",
            color: "#b42318"
        }
    };

    return (
        <div className="supplier-layout">

            <SupplierSidebar
                user={user}
                active="plants"
                navigate={navigate}
                handleLogout={handleLogout}
            />

            <main className="supplier-dashboard-content">

                <div className="supplier-dashboard-topbar">
                    <div>
                        <p>SUPPLIER PANEL</p>
                        <h2>My Plants</h2>
                    </div>

                    <div className="supplier-dashboard-user">
                        👤 {user.name}
                    </div>
                </div>

                <section className="supplier-welcome">
                    <p>PLANT MANAGEMENT</p>
                    <h2>Your Plants</h2>
                    <span>
                        View your plants and check their approval status.
                    </span>
                </section>

                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "15px",
                    margin: "25px 0"
                }}>
                    <h2 className="supplier-section-title">
                        Plant List ({plants.length})
                    </h2>

                    <button
                        onClick={() => navigate("/add-plant")}
                        style={{
                            background: "#245b3d",
                            color: "white",
                            border: "none",
                            padding: "12px 20px",
                            borderRadius: "8px",
                            cursor: "pointer"
                        }}
                    >
                        + Add New Plant
                    </button>
                </div>

                {message && (
                    <p style={{ color: "#b42318" }}>{message}</p>
                )}

                {loading ? (
                    <p>Loading your plants...</p>
                ) : plants.length === 0 ? (
                    <div className="supplier-option">
                        <h3>No Plants Added Yet</h3>
                        <p>
                            Add your first plant. It will be sent to the
                            admin for approval before customers can see it.
                        </p>
                        <button onClick={() => navigate("/add-plant")}>
                            Add Your First Plant →
                        </button>
                    </div>
                ) : (
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                        gap: "22px"
                    }}>
                        {plants.map(plant => (
                            <div
                                key={plant._id}
                                style={{
                                    background: "white",
                                    borderRadius: "14px",
                                    overflow: "hidden",
                                    boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
                                    border: "1px solid #e5e7eb"
                                }}
                            >

                                {plant.image ? (
                                    <img
                                        src={`${API}${plant.image}`}
                                        alt={plant.plant_name}
                                        style={{
                                            width: "100%",
                                            height: "190px",
                                            objectFit: "cover"
                                        }}
                                    />
                                ) : (
                                    <div style={{
                                        height: "190px",
                                        display: "grid",
                                        placeItems: "center",
                                        background: "#eef4ed"
                                    }}>
                                        🌿 No Image
                                    </div>
                                )}

                                <div style={{ padding: "17px" }}>

                                    <span style={{
                                        ...(statusStyle[plant.status] || statusStyle.Pending),
                                        padding: "5px 11px",
                                        borderRadius: "20px",
                                        fontSize: "12px",
                                        fontWeight: "bold"
                                    }}>
                                        {plant.status || "Pending"}
                                    </span>

                                    <h3 style={{ margin: "13px 0 8px" }}>
                                        {plant.plant_name}
                                    </h3>

                                    <p style={{ color: "#666", fontSize: "14px" }}>
                                        {plant.description}
                                    </p>

                                    <p><strong>Price:</strong> ₹{plant.price}</p>
                                    <p><strong>Stock:</strong> {plant.stock_quantity}</p>

                                    {plant.status === "Pending" && (
                                        <p style={{ color: "#9a6500", fontSize: "13px" }}>
                                            Waiting for admin approval.
                                        </p>
                                    )}

                                    {plant.status === "Rejected" && (
                                        <p style={{ color: "#b42318", fontSize: "13px" }}>
                                            This plant was rejected by admin.
                                        </p>
                                    )}

                                    <div style={{
                                        display: "flex",
                                        gap: "9px",
                                        marginTop: "15px"
                                    }}>
                                        <button
                                            onClick={() => startEdit(plant)}
                                            style={{
                                                flex: 1,
                                                padding: "9px",
                                                background: "#245b3d",
                                                color: "white",
                                                border: "none",
                                                borderRadius: "7px",
                                                cursor: "pointer"
                                            }}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() => deletePlant(plant._id)}
                                            style={{
                                                flex: 1,
                                                padding: "9px",
                                                background: "#b42318",
                                                color: "white",
                                                border: "none",
                                                borderRadius: "7px",
                                                cursor: "pointer"
                                            }}
                                        >
                                            Delete
                                        </button>
                                    </div>

                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <footer className="supplier-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>

            {editingPlant && (
                <div style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(0,0,0,0.55)",
                    display: "grid",
                    placeItems: "center",
                    padding: "20px",
                    zIndex: 1000
                }}>
                    <form
                        onSubmit={saveEdit}
                        style={{
                            background: "white",
                            padding: "25px",
                            borderRadius: "14px",
                            width: "100%",
                            maxWidth: "480px",
                            maxHeight: "90vh",
                            overflowY: "auto"
                        }}
                    >
                        <h2>Edit Plant</h2>

                        <label>Plant Name</label>
                        <input
                            name="plant_name"
                            value={editForm.plant_name}
                            onChange={handleEditChange}
                            required
                            style={editInputStyle}
                        />

                        <label>Description</label>
                        <textarea
                            name="description"
                            value={editForm.description}
                            onChange={handleEditChange}
                            required
                            style={editInputStyle}
                        />

                        <label>Price</label>
                        <input
                            type="number"
                            name="price"
                            min="0.01"
                            step="0.01"
                            value={editForm.price}
                            onChange={handleEditChange}
                            required
                            style={editInputStyle}
                        />

                        <label>Stock Quantity</label>
                        <input
                            type="number"
                            name="stock_quantity"
                            min="0"
                            step="1"
                            value={editForm.stock_quantity}
                            onChange={handleEditChange}
                            required
                            style={editInputStyle}
                        />

                        <label>Select Offer (Optional)</label>
                        <select
                            name="offer_id"
                            value={editForm.offer_id}
                            onChange={handleEditChange}
                            style={editInputStyle}
                        >
                            <option value="">No Offer</option>

                            {offers.map(offer => (
                                <option key={offer._id} value={offer._id}>
                                    {offer.offer_name} - {
                                        offer.discount_type === "Percentage"
                                            ? `${offer.discount_value}% OFF`
                                            : `₹${offer.discount_value} OFF`
                                    }
                                </option>
                            ))}
                        </select>

                        <label>Change Plant Image (optional)</label>
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={e => setNewImage(e.target.files[0] || null)}
                            style={editInputStyle}
                        />

                        <p style={{ fontSize: "13px", color: "#777" }}>
                            After editing, the plant will go to admin for approval again.
                        </p>

                        <div style={{
                            display: "flex",
                            gap: "10px",
                            marginTop: "18px"
                        }}>
                            <button
                                type="submit"
                                disabled={saving}
                                style={{
                                    flex: 1,
                                    padding: "11px",
                                    background: "#245b3d",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "7px",
                                    cursor: "pointer"
                                }}
                            >
                                {saving ? "Saving..." : "Save Changes"}
                            </button>

                            <button
                                type="button"
                                onClick={() => setEditingPlant(null)}
                                style={{
                                    flex: 1,
                                    padding: "11px",
                                    background: "#ddd",
                                    border: "none",
                                    borderRadius: "7px",
                                    cursor: "pointer"
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

        </div>
    );
}

// COMMON INPUT STYLE
const editInputStyle = {
    width: "100%",
    padding: "10px",
    margin: "7px 0 15px",
    border: "1px solid #ccc",
    borderRadius: "7px",
    boxSizing: "border-box"
};

// ADD NEW PLANT PAGE
export function SupplierAddPlant() {
    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    const token = localStorage.getItem("plantivaSupplierToken");

    const [categories, setCategories] = useState([]);
    const [offers, setOffers] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [loadingOffers, setLoadingOffers] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [imageFile, setImageFile] = useState(null);

    const [form, setForm] = useState({
        plant_name: "",
        category_id: "",
        description: "",
        price: "",
        stock_quantity: "",
        offer_id: ""
    });

    // LOAD CATEGORIES AND OFFERS
    useEffect(() => {
        async function loadCategories() {
            try {
                const response = await fetch(`${API}/categories`);
                const data = await response.json();

                if (!response.ok) {
                    setMessage(data.message || "Unable to load categories.");
                    return;
                }

                setCategories(data.categories || []);

            } catch (error) {
                setMessage("Unable to connect to server while loading categories.");
            } finally {
                setLoadingCategories(false);
            }
        }

        async function loadOffers() {
            try {
                const response = await fetch(`${API}/offers`);
                const data = await response.json();

                if (!response.ok) {
                    console.log("Unable to load offers:", data.message);
                    return;
                }

                setOffers(data.offers || []);

            } catch (error) {
                console.log("Unable to load offers:", error);
            } finally {
                setLoadingOffers(false);
            }
        }

        if (user && user.role === "supplier" && token) {
            loadCategories();
            loadOffers();
        } else {
            setLoadingCategories(false);
            setLoadingOffers(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // HANDLE INPUTS
    function handleChange(e) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    // SUBMIT PLANT
    async function handleSubmit(e) {
        e.preventDefault();

        if (!imageFile) {
            setMessage("Please select a plant image.");
            return;
        }

        if (Number(form.price) <= 0) {
            setMessage("Price must be greater than zero.");
            return;
        }

        if (Number(form.stock_quantity) < 0) {
            setMessage("Stock quantity cannot be negative.");
            return;
        }

        try {
            setSaving(true);
            setMessage("");

            const formData = new FormData();

            formData.append("plant_name", form.plant_name);
            formData.append("category_id", form.category_id);
            formData.append("description", form.description);
            formData.append("price", form.price);
            formData.append("stock_quantity", form.stock_quantity);
            formData.append("offer_id", form.offer_id);
            formData.append("image", imageFile);

            const response = await fetch(`${API}/supplier/plants`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            if (response.status === 401) {
                logoutSupplier(navigate);
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to add plant.");
                return;
            }

            alert(
                data.message ||
                "Plant added successfully. Waiting for admin approval."
            );

            navigate("/supplier-plants");

        } catch (error) {
            setMessage("Unable to connect to server. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    function handleLogout() {
        logoutSupplier(navigate);
    }

    if (!user || user.role !== "supplier" || !token) {
        return <LoginRequired />;
    }

    const inputStyle = {
        width: "100%",
        padding: "12px",
        margin: "7px 0 18px",
        border: "1px solid #cbd5ce",
        borderRadius: "8px",
        boxSizing: "border-box",
        fontSize: "15px"
    };

    return (
        <div className="supplier-layout">

            <SupplierSidebar
                user={user}
                active="add"
                navigate={navigate}
                handleLogout={handleLogout}
            />

            <main className="supplier-dashboard-content">

                <div className="supplier-dashboard-topbar">
                    <div>
                        <p>SUPPLIER PANEL</p>
                        <h2>Add New Plant</h2>
                    </div>

                    <div className="supplier-dashboard-user">
                        👤 {user.name}
                    </div>
                </div>

                <section className="supplier-welcome">
                    <p>PLANT MANAGEMENT</p>
                    <h2>Add a New Plant</h2>
                    <span>
                        Enter the plant details below. Your plant will be sent
                        to the admin for approval.
                    </span>
                </section>

                <form
                    onSubmit={handleSubmit}
                    style={{
                        background: "white",
                        maxWidth: "720px",
                        margin: "25px auto",
                        padding: "28px",
                        borderRadius: "14px",
                        boxShadow: "0 4px 18px rgba(0,0,0,0.07)"
                    }}
                >

                    <label><strong>Plant Name</strong></label>
                    <input
                        style={inputStyle}
                        type="text"
                        name="plant_name"
                        placeholder="Enter plant name"
                        value={form.plant_name}
                        onChange={handleChange}
                        required
                    />

                    <label><strong>Plant Category</strong></label>
                    <select
                        style={inputStyle}
                        name="category_id"
                        value={form.category_id}
                        onChange={handleChange}
                        required
                        disabled={loadingCategories}
                    >
                        <option value="">
                            {loadingCategories
                                ? "Loading categories..."
                                : "Select category"}
                        </option>

                        {categories.map(category => (
                            <option key={category._id} value={category._id}>
                                {category.category_name}
                            </option>
                        ))}
                    </select>

                    {!loadingCategories && categories.length === 0 && (
                        <p style={{ color: "#a16207", marginTop: "-10px" }}>
                            No categories are available. Please ask the admin
                            to add a category first.
                        </p>
                    )}

                    <label><strong>Plant Description</strong></label>
                    <textarea
                        style={{
                            ...inputStyle,
                            minHeight: "110px",
                            resize: "vertical"
                        }}
                        name="description"
                        placeholder="Enter plant description"
                        value={form.description}
                        onChange={handleChange}
                        required
                    />

                    <label><strong>Price (₹)</strong></label>
                    <input
                        style={inputStyle}
                        type="number"
                        name="price"
                        placeholder="Enter plant price"
                        min="0.01"
                        step="0.01"
                        value={form.price}
                        onChange={handleChange}
                        required
                    />

                    <label><strong>Select Offer (Optional)</strong></label>
                    <select
                        style={inputStyle}
                        name="offer_id"
                        value={form.offer_id}
                        onChange={handleChange}
                        disabled={loadingOffers}
                    >
                        <option value="">
                            {loadingOffers ? "Loading offers..." : "No Offer"}
                        </option>

                        {offers.map(offer => (
                            <option key={offer._id} value={offer._id}>
                                {offer.offer_name} - {
                                    offer.discount_type === "Percentage"
                                        ? `${offer.discount_value}% OFF`
                                        : `₹${offer.discount_value} OFF`
                                }
                            </option>
                        ))}
                    </select>

                    {!loadingOffers && offers.length === 0 && (
                        <p style={{
                            color: "#777",
                            fontSize: "13px",
                            marginTop: "-10px"
                        }}>
                            No active offers are available right now.
                        </p>
                    )}

                    <label><strong>Available Stock</strong></label>
                    <input
                        style={inputStyle}
                        type="number"
                        name="stock_quantity"
                        placeholder="Enter available quantity"
                        min="0"
                        step="1"
                        value={form.stock_quantity}
                        onChange={handleChange}
                        required
                    />

                    <label><strong>Plant Image</strong></label>
                    <input
                        style={inputStyle}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={e => setImageFile(e.target.files[0] || null)}
                        required
                    />

                    <p style={{
                        color: "#777",
                        fontSize: "13px",
                        marginTop: "-10px"
                    }}>
                        Allowed formats: JPG, PNG, WEBP and GIF.
                        Maximum size: 5 MB.
                    </p>

                    {imageFile && (
                        <p style={{ color: "#245b3d", fontSize: "14px" }}>
                            Selected image: {imageFile.name}
                        </p>
                    )}

                    {message && (
                        <p style={{ color: "#b42318", margin: "12px 0" }}>
                            {message}
                        </p>
                    )}

                    <div style={{
                        display: "flex",
                        gap: "12px",
                        flexWrap: "wrap"
                    }}>
                        <button
                            type="submit"
                            disabled={
                                saving ||
                                loadingCategories ||
                                categories.length === 0
                            }
                            style={{
                                flex: 1,
                                minWidth: "150px",
                                padding: "13px",
                                background: "#245b3d",
                                color: "white",
                                border: "none",
                                borderRadius: "8px",
                                cursor: "pointer",
                                fontWeight: "bold"
                            }}
                        >
                            {saving ? "Adding Plant..." : "Submit Plant"}
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/supplier-plants")}
                            style={{
                                padding: "13px 22px",
                                background: "#e5e7eb",
                                color: "#333",
                                border: "none",
                                borderRadius: "8px",
                                cursor: "pointer"
                            }}
                        >
                            Cancel
                        </button>
                    </div>

                </form>

                <footer className="supplier-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>
        </div>
    );
}

export default SupplierDashboard;
