
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ManageSuppliers.css";

function ManageSuppliers() {

    const navigate = useNavigate();

    const [suppliers, setSuppliers] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);

    const token = localStorage.getItem("plantivaAdminToken");

    async function loadSuppliers() {
        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                "http://localhost:5000/admin/pending-suppliers",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.ok) {
                setSuppliers(data.suppliers);
            } else {
                setMessage(data.message);

                if (response.status === 401) {
                    localStorage.removeItem("plantivaUser");
                    localStorage.removeItem("plantivaAdminToken");
                    navigate("/admin-login");
                }
            }

        } catch (error) {
            setMessage("Unable to connect to server!");
        }

        setLoading(false);
    }

    async function updateSupplier(supplierId, status) {

        const confirmation = window.confirm(
            `Are you sure you want to ${status.toLowerCase()} this supplier?`
        );

        if (!confirmation) return;

        try {
            const response = await fetch(
                "http://localhost:5000/admin/supplier-status",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        supplierId: supplierId,
                        status: status
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                alert(data.message);
                loadSuppliers();
            } else {
                alert(data.message);

                if (response.status === 401) {
                    localStorage.removeItem("plantivaUser");
                    localStorage.removeItem("plantivaAdminToken");
                    navigate("/admin-login");
                }
            }

        } catch (error) {
            alert("Unable to connect to server!");
        }
    }

    function handleLogout() {
        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaAdminToken");
        navigate("/");
    }

    useEffect(() => {
        const user = JSON.parse(
            localStorage.getItem("plantivaUser") || "null"
        );

        if (!user || user.role !== "admin" || !token) {
            navigate("/admin-login");
            return;
        }

        loadSuppliers();
    }, []);

    return (
        <div className="manage-layout">

            <aside className="manage-sidebar">

                <div className="manage-sidebar-logo">
                    <h2>PLANTIVA<span>.</span></h2>
                    <p>ADMIN PANEL</p>
                </div>

                <p className="manage-menu-title">MENU</p>

                <button
                    className="manage-menu-item"
                    onClick={() => navigate("/admin-dashboard")}
                >
                    <span>⌂</span> Dashboard
                </button>

                <button className="manage-menu-item active">
                    <span>♙</span> Manage Suppliers
                </button>

                <button className="manage-menu-item" disabled>
                    <span>♧</span> Manage Customers
                    <small>Soon</small>
                </button>

                <button className="manage-menu-item" disabled>
                    <span>▦</span> Manage Categories
                    <small>Soon</small>
                </button>

                <button className="manage-menu-item" disabled>
                    <span>🌿</span> Manage Plants
                    <small>Soon</small>
                </button>

                <button className="manage-menu-item" disabled>
                    <span>▤</span> Manage Orders
                    <small>Soon</small>
                </button>

                <button className="manage-menu-item" disabled>
                    <span>％</span> Manage Offers
                    <small>Soon</small>
                </button>

                <div className="manage-sidebar-bottom">
                    <div className="manage-sidebar-message">
                        🌱 Grow Green.<br />Live Better.
                    </div>

                    <button
                        className="manage-sidebar-logout"
                        onClick={handleLogout}
                    >
                        ↪ Logout
                    </button>
                </div>

            </aside>

            <main className="manage-content">

                <div className="manage-heading">
                    <div>
                        <p>ADMINISTRATION</p>
                        <h2>Manage Suppliers</h2>
                        <span>
                            Review supplier registrations and manage approvals.
                        </span>
                    </div>

                    <button
                        className="refresh-btn"
                        onClick={loadSuppliers}
                    >
                        ↻ Refresh
                    </button>
                </div>

                <div className="supplier-count">
                    <h3>{suppliers.length}</h3>
                    <p>Pending Supplier Registrations</p>
                </div>

                <div className="supplier-table-card">

                    <h3>Supplier Requests</h3>

                    {loading ? (

                        <p className="table-message">
                            Loading suppliers...
                        </p>

                    ) : message ? (

                        <p className="table-message error-text">
                            {message}
                        </p>

                    ) : suppliers.length === 0 ? (

                        <div className="empty-message">
                            <div>🌿</div>
                            <h3>No Pending Requests</h3>
                            <p>
                                There are no supplier registrations waiting for approval.
                            </p>
                        </div>

                    ) : (

                        <div className="table-scroll">

                            <table className="manage-table">

                                <thead>
                                    <tr>
                                        <th>Supplier Name</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Address</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {suppliers.map(supplier => (

                                        <tr key={supplier.id}>

                                            <td className="supplier-name">
                                                {supplier.name}
                                            </td>

                                            <td>{supplier.email}</td>
                                            <td>{supplier.phone}</td>
                                            <td>{supplier.address}</td>

                                            <td>
                                                <span className="pending-label">
                                                    {supplier.status}
                                                </span>
                                            </td>

                                            <td className="action-buttons">

                                                <button
                                                    className="approve-btn"
                                                    onClick={() => updateSupplier(
                                                        supplier.id,
                                                        "Approved"
                                                    )}
                                                >
                                                    Approve
                                                </button>

                                                <button
                                                    className="reject-btn"
                                                    onClick={() => updateSupplier(
                                                        supplier.id,
                                                        "Rejected"
                                                    )}
                                                >
                                                    Reject
                                                </button>

                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    )}

                </div>

                <footer className="manage-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>

        </div>
    );
}

export default ManageSuppliers;


