
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./SupplierBills.css";

const API = "http://localhost:5000";

function SupplierBills() {
    const navigate = useNavigate();

    const [bill, setBill] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem("plantivaUser"));
        const token = localStorage.getItem("plantivaSupplierToken");

        if (!user || user.role !== "supplier" || !token) {
            navigate("/supplier-login");
            return;
        }

        loadBill(token);
    }, [navigate]);

    const loadBill = async (token) => {
        try {
            const response = await fetch(`${API}/supplier/bill`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("plantivaUser");
                localStorage.removeItem("plantivaSupplierToken");
                navigate("/supplier-login");
                return;
            }

            if (!response.ok) {
                setMessage(data.message || "Unable to load bill details.");
                return;
            }

            setBill(data);

        } catch (error) {
            setMessage("Server connection failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const logoutSupplier = () => {
        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaSupplierToken");
        navigate("/");
    };

    const formatAmount = (amount) => {
        return Number(amount || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });
    };

    const user = JSON.parse(localStorage.getItem("plantivaUser"));

    if (loading) {
        return (
            <div className="bills-loading">
                Loading bill details...
            </div>
        );
    }

    return (
        <div className="supplier-bills-page">

            {/* SIDEBAR */}

            <aside className="bills-sidebar">

                <h2>
                    PLANTIVA<span>.</span>
                </h2>

                <p className="bills-sidebar-label">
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

                <button onClick={() => navigate("/supplier-orders")}>
                    Manage Orders
                </button>

                <button
                    className="bills-active"
                    onClick={() => navigate("/supplier-bills")}
                >
                    My Bills
                </button>

                <button
                    className="bills-logout"
                    onClick={logoutSupplier}
                >
                    Logout
                </button>

            </aside>

            {/* MAIN CONTENT */}

            <main className="bills-main">

                {/* HEADER */}

                <header className="bills-header">

                    <div>
                        <p>SUPPLIER PANEL</p>
                        <h1>My Bills</h1>
                        <span>
                            View your sales and payment details
                        </span>
                    </div>

                    <span>
                        👤 {user?.name || "Supplier"}
                    </span>

                </header>

                {message && (
                    <div className="bills-message">
                        {message}
                    </div>
                )}

                {bill && (
                    <>

                        {/* SUMMARY CARDS */}

                        <div className="bills-summary">

                            <div className="bills-summary-card">
                                <p>Total Sales</p>
                                <h2>
                                    {formatAmount(bill.totalSales)}
                                </h2>
                            </div>

                            <div className="bills-summary-card">
                                <p>Total Orders</p>
                                <h2>
                                    {bill.totalOrders || 0}
                                </h2>
                            </div>

                            <div className="bills-summary-card">
                                <p>Amount Paid by Admin</p>
                                <h2>
                                    {formatAmount(bill.paidAmount)}
                                </h2>
                            </div>

                            <div className="bills-summary-card">
                                <p>Pending Payment</p>
                                <h2>
                                    {formatAmount(bill.pendingPayment)}
                                </h2>
                            </div>

                        </div>

                        {/* PAYMENT STATUS */}

                        <div className="bills-status-section">

                            <h2>Payment Status</h2>

                            <span
                                className={`bills-status ${
                                    String(bill.paymentStatus || "Unpaid").toLowerCase()
                                }`}
                            >
                                {bill.paymentStatus || "Unpaid"}
                            </span>

                        </div>

                        {/* SALES DETAILS */}

                        <section className="bills-section">

                            <div className="bills-section-heading">
                                <h2>Sales Details</h2>
                                <span>
                                    Approved and active orders
                                </span>
                            </div>

                            {bill.salesDetails &&
                            bill.salesDetails.length > 0 ? (

                                <div className="bills-table-wrapper">

                                    <table>

                                        <thead>
                                            <tr>
                                                <th>Plant Name</th>
                                                <th>Quantity</th>
                                                <th>Price</th>
                                                <th>Subtotal</th>
                                                <th>Order Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {bill.salesDetails.map((item, index) => (
                                                <tr key={item._id || index}>
                                                    <td>
                                                        {item.plant_name || "Plant"}
                                                    </td>

                                                    <td>
                                                        {item.quantity}
                                                    </td>

                                                    <td>
                                                        {formatAmount(item.price)}
                                                    </td>

                                                    <td>
                                                        {formatAmount(item.subtotal)}
                                                    </td>

                                                    <td>
                                                        {item.order_status}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>

                                    </table>

                                </div>

                            ) : (

                                <div className="bills-empty">
                                    <h3>No Sales Found</h3>
                                    <p>
                                        Your approved sales will appear here.
                                    </p>
                                </div>

                            )}

                        </section>

                        {/* PAYMENT HISTORY */}

                        <section className="bills-section">

                            <div className="bills-section-heading">
                                <h2>Payment History</h2>
                                <span>
                                    Payments received from admin
                                </span>
                            </div>

                            {bill.payments &&
                            bill.payments.length > 0 ? (

                                <div className="bills-table-wrapper">

                                    <table>

                                        <thead>
                                            <tr>
                                                <th>Payment Date</th>
                                                <th>Amount Received</th>
                                                <th>Note</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {bill.payments.map((payment, index) => (
                                                <tr key={payment._id || index}>
                                                    <td>
                                                        {payment.payment_date
                                                            ? new Date(
                                                                payment.payment_date
                                                            ).toLocaleDateString("en-IN")
                                                            : "-"}
                                                    </td>

                                                    <td>
                                                        {formatAmount(payment.amount)}
                                                    </td>

                                                    <td>
                                                        {payment.note || "-"}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>

                                    </table>

                                </div>

                            ) : (

                                <div className="bills-empty">
                                    <h3>No Payment Received</h3>
                                    <p>
                                        Admin payment records will appear here.
                                    </p>
                                </div>

                            )}

                        </section>

                    </>
                )}

                {/* FOOTER */}

                <footer className="bills-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>

        </div>
    );
}

export default SupplierBills;
