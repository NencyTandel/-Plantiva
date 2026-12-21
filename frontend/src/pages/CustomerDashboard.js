import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CustomerDashboard.css";

const API = "http://localhost:5000";
const CART_KEY = "plantivaCart";

// SIDEBAR

function CustomerSidebar({ active, navigate, handleLogout }) {

    return (
        <aside className="customer-sidebar">

            <div className="customer-sidebar-logo">
                <h2>PLANTIVA<span>.</span></h2>
                <p>CUSTOMER PANEL</p>
            </div>

            <p className="customer-menu-title">MENU</p>

            <button
                className={`customer-menu-item ${active === "dashboard" ? "active" : ""}`}
                onClick={() => navigate("/customer-dashboard")}
            >
                <span>⌂</span> Dashboard
            </button>

            <button
                className="customer-menu-item"
                onClick={() => navigate("/customer-dashboard#plants")}
            >
                <span>🌿</span> Browse Plants
            </button>

            <button
                className="customer-menu-item"
                onClick={() => navigate("/customer-dashboard#categories")}
            >
                <span>▦</span> Categories
            </button>

            <button
                className="customer-menu-item"
                onClick={() => navigate("/customer-dashboard#offers")}
            >
                <span>％</span> Offers
            </button>

            <button
                className={`customer-menu-item ${active === "cart" ? "active" : ""}`}
                onClick={() => navigate("/customer-cart")}
            >
                <span>🛒</span> My Cart
            </button>

            <button
                className={`customer-menu-item ${active === "orders" ? "active" : ""}`}
                onClick={() => navigate("/customer-my-orders")}
            >
                <span>▤</span> My Orders
            </button>

            {/* CUSTOMER REVIEWS BUTTON */}

            <button
                className="customer-menu-item"
                onClick={() => navigate("/customer-review")}
            >
                <span>★</span> Reviews
            </button>

            <div className="customer-sidebar-bottom">

                <div className="customer-sidebar-message">
                    🌱 Bring Nature Home.
                    <br />
                    Live Better.
                </div>

                <button
                    className="customer-sidebar-logout"
                    onClick={handleLogout}
                >
                    ↪ Logout
                </button>

            </div>

        </aside>
    );
}

