import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./Navbar.css";
import { motion, AnimatePresence } from "framer-motion";

const MotionLink = motion(Link);

const logoVariants = {
  hidden: { opacity: 0, x: -40, y: 20 },
  visible: { opacity: 1, x: 0, y: 0, transition: { duration: 0.85, delay: 0.13, ease: "easeOut" } },
};

const navVariants = {
  hidden: { opacity: 0, x: 40, y: 20 },
  visible: { opacity: 1, x: 0, y: 0, transition: { duration: 1, delay: 0.23, ease: "easeOut" } },
};

const fullscreenMenuVariants = {
  hidden: { opacity: 0, x: "100%" },
  visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: "easeOut" } },
  exit: { opacity: 0, x: "100%", transition: { duration: 0.3, ease: "easeIn" } },
};

const navItemVariants = {
  hidden: { opacity: 0, x: 40 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
};

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleMenu = () => {
    setMenuOpen((prev) => !prev);
    document.body.style.overflow = menuOpen ? "auto" : "hidden";
  };
  const backendUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000';
  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const fullscreenLinks = [
    { to: "/home", label: "Home" },
    { to: "/flight", label: "Flight" },
    { to: "/services", label: "Services" },
    { to: "/packages", label: "Packages" },
    { to: "/profile", label: "Profile" },
  ];

  return (
    <nav className="navbar">
      {/* Logo with animation */}
      <motion.div className="logo" initial="hidden" animate="visible" variants={logoVariants}>
        <img 
          src={`${backendUrl}/media/icons/traveler.png`} 
          alt="Tourist Logo" 
          style={{ height: 40, width: 'auto' }} 
        />
      </motion.div>

      {/* Inline nav links with animation (desktop) */}
      <motion.div className="nav-links-inline" initial="hidden" animate="visible" variants={navVariants}>
        <Link to="/home">Home</Link>
        <Link to="/flight">Flight</Link>
        <Link to="/car-rental">Car Rental</Link>
        <Link to="/profile">Profile</Link>
        <a
          href="#"
          className="logout-link"
          onClick={(e) => {
            e.preventDefault();
            handleLogout();
          }}
          style={{ color: "red" }} // <-- Added red color here
        >
          Logout
        </a>
      </motion.div>

      {/* Hamburger toggle button */}
      <div className="navbar-right">
        <button className="menu-toggle" onClick={toggleMenu}>
          {menuOpen ? "×" : "☰"}
        </button>
      </div>

      {/* Fullscreen mobile menu with animated slide-in and links staggered animation */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="fullscreen-menu"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={fullscreenMenuVariants}
          >
            <button className="back-arrow" onClick={toggleMenu}>
              ×
            </button>
            <div className="nav-links-fullscreen">
              {fullscreenLinks.map(({ to, label }, idx) => (
                <MotionLink
                  key={to}
                  to={to}
                  onClick={toggleMenu}
                  variants={navItemVariants}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 0.15 + idx * 0.1 }}
                  className="fullscreen-link"
                >
                  {label}
                </MotionLink>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
