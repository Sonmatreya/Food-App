import React from "react";
import { Link } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import "../Styles/Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-section footer-brand">
        <div className="footer-logo" aria-hidden="true">🍴</div>
        <h2>Food App</h2>
        <p>Fresh food, simple ordering and a smooth experience from menu to delivery.</p>
        <Link className="footer-menu-cta" to="/menu">
          Explore the menu <ArrowForwardIcon />
        </Link>
      </div>

      <div className="footer-section">
        <h3>Explore</h3>
        <Link to="/">Home</Link>
        <Link to="/menu">Menu</Link>
        <Link to="/about">About Us</Link>
        <Link to="/services">Services</Link>
        <Link to="/contact">Contact</Link>
      </div>

      <div className="footer-section">
        <h3>Account</h3>
        <Link to="/login">Sign In</Link>
        <Link to="/register">Create Account</Link>
        <Link to="/profile">My Profile</Link>
        <Link to="/cart">My Cart</Link>
      </div>

      <div className="footer-section newsletter">
        <h3>Made for your cravings</h3>
        <p>Discover the available dishes, check clear menu prices and review your order before checkout.</p>
        <Link className="footer-menu-cta" to="/menu">
          Find something delicious <ArrowForwardIcon />
        </Link>
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} Food App. All rights reserved.</p>
        <span>Smart Food Ordering &amp; Restaurant Management System</span>
      </div>
    </footer>
  );
}

export default Footer;
