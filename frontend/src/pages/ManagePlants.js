
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Auth.css";

function ManagePlants() {
    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    const token = localStorage.getItem("plantivaAdminToken");
    const API = "http://localhost:5000";

    const [plants, setPlants] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [filter, setFilter] = useState("All");

    // LOAD ALL PLANTS
    async function loadPlants() {
        try {
            const response = await fetch(`${API}/admin/plants`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.status === 401) {
                setMessage("Admin login expired. Please login again.");
                setLoading(false);
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to load plants.");
                setLoading(false);
                return;
            }

            setPlants(data.plants || []);
            setMessage("");

        } catch (error) {
            setMessage("Unable to connect to PLANTIVA server.");
        }

        setLoading(false);
    }

    useEffect(() => {
        if (user && user.role === "admin" && token) {
            loadPlants();
        } else {
            setLoading(false);
        }
    }, []);

    // APPROVE OR REJECT PLANT
    async function changePlantStatus(plantId, status) {
        const action = status === "Approved" ? "approve" : "reject";

        const confirmAction = window.confirm(
            `Are you sure you want to ${action} this plant?`
        );

        if (!confirmAction) {
            return;
        }

        setUpdatingId(plantId);
        setMessage("");

        try {
            const response = await fetch(`${API}/admin/plant-status`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    plantId: plantId,
                    status: status
                })
            });

            const data = await response.json();

            setMessage(data.message || "Request completed.");

            if (response.ok) {
                await loadPlants();
            }

        } catch (error) {
            setMessage("Unable to connect to PLANTIVA server.");
        }

        setUpdatingId(null);
    }

    // LOGOUT
    function handleLogout() {
        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaAdminToken");
        navigate("/");
    }

    // ADMIN LOGIN CHECK
    if (!user || user.role !== "admin" || !token) {
        return (
            <div className="auth-page">
                <div className="auth-box">
                    <h2>Admin Login Required</h2>
                    <button onClick={() => navigate("/admin-login")}>
                        Go to Admin Login
                    </button>
                </div>
            </div>
        );
    }

    // FILTER PLANTS
    const filteredPlants = plants.filter(plant => {
        if (filter === "All") {
            return true;
        }

        return plant.status === filter;
    });

    // IMAGE URL
    function getImageURL(image) {
        if (!image) {
            return "";
        }

        if (image.startsWith("http")) {
            return image;
        }

        return `${API}${image.startsWith("/") ? "" : "/"}${image}`;
    }

    return (
        <div className="admin-layout">

            {/* SIDEBAR */}
            <aside className="admin-sidebar">

                <div className="admin-sidebar-logo">
                    <h2>PLANTIVA<span>.</span></h2>
                    <p>ADMIN PANEL</p>
                </div>

                <p className="admin-menu-title">MENU</p>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/admin-dashboard")}
                >
                    <span>⌂</span> Dashboard
                </button>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/manage-suppliers")}
                >
                    <span>♙</span> Manage Suppliers
                </button>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/manage-categories")}
                >
                    <span>♧</span> Manage Categories
                </button>

                <button
                    className="admin-menu-item active"
                    onClick={() => navigate("/manage-plants")}
                >
                    <span>🌿</span> Manage Plants
                </button>

                <button className="admin-menu-item" disabled>
                    <span>▤</span> Manage Orders
                    <small>Soon</small>
                </button>

                <button className="admin-menu-item" disabled>
                    <span>％</span> Manage Offers
                    <small>Soon</small>
                </button>

                <div className="admin-sidebar-bottom">
                    <div className="admin-sidebar-message">
                        🌱 Grow Green.<br />
                        Live Better.
                    </div>

                    <button
                        className="admin-logout"
                        onClick={handleLogout}
                    >
                        ↪ Logout
                    </button>
                </div>

            </aside>

            {/* MAIN CONTENT */}
            <main className="admin-dashboard-content">

                <div className="admin-topbar">
                    <div>
                        <p>ADMINISTRATION</p>
                        <h2>Manage Plants</h2>
                    </div>

                    <div className="admin-user">
                        👤 {user.name}
                    </div>
                </div>

                <section className="admin-welcome">
                    <p>PLANTIVA PLANT MANAGEMENT</p>
                    <h1>Manage Plants</h1>
                    <span>
                        Review plants submitted by suppliers and approve
                        or reject them.
                    </span>
                </section>

                {/* PLANT COUNTS */}
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "15px",
                    marginBottom: "25px"
                }}>

                    <div style={countCardStyle}>
                        <h3>{plants.length}</h3>
                        <p>Total Plants</p>
                    </div>

                    <div style={countCardStyle}>
                        <h3>
                            {plants.filter(p => p.status === "Pending").length}
                        </h3>
                        <p>Pending Plants</p>
                    </div>

                    <div style={countCardStyle}>
                        <h3>
                            {plants.filter(p => p.status === "Approved").length}
                        </h3>
                        <p>Approved Plants</p>
                    </div>

                    <div style={countCardStyle}>
                        <h3>
                            {plants.filter(p => p.status === "Rejected").length}
                        </h3>
                        <p>Rejected Plants</p>
                    </div>

                </div>

                {/* FILTER AND REFRESH */}
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginBottom: "20px"
                }}>

                    <h2 className="admin-section-title">
                        Supplier Submitted Plants
                    </h2>

                    <div style={{
                        display: "flex",
                        gap: "10px",
                        flexWrap: "wrap"
                    }}>

                        <select
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            style={selectStyle}
                        >
                            <option value="All">All Plants</option>
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                        </select>

                        <button
                            onClick={() => {
                                setLoading(true);
                                loadPlants();
                            }}
                            style={refreshButtonStyle}
                        >
                            Refresh
                        </button>

                    </div>
                </div>

                {message && (
                    <p style={{
                        padding: "12px",
                        background: "#edf4ee",
                        color: "#234d36",
                        borderRadius: "7px",
                        marginBottom: "18px"
                    }}>
                        {message}
                    </p>
                )}

                {/* PLANTS LIST */}
                {loading ? (
                    <p>Loading plants...</p>
                ) : filteredPlants.length === 0 ? (
                    <div style={emptyStyle}>
                        <h3>No plants found</h3>
                        <p>
                            There are no plants in this category yet.
                        </p>
                    </div>
                ) : (

                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                        gap: "20px"
                    }}>

                        {filteredPlants.map(plant => (

                            <div
                                key={plant._id}
                                style={plantCardStyle}
                            >

                                {plant.image ? (
                                    <img
                                        src={getImageURL(plant.image)}
                                        alt={plant.plant_name}
                                        style={plantImageStyle}
                                        onError={(e) => {
                                            e.target.style.display = "none";
                                        }}
                                    />
                                ) : (
                                    <div style={noImageStyle}>
                                        No Image Available
                                    </div>
                                )}

                                <div style={{ padding: "18px" }}>

                                    <h3 style={{
                                        color: "#234d36",
                                        marginTop: "0"
                                    }}>
                                        {plant.plant_name}
                                    </h3>

                                    <p>
                                        <strong>Category:</strong>{" "}
                                        {plant.category_name || "Unknown"}
                                    </p>

                                    <p>
                                        <strong>Supplier:</strong>{" "}
                                        {plant.supplier_name || "Unknown"}
                                    </p>

                                    <p>
                                        <strong>Price:</strong>{" "}
                                        ₹{plant.price}
                                    </p>

                                    <p>
                                        <strong>Stock:</strong>{" "}
                                        {plant.stock_quantity}
                                    </p>

                                    <p>
                                        <strong>Description:</strong>{" "}
                                        {plant.description || "-"}
                                    </p>

                                    <p>
                                        <strong>Status:</strong>{" "}
                                        <span style={{
                                            color:
                                                plant.status === "Approved"
                                                    ? "green"
                                                    : plant.status === "Rejected"
                                                        ? "#c0392b"
                                                        : "#c58a16",
                                            fontWeight: "bold"
                                        }}>
                                            {plant.status}
                                        </span>
                                    </p>

                                    {plant.status === "Pending" && (
                                        <div style={{
                                            display: "flex",
                                            gap: "10px",
                                            marginTop: "18px"
                                        }}>

                                            <button
                                                disabled={updatingId === plant._id}
                                                onClick={() =>
                                                    changePlantStatus(
                                                        plant._id,
                                                        "Approved"
                                                    )
                                                }
                                                style={approveButtonStyle}
                                            >
                                                {updatingId === plant._id
                                                    ? "Please wait..."
                                                    : "Approve"}
                                            </button>

                                            <button
                                                disabled={updatingId === plant._id}
                                                onClick={() =>
                                                    changePlantStatus(
                                                        plant._id,
                                                        "Rejected"
                                                    )
                                                }
                                                style={rejectButtonStyle}
                                            >
                                                Reject
                                            </button>

                                        </div>
                                    )}

                                </div>

                            </div>

                        ))}

                    </div>
                )}

            </main>
        </div>
    );
}

