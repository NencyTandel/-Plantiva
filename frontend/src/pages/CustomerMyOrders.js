
import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./CustomerMyOrders.css";

const API = "http://localhost:5000";

function CustomerMyOrders() {

    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    const token = localStorage.getItem("plantivaCustomerToken");

    const fetchOrders = useCallback(async () => {

        try {

            const response = await fetch(
                `${API}/customer/orders`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {

                localStorage.removeItem("plantivaUser");
                localStorage.removeItem("plantivaCustomerToken");

                alert("Your login has expired. Please login again.");
                navigate("/customer-login");
                return;
            }

            if (response.ok) {
                setOrders(data.orders || []);
            } else {
                setMessage(data.message || "Unable to load orders.");
            }

        } catch (error) {

            setMessage("Unable to connect to server.");

        } finally {

            setLoading(false);

        }

    }, [token, navigate]);

    useEffect(() => {

        if (!user || user.role !== "customer" || !token) {

            alert("Please login as a customer.");
            navigate("/customer-login");
            return;

        }

        fetchOrders();

    }, [fetchOrders, navigate, token, user]);

    function logout() {

        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaCustomerToken");

        alert("Logged out successfully!");
        navigate("/");
    }

    function getStatusClass(status) {

        if (status === "Approved" || status === "Delivered") {
            return "order-status success";
        }

        if (status === "Rejected") {
            return "order-status rejected";
        }

        if (status === "Shipped") {
            return "order-status shipped";
        }

        if (status === "Processing") {
            return "order-status processing";
        }

        return "order-status pending";
    }

    function formatDate(date) {

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    return (
        <div className="customer-orders-page">

            <header className="customer-orders-header">

                <h2>PLANTIVA<span>.</span></h2>

                <nav>
                    <button onClick={() => navigate("/customer-dashboard")}>
                        Dashboard
                    </button>

                    <button className="active">
                        My Orders
                    </button>

                    <button onClick={logout}>
                        Logout
                    </button>
                </nav>

            </header>

            <main className="customer-orders-content">

                <div className="orders-heading">
                    <div>
                        <p className="orders-small-title">
                            CUSTOMER ACCOUNT
                        </p>

                        <h1>My Orders</h1>

                        <p>
                            Hello {user?.name || "Customer"}! Here you can
                            view your plant orders and their status.
                        </p>
                    </div>
                </div>

                {loading ? (

                    <div className="orders-message">
                        Loading your orders...
                    </div>

                ) : message ? (

                    <div className="orders-message error">
                        {message}
                    </div>

                ) : orders.length === 0 ? (

                    <div className="no-orders">

                        <h2>No Orders Yet!</h2>

                        <p>
                            You have not placed any orders.
                            Start exploring our beautiful plants.
                        </p>

                        <button onClick={() => navigate("/plants")}>
                            Explore Plants
                        </button>

                    </div>

                ) : (

                    <div className="orders-list">

                        {orders.map((order) => (

                            <div className="customer-order-card" key={order._id}>

                                <div className="order-card-header">

                                    <div>
                                        <h3>
                                            Order #{String(order._id).slice(-8)}
                                        </h3>

                                        <p>
                                            Ordered on {formatDate(order.order_date)}
                                        </p>
                                    </div>

                                    <span className={getStatusClass(order.order_status)}>
                                        {order.order_status}
                                    </span>

                                </div>

                                <div className="order-items">

                                    {(order.items || []).map((item, index) => (

                                        <div
                                            className="customer-order-item"
                                            key={item.plant_id || index}
                                        >

                                            {item.image ? (

                                                <img
                                                    src={`${API}${item.image}`}
                                                    alt={item.plant_name}
                                                />

                                            ) : (

                                                <div className="no-plant-image">
                                                    No Image
                                                </div>

                                            )}

                                            <div className="order-item-details">

                                                <h4>{item.plant_name}</h4>

                                                <p>
                                                    Quantity: {item.quantity}
                                                </p>

                                                <p>
                                                    Price: ₹{Number(item.price).toFixed(2)}
                                                </p>

                                            </div>

                                            <strong>
                                                ₹{Number(item.subtotal).toFixed(2)}
                                            </strong>

                                        </div>

                                    ))}

                                </div>

                                <div className="order-card-footer">

                                    <div className="shipping-address">
                                        <strong>Shipping Address</strong>

                                        <p>{order.shipping_address}</p>
                                    </div>

                                    <div className="order-total">
                                        <span>Total Amount</span>

                                        <h3>
                                            ₹{Number(order.total_amount).toFixed(2)}
                                        </h3>
                                    </div>

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </main>

            <footer className="customer-orders-footer">
                © 2026 PLANTIVA. Plants for a Better Life.
            </footer>

        </div>
    );
}

export default CustomerMyOrders;
