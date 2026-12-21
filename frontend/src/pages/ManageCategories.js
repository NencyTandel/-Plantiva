
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Auth.css";

function ManageCategories() {
    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    const token = localStorage.getItem("plantivaAdminToken");

    const [categories, setCategories] = useState([]);
    const [categoryName, setCategoryName] = useState("");
    const [description, setDescription] = useState("");
    const [editId, setEditId] = useState(null);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const API = "http://localhost:5000";

    // LOAD CATEGORIES
    async function loadCategories() {
        try {
            const response = await fetch(`${API}/admin/categories`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.status === 401) {
                setMessage("Admin login expired. Please login again.");
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to load categories.");
                return;
            }

            setCategories(data.categories || []);

        } catch (error) {
            setMessage("Unable to connect to server.");
        }
    }

    useEffect(() => {
        if (user && user.role === "admin" && token) {
            loadCategories();
        }
    }, []);

    // ADD OR UPDATE CATEGORY
    async function handleSubmit(e) {
        e.preventDefault();

        if (!categoryName.trim()) {
            setMessage("Please enter category name.");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const url = editId
                ? `${API}/admin/categories/${editId}`
                : `${API}/admin/categories`;

            const method = editId ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    category_name: categoryName,
                    description: description
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Something went wrong.");
                setLoading(false);
                return;
            }

            setMessage(data.message);

            setCategoryName("");
            setDescription("");
            setEditId(null);

            await loadCategories();

        } catch (error) {
            setMessage("Unable to connect to server.");
        }

        setLoading(false);
    }

    // EDIT CATEGORY
    function handleEdit(category) {
        setEditId(category._id);
        setCategoryName(category.category_name);
        setDescription(category.description || "");
        setMessage("");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    // CANCEL EDIT
    function cancelEdit() {
        setEditId(null);
        setCategoryName("");
        setDescription("");
        setMessage("");
    }

    // DELETE CATEGORY
    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this category?"
        );

        if (!confirmDelete) {
            return;
        }

        try {
            const response = await fetch(
                `${API}/admin/categories/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            setMessage(data.message);

            if (response.ok) {
                await loadCategories();
            }

        } catch (error) {
            setMessage("Unable to connect to server.");
        }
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
                    className="admin-menu-item active"
                    onClick={() => navigate("/manage-categories")}
                >
                    <span>♧</span> Manage Categories
                </button>

                <button className="admin-menu-item" disabled>
                    <span>🌿</span> Manage Plants
                    <small>Soon</small>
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
                        <h2>Manage Categories</h2>
                    </div>

                    <div className="admin-user">
                        👤 {user.name}
                    </div>
                </div>

                <section className="admin-welcome">
                    <p>PLANTIVA CATEGORY MANAGEMENT</p>
                    <h1>Manage Categories</h1>
                    <span>
                        Add and manage plant categories for your website.
                    </span>
                </section>

                {/* CATEGORY FORM */}
                <div style={{
                    background: "white",
                    padding: "25px",
                    borderRadius: "12px",
                    marginBottom: "30px",
                    boxShadow: "0 3px 15px rgba(0,0,0,0.06)"
                }}>

                    <h2 style={{ color: "#234d36", marginBottom: "20px" }}>
                        {editId ? "Edit Category" : "Add New Category"}
                    </h2>

                    <form onSubmit={handleSubmit}>

                        <div style={{ marginBottom: "15px" }}>
                            <label>Category Name</label>

                            <input
                                type="text"
                                placeholder="Enter category name"
                                value={categoryName}
                                onChange={(e) =>
                                    setCategoryName(e.target.value)
                                }
                                required
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    marginTop: "8px",
                                    border: "1px solid #ccc",
                                    borderRadius: "7px",
                                    boxSizing: "border-box"
                                }}
                            />
                        </div>

                        <div style={{ marginBottom: "15px" }}>
                            <label>Description</label>

                            <textarea
                                placeholder="Enter category description"
                                value={description}
                                onChange={(e) =>
                                    setDescription(e.target.value)
                                }
                                rows="4"
                                style={{
                                    width: "100%",
                                    padding: "12px",
                                    marginTop: "8px",
                                    border: "1px solid #ccc",
                                    borderRadius: "7px",
                                    boxSizing: "border-box"
                                }}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                background: "#234d36",
                                color: "white",
                                padding: "12px 25px",
                                border: "none",
                                borderRadius: "7px",
                                cursor: "pointer",
                                marginRight: "10px"
                            }}
                        >
                            {loading
                                ? "Please wait..."
                                : editId
                                    ? "Update Category"
                                    : "Add Category"}
                        </button>

                        {editId && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                                style={{
                                    padding: "12px 25px",
                                    border: "1px solid #777",
                                    borderRadius: "7px",
                                    cursor: "pointer"
                                }}
                            >
                                Cancel
                            </button>
                        )}

                    </form>

                    {message && (
                        <p style={{
                            marginTop: "15px",
                            color: "#234d36",
                            fontWeight: "bold"
                        }}>
                            {message}
                        </p>
                    )}

                </div>

                {/* CATEGORY LIST */}
                <h2 className="admin-section-title">
                    All Categories ({categories.length})
                </h2>

                <div style={{
                    background: "white",
                    padding: "20px",
                    borderRadius: "12px",
                    overflowX: "auto"
                }}>

                    <table style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        textAlign: "left"
                    }}>

                        <thead>
                            <tr style={{
                                background: "#edf4ee",
                                color: "#234d36"
                            }}>
                                <th style={{ padding: "15px" }}>No.</th>
                                <th style={{ padding: "15px" }}>Category Name</th>
                                <th style={{ padding: "15px" }}>Description</th>
                                <th style={{ padding: "15px" }}>Status</th>
                                <th style={{ padding: "15px" }}>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {categories.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="5"
                                        style={{
                                            padding: "25px",
                                            textAlign: "center"
                                        }}
                                    >
                                        No categories added yet.
                                    </td>
                                </tr>
                            ) : (
                                categories.map((category, index) => (
                                    <tr
                                        key={category._id}
                                        style={{
                                            borderBottom: "1px solid #eee"
                                        }}
                                    >
                                        <td style={{ padding: "15px" }}>
                                            {index + 1}
                                        </td>

                                        <td style={{ padding: "15px" }}>
                                            {category.category_name}
                                        </td>

                                        <td style={{ padding: "15px" }}>
                                            {category.description || "-"}
                                        </td>

                                        <td style={{ padding: "15px" }}>
                                            {category.status || "Active"}
                                        </td>

                                        <td style={{ padding: "15px" }}>
                                            <button
                                                onClick={() => handleEdit(category)}
                                                style={{
                                                    background: "#e5a83b",
                                                    color: "white",
                                                    border: "none",
                                                    padding: "8px 12px",
                                                    borderRadius: "5px",
                                                    cursor: "pointer",
                                                    marginRight: "8px"
                                                }}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                onClick={() =>
                                                    handleDelete(category._id)
                                                }
                                                style={{
                                                    background: "#c94c4c",
                                                    color: "white",
                                                    border: "none",
                                                    padding: "8px 12px",
                                                    borderRadius: "5px",
                                                    cursor: "pointer"
                                                }}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>

                    </table>

                </div>

            </main>
        </div>
    );
}

export default ManageCategories;
