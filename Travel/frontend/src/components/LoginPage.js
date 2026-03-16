import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import travelImage1 from "../assets/2.jpeg";
import "./RegisterPage.css";

function LoginPage() {
  // Form state: username, password, checkbox for terms acceptance
  const [form, setForm] = useState({
    username: "",
    password: "",
    termsAccepted: false,
  });
  // Error and loading state
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  // Password visibility state
  const [showPassword, setShowPassword] = useState(false);

  // Navigation hook
  const navigate = useNavigate();

  // Redirect if token exists
  useEffect(() => {
    if (localStorage.getItem("token")) {
      navigate("/home", { replace: true });
    }
  }, [navigate]);

  // Handle input changes AND clear errors when typing
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setError(null);
  };

  // Toggle password visibility
  const handleShowPassword = () => setShowPassword((prev) => !prev);

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.termsAccepted) {
      setError("You must accept the Terms & Conditions.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:8000/api/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.username,
          password: form.password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("isStaff", data.is_staff ? "true" : "false");
        localStorage.setItem("isAdmin", data.is_superuser ? "true" : "false");

        // Redirect based on role
        if (data.is_superuser) {
          navigate("/admin-user-management", { replace: true });
        } else if (data.is_staff) {
          navigate("/staff-dashboard", { replace: true });
        } else {
          navigate("/home", { replace: true });
        }
      } else {
        setError(data.error || data.detail || "Login failed.");
      }
    } catch (err) {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="register-wrapper">
      <div className="register-card">
        {/* Right Side with Image */}
        <div className="register-right">
          <img src={travelImage1} alt="Login Illustration" />
        </div>
        {/* Left Side with Form */}
        <div className="register-left">
          <h2>Welcome Back</h2>
          <p>Login to continue your travel journey!</p>

          <form className="register-form" onSubmit={handleSubmit}>
            {/* Username */}
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              name="username"
              placeholder="kavin"
              value={form.username}
              onChange={handleChange}
              required
              autoComplete="username"
            />

            {/* Password with Eye Icon */}
            <label htmlFor="password">Password</label>
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                placeholder="Enter password"
                value={form.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
                style={{ paddingRight: "32px" }}
              />
              <span
                onClick={handleShowPassword}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  cursor: "pointer",
                  userSelect: "none"
                }}
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={0}
                role="button"
              >
                {showPassword ? (
                  // Eye open SVG
                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
                    <path
                      d="M12 5C7 5 2.73 8.11 1.49 12.24a1 1 0 0 0 0 .52C2.73 15.89 7 19 12 19c5 0 9.27-3.11 10.51-7.24a1 1 0 0 0 0-.52C21.27 8.11 17 5 12 5Zm0 12c-4.09 0-7.9-2.68-9-6 1.1-3.32 4.91-6 9-6s7.9 2.68 9 6c-1.1 3.32-4.91 6-9 6Zm0-9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
                      fill="#555"
                    />
                  </svg>
                ) : (
                  // Eye closed SVG
                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
                    <path
                      d="M12 5c5 0 9.27 3.11 10.51 7.24a1 1 0 0 1 0 .52C21.27 15.89 17 19 12 19c-2.03 0-3.93-.46-5.59-1.27M2 2l20 20"
                      stroke="#555"
                      strokeWidth="2"
                    />
                  </svg>
                )}
              </span>
            </div>

            {/* Terms Checkbox */}
            <div className="checkbox-group">
              <input
                type="checkbox"
                id="terms-login"
                name="termsAccepted"
                checked={form.termsAccepted}
                onChange={handleChange}
              />
              <label htmlFor="terms-login">
                I agree to the <Link to="/terms">Terms & Conditions</Link>
              </label>
            </div>

            {/* Error Message */}
            {error && <p style={{ color: "red" }}>{error}</p>}

            {/* Submit Button */}
            <button type="submit" disabled={!form.termsAccepted || loading}>
              {loading ? "Logging in..." : "Login"}
            </button>

            {/* Register link */}
            <p className="form-link">
              Don't have an account? <Link to="/register">Sign up</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
