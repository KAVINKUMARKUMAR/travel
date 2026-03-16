import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import travelImage from "../assets/travel-vision-board.jpeg";
import "./RegisterPage.css";

function RegisterPage() {
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
    termsAccepted: false,
  });

  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();

  // 🚩 Redirect if already logged in
  useEffect(() => {
    if (localStorage.getItem("token")) {
      navigate("/home", { replace: true });
    }
  }, [navigate]);

  // Handle input changes & clear errors on edit
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setError(null);
  };

  // Toggle password visibility
  const toggleShowPassword = () => setShowPassword((prev) => !prev);
  const toggleShowConfirmPassword = () => setShowConfirmPassword((prev) => !prev);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.termsAccepted) {
      setError("You must accept the Terms & Conditions.");
      return;
    }

    // Basic password comparison before API call
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    try {
      const response = await fetch("http://localhost:8000/api/register/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password,
          confirm_password: form.confirm_password,
        }),
      });
      const data = await response.json();
      if (response.status === 201) {
        navigate("/login");
      } else {
        setError(data.error || "Registration failed.");
      }
    } catch (err) {
      setError("Network error. Please try again.");
    }
  };

  return (
    <div className="register-wrapper">
      <div className="register-card">
        <div className="register-left">
          <h2>Create Your Account</h2>
          <p>Sign up to explore dream destinations and adventures!</p>
          <form className="register-form" onSubmit={handleSubmit}>
            <label htmlFor="username">Username</label>
            <input
              type="text"
              name="username"
              placeholder="kavin"
              value={form.username}
              onChange={handleChange}
              required
              autoComplete="username"
            />

            <label htmlFor="email">Email</label>
            <input
              type="email"
              name="email"
              placeholder="kavin@mail.com"
              value={form.email}
              onChange={handleChange}
              required
              autoComplete="email"
            />

            <label htmlFor="password">Password</label>
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter password"
                value={form.password}
                onChange={handleChange}
                required
                autoComplete="new-password"
                style={{ paddingRight: "32px" }}
              />
              <span
                onClick={toggleShowPassword}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  cursor: "pointer",
                  userSelect: "none",
                }}
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={0}
                role="button"
              >
                {showPassword ? (
                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
                    <path
                      d="M12 5C7 5 2.73 8.11 1.49 12.24a1 1 0 0 0 0 .52C2.73 15.89 7 19 12 19c5 0 9.27-3.11 10.51-7.24a1 1 0 0 0 0-.52C21.27 8.11 17 5 12 5Zm0 12c-4.09 0-7.9-2.68-9-6 1.1-3.32 4.91-6 9-6s7.9 2.68 9 6c-1.1 3.32-4.91 6-9 6Zm0-9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
                      fill="#555"
                    />
                  </svg>
                ) : (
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

            <label htmlFor="confirm_password">Confirm Password</label>
            <div style={{ position: "relative" }}>
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirm_password"
                placeholder="Confirm password"
                value={form.confirm_password}
                onChange={handleChange}
                required
                autoComplete="new-password"
                style={{ paddingRight: "32px" }}
              />
              <span
                onClick={toggleShowConfirmPassword}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  cursor: "pointer",
                  userSelect: "none",
                }}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                tabIndex={0}
                role="button"
              >
                {showConfirmPassword ? (
                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
                    <path
                      d="M12 5C7 5 2.73 8.11 1.49 12.24a1 1 0 0 0 0 .52C2.73 15.89 7 19 12 19c5 0 9.27-3.11 10.51-7.24a1 1 0 0 0 0-.52C21.27 8.11 17 5 12 5Zm0 12c-4.09 0-7.9-2.68-9-6 1.1-3.32 4.91-6 9-6s7.9 2.68 9 6c-1.1 3.32-4.91 6-9 6Zm0-9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
                      fill="#555"
                    />
                  </svg>
                ) : (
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

            <div className="checkbox-group">
              <input
                type="checkbox"
                id="terms"
                name="termsAccepted"
                checked={form.termsAccepted}
                onChange={handleChange}
              />
              <label htmlFor="terms">
                I agree to the <Link to="/terms">Terms & Conditions</Link>
              </label>
            </div>

            {error && <p style={{ color: "red" }}>{error}</p>}

            <button type="submit" disabled={!form.termsAccepted}>
              Sign up
            </button>

            <p className="form-link">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </form>
        </div>
        <div className="register-right">
          <img src={travelImage} alt="Register Illustration" />
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
