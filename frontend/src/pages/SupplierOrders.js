import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./SupplierOrders.css";

function SupplierOrders() {
    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [updatingOrder, setUpdatingOrder] = useState("");

    const token = localStorage.getItem("plantivaSupplierToken");

    const nextStatuses = {
        Approved: "Processing",
        Processing: "Shipped",
        Shipped: "Delivered"
    };

    const salesStatuses = [
        "Approved",
        "Processing",
        "Shipped",
        "Delivered"
    ];

    // LOAD SUPPLIER ORDERS
    const fetchOrders = async () => {
        try {
            setLoading(true);

            const response = await fetch(
                "http://localhost:5000/supplier/orders",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("plantivaSupplierToken");
                localStorage.removeItem("plantivaUser");
                navigate("/supplier-login");
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to load orders.");
                return;
            }

            setOrders(data.orders || []);
            setMessage("");

        } catch (error) {
            console.log("Supplier Orders Error:", error);
            setMessage("Unable to connect to server.");
        } finally {
            setLoading(false);
        }
    };

    // UPDATE ORDER STATUS
    const updateOrderStatus = async (orderId, status) => {
        const confirmed = window.confirm(
            `Are you sure you want to change this order status to ${status}?`
        );

        if (!confirmed) return;

        try {
            setUpdatingOrder(orderId);
            setMessage("");

            const response = await fetch(
                "http://localhost:5000/supplier/order-status",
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
                localStorage.removeItem("plantivaSupplierToken");
                localStorage.removeItem("plantivaUser");
                navigate("/supplier-login");
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Status update failed.");
                return;
            }

            setMessage(data.message || "Order status updated successfully.");

            await fetchOrders();

        } catch (error) {
            console.log("Update Status Error:", error);
            setMessage("Unable to update order status.");
        } finally {
            setUpdatingOrder("");
        }
    };

    useEffect(() => {
        if (!token) {
            navigate("/supplier-login");
            return;
        }

        fetchOrders();
    }, []);

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    // SUMMARY CALCULATIONS
    const totalQuantity = orders.reduce(
        (total, order) =>
            total + Number(order.quantity || 0),
        0
    );

    const totalSales = orders
        .filter(order =>
            salesStatuses.includes(order.order_status)
        )
        .reduce(
            (total, order) =>
                total + Number(order.subtotal || 0),
            0
        );

    if (loading) {
        return (
            <div className="supplier-orders-loading">
                Loading your orders...
            </div>
        );
    }

    return (
        <div className="supplier-orders-page">

            {/* SIDEBAR */}
            <aside className="supplier-orders-sidebar">

                <h2>PLANTIVA<span>.</span></h2>

                <p className="supplier-orders-label">
                    SUPPLIER PANEL
                </p>

                <button onClick={() => navigate("/supplier-dashboard")}>
                    Dashboard
                </button>

                <button onClick={() => navigate("/supplier-plants")}>
                    My Plants
                </button>

                <button onClick={() => navigate("/add-plant")}>
                    Add New Plant
                </button>

                <button className="supplier-orders-active">
                    My Orders
                </button>

                <button
                    className="supplier-orders-logout"
                    onClick={() => {
                        localStorage.removeItem("plantivaSupplierToken");
                        localStorage.removeItem("plantivaUser");
                        navigate("/supplier-login");
                    }}
                >
                    Logout
                </button>

            </aside>

            {/* MAIN CONTENT */}
            <main className="supplier-orders-main">

                <header className="supplier-orders-header">

                    <div>
                        <p>SUPPLIER PANEL</p>
                        <h1>My Orders</h1>
                        <span>
                            View and manage your customer orders.
                        </span>
                    </div>

                    <button
                        className="supplier-orders-refresh"
                        onClick={fetchOrders}
                    >
                        Refresh Orders
                    </button>

                </header>

                {message && (
                    <div className="supplier-orders-message">
                        {message}
                    </div>
                )}

                {/* SUMMARY */}
                <div className="supplier-orders-summary">

                    <div className="supplier-orders-summary-card">
                        <p>Order Items</p>
                        <h2>{orders.length}</h2>
                    </div>

                    <div className="supplier-orders-summary-card">
                        <p>Total Quantity</p>
                        <h2>{totalQuantity}</h2>
                    </div>

                    <div className="supplier-orders-summary-card">
                        <p>Total Sales</p>
                        <h2>₹{totalSales.toFixed(2)}</h2>
                    </div>

                </div>

                {/* ORDERS */}
                <section className="supplier-orders-section">

                    <div className="supplier-orders-section-heading">
                        <h2>Customer Orders</h2>
                        <span>{orders.length} items found</span>
                    </div>

                    {orders.length === 0 ? (

                        <div className="supplier-orders-empty">
                            <h3>No Orders Yet</h3>
                            <p>
                                Customer orders containing your plants
                                will appear here.
                            </p>
                        </div>

                    ) : (

                        <div className="supplier-orders-list">

                            {orders.map((order, index) => {

                                const nextStatus =
                                    nextStatuses[order.order_status];

                                return (
                                    <div
                                        className="supplier-order-card"
                                        key={`${order.order_id}-${order.plant_id}-${index}`}
                                    >

                                        {/* ORDER HEADER */}
                                        <div className="supplier-order-header">

                                            <div>
                                                <p>ORDER ID</p>
                                                <strong>
                                                    {order.order_id}
                                                </strong>
                                            </div>

                                            <div>
                                                <p>ORDER DATE</p>
                                                <strong>
                                                    {formatDate(order.order_date)}
                                                </strong>
                                            </div>

                                            <span className={
                                                `supplier-order-status status-${String(order.order_status || "").toLowerCase()}`
                                            }>
                                                {order.order_status}
                                            </span>

                                        </div>

                                        {/* CUSTOMER DETAILS */}
                                        <div className="supplier-order-details">

                                            <h3>Customer Details</h3>

                                            <div className="supplier-order-grid">

                                                <div>
                                                    <span>Customer Name</span>
                                                    <strong>
                                                        {order.customer_name || "-"}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Phone Number</span>
                                                    <strong>
                                                        {order.customer_phone || "-"}
                                                    </strong>
                                                </div>

                                                <div className="supplier-shipping-address">
                                                    <span>Shipping Address</span>
                                                    <strong>
                                                        {order.shipping_address || "-"}
                                                    </strong>
                                                </div>

                                            </div>

                                        </div>

                                        {/* PLANT DETAILS */}
                                        <div className="supplier-order-plant">

                                            <h3>Ordered Plant</h3>

                                            <div className="supplier-order-plant-grid">

                                                <div>
                                                    <span>Plant Name</span>
                                                    <strong>
                                                        {order.plant_name || "-"}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Price</span>
                                                    <strong>
                                                        ₹{Number(order.price || 0).toFixed(2)}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Quantity</span>
                                                    <strong>
                                                        {order.quantity || 0}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Subtotal</span>
                                                    <strong className="supplier-order-subtotal">
                                                        ₹{Number(order.subtotal || 0).toFixed(2)}
                                                    </strong>
                                                </div>

                                            </div>

                                        </div>

                                        {/* STATUS UPDATE */}
                                        <div className="supplier-order-update">

                                            <div>
                                                <span>Current Status</span>
                                                <strong>{order.order_status}</strong>
                                            </div>

                                            {nextStatus ? (

                                                <button
                                                    className="supplier-order-update-button"
                                                    disabled={updatingOrder === order.order_id}
                                                    onClick={() =>
                                                        updateOrderStatus(
                                                            order.order_id,
                                                            nextStatus
                                                        )
                                                    }
                                                >
                                                    {updatingOrder === order.order_id
                                                        ? "Updating..."
                                                        : `Mark as ${nextStatus}`}
                                                </button>

                                            ) : order.order_status === "Pending" ? (

                                                <span className="supplier-order-completed">
                                                    Waiting for Admin Approval
                                                </span>

                                            ) : order.order_status === "Rejected" ? (

                                                <span className="supplier-order-completed">
                                                    Order Rejected
                                                </span>

                                            ) : (

                                                <span className="supplier-order-completed">
                                                    Order Completed
                                                </span>

                                            )}

                                        </div>

                                    </div>
                                );
                            })}

                        </div>

                    )}

                </section>

            </main>

        </div>
    );
}

export default SupplierOrders;