
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link
} from "react-router-dom";

import "./App.css";

// CUSTOMER IMPORTS

import CustomerRegister from "./pages/CustomerRegister";
import CustomerLogin from "./pages/CustomerLogin";

import CustomerDashboard, {
  CustomerCart
} from "./pages/CustomerDashboard";

import CustomerMyOrders from "./pages/CustomerMyOrders";
import CustomerReview from "./pages/CustomerReview";

// SUPPLIER IMPORTS

import SupplierRegister from "./pages/SupplierRegister";
import SupplierLogin from "./pages/SupplierLogin";

import SupplierDashboard, {
  SupplierPlants,
  SupplierAddPlant
} from "./pages/SupplierDashboard";

import SupplierOrders from "./pages/SupplierOrders";
import SupplierBills from "./pages/SupplierBills";

// ADMIN IMPORTS

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";

import ManageSuppliers from "./pages/ManageSuppliers";
import ManageCategories from "./pages/ManageCategories";
import ManagePlants from "./pages/ManagePlants";
import ManageOffers from "./pages/ManageOffers";
import ManageOrders from "./pages/ManageOrders";
import ManageCustomers from "./pages/ManageCustomers";
import AdminReviews from "./pages/AdminReviews";


// HOME PAGE

function Home() {
  return (
    <div className="website">

      <nav className="navbar">

        <div className="logo">
          PLANTIVA<span>.</span>
        </div>

        <div className="nav-links">
          <a href="/">Home</a>
          <a href="#plants">Plants</a>
          <a href="#categories">Categories</a>
          <a href="#offers">Offers</a>
          <a href="#about">About Us</a>
        </div>

        <div className="nav-buttons">

          <Link to="/customer-login" className="login-btn">
            Login
          </Link>

          <Link to="/customer-register" className="register-btn">
            Register
          </Link>

        </div>

      </nav>


      {/* HERO SECTION */}

      <section className="hero">

        <div className="hero-content">

          <p className="subtitle">WELCOME TO PLANTIVA</p>

          <h1>
            Bring Nature <br />
            Closer to Your <span>Home.</span>
          </h1>

          <p className="description">
            Discover beautiful indoor and outdoor plants.
            Make your home greener, fresher and more beautiful
            with PLANTIVA.
          </p>

          <a href="#categories" className="shop-btn">
            Explore Plants →
          </a>

        </div>

        <div className="hero-image">

          <img
            src="https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=900"
            alt="Green indoor plants"
          />

        </div>

      </section>


      {/* CATEGORY SECTION */}

      <section className="categories" id="categories">

        <h2>Explore Our Categories</h2>

        <p>Find the perfect plants for your space.</p>

        <div className="category-container">

          <div className="category-card">
            <img
              src="https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=500"
              alt="Indoor plants"
            />
            <h3>Indoor Plants</h3>
          </div>

          <div className="category-card">
            <img
              src="https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=500"
              alt="Flowering plants"
            />
            <h3>Flowering Plants</h3>
          </div>

          <div className="category-card">
            <img
              src="https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=500"
              alt="Outdoor plants"
            />
            <h3>Outdoor Plants</h3>
          </div>

          <div className="category-card">
            <img
              src="https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=500"
              alt="Medicinal plants"
            />
            <h3>Medicinal Plants</h3>
          </div>

        </div>

      </section>


      {/* ABOUT SECTION */}

      <section className="about" id="about">

        <h2>Grow Green. Live Better.</h2>

        <p>
          PLANTIVA makes plant shopping simple and enjoyable.
          Explore nature and bring greenery into your everyday life.
        </p>

      </section>


      {/* FOOTER */}

      <footer>

        <h2>PLANTIVA.</h2>

        <p>Plants for a Better Life.</p>

        <p>© 2026 PLANTIVA. All Rights Reserved.</p>

      </footer>

    </div>
  );
}


// MAIN APP

function App() {

  return (

    <BrowserRouter>

      <Routes>

        {/* HOME ROUTE */}

        <Route
          path="/"
          element={<Home />}
        />


        {/* CUSTOMER ROUTES */}

        <Route
          path="/customer-register"
          element={<CustomerRegister />}
        />

        <Route
          path="/customer-login"
          element={<CustomerLogin />}
        />

        <Route
          path="/customer-dashboard"
          element={<CustomerDashboard />}
        />

        <Route
          path="/customer-my-orders"
          element={<CustomerMyOrders />}
        />

        <Route
          path="/customer-cart"
          element={<CustomerCart />}
        />

        <Route
          path="/customer-review"
          element={<CustomerReview />}
        />


        {/* SUPPLIER ROUTES */}

        <Route
          path="/supplier-register"
          element={<SupplierRegister />}
        />

        <Route
          path="/supplier-login"
          element={<SupplierLogin />}
        />

        <Route
          path="/supplier-dashboard"
          element={<SupplierDashboard />}
        />

        <Route
          path="/supplier-plants"
          element={<SupplierPlants />}
        />

        <Route
          path="/add-plant"
          element={<SupplierAddPlant />}
        />

        <Route
          path="/supplier-orders"
          element={<SupplierOrders />}
        />

        <Route
          path="/supplier-bills"
          element={<SupplierBills />}
        />


        {/* ADMIN ROUTES */}

        <Route
          path="/admin-login"
          element={<AdminLogin />}
        />

        <Route
          path="/admin-dashboard"
          element={<AdminDashboard />}
        />

        <Route
          path="/manage-suppliers"
          element={<ManageSuppliers />}
        />

        <Route
          path="/manage-categories"
          element={<ManageCategories />}
        />

        <Route
          path="/manage-plants"
          element={<ManagePlants />}
        />

        <Route
          path="/manage-offers"
          element={<ManageOffers />}
        />

        <Route
          path="/manage-orders"
          element={<ManageOrders />}
        />

        <Route
          path="/manage-customers"
          element={<ManageCustomers />}
        />

        <Route
          path="/admin-reviews"
          element={<AdminReviews />}
        />

      </Routes>

    </BrowserRouter>

  );
}

export default App;


