import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import './BookingPage.css';
import Navbar from './Navbar.js';
import Footer from './Footer';

// Helper to calculate nights
function calculateNights(start, end) {
  if (!start || !end) return 0;
  const startDate = new Date(start);
  const endDate = new Date(end);
  return Math.max(Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)), 0);
}

// Load Razorpay script dynamically
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Query params
  const hotelId = searchParams.get('hotelId');
  const roomId = searchParams.get('roomId');
  const checkIn = searchParams.get('checkIn');
  const checkOut = searchParams.get('checkOut');
  const adults = searchParams.get('adults') || '1';
  const children = searchParams.get('children') || '0';

  // State variables
  const [hotel, setHotel] = useState(null);
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Booking process tracking
  const [bookingId, setBookingId] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [stage, setStage] = useState('userInfo'); // "userInfo" | "payment" | "success"

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [aadhar1, setAadhar1] = useState('');
  const [aadhar2, setAadhar2] = useState('');
  const [aadhar3, setAadhar3] = useState('');
  const [pan, setPan] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch hotel & room
  useEffect(() => {
    if (!hotelId) {
      setError('Missing hotel information');
      setLoading(false);
      return;
    }

    const fetchHotelData = async () => {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      if (!token) {
        setError('You must be logged in to book.');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`http://localhost:8000/api/hotels/hotels/${hotelId}/`, {
          headers: {
            'Authorization': `Token ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) throw new Error('Failed to fetch hotel data');

        const data = await response.json();
        setHotel(data);

        if (roomId && data.rooms) {
          const foundRoom = data.rooms.find(room => room.id.toString() === roomId);
          setRoom(foundRoom);
        } else {
          setRoom(null);
        }
      } catch (err) {
        setError(err.message || 'Error fetching hotel data');
      } finally {
        setLoading(false);
      }
    };

    fetchHotelData();
  }, [hotelId, roomId]);

  // Price calculations
  const nightsCount = calculateNights(checkIn, checkOut);
  const pricePerNight = room?.price_per_night || 0;
  const totalPrice = nightsCount * pricePerNight;

  // Validation
  const validateUserInfo = () => {
    if (!firstName.trim()) return 'Please enter first name';
    if (!lastName.trim()) return 'Please enter last name';
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) return 'Please enter a valid email';
    if (!phone.trim() || !/^\d{10}$/.test(phone)) return 'Please enter a valid 10-digit phone number';
    if (![aadhar1, aadhar2, aadhar3].every(p => /^\d{4}$/.test(p)))
      return 'Please enter a valid 12-digit Aadhar in three parts';
    if (!pan.trim() || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.toUpperCase()))
      return 'Please enter valid PAN number';
    return null;
  };

  // Handle form submit
  const handleUserInfoSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateUserInfo();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    setFormError('');
    const fullAadhar = aadhar1 + aadhar2 + aadhar3;

    try {
      const token = localStorage.getItem('token') || '';
      const response = await fetch('http://localhost:8000/api/hotels/bookings/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`,
        },
        body: JSON.stringify({
          hotel_id: hotelId,
          room_id: roomId,
          check_in: checkIn,
          check_out: checkOut,
          adults: Number(adults),
          children: Number(children),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          phone,
          aadhar: fullAadhar,
          pan: pan.toUpperCase(),
          total_price: totalPrice,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Already Booked');
      }

      const data = await response.json();
      if (!data.booking_id) throw new Error('Thank you for your booking,Welcome');

      setBookingId(data.booking_id);
      setStage('payment');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Razorpay payment
  async function displayRazorpay() {
    if (!bookingId) {
      alert('Please complete booking information first.');
      return;
    }

    const res = await loadRazorpayScript();
    if (!res) {
      alert('Razorpay SDK failed to load.');
      return;
    }

    const fullAadhar = aadhar1 + aadhar2 + aadhar3;
    const options = {
      key: 'YOUR_RAZORPAY_KEY_ID',
      amount: totalPrice * 100,
      currency: 'INR',
      name: hotel?.name || 'Hotel Booking',
      description: `Room: ${room?.name || ''} - ${checkIn} to ${checkOut}`,
      image: hotel?.hotelphotos?.[0]?.image || '',
      handler: (response) => {
        setPaymentStatus({
          success: true,
          message: `Payment successful! Payment ID: ${response.razorpay_payment_id}`,
        });
        setStage('success');
      },
      prefill: { name: `${firstName} ${lastName}`, email, contact: phone },
      notes: { bookingId, hotelId, roomId, checkIn, checkOut, adults, children },
      theme: { color: '#FDD835' },
    };

    new window.Razorpay(options).open();
  }

  if (loading) return <div className="loading">Loading booking details...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <>
      <Navbar />
      <div className="hotel-container">
        <h1 className="hotel-title">Booking Confirmation - {hotel?.name || 'Hotel'}</h1>
        <section className="hotel-overview">
          {hotel?.hotelphotos?.length > 0 ? (
            <img
              src={hotel.hotelphotos[0].image}
              alt={hotel.hotelphotos[0].alt_text || hotel.name}
              className="hotel-image-overview"
            />
          ) : (
            <p>No images available</p>
          )}
        </section>

        <div className="details-form-wrapper">
          {/* Left column: Hotel info */}
          <table className="hotel-info-table">
            <tbody>
              <tr><td>Address:</td><td>{hotel.address}</td></tr>
              <tr><td>Room:</td><td>{room?.name || 'N/A'}</td></tr>
              <tr><td>Check-in:</td><td>{checkIn}</td></tr>
              <tr><td>Check-out:</td><td>{checkOut}</td></tr>
              <tr><td>Guests:</td><td>{adults} adults, {children} children</td></tr>
              <tr><td>Nights:</td><td>{nightsCount}</td></tr>
              <tr><td>Price/night:</td><td>₹{pricePerNight}</td></tr>
              <tr className="total-row"><td>Total price:</td><td>₹{totalPrice}</td></tr>
            </tbody>
          </table>

          {/* Right column: Form */}
          {stage === 'userInfo' && (
            <section className="user-info-section">
              <h2>Booking Requirements</h2>
              <form onSubmit={handleUserInfoSubmit} className="user-info-form">
                <div className="name-group">
                  <div className="form-group">
                    <label htmlFor="firstName">First Name *</label>
                    <input id="firstName" value={firstName} onChange={e => setFirstName(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="lastName">Last Name *</label>
                    <input id="lastName" value={lastName} onChange={e => setLastName(e.target.value)} />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email *</label>
                  <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Phone Number (+91) *</label>
                  <input id="phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={10} />
                </div>

                <div className="form-group">
                  <label>Aadhar Number *</label>
                  <div className="aadhar-group">
                    <input value={aadhar1} onChange={e => /^\d{0,4}$/.test(e.target.value) && setAadhar1(e.target.value)} />
                    <input value={aadhar2} onChange={e => /^\d{0,4}$/.test(e.target.value) && setAadhar2(e.target.value)} />
                    <input value={aadhar3} onChange={e => /^\d{0,4}$/.test(e.target.value) && setAadhar3(e.target.value)} />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="pan">PAN Card *</label>
                  <input id="pan" value={pan} onChange={e => setPan(e.target.value.toUpperCase())} />
                </div>

                {formError && <p className="form-error">{formError}</p>}

                <button type="submit" className="availability-button" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Proceed to Payment'}
                </button>
              </form>
            </section>
          )}
        </div>

        {/* Payment Stage */}
        {stage === 'payment' && (
          <section className="payment-section">
            <h2>Payment Information</h2>
            <p>Click to securely pay via Razorpay</p>
            <button className="availability-button" onClick={displayRazorpay} disabled={totalPrice <= 0}>
              Pay ₹{totalPrice}
            </button>
            {paymentStatus && (
              <p className={paymentStatus.success ? 'payment-success' : 'payment-error'}>{paymentStatus.message}</p>
            )}
          </section>
        )}

        {/* Success Stage */}
        {stage === 'success' && (
          <section className="success-section">
            <h2>Thank you! Your booking is confirmed.</h2>
            <p><strong>Booking ID:</strong> {bookingId}</p>
            <p><strong>Total Paid:</strong> ₹{totalPrice}</p>
            <p><strong>Payment:</strong> {paymentStatus?.message}</p>
            <button className="availability-button" onClick={() => navigate('/')}>Back to Home</button>
          </section>
        )}
      </div>
      <Footer />
    </>
  );
}