const countCardStyle = {
    background: "white",
    padding: "20px",
    borderRadius: "10px",
    boxShadow: "0 3px 12px rgba(0,0,0,0.05)"
};

const selectStyle = {
    padding: "10px",
    border: "1px solid #ccc",
    borderRadius: "6px"
};

const refreshButtonStyle = {
    background: "#234d36",
    color: "white",
    border: "none",
    padding: "10px 18px",
    borderRadius: "6px",
    cursor: "pointer"
};

const plantCardStyle = {
    background: "white",
    borderRadius: "12px",
    overflow: "hidden",
    boxShadow: "0 3px 15px rgba(0,0,0,0.07)"
};

const plantImageStyle = {
    width: "100%",
    height: "190px",
    objectFit: "cover",
    background: "#f3f3f3"
};

const noImageStyle = {
    height: "190px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#edf4ee",
    color: "#234d36"
};

const emptyStyle = {
    background: "white",
    padding: "35px",
    borderRadius: "10px",
    textAlign: "center"
};

const approveButtonStyle = {
    flex: 1,
    background: "#234d36",
    color: "white",
    border: "none",
    padding: "10px",
    borderRadius: "6px",
    cursor: "pointer"
};

const rejectButtonStyle = {
    flex: 1,
    background: "#c94c4c",
    color: "white",
    border: "none",
    padding: "10px",
    borderRadius: "6px",
    cursor: "pointer"
};

export default ManagePlants;
