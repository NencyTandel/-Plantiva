
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ManageCustomers.css";

const API = "http://localhost:5000";

function ManageCustomers() {
    const navigate = useNavigate();

    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    const token = localStorage.getItem("plantivaAdminToken");

    function logout() {
        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaAdminToken");
        navigate("/admin-login");
    }

    async function loadCustomers() {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API}/admin/customers`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.status === 401) {
                logout();
                return;
            }

            if (!response.ok) {
                throw new Error(data.message || "Unable to load customers.");
            }

            setCustomers(data.customers || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!user || user.role !== "admin" || !token) {
            navigate("/admin-login");
            return;
        }

        loadCustomers();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function changeCustomerStatus(customer) {
        const newStatus =
            customer.status === "Blocked" ? "Approved" : "Blocked";

        const action =
            newStatus === "Blocked" ? "block" : "unblock";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} ${customer.name}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setSavingId(String(customer.id));
            setMessage("");
            setError("");

            const response = await fetch(`${API}/admin/customer-status`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    customerId: customer.id,
                    status: newStatus
                })
            });

            const data = await response.json();

            if (response.status === 401) {
                logout();
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update customer."
                );
            }

            setCustomers(previous =>
                previous.map(item =>
                    String(item.id) === String(customer.id)
                        ? { ...item, status: newStatus }
                        : item
                )
            );

            setMessage(data.message);

        } catch (err) {
            setError(err.message);
        } finally {
            setSavingId("");
        }
    }

    const filteredCustomers = useMemo(() => {
        const value = search.trim().toLowerCase();

        if (!value) {
            return customers;
        }

        return customers.filter(customer =>
            `${customer.name} ${customer.email} ${customer.phone}`
                .toLowerCase()
                .includes(value)
        );
    }, [customers, search]);

    const activeCount = customers.filter(
        customer => customer.status !== "Blocked"
    ).length;

    const blockedCount = customers.filter(
        customer => customer.status === "Blocked"
    ).length;

    if (!user || user.role !== "admin" || !token) {
        return null;
    }

    return (
        <div className="manage-customer-page">

            {/* SIDEBAR */}
            <aside className="manage-customer-sidebar">

                <div className="manage-customer-logo">
                    <h2>PLANTIVA<span>.</span></h2>
                    <p>ADMIN PANEL</p>
                </div>

                <p className="manage-customer-menu-title">MENU</p>

                <button
                    className="manage-customer-menu-item"
                    onClick={() => navigate("/admin-dashboard")}
                >
                    <span>⌂</span> Dashboard
                </button>

                <button
                    className="manage-customer-menu-item active"
                >
                    <span>👥</span> Manage Customers
                </button>

                <button
                    className="manage-customer-menu-item"
                    onClick={() => navigate("/manage-suppliers")}
                >
                    <span>👨‍🌾</span> Manage Suppliers
                </button>

                <button
                    className="manage-customer-menu-item"
                    onClick={() => navigate("/manage-categories")}
                >
                    <span>▦</span> Manage Categories
                </button>

                <button
                    className="manage-customer-menu-item"
                    onClick={() => navigate("/manage-plants")}
                >
                    <span>🌿</span> Manage Plants
                </button>

                <button
                    className="manage-customer-menu-item"
                    onClick={() => navigate("/manage-offers")}
                >
                    <span>🏷</span> Manage Offers
                </button>

                <button
                    className="manage-customer-menu-item"
                    onClick={() => navigate("/manage-orders")}
                >
                    <span>▤</span> Manage Orders
                </button>

                <div className="manage-customer-sidebar-bottom">
                    <p>🌱 Grow Green.<br />Live Better.</p>

                    <button onClick={logout}>
                        ↪ Logout
                    </button>
                </div>

            </aside>


            {/* MAIN CONTENT */}
            <main className="manage-customer-content">

                <div className="manage-customer-topbar">
                    <div>
                        <p>ADMINISTRATION</p>
                        <h2>Manage Customers</h2>
                    </div>

                    <div className="manage-customer-admin">
                        👤 {user.name}
                    </div>
                </div>


                {/* PAGE HEADING */}
                <section className="manage-customer-heading">
                    <div>
                        <p>CUSTOMER MANAGEMENT</p>
                        <h1>Registered Customers</h1>
                        <span>
                            View customer information and manage customer accounts.
                        </span>
                    </div>

                    <button
                        onClick={loadCustomers}
                        disabled={loading}
                    >
                        ↻ Refresh
                    </button>
                </section>


                {/* STATISTICS */}
                <section className="manage-customer-stats">

                    <div className="manage-customer-stat-card">
                        <div className="manage-customer-stat-icon">👥</div>
                        <div>
                            <p>Total Customers</p>
                            <h2>{customers.length}</h2>
                        </div>
                    </div>

                    <div className="manage-customer-stat-card">
                        <div className="manage-customer-stat-icon">✓</div>
                        <div>
                            <p>Active Customers</p>
                            <h2>{activeCount}</h2>
                        </div>
                    </div>

                    <div className="manage-customer-stat-card">
                        <div className="manage-customer-stat-icon">⊘</div>
                        <div>
                            <p>Blocked Customers</p>
                            <h2>{blockedCount}</h2>
                        </div>
                    </div>

                </section>


                {/* CUSTOMER TABLE */}
                <section className="manage-customer-table-section">

                    <div className="manage-customer-table-heading">
                        <div>
                            <h2>Customer Details</h2>
                            <p>All registered customer accounts</p>
                        </div>

                        <input
                            type="text"
                            placeholder="Search name, email or phone..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                    {message && (
                        <div className="manage-customer-success">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="manage-customer-error">
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <div className="manage-customer-empty">
                            Loading customers...
                        </div>
                    ) : filteredCustomers.length === 0 ? (
                        <div className="manage-customer-empty">
                            No customers found.
                        </div>
                    ) : (
                        <div className="manage-customer-table-wrapper">
                            <table className="manage-customer-table">

                                <thead>
                                    <tr>
                                        <th>Customer Name</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Address</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredCustomers.map(customer => (
                                        <tr key={String(customer.id)}>

                                            <td className="manage-customer-name">
                                                {customer.name || "—"}
                                            </td>

                                            <td>{customer.email || "—"}</td>

                                            <td>{customer.phone || "—"}</td>

                                            <td>{customer.address || "—"}</td>

                                            <td>
                                                <span
                                                    className={
                                                        customer.status === "Blocked"
                                                            ? "customer-status blocked"
                                                            : "customer-status approved"
                                                    }
                                                >
                                                    {customer.status === "Blocked"
                                                        ? "Blocked"
                                                        : "Active"}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    className={
                                                        customer.status === "Blocked"
                                                            ? "customer-action-btn unblock"
                                                            : "customer-action-btn block"
                                                    }
                                                    disabled={
                                                        savingId === String(customer.id)
                                                    }
                                                    onClick={() =>
                                                        changeCustomerStatus(customer)
                                                    }
                                                >
                                                    {savingId === String(customer.id)
                                                        ? "Please wait..."
                                                        : customer.status === "Blocked"
                                                            ? "Unblock"
                                                            : "Block"}
                                                </button>
                                            </td>

                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>
                    )}

                </section>


                <footer className="manage-customer-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>
        </div>
    );
}

export default ManageCustomers;
