
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function ManageOffers() {
    const navigate = useNavigate();

    const [offers, setOffers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState({
        offer_name: "",
        description: "",
        discount_type: "Percentage",
        discount_value: "",
        start_date: "",
        end_date: "",
        status: "Active"
    });

    const token = localStorage.getItem("plantivaAdminToken");

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem("plantivaUser") || "null");

        if (!user || user.role !== "admin" || !token) {
            navigate("/admin-login");
            return;
        }

        loadOffers();
    }, []);

    async function loadOffers() {
        try {
            setLoading(true);

            const response = await fetch("http://localhost:5000/admin/offers", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to load offers.");
                return;
            }

            setOffers(data.offers || []);

        } catch (error) {
            setMessage("Unable to connect to PLANTIVA server.");
        } finally {
            setLoading(false);
        }
    }

    function handleChange(e) {
        const { name, value } = e.target;

        setForm({
            ...form,
            [name]: value
        });
    }

    function resetForm() {
        setForm({
            offer_name: "",
            description: "",
            discount_type: "Percentage",
            discount_value: "",
            start_date: "",
            end_date: "",
            status: "Active"
        });

        setEditingId(null);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setMessage("");

        if (
            !form.offer_name.trim() ||
            !form.discount_value ||
            !form.start_date ||
            !form.end_date
        ) {
            setMessage("Please fill all required fields.");
            return;
        }

        if (Number(form.discount_value) <= 0) {
            setMessage("Discount value must be greater than zero.");
            return;
        }

        if (
            form.discount_type === "Percentage" &&
            Number(form.discount_value) > 100
        ) {
            setMessage("Percentage discount cannot exceed 100%.");
            return;
        }

        if (form.end_date < form.start_date) {
            setMessage("End date cannot be before start date.");
            return;
        }

        try {
            const url = editingId
                ? `http://localhost:5000/admin/offers/${editingId}`
                : "http://localhost:5000/admin/offers";

            const response = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...form,
                    discount_value: Number(form.discount_value)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to save offer.");
                return;
            }

            setMessage(data.message);
            resetForm();
            loadOffers();

        } catch (error) {
            setMessage("Unable to connect to PLANTIVA server.");
        }
    }

    function handleEdit(offer) {
        setEditingId(offer._id);

        setForm({
            offer_name: offer.offer_name || "",
            description: offer.description || "",
            discount_type: offer.discount_type || "Percentage",
            discount_value: offer.discount_value || "",
            start_date: offer.start_date
                ? new Date(offer.start_date).toISOString().slice(0, 10)
                : "",
            end_date: offer.end_date
                ? new Date(offer.end_date).toISOString().slice(0, 10)
                : "",
            status: offer.status || "Active"
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this offer?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(
                `http://localhost:5000/admin/offers/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            setMessage(data.message || "Unable to delete offer.");

            if (response.ok) {
                loadOffers();
            }

        } catch (error) {
            setMessage("Unable to connect to PLANTIVA server.");
        }
    }

    function logout() {
        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaAdminToken");
        navigate("/admin-login");
    }

    const inputStyle = {
        width: "100%",
        padding: "12px",
        border: "1px solid #d5dfd5",
        borderRadius: "8px",
        marginTop: "7px",
        marginBottom: "16px",
        fontSize: "14px",
        boxSizing: "border-box"
    };

    const buttonStyle = {
        padding: "10px 18px",
        border: "none",
        borderRadius: "7px",
        cursor: "pointer",
        fontWeight: "600"
    };

    return (
        <div style={{
            minHeight: "100vh",
            background: "#f3f7f1",
            fontFamily: "Arial, sans-serif",
            color: "#243b2c"
        }}>

            <header style={{
                background: "#234d36",
                color: "white",
                padding: "18px 5%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px"
            }}>
                <h2 style={{ margin: 0 }}>🌿 PLANTIVA Admin</h2>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button
                        style={{ ...buttonStyle, background: "white", color: "#234d36" }}
                        onClick={() => navigate("/admin-dashboard")}
                    >
                        Dashboard
                    </button>

                    <button
                        style={{ ...buttonStyle, background: "#c86f4a", color: "white" }}
                        onClick={logout}
                    >
                        Logout
                    </button>
                </div>
            </header>

            <main style={{
                maxWidth: "1100px",
                margin: "30px auto",
                padding: "0 18px"
            }}>

                <h1 style={{ marginBottom: "8px" }}>Manage Offers</h1>

                <p style={{ color: "#647568", marginTop: 0 }}>
                    Add and manage discounts for PLANTIVA plants.
                </p>

                <section style={{
                    background: "white",
                    padding: "25px",
                    borderRadius: "14px",
                    boxShadow: "0 3px 15px rgba(0,0,0,0.06)",
                    marginTop: "25px"
                }}>

                    <h2 style={{ marginTop: 0 }}>
                        {editingId ? "Edit Offer" : "Add New Offer"}
                    </h2>

                    {message && (
                        <p style={{
                            padding: "12px",
                            borderRadius: "7px",
                            background: "#edf5eb",
                            color: "#234d36"
                        }}>
                            {message}
                        </p>
                    )}

                    <form onSubmit={handleSubmit}>

                        <label>Offer Name *</label>
                        <input
                            style={inputStyle}
                            type="text"
                            name="offer_name"
                            placeholder="Example: Summer Sale"
                            value={form.offer_name}
                            onChange={handleChange}
                            required
                        />

                        <label>Description</label>
                        <textarea
                            style={{ ...inputStyle, minHeight: "85px" }}
                            name="description"
                            placeholder="Enter offer details"
                            value={form.description}
                            onChange={handleChange}
                        />

                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                            gap: "15px"
                        }}>

                            <div>
                                <label>Discount Type *</label>
                                <select
                                    style={inputStyle}
                                    name="discount_type"
                                    value={form.discount_type}
                                    onChange={handleChange}
                                >
                                    <option value="Percentage">Percentage (%)</option>
                                    <option value="Fixed">Fixed Amount (₹)</option>
                                </select>
                            </div>

                            <div>
                                <label>
                                    Discount Value *
                                    {form.discount_type === "Percentage" ? " (%)" : " (₹)"}
                                </label>
                                <input
                                    style={inputStyle}
                                    type="number"
                                    name="discount_value"
                                    min="0.01"
                                    step="0.01"
                                    placeholder="Enter discount"
                                    value={form.discount_value}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div>
                                <label>Start Date *</label>
                                <input
                                    style={inputStyle}
                                    type="date"
                                    name="start_date"
                                    value={form.start_date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div>
                                <label>End Date *</label>
                                <input
                                    style={inputStyle}
                                    type="date"
                                    name="end_date"
                                    value={form.end_date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div>
                                <label>Status</label>
                                <select
                                    style={inputStyle}
                                    name="status"
                                    value={form.status}
                                    onChange={handleChange}
                                >
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                            </div>

                        </div>

                        <button
                            type="submit"
                            style={{
                                ...buttonStyle,
                                background: "#234d36",
                                color: "white",
                                marginRight: "10px"
                            }}
                        >
                            {editingId ? "Update Offer" : "Add Offer"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                style={{
                                    ...buttonStyle,
                                    background: "#e5e9e4",
                                    color: "#243b2c"
                                }}
                            >
                                Cancel
                            </button>
                        )}

                    </form>
                </section>

                <section style={{ marginTop: "35px" }}>

                    <h2>All Offers</h2>

                    {loading ? (
                        <p>Loading offers...</p>
                    ) : offers.length === 0 ? (
                        <p>No offers added yet.</p>
                    ) : (

                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                            gap: "20px"
                        }}>

                            {offers.map(offer => (
                                <div
                                    key={offer._id}
                                    style={{
                                        background: "white",
                                        padding: "20px",
                                        borderRadius: "12px",
                                        boxShadow: "0 3px 12px rgba(0,0,0,0.06)"
                                    }}
                                >
                                    <div style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        gap: "10px"
                                    }}>
                                        <h3 style={{ marginTop: 0 }}>
                                            {offer.offer_name}
                                        </h3>

                                        <span style={{
                                            color: offer.status === "Active"
                                                ? "#23733c"
                                                : "#a14b3b",
                                            fontWeight: "bold"
                                        }}>
                                            {offer.status}
                                        </span>
                                    </div>

                                    <h2 style={{ color: "#c86f4a" }}>
                                        {offer.discount_type === "Percentage"
                                            ? `${offer.discount_value}% OFF`
                                            : `₹${offer.discount_value} OFF`}
                                    </h2>

                                    <p>{offer.description || "No description"}</p>

                                    <p>
                                        <strong>Start:</strong>{" "}
                                        {new Date(offer.start_date).toLocaleDateString()}
                                    </p>

                                    <p>
                                        <strong>End:</strong>{" "}
                                        {new Date(offer.end_date).toLocaleDateString()}
                                    </p>

                                    <div style={{
                                        display: "flex",
                                        gap: "10px",
                                        marginTop: "18px"
                                    }}>
                                        <button
                                            style={{
                                                ...buttonStyle,
                                                background: "#234d36",
                                                color: "white"
                                            }}
                                            onClick={() => handleEdit(offer)}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            style={{
                                                ...buttonStyle,
                                                background: "#c86f4a",
                                                color: "white"
                                            }}
                                            onClick={() => handleDelete(offer._id)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}

                        </div>
                    )}

                </section>

            </main>
        </div>
    );
}

export default ManageOffers;
