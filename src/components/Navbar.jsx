import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import "./Navbar.css";
import ThemeToggle from "./ThemeToggle";
import { auth } from "../firebase-config";
import { signOut } from "firebase/auth";

function Navbar({ currentUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/");
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  // Helper to scroll to history if on dashboard, or go there if not
  const goToHistory = () => {
    if (location.pathname === "/dashboard") {
      const historySection = document.getElementById("history");
      if (historySection) historySection.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/dashboard");
      // Wait a split second for navigation before scrolling
      setTimeout(() => {
        const historySection = document.getElementById("history");
        if (historySection)
          historySection.scrollIntoView({ behavior: "smooth" });
      }, 500);
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to={currentUser ? "/dashboard" : "/"} className="navbar-logo">
          TralaLand ✈️
        </Link>

        {/* Mobile Menu Toggle */}
        <div className="menu-icon" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          <span className={isMenuOpen ? "bar open" : "bar"}></span>
          <span className={isMenuOpen ? "bar open" : "bar"}></span>
          <span className={isMenuOpen ? "bar open" : "bar"}></span>
        </div>

        <ul className={`navbar-links ${isMenuOpen ? "active" : ""}`}>
          <li>
            <ThemeToggle />
          </li>

          {currentUser ? (
            <>
              {/* 1. Dashboard Button */}
              <li>
                <button
                  onClick={() => navigate("/dashboard")}
                  className={`nav-btn nav-btn-ghost ${
                    location.pathname === "/dashboard" ? "active" : ""
                  }`}
                >
                  Dashboard
                </button>
              </li>

              {/* 2. History Button */}
              <li>
                <button
                  onClick={goToHistory}
                  className="nav-btn nav-btn-outline"
                >
                  📜 History
                </button>
              </li>

              {/* 3. Plan New Trip (Primary CTA) */}
              <li>
                <button
                  className="nav-btn nav-btn-primary"
                  onClick={() => navigate("/chat")}
                >
                  + New Trip
                </button>
              </li>

              {/* 4. Logout */}
              <li>
                <button
                  onClick={handleLogout}
                  className="nav-btn nav-btn-danger"
                >
                  Logout
                </button>
              </li>
            </>
          ) : (
            <li>
              <Link to="/login" className="nav-btn nav-btn-primary">
                Login
              </Link>
            </li>
          )}
        </ul>
      </div>
    </nav>
  );
}

export default Navbar;
