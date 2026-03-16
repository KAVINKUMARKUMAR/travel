import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import "./BookingConfirmation.css";

export default function BookingConfirmation() {
  const navigate = useNavigate();
  const location = useLocation();

  const [bookingData, setBookingData] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [paymentMethod, setPaymentMethod] = useState("UPI"); // Default to UPI
  const [selectedUPIApp, setSelectedUPIApp] = useState(null);
  const [cardDetails, setCardDetails] = useState({
    cardNumber: "",
    expiry: "",
    cc: "",
    saveCard: false,
  });
  const [selectedBank, setSelectedBank] = useState(null);

  const { tempId, carId, ...restState } = location.state || {};

  useEffect(() => {
    if (!tempId) return;
    axios
      .get(`http://localhost:8000/api/cars/booking-temp/${tempId}/`, {
        headers: {
          Authorization: `Token 22d105e5441b4f4319779322913b56b2f75d639d`,
        },
      })
      .then((res) => setBookingData(res.data))
      .catch((err) =>
        console.error(
          "Failed to fetch temp booking",
          err.response?.data || err.message
        )
      );
  }, [tempId]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      alert("Time expired! Returning to previous page.");
      navigate(-1);
      return;
    }
    const timerId = setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(timerId);
  }, [secondsLeft, navigate]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const formatDateTime = (dtString) => {
    if (!dtString) return "";
    try {
      const dt = new Date(dtString);
      return dt.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dtString;
    }
  };

  const UPI_APPS = [
    { id: "gpay", name: "Google Pay", logo: "http://localhost:8000/media/icons/icons8-google-pay-50.png" },
    { id: "phonepe", name: "PhonePe", logo: "http://localhost:8000/media/icons/icons8-phone-pe-50.png" },
    { id: "paytm", name: "Paytm UPI", logo: "http://localhost:8000/media/icons/icons8-paytm-50.png" },
  ];

  const BANKS = [
    { id: "sbi", name: "State Bank of India", logo: "http://localhost:8000/media/icons/icons8-bank-50.png" },
    { id: "hdfc", name: "HDFC Bank", logo: "http://localhost:8000/media/icons/icons8-bank-50.png" },
    { id: "icici", name: "ICICI Bank", logo: "http://localhost:8000/media/icons/icons8-bank-50.png" },
  ];

  const handlePay = async () => {
    try {
      await axios.post(
        "http://localhost:8000/api/cars/confirm-booking/",
        {
          temp_id: tempId,
          payment_method: paymentMethod,
          car_id: carId,
          plan: restState.plan,
          total_price: restState.totalPrice,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token 95aea52285e7144959fde044d7b787873ba0e7e3`,
          },
        }
      );
      alert("Booking confirmed!");
      navigate("/thank-you");
    } catch (error) {
      console.error("Error confirming booking", error);
      alert("Failed to confirm booking");
    }
  };

  const dataToShow = bookingData || restState;

  return (
    <div className="bc-container">
      {/* Top Bar */}
      <div className="bc-topbar">
        <button className="bc-back-btn" onClick={() => navigate(-1)}>
          &#8592;
        </button>
        <h3 className="hey">BookingConfirmation</h3>
      </div>

      <hr className="bc-divider" />

      {/* Booking details */}
      <div className="bc-booking-details">
        {dataToShow.car && <div><strong>Car:</strong> {dataToShow.car.name}</div>}
        {dataToShow.plan && <div><strong>Plan:</strong> {dataToShow.plan}</div>}
        {dataToShow.coupon && (
          <div>
            <strong>Coupon:</strong> {dataToShow.coupon.code} ({dataToShow.coupon.percentage}% off)
          </div>
        )}
        {dataToShow.totalPrice !== undefined && (
          <div><strong>Total Price:</strong> ₹{dataToShow.totalPrice.toFixed(2)}</div>
        )}
        {dataToShow.start_datetime && (
          <div>
            <strong>Pickup Date & Time:</strong> {formatDateTime(dataToShow.start_datetime)}
          </div>
        )}
        {dataToShow.end_datetime && (
          <div>
            <strong>Drop-off Date & Time:</strong> {formatDateTime(dataToShow.end_datetime)}
          </div>
        )}
      </div>

      {/* Price lock + timer */}
      <div className="bc-timer-section">
        <div className="bc-timer-text">PRICE LOCKED FOR 10 MINS</div>
        <div className="bc-timer-subtext">Complete your Payment Soon</div>
        <div className="bc-timer-countdown">{formatTime(secondsLeft)}</div>
      </div>

      {/* Payment Container */}
      <div className="bc-payment-container">
        {/* Left - Payment options */}
        <div className="bc-payment-options">
          <h3>OTHER PAYMENT OPTIONS</h3>

          <div
            className={`bc-pay-option ${paymentMethod === "UPI" ? "active" : ""}`}
            onClick={() => {
              setPaymentMethod("UPI");
              setSelectedUPIApp(null);
            }}
          >
            <img src="http://localhost:8000/media/icons/icons8-bhim-50.png" alt="UPI" />
            <div>UPI</div>
          </div>

          <div
            className={`bc-pay-option ${paymentMethod === "Card" ? "active" : ""}`}
            onClick={() => setPaymentMethod("Card")}
          >
            <img src="http://localhost:8000/media/icons/icons8-credit-card-50.png" alt="Card" />
            <div>Credit/Debit/ATM Card</div>
          </div>

          <div
            className={`bc-pay-option ${paymentMethod === "NetBanking" ? "active" : ""}`}
            onClick={() => setPaymentMethod("NetBanking")}
          >
            <img src="http://localhost:8000/media/icons/icons8-bank-50.png" alt="Net Banking" />
            <div>Net Banking</div>
          </div>
        </div>

        {/* Right - Payment details */}
        <div className="bc-payment-details">
          {paymentMethod === "UPI" && (
            <>
              <h3>Select a UPI App</h3>
              <div>Amount: ₹{dataToShow.totalPrice?.toFixed(2)}</div>
              <div className="bc-list">
                {UPI_APPS.map((app) => (
                  <div
                    key={app.id}
                    className={`bc-list-item ${selectedUPIApp === app.id ? "active" : ""}`}
                    onClick={() => setSelectedUPIApp(app.id)}
                  >
                    <img src={app.logo} alt={app.name} />
                    <div>{app.name}</div>
                  </div>
                ))}
              </div>
              <button
                className="bc-pay-btn"
                onClick={handlePay}
                disabled={
                  !paymentMethod ||
                  (paymentMethod === "UPI" && !selectedUPIApp) ||
                  (paymentMethod === "NetBanking" && !selectedBank) ||
                  (paymentMethod === "Card" && !cardDetails.cardNumber)
                }
              >
                Pay ₹{dataToShow.totalPrice?.toFixed(2)}
              </button>
            </>
          )}

          {paymentMethod === "Card" && (
            <>
              <h3>Enter Card Details</h3>
              <div className="bc-amount">Amount: ₹{dataToShow.totalPrice?.toFixed(2)}</div>
              <input
                className="bc-input"
                type="text"
                placeholder="Card Number"
                value={cardDetails.cardNumber}
                onChange={(e) => setCardDetails({ ...cardDetails, cardNumber: e.target.value })}
              />
              <div className="bc-input-row">
                <input
                  className="bc-input"
                  type="text"
                  placeholder="MM/YY"
                  value={cardDetails.expiry}
                  onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                />
                <input
                  className="bc-input"
                  type="text"
                  placeholder="CVC"
                  value={cardDetails.cc}
                  onChange={(e) => setCardDetails({ ...cardDetails, cc: e.target.value })}
                />
              </div>
              <label className="bc-checkbox-label">
                <input
                  type="checkbox"
                  checked={cardDetails.saveCard}
                  onChange={(e) => setCardDetails({ ...cardDetails, saveCard: e.target.checked })}
                />
                Securely save card details
              </label>
              <button
                className="bc-pay-btn"
                onClick={handlePay}
                disabled={
                  !paymentMethod ||
                  (paymentMethod === "UPI" && !selectedUPIApp) ||
                  (paymentMethod === "NetBanking" && !selectedBank) ||
                  (paymentMethod === "Card" && !cardDetails.cardNumber)
                }
              >
                Pay ₹{dataToShow.totalPrice?.toFixed(2)}
              </button>
            </>
          )}

          {paymentMethod === "NetBanking" && (
            <>
              <h3>Net Banking</h3>
              <div className="bc-amount">Amount: ₹{dataToShow.totalPrice?.toFixed(2)}</div>
              {BANKS.map((bank) => (
                <div
                  key={bank.id}
                  className={`bc-list-item ${selectedBank === bank.id ? "active" : ""}`}
                  onClick={() => setSelectedBank(bank.id)}
                >
                  <img src={bank.logo} alt={bank.name} />
                  <div>{bank.name}</div>
                </div>
              ))}
              <button
                className="bc-pay-btn"
                onClick={handlePay}
                disabled={
                  !paymentMethod ||
                  (paymentMethod === "UPI" && !selectedUPIApp) ||
                  (paymentMethod === "NetBanking" && !selectedBank) ||
                  (paymentMethod === "Card" && !cardDetails.cardNumber)
                }
              >
                Pay ₹{dataToShow.totalPrice?.toFixed(2)}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
