import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './BookingSummaryPage.css'; // Import CSS file here
import Navbar from '../Navbar';
import Footer from '../Footer';

const PAYMENT_METHODS = {
  DEBIT_CARD: "debit_card",
  CREDIT_CARD: "credit_card",
  BANK_DETAILS: "bank_details",
  UPI: "upi",
};

const BookingSummaryPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(PAYMENT_METHODS.DEBIT_CARD);

  // Controlled input states for payment details
  const [debitCard, setDebitCard] = useState({ cardNumber: '', expiry: '', cvv: '', name: '' });
  const [creditCard, setCreditCard] = useState({ cardNumber: '', expiry: '', cvv: '', name: '' });
  const [bankDetails, setBankDetails] = useState({ accountNumber: '', ifsc: '', name: '' });
  const [upi, setUpi] = useState({ upiId: '' });

  const [formError, setFormError] = useState('');
  const [bookingCreated, setBookingCreated] = useState(false);

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setError('Please login to view booking details.');
          setLoading(false);
          return;
        }

        const response = await fetch(`http://localhost:8000/api/flights/booking/${bookingId}/`, {
          headers: { 'Authorization': `Token ${token}` },
        });

        if (!response.ok) {
          if (response.status === 404) setError('Booking not found.');
          else if (response.status === 403) setError('You are not authorized to view this booking.');
          else setError('Failed to fetch booking details.');
          setLoading(false);
          return;
        }

        const data = await response.json();
        setBooking(data);
        setLoading(false);
      } catch {
        setError('An unexpected error occurred.');
        setLoading(false);
      }
    };

    if (bookingId) {
      fetchBooking();
    } else {
      // If no bookingId param, assume user is creating a new booking and no fetch needed
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => { document.body.removeChild(script); };
  }, []);

  // Start Razorpay payment with the booking info after booking is created
  const startRazorpayPayment = (bookingData) => {
    if (!bookingData) return;

    const amountInPaise = Math.round(Number(bookingData.total_price) * 100);
    if (!amountInPaise || amountInPaise <= 0) {
      alert('Invalid payment amount.');
      return;
    }

    setPaymentProcessing(true);

    const options = {
      key: "YOUR_RAZORPAY_KEY_ID", // Replace with your Razorpay key here
      amount: amountInPaise,
      currency: "INR",
      name: "Your Company Name",
      description: `Payment for booking ${bookingData.booking_id}`,
      handler: function (response) {
        alert("Payment successful! Payment ID: " + response.razorpay_payment_id);
        setPaymentProcessing(false);
        // Optionally, handle backend confirmation or navigate user somewhere
      },
      modal: {
        ondismiss: function () {
          setPaymentProcessing(false);
          alert("Payment cancelled.");
        }
      },
      prefill: {
        email: bookingData.passengers?.[0]?.email || '',
        contact: bookingData.passengers?.[0]?.mobile || '',
      },
      theme: { color: "#1976D2" },
    };

    if (!window.Razorpay) {
      alert("Razorpay SDK not loaded. Please include Razorpay checkout.js script.");
      setPaymentProcessing(false);
      return;
    }

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  // Validate payment form inputs based on selected method
  const validatePaymentForm = () => {
    setFormError('');

    if (selectedPaymentMethod === PAYMENT_METHODS.DEBIT_CARD) {
      const { cardNumber, expiry, cvv, name } = debitCard;
      if (cardNumber.length < 12) return setFormError('Please enter a valid debit card number.');
      if (!expiry) return setFormError('Please enter expiry date.');
      if (cvv.length < 3) return setFormError('Please enter CVV.');
      if (!name) return setFormError('Please enter cardholder name.');
    } else if (selectedPaymentMethod === PAYMENT_METHODS.CREDIT_CARD) {
      const { cardNumber, expiry, cvv, name } = creditCard;
      if (cardNumber.length < 12) return setFormError('Please enter a valid credit card number.');
      if (!expiry) return setFormError('Please enter expiry date.');
      if (cvv.length < 3) return setFormError('Please enter CVV.');
      if (!name) return setFormError('Please enter cardholder name.');
    } else if (selectedPaymentMethod === PAYMENT_METHODS.BANK_DETAILS) {
      const { accountNumber, ifsc, name } = bankDetails;
      if (!accountNumber) return setFormError('Please enter account number.');
      if (!ifsc) return setFormError('Please enter IFSC code.');
      if (!name) return setFormError('Please enter account holder name.');
    } else if (selectedPaymentMethod === PAYMENT_METHODS.UPI) {
      const { upiId } = upi;
      if (!upiId) return setFormError('Please enter UPI ID.');
    }

    return true;
  };

  // Called when Pay button clicked
  const handlePayClick = async () => {
    // Validate payment form fields first
    if (!validatePaymentForm()) {
      return;
    }

    // If booking already created, just start Razorpay payment directly
    if (bookingCreated && booking) {
      startRazorpayPayment(booking);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Please login to proceed with booking and payment.');
        setLoading(false);
        return;
      }

      // Prepare booking payload using existing booking state
      // You need to have the booking details here to post to /api/book-flight/
      // For this example, we assume 'booking' state contains the data needed for booking creation
      // If booking is loaded from params, we do not create a new one.
      // If bookingId param missing, you must collect booking data from user input or context here.
      // Replace example below with your actual booking data input states if you have it.

      if (!booking) {
        setError('No booking details available to create booking.');
        setLoading(false);
        return;
      }

      const payload = {
        flight: booking.flight_detail ? booking.flight_detail.id : booking.flight, // flight id
        passengers: booking.passengers || [],
        selected_seats: booking.passengers?.map(p => p.seat_number) || [],
        total_price: booking.total_price,
        special_requests: booking.special_requests || '',
      };

      const response = await fetch('http://localhost:8000/api/flights/book-flight/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        setError(errData?.detail || 'Failed to create booking.');
        setLoading(false);
        return;
      }

      const data = await response.json();
      setBooking(data);
      setBookingCreated(true);
      setLoading(false);

      alert('Booking created successfully! Proceeding to payment.');

      // Start Razorpay payment now
      startRazorpayPayment(data);

    } catch (err) {
      setError('Unexpected error occurred during booking creation.');
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading booking details...</div>;
  if (error) return <div style={{ padding: '2rem', textAlign: 'center', color: 'red' }}>Error: {error}</div>;

  return (
    <>
      <Navbar />
      <div className="booking-summary-page">
        <h1 className="booking-titles">Booking Summary</h1>
        <p className="booking-subtitle">
          Thank you for choosing us! Below are your booking details. Please review carefully and proceed to payment.
        </p>
        <section className="booking-grid-section">

          {/* Flight info */}
          <div className="grid-item">
            <section className="section">
              <h3>Flight Information</h3>
              <p>
                <strong>Flight:</strong> {booking?.flight_detail?.airline || booking?.flight_detail?.airline || 'N/A'} - {booking?.flight_detail?.flight_number || 'N/A'}
              </p>
              <p><strong>Date:</strong> {booking?.flight_detail?.flight_date || 'N/A'}</p>
              <p>
                <strong>Departure:</strong> {booking?.flight_detail?.departure_airport?.code || 'N/A'} - {booking?.flight_detail?.departure_airport?.name || ''} Airport at {booking?.flight_detail?.departure_time || 'N/A'}
              </p>
              <p>
                <strong>Arrival:</strong> {booking?.flight_detail?.arrival_airport?.code || 'N/A'} - {booking?.flight_detail?.arrival_airport?.name || ''} Airport at {booking?.flight_detail?.arrival_time || 'N/A'}
              </p>
              <p>Carbon Emission: {booking?.flight_detail?.carbon_emission || 'N/A'}</p>
            </section>
          </div>

          {/* Booking info */}
          <div className="grid-item">
            <section className="section">
              <h3>Booking Information</h3>
              <p><strong>Booking ID:</strong> {booking?.booking_id || 'N/A'}</p>
              <p><strong>Ticket ID:</strong> {booking?.ticket?.ticket_id || 'N/A'}</p>
              <p><strong>Total Price:</strong> ₹{booking?.total_price != null ? Number(booking.total_price).toFixed(2) : 'N/A'}</p>
              <p><strong>Special Requests:</strong> {booking?.special_requests || 'None'}</p>
              <p style={{ fontSize: '0.9rem', color: '#555' }}>
                <em>Note: If you have special requests, the airline will do its best to accommodate them.</em>
              </p>
            </section>
          </div>

          {/* Passengers */}
          <div className="grid-item">
            <section className="section passengers-section">
              <h3 className="section-heading">Passengers</h3>
              {booking?.passengers?.length > 0 ? (
                <div className="passenger-list">
                  {booking.passengers.map((p, index) => (
                    <div key={index} className="passenger-entry">
                      <div className="passenger-row">
                        <span className="passenger-label">Full Name:</span>
                        <span className="passenger-value">{p.first_name} {p.last_name}</span>
                      </div>
                      <div className="passenger-row">
                        <span className="passenger-label">Gender:</span>
                        <span className="passenger-value">{p.gender}</span>
                      </div>
                      <div className="passenger-row">
                        <span className="passenger-label">Email:</span>
                        <span className="passenger-value">{p.email}</span>
                      </div>
                      <div className="passenger-row">
                        <span className="passenger-label">Mobile:</span>
                        <span className="passenger-value">{p.mobile}</span>
                      </div>
                      <div className="passenger-row">
                        <span className="passenger-label">Seat:</span>
                        <span className="passenger-value">{p.seat_number || 'Not Assigned'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-passengers">No passenger information available.</p>
              )}
              <p className="passenger-note">
                <em>Ensure all passenger details are accurate before payment.</em>
              </p>
            </section>
          </div>

          {/* Payment section */}
          <div className="grid-item">
            <section className="payment-section">
              <h3 style={{ marginBottom: '10px', color: '#f3a712' }}>Select Payment Method</h3>
              <p style={{ fontSize: '1rem', color: '#333', marginBottom: '10px' }}>
                Please select a payment method and provide the necessary details. We use secure payment gateways to ensure your data safety.
              </p>
              <div className="payment-methods">
                <label className={selectedPaymentMethod === PAYMENT_METHODS.DEBIT_CARD ? 'selected' : ''}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={PAYMENT_METHODS.DEBIT_CARD}
                    checked={selectedPaymentMethod === PAYMENT_METHODS.DEBIT_CARD}
                    onChange={() => setSelectedPaymentMethod(PAYMENT_METHODS.DEBIT_CARD)}
                  />
                  Debit Card
                </label>
                <label className={selectedPaymentMethod === PAYMENT_METHODS.CREDIT_CARD ? 'selected' : ''}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={PAYMENT_METHODS.CREDIT_CARD}
                    checked={selectedPaymentMethod === PAYMENT_METHODS.CREDIT_CARD}
                    onChange={() => setSelectedPaymentMethod(PAYMENT_METHODS.CREDIT_CARD)}
                  />
                  Credit Card
                </label>
                <label className={selectedPaymentMethod === PAYMENT_METHODS.BANK_DETAILS ? 'selected' : ''}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={PAYMENT_METHODS.BANK_DETAILS}
                    checked={selectedPaymentMethod === PAYMENT_METHODS.BANK_DETAILS}
                    onChange={() => setSelectedPaymentMethod(PAYMENT_METHODS.BANK_DETAILS)}
                  />
                  Bank Details
                </label>
                <label className={selectedPaymentMethod === PAYMENT_METHODS.UPI ? 'selected' : ''}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={PAYMENT_METHODS.UPI}
                    checked={selectedPaymentMethod === PAYMENT_METHODS.UPI}
                    onChange={() => setSelectedPaymentMethod(PAYMENT_METHODS.UPI)}
                  />
                  UPI
                </label>
              </div>

              {selectedPaymentMethod === PAYMENT_METHODS.DEBIT_CARD && (
                <PaymentCardForm data={debitCard} setData={setDebitCard} cardType="Debit Card" />
              )}
              {selectedPaymentMethod === PAYMENT_METHODS.CREDIT_CARD && (
                <PaymentCardForm data={creditCard} setData={setCreditCard} cardType="Credit Card" />
              )}
              {selectedPaymentMethod === PAYMENT_METHODS.BANK_DETAILS && (
                <BankDetailsForm data={bankDetails} setData={setBankDetails} />
              )}
              {selectedPaymentMethod === PAYMENT_METHODS.UPI && (
                <UpiForm data={upi} setData={setUpi} />
              )}

              {formError && <p className="form-error">{formError}</p>}
            </section>
          </div>

        </section>

        <div className="buttons-container">
          <button
            onClick={() => navigate(-1)}
            className="btn btn-go-back"
            type="button"
            aria-label="Go back"
          >
            Go Back
          </button>
          <button
            onClick={handlePayClick}
            disabled={paymentProcessing}
            className="btn btn-pay"
            type="button"
            aria-label="Proceed to payment"
          >
            Pay ₹{booking?.total_price != null ? Number(booking.total_price).toFixed(2) : 'N/A'}
          </button>
        </div>
      </div>
      <Footer />
    </>
  );
};


// Payment form components
const mediumFormStyle = {
  background: "#fff",
  color: "#111",
  padding: "32px 32px 24px",
  boxShadow: "0 2px 8px rgba(32,40,56,0.09)",
  borderRadius: "12px",
  maxWidth: 700,
  width: "100%",
  fontFamily: "Inter, Segoe UI, Arial, sans-serif",
  fontSize: 17,
  marginTop:"24px",
};

const headingStyle = {
  color: "#FFD600", // Medium yellow
  fontWeight: 700,
  fontSize: "1.3em",
  margin: "0 0 18px 0",
  letterSpacing: "0.5px"
};

const labelStyle = {
  fontWeight: 500,
  marginBottom: "4px",
  display: "block",
};

const inputStyle = {
  padding: "10px 12px",
  borderRadius: "6px",
  border: "1.1px solid #cccccc",
  width: "100%",
  boxSizing: "border-box",
  fontSize: "1em",
  background: "#fff",
  color: "#111",
  outline: "none",
  transition: "border-color 0.2s",
  marginTop: "4px"
};

const tableStyle = {
  width: "100%",
  borderCollapse: "separate",
  borderSpacing: "10px 16px"
};

const tdStyle = {
  width: "36%",
  verticalAlign: "middle"
};

export const PaymentCardForm = ({ data, setData, cardType }) => (
  <div className="payment-form" style={mediumFormStyle}>
    <h4 style={headingStyle}>{cardType} Details</h4>
    <table style={tableStyle}>
      <tbody>
        <tr>
          <td style={tdStyle}>
            <label className="input-label" htmlFor="cardNumber" style={labelStyle}>
              Card Number
            </label>
          </td>
          <td>
            <input
              id="cardNumber"
              type="text"
              placeholder="1234 5678 9012 3456"
              maxLength={16}
              value={data.cardNumber}
              onChange={e =>
                setData({ ...data, cardNumber: e.target.value.replace(/\D/g, "") })
              }
              className="input-field"
              style={inputStyle}
              autoComplete="cc-number"
              inputMode="numeric"
              pattern="[0-9 ]*"
            />
          </td>
        </tr>
        <tr>
          <td style={tdStyle}>
            <label className="input-label" htmlFor="expiry" style={labelStyle}>
              Expiry (MM/YY)
            </label>
          </td>
          <td>
            <input
              id="expiry"
              type="text"
              placeholder="08/25"
              maxLength={5}
              value={data.expiry}
              onChange={e => setData({ ...data, expiry: e.target.value })}
              className="input-field"
              style={inputStyle}
              autoComplete="cc-exp"
              inputMode="numeric"
              pattern="\d{2}/\d{2}"
            />
          </td>
        </tr>
        <tr>
          <td style={tdStyle}>
            <label className="input-label" htmlFor="cvv" style={labelStyle}>
              CVV
            </label>
          </td>
          <td>
            <input
              id="cvv"
              type="password"
              placeholder="123"
              maxLength={4}
              value={data.cvv}
              onChange={e =>
                setData({ ...data, cvv: e.target.value.replace(/\D/g, "") })
              }
              className="input-field"
              style={inputStyle}
              autoComplete="cc-csc"
              inputMode="numeric"
              pattern="\d{3,4}"
            />
          </td>
        </tr>
        <tr>
          <td style={tdStyle}>
            <label className="input-label" htmlFor="nameOnCard" style={labelStyle}>
              Name on Card
            </label>
          </td>
          <td>
            <input
              id="nameOnCard"
              type="text"
              placeholder="Cardholder Name"
              value={data.name}
              onChange={e => setData({ ...data, name: e.target.value })}
              className="input-field"
              style={inputStyle}
              autoComplete="cc-name"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
);

// Bank Details Form
export const BankDetailsForm = ({ data, setData }) => (
  <div className="payment-form" style={mediumFormStyle}>
    <h4 style={headingStyle}>Bank Transfer Details</h4>
    <table style={tableStyle}>
      <tbody>
        <tr>
          <td style={tdStyle}>
            <label className="input-label" htmlFor="accountNumber" style={labelStyle}>
              Account Number
            </label>
          </td>
          <td>
            <input
              id="accountNumber"
              type="text"
              placeholder="1234567890"
              value={data.accountNumber}
              onChange={e =>
                setData({ ...data, accountNumber: e.target.value.replace(/\D/g, "") })
              }
              className="input-field"
              style={inputStyle}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
            />
          </td>
        </tr>
        <tr>
          <td style={tdStyle}>
            <label className="input-label" htmlFor="ifsc" style={labelStyle}>
              IFSC Code
            </label>
          </td>
          <td>
            <input
              id="ifsc"
              type="text"
              placeholder="ABCD0123456"
              value={data.ifsc}
              onChange={e =>
                setData({ ...data, ifsc: e.target.value.toUpperCase() })
              }
              className="input-field"
              style={inputStyle}
              autoComplete="off"
              maxLength={11}
            />
          </td>
        </tr>
        <tr>
          <td style={tdStyle}>
            <label className="input-label" htmlFor="accountHolderName" style={labelStyle}>
              Account Holder Name
            </label>
          </td>
          <td>
            <input
              id="accountHolderName"
              type="text"
              placeholder="Name as per bank records"
              value={data.name}
              onChange={e => setData({ ...data, name: e.target.value })}
              className="input-field"
              style={inputStyle}
              autoComplete="name"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
);

// UPI Form
export const UpiForm = ({ data, setData }) => (
  <div className="payment-form" style={mediumFormStyle}>
    <h4 style={headingStyle}>UPI Payment</h4>
    <table style={tableStyle}>
      <tbody>
        <tr>
          <td style={tdStyle}>
            <label className="input-label" htmlFor="upiId" style={labelStyle}>
              UPI ID
            </label>
          </td>
          <td>
            <input
              id="upiId"
              type="text"
              placeholder="example@bank"
              value={data.upiId}
              onChange={e => setData({ upiId: e.target.value })}
              className="input-field"
              style={inputStyle}
              autoComplete="off"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
);

export default BookingSummaryPage;
