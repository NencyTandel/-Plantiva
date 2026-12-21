
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CustomerReview.css";

const API = "http://localhost:5000";

function CustomerReview() {
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem("plantivaUser") || "null");
    const token = localStorage.getItem("plantivaCustomerToken");

    const [rating, setRating] = useState(0);
    const [review, setReview] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");

    const logout = () => {
        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaCustomerToken");
        navigate("/customer-login");
    };

    const submitReview = async (e) => {
        e.preventDefault();

        setMessage("");

        if (!user || user.role !== "customer" || !token) {
            setMessage("Please login as a customer first.");
            setMessageType("error");
            return;
        }

        if (rating === 0) {
            setMessage("Please select a star rating.");
            setMessageType("error");
            return;
        }

        if (!review.trim()) {
            setMessage("Please write your review.");
            setMessageType("error");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(`${API}/customer/reviews`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    rating,
                    review: review.trim()
                })
            });

            const data = await response.json();

            if (response.status === 401) {
                setMessage("Your login session has expired. Please login again.");
                setMessageType("error");
                return;
            }

            if (!response.ok) {
                throw new Error(data.message || "Unable to submit review.");
            }

            setMessage("Thank you! Your review has been submitted successfully.");
            setMessageType("success");

            setRating(0);
            setReview("");

        } catch (error) {
            setMessage(error.message || "Something went wrong.");
            setMessageType("error");
        } finally {
            setLoading(false);
        }
    };

    if (!user || user.role !== "customer" || !token) {
        return (
            <div className="customer-review-page">
                <div className="review-login-message">
                    <h2>Please Login First</h2>
                    <p>You need to login as a customer to submit a review.</p>
                    <button onClick={() => navigate("/customer-login")}>
                        Customer Login
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="customer-review-page">

            {/* HEADER */}

            <header className="customer-review-header">
                <h2>PLANT<span>IVA.</span></h2>

                <nav>
                    <button onClick={() => navigate("/")}>Home</button>
                    <button onClick={() => navigate("/customer-dashboard")}>
                        Dashboard
                    </button>
                    <button onClick={() => navigate("/customer-orders")}>
                        My Orders
                    </button>
                    <button className="active">Reviews</button>
                    <button onClick={logout}>Logout</button>
                </nav>
            </header>

            {/* CONTENT */}

            <main className="customer-review-content">

                <div className="review-heading">
                    <span className="review-small-title">
                        CUSTOMER FEEDBACK
                    </span>

                    <h1>Share Your Experience</h1>

                    <p>
                        Your feedback helps us improve PLANTIVA.
                        Tell us about your experience with our website.
                    </p>
                </div>

                {/* REVIEW FORM */}

                <div className="customer-review-form">

                    <h3>Write Your Review</h3>

                    <div className="review-customer-info">
                        <label>Customer Name</label>
                        <input
                            type="text"
                            value={user.name || ""}
                            readOnly
                        />
                    </div>

                    <form onSubmit={submitReview}>

                        <div className="review-form-group">
                            <label>Give Your Rating</label>

                            <div className="review-stars">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        type="button"
                                        key={star}
                                        className={rating >= star ? "selected" : ""}
                                        onClick={() => setRating(star)}
                                    >
                                        ★
                                    </button>
                                ))}
                            </div>

                            <p className="rating-text">
                                {rating === 0
                                    ? "Select your rating"
                                    : `${rating} out of 5 stars`}
                            </p>
                        </div>

                        <div className="review-form-group">
                            <label>Write Your Review</label>

                            <textarea
                                placeholder="Share your experience with PLANTIVA..."
                                value={review}
                                onChange={(e) => setReview(e.target.value)}
                                maxLength={1000}
                                required
                            />

                            <small>{review.length}/1000 characters</small>
                        </div>

                        {message && (
                            <div className={`review-message ${messageType}`}>
                                {message}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="submit-review-btn"
                            disabled={loading}
                        >
                            {loading ? "Submitting..." : "Submit Review"}
                        </button>

                    </form>
                </div>

            </main>

            <footer className="customer-review-footer">
                © 2026 PLANTIVA. Plants for a Better Life.
            </footer>

        </div>
    );
}

export default CustomerReview;