// CUSTOMER DASHBOARD
function CustomerDashboard() {

    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    const [plants, setPlants] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [selectedPlant, setSelectedPlant] = useState(null);

    // LOAD PLANTS
useEffect(() => {

    async function loadPlants() {

        try {

            const response = await fetch(`${API}/plants`);
            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to load plants.");
                return;
            }

            setPlants(data.plants || []);

        } catch (error) {

            setMessage("Unable to connect to server.");

        } finally {

            setLoading(false);

        }
    }

    if (user && user.role === "customer") {
        loadPlants();
    } else {
        setLoading(false);
    }

}, [user]);
    // LOGOUT
    function handleLogout() {

        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaCustomerToken");

        navigate("/");
    }

    // ADD PLANT TO CART WITH STOCK VALIDATION
    function addToCart(plant) {

        const existingCart = JSON.parse(
            localStorage.getItem(CART_KEY) || "[]"
        );

        const availableStock = Number(plant.stock_quantity);

        const existingItem = existingCart.find(
            item => item._id === plant._id
        );

        if (availableStock <= 0) {
            alert("Sorry! This plant is out of stock.");
            return;
        }

        if (existingItem) {

            if (existingItem.quantity >= availableStock) {
                alert(
                    "Sorry! Only " +
                    availableStock +
                    " plants are available."
                );
                return;
            }

            existingItem.quantity += 1;

        } else {

            existingCart.push({
                ...plant,
                quantity: 1
            });

        }

        localStorage.setItem(
            CART_KEY,
            JSON.stringify(existingCart)
        );

        setSelectedPlant(null);

        navigate("/customer-cart");
    }

    // SEARCH PLANTS
    const filteredPlants = plants.filter(plant =>
        plant.plant_name.toLowerCase().includes(search.toLowerCase())
    );

    // CATEGORIES
    const categories = [
        ...new Set(
            plants.map(plant => plant.category_name).filter(Boolean)
        )
    ];

    // OFFER PLANTS
    const offerPlants = plants.filter(
        plant => Number(plant.discount_amount) > 0
    );

    // LOGIN CHECK
    if (!user || user.role !== "customer") {

        return (
            <div className="customer-page">

                <div className="customer-login-card">
                    <h2>Customer Login Required</h2>

                    <p>Please login to access your shopping page.</p>

                    <button onClick={() => navigate("/customer-login")}>
                        Go to Customer Login
                    </button>
                </div>

            </div>
        );
    }

    return (

        <div className="customer-layout">

            <CustomerSidebar
                active="dashboard"
                navigate={navigate}
                handleLogout={handleLogout}
            />

            <main className="customer-dashboard-content">

                {/* TOPBAR */}

                <div className="customer-dashboard-topbar">

                    <div>
                        <p>CUSTOMER PANEL</p>
                        <h2>Customer Dashboard</h2>
                    </div>

                    <div className="customer-dashboard-user">
                        👤 {user.name}
                    </div>

                </div>

                {/* WELCOME */}

                <section className="customer-welcome">

                    <p>WELCOME TO PLANTIVA</p>

                    <h2>Welcome, {user.name}!</h2>

                    <span>
                        Discover beautiful plants and bring nature
                        closer to your home.
                    </span>

                    <button
                        onClick={() =>
                            document.getElementById("plants")?.scrollIntoView({
                                behavior: "smooth"
                            })
                        }
                    >
                        Explore Plants →
                    </button>

                </section>

                {/* CATEGORIES */}

                <section id="categories">

                    <h2 className="customer-section-title">
                        Explore Categories
                    </h2>

                    {categories.length === 0 ? (

                        <p>No categories available.</p>

                    ) : (

                        <div className="customer-category-grid">

                            {categories.map((category, index) => (

                                <div
                                    className="customer-category-card"
                                    key={category}
                                    onClick={() =>
                                        document.getElementById("plants")?.scrollIntoView({
                                            behavior: "smooth"
                                        })
                                    }
                                >

                                    <div className="customer-category-icon">
                                        {["🌿", "🪴", "🌱", "🌵"][index % 4]}
                                    </div>

                                    <h3>{category}</h3>

                                </div>

                            ))}

                        </div>

                    )}

                </section>

                {/* OFFERS */}

                <section id="offers" className="customer-offers-section">

                    <h2 className="customer-section-title">
                        Special Offers
                    </h2>

                    {offerPlants.length === 0 ? (

                        <div className="customer-empty-offers">
                            <h3>No Special Offers Right Now</h3>
                            <p>
                                Keep visiting PLANTIVA for upcoming discounts.
                            </p>
                        </div>

                    ) : (

                        <div className="customer-offer-grid">

                            {offerPlants.map(plant => (

                                <div
                                    className="customer-offer-card"
                                    key={plant._id}
                                >
                                    <h3>{plant.plant_name}</h3>

                                    <p>
                                        {plant.offer_name || "Special Offer"}
                                    </p>

                                    <strong>
                                        Save ₹{plant.discount_amount}
                                    </strong>
                                </div>

                            ))}

                        </div>

                    )}

                </section>

                {/* PLANTS */}

                <section id="plants">

                    <div className="customer-plants-heading">

                        <div>
                            <p>OUR COLLECTION</p>

                            <h2 className="customer-section-title">
                                Explore Our Plants
                            </h2>
                        </div>

                        <span>
                            {filteredPlants.length} Plants Available
                        </span>

                    </div>

                    {/* SEARCH */}

                    <div className="customer-search">

                        <input
                            type="text"
                            placeholder="Search plants by name..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                    </div>

                    {/* PLANT CARDS */}

                    {loading ? (

                        <p className="customer-message">
                            Loading plants...
                        </p>

                    ) : message ? (

                        <p className="customer-error">
                            {message}
                        </p>

                    ) : filteredPlants.length === 0 ? (

                        <div className="customer-empty">
                            <h3>No Plants Found</h3>
                            <p>Try another plant name.</p>
                        </div>

                    ) : (

                        <div className="customer-plant-grid">

                            {filteredPlants.map(plant => (

                                <div
                                    className="customer-plant-card"
                                    key={plant._id}
                                    onClick={() => setSelectedPlant(plant)}
                                    title="Click to view plant details"
                                >

                                    <div className="customer-plant-image">

                                        {plant.image ? (

                                            <img
                                                src={`${API}${plant.image}`}
                                                alt={plant.plant_name}
                                            />

                                        ) : (

                                            <div className="customer-no-image">
                                                🌿 No Image Available
                                            </div>

                                        )}

                                    </div>

                                    <div className="customer-plant-details">

                                        <span className="customer-plant-category">
                                            {plant.category_name || "Plant"}
                                        </span>

                                        <h3>{plant.plant_name}</h3>

                                        <p className="customer-plant-description">
                                            {plant.description}
                                        </p>

                                        <div className="customer-price">

                                            {Number(plant.discount_amount) > 0 ? (
                                                <>
                                                    <strong>
                                                        ₹{plant.discounted_price}
                                                    </strong>

                                                    <del>
                                                        ₹{plant.original_price}
                                                    </del>
                                                </>
                                            ) : (
                                                <strong>₹{plant.price}</strong>
                                            )}

                                        </div>

                                        <p className="customer-stock">
                                            {plant.stock_quantity > 0
                                                ? `Available Stock: ${plant.stock_quantity}`
                                                : "Out of Stock"}
                                        </p>

                                        <p className="customer-click-hint">
                                            Click to view details →
                                        </p>

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </section>

                <footer className="customer-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>

            {/* PLANT DETAILS POPUP */}

            {selectedPlant && (

                <div
                    className="plant-modal-overlay"
                    onClick={() => setSelectedPlant(null)}
                >

                    <div
                        className="plant-modal"
                        onClick={e => e.stopPropagation()}
                    >

                        <button
                            className="plant-modal-close"
                            onClick={() => setSelectedPlant(null)}
                        >
                            ×
                        </button>

                        <div className="plant-modal-image">

                            {selectedPlant.image ? (

                                <img
                                    src={`${API}${selectedPlant.image}`}
                                    alt={selectedPlant.plant_name}
                                />

                            ) : (

                                <div className="customer-no-image">
                                    🌿 No Image Available
                                </div>

                            )}

                        </div>

                        <div className="plant-modal-details">

                            <span className="customer-plant-category">
                                {selectedPlant.category_name || "Plant"}
                            </span>

                            <h2>{selectedPlant.plant_name}</h2>

                            <p className="plant-modal-description">
                                {selectedPlant.description}
                            </p>

                            <div className="customer-price">

                                {Number(selectedPlant.discount_amount) > 0 ? (
                                    <>
                                        <strong>
                                            ₹{selectedPlant.discounted_price}
                                        </strong>

                                        <del>
                                            ₹{selectedPlant.original_price}
                                        </del>
                                    </>
                                ) : (
                                    <strong>₹{selectedPlant.price}</strong>
                                )}

                            </div>

                            {Number(selectedPlant.discount_amount) > 0 && (
                                <p className="customer-discount">
                                    {selectedPlant.offer_name || "Special Offer"}
                                </p>
                            )}

                            <p className="customer-stock">
                                {selectedPlant.stock_quantity > 0
                                    ? `Available Stock: ${selectedPlant.stock_quantity}`
                                    : "Out of Stock"}
                            </p>

                            <button
                                className="customer-cart-button plant-modal-cart-button"
                                disabled={Number(selectedPlant.stock_quantity) <= 0}
                                onClick={() => addToCart(selectedPlant)}
                            >
                                Add to Cart
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}


// CUSTOMER CART PAGE
export function CustomerCart() {

    const navigate = useNavigate();

    const user = JSON.parse(
        localStorage.getItem("plantivaUser") || "null"
    );

    const [cart, setCart] = useState(() =>
        JSON.parse(localStorage.getItem(CART_KEY) || "[]")
    );

    const [placingOrder, setPlacingOrder] = useState(false);
    const [orderMessage, setOrderMessage] = useState("");
    const [orderError, setOrderError] = useState("");

    // SAVE CART
    function saveCart(updatedCart) {

        setCart(updatedCart);

        localStorage.setItem(
            CART_KEY,
            JSON.stringify(updatedCart)
        );
    }

    // INCREASE OR DECREASE QUANTITY WITH STOCK VALIDATION
    function changeQuantity(id, amount) {

        const updatedCart = cart.map(item => {

            if (item._id === id) {

                const availableStock = Number(item.stock_quantity);
                const newQuantity = item.quantity + amount;

                if (newQuantity > availableStock) {

                    alert(
                        "Sorry! Only " +
                        availableStock +
                        " plants are available."
                    );

                    return item;
                }

                return {
                    ...item,
                    quantity: Math.max(1, newQuantity)
                };
            }

            return item;
        });

        saveCart(updatedCart);
    }

    // REMOVE ITEM
    function removeItem(id) {

        const updatedCart = cart.filter(
            item => item._id !== id
        );

        saveCart(updatedCart);
    }

    // LOGOUT
    function handleLogout() {

        localStorage.removeItem("plantivaUser");
        localStorage.removeItem("plantivaCustomerToken");

        navigate("/");
    }

    // TOTAL AMOUNT
    const total = cart.reduce((sum, item) => {

        const price = Number(
            item.discount_amount > 0
                ? item.discounted_price
                : item.price
        );

        return sum + price * item.quantity;

    }, 0);


    // PLACE ORDER
    async function placeOrder() {

        if (cart.length === 0) {
            alert("Your cart is empty.");
            return;
        }

        const token = localStorage.getItem("plantivaCustomerToken");

        if (!token) {
            alert("Your login session has expired. Please login again.");
            navigate("/customer-login");
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to place this order?"
        );

        if (!confirmed) {
            return;
        }

        setPlacingOrder(true);
        setOrderMessage("");
        setOrderError("");

        try {

            const response = await fetch(
                `${API}/customer/place-order`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        items: cart.map(item => ({
                            plantId: item._id,
                            quantity: Number(item.quantity)
                        }))
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {

                if (response.status === 401) {
                    localStorage.removeItem("plantivaUser");
                    localStorage.removeItem("plantivaCustomerToken");

                    navigate("/customer-login");
                    return;
                }

                setOrderError(
                    data.message || "Unable to place your order."
                );

                return;
            }

            // CLEAR CART ONLY AFTER SUCCESS
            localStorage.removeItem(CART_KEY);
            setCart([]);

            setOrderMessage(
                "Your order has been placed successfully! Order ID: " +
                data.orderId +
                " | Total: ₹" +
                Number(data.totalAmount).toFixed(2)
            );

            alert("Your order has been placed successfully!");

        } catch (error) {

            setOrderError(
                "Unable to connect to server. Please try again."
            );

        } finally {

            setPlacingOrder(false);

        }
    }


    // LOGIN CHECK
    if (!user || user.role !== "customer") {

        return (
            <div className="customer-page">

                <div className="customer-login-card">
                    <h2>Customer Login Required</h2>

                    <button onClick={() => navigate("/customer-login")}>
                        Go to Customer Login
                    </button>
                </div>

            </div>
        );
    }


    return (

        <div className="customer-layout">

            <CustomerSidebar
                active="cart"
                navigate={navigate}
                handleLogout={handleLogout}
            />

            <main className="customer-dashboard-content">

                <div className="customer-dashboard-topbar">

                    <div>
                        <p>CUSTOMER PANEL</p>
                        <h2>My Shopping Cart</h2>
                    </div>

                    <div className="customer-dashboard-user">
                        👤 {user.name}
                    </div>

                </div>

                <div className="cart-page-heading">

                    <h2>My Cart 🛒</h2>

                    <p>
                        Review the plants you have selected.
                    </p>

                </div>


                {/* ORDER SUCCESS MESSAGE */}

                {orderMessage && (
                    <div className="customer-success">
                        {orderMessage}
                    </div>
                )}

                {/* ORDER ERROR MESSAGE */}

                {orderError && (
                    <div className="customer-error">
                        {orderError}
                    </div>
                )}


                {cart.length === 0 ? (

                    <div className="cart-empty">

                        <div>🛒</div>

                        <h2>Your Cart is Empty</h2>

                        <p>
                            You haven't added any plants yet.
                        </p>

                        <button
                            onClick={() => navigate("/customer-dashboard")}
                        >
                            Browse Plants
                        </button>

                    </div>

                ) : (

                    <div className="cart-content">

                        <div className="cart-items">

                            {cart.map(item => {

                                const price = Number(
                                    item.discount_amount > 0
                                        ? item.discounted_price
                                        : item.price
                                );

                                return (

                                    <div
                                        className="cart-item"
                                        key={item._id}
                                    >

                                        <div className="cart-item-image">

                                            {item.image && (
                                                <img
                                                    src={`${API}${item.image}`}
                                                    alt={item.plant_name}
                                                />
                                            )}

                                        </div>

                                        <div className="cart-item-details">

                                            <h3>{item.plant_name}</h3>

                                            <p>
                                                {item.category_name || "Plant"}
                                            </p>

                                            <strong>₹{price}</strong>

                                            <div className="cart-quantity">

                                                <button
                                                    disabled={placingOrder}
                                                    onClick={() =>
                                                        changeQuantity(item._id, -1)
                                                    }
                                                >
                                                    −
                                                </button>

                                                <span>{item.quantity}</span>

                                                <button
                                                    disabled={placingOrder}
                                                    onClick={() =>
                                                        changeQuantity(item._id, 1)
                                                    }
                                                >
                                                    +
                                                </button>

                                            </div>

                                            <button
                                                className="cart-remove-button"
                                                disabled={placingOrder}
                                                onClick={() => removeItem(item._id)}
                                            >
                                                Remove
                                            </button>

                                        </div>

                                        <div className="cart-item-total">
                                            ₹{(price * item.quantity).toFixed(2)}
                                        </div>

                                    </div>

                                );
                            })}

                        </div>


                        {/* ORDER SUMMARY */}

                        <div className="cart-summary">

                            <h3>Order Summary</h3>

                            <div className="cart-summary-row">

                                <span>Total Items</span>

                                <strong>
                                    {cart.reduce(
                                        (sum, item) => sum + item.quantity,
                                        0
                                    )}
                                </strong>

                            </div>

                            <div className="cart-summary-row cart-total">

                                <span>Total Amount</span>

                                <strong>
                                    ₹{total.toFixed(2)}
                                </strong>

                            </div>

                            <button
                                className="cart-continue-button"
                                disabled={placingOrder}
                                onClick={() => navigate("/customer-dashboard")}
                            >
                                Continue Shopping
                            </button>

                            {/* PLACE ORDER BUTTON */}

                            <button
                                className="customer-cart-button"
                                disabled={placingOrder || cart.length === 0}
                                onClick={placeOrder}
                            >
                                {placingOrder
                                    ? "Placing Order..."
                                    : "Place Order"}
                            </button>

                        </div>

                    </div>

                )}

                <footer className="customer-footer">
                    © 2026 PLANTIVA. Plants for a Better Life.
                </footer>

            </main>

        </div>
    );
}

export default CustomerDashboard;