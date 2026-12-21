
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

function AdminLogin() {

    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");

    function handleChange(e) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setMessage("");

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
                        role: "admin"
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {

                localStorage.setItem(
                    "plantivaUser",
                    JSON.stringify(data.user)
                );

                localStorage.setItem(
                    "plantivaAdminToken",
                    data.token
                );

                alert("Admin login successful!");

                navigate("/admin-dashboard");

            } else {
                setMessage(data.message);
            }

        } catch (error) {
            setMessage("Unable to connect to server!");
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-box">

                <h1>PLANTIVA<span>.</span></h1>

                <h2>Admin Login</h2>

                <p className="auth-description">
                    Welcome to the PLANTIVA Admin Panel.
                </p>

                <form onSubmit={handleSubmit}>

                    <label>Email Address</label>

                    <input
                        type="email"
                        name="email"
                        placeholder="Enter admin email"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        name="password"
                        placeholder="Enter admin password"
                        value={form.password}
                        onChange={handleChange}
                        required
                    />

                    <button type="submit">
                        Admin Login
                    </button>

                </form>

                {message && (
                    <p className="error-message">{message}</p>
                )}

                <Link to="/" className="back-home">
                    ← Back to Home
                </Link>

            </div>
        </div>
    );
}

export default AdminLogin;

