import React from "react";
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer-container">
      <div className="footer-content">
        {/* Columns */}
        <div className="footer-column">
          <h4>Explore</h4>
          <ul>
            <li><a href="/states">State</a></li>
            <li><a href="/places">Places</a></li>
            <li><a href="/touristplaces">Tourist Places</a></li>
          </ul>
        </div>

        <div className="footer-column">
          <h4>Booking</h4>
          <ul>
            <li><a href="/book-now">Book Now</a></li>
            <li><a href="/deals-and-return">Deals and Return</a></li>
            <li><a href="/car-rental">Car Rental</a></li>
            <li><a href="/sign-register">Sign/Register</a></li>
            <li><a href="/my-account">My Account</a></li>
          </ul>
        </div>

        <div className="footer-column">
          <h4>Company</h4>
          <ul>
            <li><a href="/career">Career</a></li>
            <li><a href="/our-story">Our Story</a></li>
          </ul>
        </div>

        <div className="footer-column">
          <h4>Support</h4>
          <ul>
            <li><a href="/contact">Contact</a></li>
            <li><a href="/live-chat">Live Chat</a></li>
            <li><a href="/faq">FAQ</a></li>
            <li><a href="/report-issue">Report a Issue</a></li>
          </ul>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="footer-bottom">
        <div className="footer-left">
          &copy; 2025 explore more
        </div>

        <div className="footer-right">
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-and-conditions">Terms and Conditions</a>
        </div>
      </div>
    </footer>
  );
}
