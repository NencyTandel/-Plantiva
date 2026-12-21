
import React from "react";
import { useNavigate } from "react-router-dom";
import "./Auth.css";

function AdminDashboard() {
    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    function handleLogout() {
        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaAdminToken");
        navigate("/");
    }

    if (!user || user.role !== "admin") {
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

            <aside className="admin-sidebar">

                <div className="admin-sidebar-logo">
                    <h2>PLANTIVA<span>.</span></h2>
                    <p>ADMIN PANEL</p>
                </div>

                <p className="admin-menu-title">MENU</p>

                <button
                    className="admin-menu-item active"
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
                      onClick={() => navigate("/manage-customers")}
                >
                  <span>👥</span> Manage Customers
                </button>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/manage-categories")}
                >
                    <span>▦</span> Manage Categories
                </button>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/manage-plants")}
                >
                    <span>🌿</span> Manage Plants
                </button>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/manage-orders")}
                >
                    <span>▤</span> Manage Orders
                </button>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/manage-offers")}
                >
                    <span>🎁</span> Manage Offers
                </button>

                <button onClick={() => navigate("/admin-reviews")}>
    Customer Reviews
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

            <main className="admin-dashboard-content">

                <div className="admin-topbar">
                    <div>
                        <p>ADMINISTRATION</p>
                        <h2>Admin Dashboard</h2>
                    </div>

                    <div className="admin-user">
                        👤 {user.name}
                    </div>
                </div>

                <section className="admin-welcome">
                    <p>WELCOME TO PLANTIVA</p>
                    <h1>Hello, {user.name}!</h1>
                    <span>
                        Manage your plant shopping website from one place.
                    </span>
                </section>

                <h2 className="admin-section-title">
                    Manage Your Website
                </h2>

                <div className="admin-dashboard-grid">

                    <div className="admin-dashboard-card">
                        <span>♙</span>
                        <h3>Manage Suppliers</h3>
                        <p>
                            Review and approve supplier registrations.
                        </p>
                        <button
                            onClick={() => navigate("/manage-suppliers")}
                        >
                            Manage Suppliers →
                        </button>
                    </div>

                    <div className="admin-dashboard-card">
                         <span>👥</span>
                           <h3>Manage Customers</h3>
                        <p>
                          View and manage registered customer accounts.
                        </p>
                        <button
                        onClick={() => navigate("/manage-customers")}
                          >
                       Manage Customers →
                    </button>
                        </div>

                    <div className="admin-dashboard-card">
                        <span>▦</span>
                        <h3>Manage Categories</h3>
                        <p>
                            Add, edit and delete plant categories.
                        </p>
                        <button
                            onClick={() => navigate("/manage-categories")}
                        >
                            Manage Categories →
                        </button>
                    </div>

                    <div className="admin-dashboard-card">
                        <span>🌿</span>
                        <h3>Manage Plants</h3>
                        <p>
                            Manage plants available for sale.
                        </p>
                        <button
                            onClick={() => navigate("/manage-plants")}
                        >
                            Manage Plants →
                        </button>
                    </div>

                    <div className="admin-dashboard-card">
                        <span>▤</span>
                        <h3>Manage Orders</h3>
                        <p>
                            Review customer orders and approve or reject them.
                        </p>
                        <button
                            onClick={() => navigate("/manage-orders")}
                        >
                            Manage Orders →
                        </button>
                    </div>

                    <div className="admin-dashboard-card">
                        <span>🎁</span>
                        <h3>Manage Offers</h3>
                        <p>
                            Create and manage plant offers and discounts.
                        </p>
                        <button
                            onClick={() => navigate("/manage-offers")}
                        >
                            Manage Offers →
                        </button>
                    </div>

                </div>

            </main>

        </div>
    );
}

export default AdminDashboard;
