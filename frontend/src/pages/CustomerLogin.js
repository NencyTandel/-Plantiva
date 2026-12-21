import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

function CustomerLogin() {

    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    function handleChange(e) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setMessage("");
        setLoading(true);

        try {
            const response = await fetch(
                "http://localhost:5000/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: form.email,
                        password: form.password,
                        role: "customer"
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {

                // SAVE CUSTOMER DETAILS
                localStorage.setItem(
                    "plantivaUser",
                    JSON.stringify(data.user)
                );

                // SAVE CUSTOMER LOGIN TOKEN
                localStorage.setItem(
                    "plantivaCustomerToken",
                    data.token
                );

                alert("Customer login successful!");

                navigate("/customer-dashboard");

            } else {
                setMessage(data.message || "Login failed.");
            }

        } catch (error) {
            setMessage("Unable to connect to server!");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">

            <div className="auth-box">

                <h1>PLANTIVA<span>.</span></h1>

                <h2>Customer Login</h2>

                <p className="auth-description">
                    Welcome back! Login to explore our beautiful plants.
                </p>

                <form onSubmit={handleSubmit}>

                    <label>Email Address</label>

                    <input
                        type="email"
                        name="email"
                        placeholder="Enter your email"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        value={form.password}
                        onChange={handleChange}
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? "Logging in..." : "Customer Login"}
                    </button>

                </form>

                {message && (
                    <p className="error-message">
                        {message}
                    </p>
                )}

                <p className="auth-footer">
                    Don't have an account?{" "}
                    <Link to="/customer-register">
                        Register Here
                    </Link>
                </p>

                <Link to="/" className="back-home">
                    ← Back to Home
                </Link>

            </div>

        </div>
    );
}

export default CustomerLogin;