
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminReviews.css";

const API = "http://localhost:5000";

function AdminReviews() {
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem("plantivaUser") || "null");
    const token = localStorage.getItem("plantivaAdminToken");

    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const logout = () => {
        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaAdminToken");
        navigate("/admin-login");
    };

    const loadReviews = async () => {
        try {
            setLoading(true);

            const response = await fetch(`${API}/admin/reviews`, {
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
                throw new Error(data.message || "Unable to load reviews.");
            }

            setReviews(data.reviews || []);

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!user || user.role !== "admin" || !token) {
            navigate("/admin-login");
            return;
        }

        loadReviews();
    }, []);

    const deleteReview = async (reviewId) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this review?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(
                `${API}/admin/reviews/${reviewId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                setMessage("Admin login expired. Please login again.");
                return;
            }

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete review.");
            }

            setReviews((previous) =>
                previous.filter((item) => item._id !== reviewId)
            );

            setMessage("Review deleted successfully.");

        } catch (error) {
            setMessage(error.message);
        }
    };

    if (!user || user.role !== "admin" || !token) {
        return null;
    }

    return (
        <div className="admin-reviews-page">

            {/* SIDEBAR */}

            <aside className="reviews-sidebar">

                <div className="reviews-logo">
                    PLANTIVA.
                    <span>ADMIN PANEL</span>
                </div>

                <div className="reviews-menu">
                    <button onClick={() => navigate("/admin-dashboard")}>
                        Dashboard
                    </button>

                    <button onClick={() => navigate("/manage-suppliers")}>
                        Manage Suppliers
                    </button>

                    <button onClick={() => navigate("/admin-orders")}>
                        Manage Orders
                    </button>

                    <button className="active">
                        Customer Reviews
                    </button>
                </div>

                <div className="reviews-sidebar-bottom">
                    <p>Grow Green. Live Better.</p>
                    <button onClick={logout}>Logout</button>
                </div>

            </aside>

            {/* MAIN CONTENT */}

            <main className="admin-reviews-content">

                <div className="admin-reviews-topbar">
                    <div>
                        <span>ADMINISTRATION</span>
                        <h2>Customer Reviews</h2>
                    </div>

                    <div className="admin-review-user">
                        👤 {user.name}
                    </div>
                </div>

                <div className="admin-review-heading">
                    <h1>Customer Feedback</h1>
                    <p>View and manage reviews submitted by customers.</p>
                </div>

                {/* REVIEW COUNT */}

                <div className="review-count-card">
                    <span>Total Customer Reviews</span>
                    <h2>{reviews.length}</h2>
                </div>

                {message && (
                    <div className="admin-review-message">
                        {message}
                    </div>
                )}

                {/* REVIEWS */}

                <div className="admin-review-table-card">

                    <h3>All Customer Reviews</h3>

                    {loading ? (
                        <div className="admin-review-empty">
                            Loading reviews...
                        </div>
                    ) : reviews.length === 0 ? (
                        <div className="admin-review-empty">
                            <h3>No Reviews Yet</h3>
                            <p>Customer reviews will appear here.</p>
                        </div>
                    ) : (

                        <div className="admin-review-table-wrapper">

                            <table className="admin-review-table">

                                <thead>
                                    <tr>
                                        <th>Customer Name</th>
                                        <th>Rating</th>
                                        <th>Review</th>
                                        <th>Date</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {reviews.map((item) => (
                                        <tr key={item._id}>

                                            <td>
                                                <strong>
                                                    {item.customer_name}
                                                </strong>
                                            </td>

                                            <td>
                                                <span className="admin-review-stars">
                                                    {"★".repeat(item.rating)}
                                                </span>
                                                <span className="admin-review-rating">
                                                    {item.rating}/5
                                                </span>
                                            </td>

                                            <td className="admin-review-text">
                                                {item.review}
                                            </td>

                                            <td>
                                                {item.created_at
                                                    ? new Date(item.created_at).toLocaleDateString()
                                                    : "-"}
                                            </td>

                                            <td>
                                                <button
                                                    className="delete-review-btn"
                                                    onClick={() => deleteReview(item._id)}
                                                >
                                                    Delete
                                                </button>
                                            </td>

                                        </tr>
                                    ))}
                                </tbody>

                            </table>

                        </div>
                    )}

                </div>

                <footer className="admin-reviews-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>

        </div>
    );
}

export default AdminReviews;
