
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

function CustomerRegister() {

    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        address: "",
        password: "",
        confirmPassword: ""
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

        if (form.password !== form.confirmPassword) {
            setMessage("Passwords do not match!");
            return;
        }

        try {
            const response = await fetch(
                "http://localhost:5000/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: form.name,
                        email: form.email,
                        phone: form.phone,
                        address: form.address,
                        password: form.password,
                        role: "customer"
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                alert("Registration successful!");
                navigate("/customer-login");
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

                <h2>Create Customer Account</h2>

                <p className="auth-description">
                    Join PLANTIVA and bring nature closer to your home.
                </p>

                <form onSubmit={handleSubmit}>

                    <label>Full Name</label>
                    <input
                        type="text"
                        name="name"
                        placeholder="Enter your full name"
                        value={form.name}
                        onChange={handleChange}
                        required
                    />

                    <label>Email Address</label>
                    <input
                        type="email"
                        name="email"
                        placeholder="Enter your email"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />

                    <label>Phone Number</label>
                    <input
                        type="tel"
                        name="phone"
                        placeholder="Enter your phone number"
                        value={form.phone}
                        onChange={handleChange}
                        required
                    />

                    <label>Address</label>
                    <textarea
                        name="address"
                        placeholder="Enter your address"
                        value={form.address}
                        onChange={handleChange}
                        required
                    />

                    <label>Password</label>
                    <input
                        type="password"
                        name="password"
                        placeholder="Minimum 8 characters"
                        value={form.password}
                        onChange={handleChange}
                        minLength="8"
                        required
                    />

                    <label>Confirm Password</label>
                    <input
                        type="password"
                        name="confirmPassword"
                        placeholder="Confirm your password"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        required
                    />

                    <button type="submit">
                        Register
                    </button>

                </form>

                {message && (
                    <p className="error-message">{message}</p>
                )}

                <p className="auth-footer">
                    Already have an account?{" "}
                    <Link to="/customer-login">
                        Login Here
                    </Link>
                </p>

                <Link to="/" className="back-home">
                    ← Back to Home
                </Link>

            </div>
        </div>
    );
}

export default CustomerRegister;
