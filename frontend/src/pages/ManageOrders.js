
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ManageOrders.css";

function ManageOrders() {
    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const token = localStorage.getItem("plantivaAdminToken");

    // LOAD ALL ORDERS
    const fetchOrders = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/admin/orders",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("plantivaAdminToken");
                localStorage.removeItem("plantivaUser");
                navigate("/admin-login");
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to load orders.");
                return;
            }

            setOrders(data.orders || []);

        } catch (error) {
            console.log("Orders Error:", error);
            setMessage("Unable to connect to server.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!token) {
            navigate("/admin-login");
            return;
        }

        fetchOrders();
    }, []);

    // APPROVE OR REJECT ORDER
    const updateOrderStatus = async (orderId, status) => {
        const action = status === "Approved" ? "approve" : "reject";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} this order?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setMessage("");

            const response = await fetch(
                "http://localhost:5000/admin/order-status",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        orderId,
                        status
                    })
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("plantivaAdminToken");
                localStorage.removeItem("plantivaUser");
                navigate("/admin-login");
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to update order.");
                return;
            }

            setMessage(data.message);

            // REFRESH ORDER LIST
            await fetchOrders();

        } catch (error) {
            console.log("Update Order Error:", error);
            setMessage("Unable to connect to server.");
        }
    };

    // FORMAT DATE
    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    if (loading) {
        return <div className="orders-loading">Loading orders...</div>;
    }

    return (
        <div className="manage-orders-page">

            {/* SIDEBAR */}
            <aside className="orders-sidebar">

                <h2>PLANTIVA<span>.</span></h2>

                <p className="orders-sidebar-label">
                    ADMIN PANEL
                </p>

                <button onClick={() => navigate("/admin-dashboard")}>
                    Dashboard
                </button>

                <button onClick={() => navigate("/manage-suppliers")}>
                    Manage Suppliers
                </button>

                <button onClick={() => navigate("/manage-categories")}>
                    Manage Categories
                </button>

                <button onClick={() => navigate("/manage-plants")}>
                    Manage Plants
                </button>

                <button className="orders-active">
                    Manage Orders
                </button>

                <button onClick={() => navigate("/manage-offers")}>
                    Manage Offers
                </button>

                <button
                    className="orders-logout"
                    onClick={() => {
                        localStorage.removeItem("plantivaAdminToken");
                        localStorage.removeItem("plantivaUser");
                        navigate("/admin-login");
                    }}
                >
                    Logout
                </button>

            </aside>

            {/* MAIN CONTENT */}
            <main className="orders-main">

                <header className="orders-header">
                    <div>
                        <p>ADMINISTRATION</p>
                        <h1>Manage Orders</h1>
                        <span>
                            Review customer orders and manage approvals.
                        </span>
                    </div>

                    <button
                        className="orders-refresh"
                        onClick={fetchOrders}
                    >
                        Refresh Orders
                    </button>
                </header>

                {message && (
                    <div className="orders-message">
                        {message}
                    </div>
                )}

                {/* SUMMARY CARDS */}
                <div className="orders-summary">

                    <div className="orders-summary-card">
                        <p>Total Orders</p>
                        <h2>{orders.length}</h2>
                    </div>

                    <div className="orders-summary-card">
                        <p>Pending Orders</p>
                        <h2>
                            {orders.filter(
                                order => order.order_status === "Pending"
                            ).length}
                        </h2>
                    </div>

                    <div className="orders-summary-card">
                        <p>Approved Orders</p>
                        <h2>
                            {orders.filter(
                                order => order.order_status === "Approved"
                            ).length}
                        </h2>
                    </div>

                    <div className="orders-summary-card">
                        <p>Rejected Orders</p>
                        <h2>
                            {orders.filter(
                                order => order.order_status === "Rejected"
                            ).length}
                        </h2>
                    </div>

                </div>

                {/* ORDER LIST */}
                <section className="orders-section">

                    <div className="orders-section-heading">
                        <h2>Customer Orders</h2>
                        <span>{orders.length} orders found</span>
                    </div>

                    {orders.length === 0 ? (

                        <div className="orders-empty">
                            <h3>No Orders Found</h3>
                            <p>Customer orders will appear here.</p>
                        </div>

                    ) : (

                        <div className="orders-list">

                            {orders.map((order) => (

                                <div className="order-card" key={order._id}>

                                    {/* ORDER HEADER */}
                                    <div className="order-card-header">

                                        <div>
                                            <p>ORDER ID</p>
                                            <strong>
                                                {order._id}
                                            </strong>
                                        </div>

                                        <div>
                                            <p>ORDER DATE</p>
                                            <strong>
                                                {formatDate(order.order_date)}
                                            </strong>
                                        </div>

                                        <span
                                            className={`order-status ${order.order_status?.toLowerCase()}`}
                                        >
                                            {order.order_status}
                                        </span>

                                    </div>

                                    {/* CUSTOMER DETAILS */}
                                    <div className="order-customer">

                                        <h3>Customer Details</h3>

                                        <div className="order-customer-grid">

                                            <div>
                                                <span>Name</span>
                                                <strong>
                                                    {order.customer_name}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Email</span>
                                                <strong>
                                                    {order.customer_email || "-"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Phone</span>
                                                <strong>
                                                    {order.customer_phone || "-"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Shipping Address</span>
                                                <strong>
                                                    {order.shipping_address || "-"}
                                                </strong>
                                            </div>

                                        </div>

                                    </div>

                                    {/* ORDER ITEMS */}
                                    <div className="order-items">

                                        <h3>Ordered Plants</h3>

                                        <div className="order-table-wrapper">

                                            <table>
                                                <thead>
                                                    <tr>
                                                        <th>Plant Name</th>
                                                        <th>Price</th>
                                                        <th>Quantity</th>
                                                        <th>Subtotal</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {(order.items || []).map(
                                                        (item, index) => (

                                                            <tr key={index}>
                                                                <td>
                                                                    {item.plant_name}
                                                                </td>

                                                                <td>
                                                                    ₹{Number(item.price).toFixed(2)}
                                                                </td>

                                                                <td>
                                                                    {item.quantity}
                                                                </td>

                                                                <td>
                                                                    ₹{Number(item.subtotal).toFixed(2)}
                                                                </td>
                                                            </tr>

                                                        )
                                                    )}
                                                </tbody>
                                            </table>

                                        </div>

                                    </div>

                                    {/* ORDER FOOTER */}
                                    <div className="order-card-footer">

                                        <div>
                                            <span>Total Amount</span>
                                            <h2>
                                                ₹{Number(order.total_amount).toFixed(2)}
                                            </h2>
                                        </div>

                                        {order.order_status === "Pending" && (

                                            <div className="order-actions">

                                                <button
                                                    className="order-approve"
                                                    onClick={() =>
                                                        updateOrderStatus(
                                                            order._id,
                                                            "Approved"
                                                        )
                                                    }
                                                >
                                                    Approve Order
                                                </button>

                                                <button
                                                    className="order-reject"
                                                    onClick={() =>
                                                        updateOrderStatus(
                                                            order._id,
                                                            "Rejected"
                                                        )
                                                    }
                                                >
                                                    Reject Order
                                                </button>

                                            </div>

                                        )}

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

export default ManageOrders;
