import React, { useState, useEffect, useMemo } from "react";
import "./FlightBookingPage.css";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from '../Navbar';
import Footer from '../Footer';

const IconChevronDown = ({ className = "" }) => (
  <svg
    className={className}
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const ImportantInformation = () => {
  const [open, setOpen] = useState(false);

  return (
    <section className="important-information cards">
      <button
        type="button"
        className="important-information__toggle"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-controls="important-info-details"
      >
        <h1 className="important-information__title">Important Information</h1>
        <span className={`important-information__chevron${open ? " open" : ""}`}>
          <IconChevronDown />
        </span>
      </button>
      <div
        id="important-info-details"
        className={`important-information__details${open ? " open" : ""}`}
        style={{ display: open ? "block" : "none" }}
      >
        {/* Your content here */}
        <p><strong>Get a quick summary, just ask Myra!</strong></p>
        <p>
          <strong>Check travel guidelines and baggage information below:</strong><br />
          Carry no more than 1 check-in baggage and 1 hand baggage per passenger. If violated, airline may levy extra charges.
        </p>
        <p>
          <strong>Unaccompanied Minors Travelling:</strong><br />
          Children below 18 years travelling alone may be classified as Unaccompanied Minors (UMNR) and can be subject to airline-specific UMNR rules, forms, and charges. Non-compliance may lead to denied boarding. Please check respective airline website for exact requirements. MakeMyTrip will not control airline decisions or charges.
        </p>
      </div>
    </section>
  );
};

const TripSecureAccordion = ({ tripSecureSelected, selectTripSecure, deselectTripSecure }) => {
  const [open, setOpen] = useState(false);

  return (
    <section className="trip-secure cards">
      <button
        type="button"
        className="trip-secure__toggle"
        aria-expanded={open}
        aria-controls="trip-secure-details"
        onClick={() => setOpen(prev => !prev)}
      >
        <h3 className="trip-secure__title">Trip Secure</h3>
        <span className={`trip-secure__chevron${open ? " open" : ""}`}>
          <IconChevronDown />
        </span>
      </button>

      {open && (
        <div className="trip-secure__details" id="trip-secure-details">
          <p>₹ 399/Traveller (18% GST included)</p>
          <ul className="trip-secure__benefits">
            <li>24x7 support</li>
            <li>Baggage Assistance</li>
            <li>Flat ₹ 50,000 Personal Accident</li>
            <li>Flat ₹ 2,500 Loss of Checked-in Baggage</li>
          </ul>
          <p className="trip-secure__note">Recommended for your travel within India.</p>
          <div className="trip-secure__actions">
            <button
              className={`btn btn-primary ${tripSecureSelected ? "selected" : ""}`}
              type="button"
              aria-pressed={tripSecureSelected}
              onClick={selectTripSecure}
            >
              Yes, Secure my trip.
            </button>
            <button
              className={`btn btn-secondary ${!tripSecureSelected ? "selected" : ""}`}
              type="button"
              aria-pressed={!tripSecureSelected}
              onClick={deselectTripSecure}
            >
              No, I will book without trip secure.
            </button>
          </div>
          <p className="trip-secure__terms">
            Trip Secure is non-refundable. By selecting it, I confirm all travelers are Indian nationals, aged 6 months to 90 years, and accept the&nbsp;
            <a
              href="https://tripmoneycmshtmlak.mmtcdn.com/html/MMT_DIGIT_DF_OW_14_f872a1bd74.html"
              target="_blank"
              rel="noopener noreferrer"
              className="trip-secure__link"
            >
              T&Cs
            </a>.
          </p>
          <section className="traveller-details">
            <p className="traveller-details__warning">
              Important: Enter name as mentioned on your passport or Government approved IDs.
            </p>
            <p className="traveller-details__info">
              Please ensure that the Frequent Flyer No entered here is against the same passenger name otherwise the points will not be updated by the airline.
            </p>
            <p className="traveller-details__note">You have not added any adults to the list.</p>
          </section>
        </div>
      )}
      
    </section>
  );
};


const PassengerDetailsSection = ({ passengers, onChangePassengers }) => {
  const handleInputChange = (index, field, value) => {
    const updated = [...passengers];
    updated[index][field] = value;
    onChangePassengers(updated);
  };

  const addPassenger = () => {
    onChangePassengers([
      ...passengers,
      { firstName: "", lastName: "", gender: "", email: "", mobile: "" },
    ]);
  };

  const removePassenger = (index) => {
    if (passengers.length === 1) return;
    const updated = passengers.filter((_, i) => i !== index);
    onChangePassengers(updated);
  };

  return (
    <section
      className="card booking-form-card passenger-details-form"
      style={{ minWidth: "400px", margin: "0 auto" }}
      aria-label="Passenger details for booking"
    >
      <h2 className="section-titles">Passenger Details</h2>
      {passengers.map((p, idx) => (
        <form key={idx} className="booking-form" onSubmit={(e) => e.preventDefault()}>
          <h3>Passenger {idx + 1}</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor={`firstName-${idx}`}>First Name *</label>
              <input
                id={`firstName-${idx}`}
                type="text"
                required
                placeholder="Enter first name"
                value={p.firstName}
                onChange={(e) => handleInputChange(idx, "firstName", e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor={`lastName-${idx}`}>Last Name *</label>
              <input
                id={`lastName-${idx}`}
                type="text"
                required
                placeholder="Enter last name"
                value={p.lastName}
                onChange={(e) => handleInputChange(idx, "lastName", e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label>Gender *</label>
            <div className="gender-options" role="group" aria-label={`Select gender for passenger ${idx + 1}`}>
              <label>
                <input
                  type="radio"
                  name={`gender-${idx}`}
                  value="male"
                  checked={p.gender === "male"}
                  onChange={() => handleInputChange(idx, "gender", "male")}
                  required
                />
                Male
              </label>
              <label style={{ marginLeft: "12px" }}>
                <input
                  type="radio"
                  name={`gender-${idx}`}
                  value="female"
                  checked={p.gender === "female"}
                  onChange={() => handleInputChange(idx, "gender", "female")}
                />
                Female
              </label>
            </div>
          </div>
          <div className="form-group">
            <label htmlFor={`mobile-${idx}`}>Mobile Number *</label>
            <input
              id={`mobile-${idx}`}
              type="tel"
              required
              placeholder="Enter mobile number"
              value={p.mobile}
              onChange={(e) => handleInputChange(idx, "mobile", e.target.value)}
              pattern="\d{10}"
              title="Enter 10 digit mobile number"
            />
          </div>
          <div className="form-group">
            <label htmlFor={`email-${idx}`}>Email Address *</label>
            <input
              id={`email-${idx}`}
              type="email"
              required
              placeholder="Enter email address"
              value={p.email}
              onChange={(e) => handleInputChange(idx, "email", e.target.value)}
            />
          </div>

          {passengers.length > 1 && (
            <button
              type="button"
              onClick={() => removePassenger(idx)}
              className="btn btn-remove"
              aria-label={`Remove passenger ${idx + 1}`}
              style={{
                backgroundColor: "#e53e3e",
                color: "white",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                cursor: "pointer",
                marginTop: "10px",
              }}
            >
              Remove Passenger
            </button>
          )}
          <hr style={{ marginTop: "20px", marginBottom: "20px" }} />
        </form>
      ))}
      <button
        type="button"
        className="btn btn-add"
        onClick={addPassenger}
        aria-label="Add passenger"
        style={{
          backgroundColor: "#2b6cb0",
          color: "white",
          border: "none",
          padding: "10px 16px",
          borderRadius: "8px",
          cursor: "pointer",
          marginTop: "10px",
        }}
      >
        + Add Passenger
      </button>
    </section>
  );
};

const SeatInformationAccordion = ({
  seatLayout,
  selectedSeats,
  toggleSeat,
  passengers,
  setPassengers,
}) => {
  const [open, setOpen] = useState(true); // Default open or false for closed

  return (
    <section className="seat-information-accordion card">
      <button
        type="button"
        className="seat-info__toggle"
        aria-expanded={open}
        aria-controls="seat-info-panel"
        onClick={() => setOpen((v) => !v)}
      >
        <h2 className="seat-info__title">Seat Information</h2>
        <span className={`seat-info__chevron${open ? " open" : ""}`}>
          <IconChevronDown />
        </span>
      </button>

      <div
        id="seat-info-panel"
        className={`seat-info__panel${open ? " open" : ""}`}
        style={{ display: open ? "block" : "none" }}
      >
        <section className="seats-inform">
          <section className="card seat-selector" aria-labelledby="seat-selector-title">
            <h2 id="seat-selector-title" className="section-titles">Select Your Seats</h2>

            <div
              className="seat-selector-scrollbox"
              role="list"
              aria-label="Seat selection grid"
              style={{ overflowX: "auto", paddingBottom: 12 }}
            >
              {seatLayout.map(({ row, seats }) => {
                // Chunk seats into groups of 3
                const seatChunks = [];
                for (let i = 0; i < seats.length; i += 3) {
                  seatChunks.push(seats.slice(i, i + 3));
                }

                return (
                  <div key={row} className="seat-row" role="listitem" aria-label={`Row ${row}`}>
                    <div className="row-label" aria-hidden="true">{row}</div>
                    <div className="row-seat-groups" role="group" aria-label={`Seats in row ${row}`}>
                      {seatChunks.map((chunk, idx) => (
                        <div key={idx} className="seat-group">
                          {chunk.map((seat, i) => {
                            if (seat === null) {
                              return <div key={`aisle-${row}-${i}`} className="seat-aisle" aria-hidden="true" />;
                            }
                            const seatID = `${row}${seat.label}`;
                            const isSelected = selectedSeats.includes(seatID);
                            const seatClasses = [
                              "seat",
                              seat.booked ? "seat-booked" : "",
                              isSelected ? "seat-selected" : "",
                            ].filter(Boolean).join(" ");
                            return (
                              <button
                                key={seatID}
                                type="button"
                                className={seatClasses}
                                aria-pressed={isSelected}
                                aria-label={`${seatID} ${seat.booked ? "booked" : isSelected ? "selected" : "available"}`}
                                disabled={seat.booked}
                                onClick={() => toggleSeat(row, seat.label, seat.booked)}
                                title={`Seat ${seatID}${seat.booked ? " (Booked)" : ""}`}
                              >
                                {seat.label}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="seat-legend" aria-label="Seat legend">
              <div><span className="legend-seat seat-available" /> Available</div>
              <div><span className="legend-seat seat-booked" /> Booked</div>
              <div><span className="legend-seat seat-selected" /> Selected</div>
            </div>

            <div className="selected-seat-info" aria-live="polite">
              Selected seats: {selectedSeats.length ? selectedSeats.join(", ") : "None"} — Total seat fare: ₹{selectedSeats.length * 500}
            </div>
          </section>

          <section className="seat-pass">
            {/* Passenger details */}
            <PassengerDetailsSection
              passengers={passengers}
              onChangePassengers={setPassengers}
            />
          </section>
        </section>
        
      </div>
    </section>
  );
};



const FlightItineraryPage = () => {
  const { flightId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);

  // States for flight, seat, fare, loading, error, selections, coupons, user details
  const [flight, setFlight] = useState(null);
  const [seatLayout, setSeatLayout] = useState([]);
  const [fare, setFare] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [couponList, setCouponList] = useState([]);
  const [appliedCoupons, setAppliedCoupons] = useState([]);
  const [couponsExpanded, setCouponsExpanded] = useState(false);
  const TRIP_SECURE_COST_PER_PASSENGER = 399; // ₹399 per passenger including GST
  const [bookingResult, setBookingResult] = useState(null);
  const [showBookingSummary, setShowBookingSummary] = useState(false);
  const [tripSecureSelected, setTripSecureSelected] = useState(false);
  const toggleCouponsExpanded = () => {
    setCouponsExpanded((prev) => !prev);
  };
  const [passengers, setPassengers] = useState([
    { firstName: "", lastName: "", gender: "", email: "", mobile: "" },
  ]);
  const [specialRequests, setSpecialRequests] = useState("");
  const totalFare =
    Number(fare?.baseFare || 0) +
    Number(fare?.convenienceFee || 0) +
    Number(fare?.taxes || 0) -
    Number(fare?.discounts || 0) +
    selectedSeats.length * 500 +
    (tripSecureSelected ? TRIP_SECURE_COST_PER_PASSENGER * passengers.length : 0);
  const selectTripSecure = () => setTripSecureSelected(true);
  const deselectTripSecure = () => setTripSecureSelected(false);

  const couponDiscountAmount = useMemo(() => {
    if (!fare) return 0;
    return appliedCoupons.reduce((sum, appliedId) => {
      const coupon = couponList.find(c => c.id === appliedId);
      if (coupon && coupon.discount_percent) {
        return sum + (fare.baseFare * (Number(coupon.discount_percent) / 100));
      }
      return sum;
    }, 0);
  }, [appliedCoupons, couponList, fare]);

  const finalTotalFare = Math.max(totalFare - couponDiscountAmount, 0);

  const toggleSeat = (row, seatLabel, booked) => {
    if (booked) return;
    const seatID = `${row}${seatLabel}`;
    setSelectedSeats((prev) =>
      prev.includes(seatID) ? prev.filter((s) => s !== seatID) : [...prev, seatID]
    );
  };
  const startRazorpayPayment = (booking) => {
    // const { totalPrice, bookingId } = booking;
    const totalPrice = booking.totalPrice || booking.total_price || 0;
    const bookingId = booking.bookingId || booking.booking_id || "";
    const mappedPassengers = passengers.map((p, i) => ({
    first_name: p.firstName,
    last_name: p.lastName,
    gender: p.gender,
    email: p.email,
    mobile: p.mobile,
    seat_number: selectedSeats[i] || '',
  }));

  const bookingPayloadSnakeCase = {
    flight: Number(flightId),
    selected_seats: selectedSeats,
    passengers: mappedPassengers,
    total_price: Number(finalTotalFare),
    special_requests: specialRequests || '',
  };





    var options = {
      key: "YOUR_RAZORPAY_KEY_ID", // Enter your Razorpay Key ID here
      amount: totalPrice * 100, // amount in paise
      currency: "INR",
      name: "Your Company Name",
      description: "Flight Booking Payment",
      order_id: booking.razorpayOrderId, // optionally generated from your backend if using Orders API
      handler: function (response) {
        alert("Payment successful!");
        setShowBookingSummary(false);
        // Optionally navigate to a booking confirmation page
        // Or fetch updated booking status/payment confirmation from backend
      },
      prefill: {
        email: booking.passengers[0]?.email,
        contact: booking.passengers[0]?.mobile,
      },
      theme: {
        color: "#2b6cb0",
      },
    };

    var rzp = new window.Razorpay(options);
    rzp.open();
  };

  // Your toggleCouponExpand and applyCoupon methods as before...

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    const mappedPassengers = passengers.map((p, i) => ({
      first_name: p.firstName,
      last_name: p.lastName,
      gender: p.gender,
      email: p.email,
      mobile: p.mobile,
      seat_number: selectedSeats[i] || '',
    }));

    const bookingPayloadSnakeCase = {
      flight: Number(flightId),
      selected_seats: selectedSeats,
      passengers: mappedPassengers,
      total_price: Number(finalTotalFare),
      special_requests: specialRequests || '',
    };
    // ... your validation logic ...

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login.");

      const response = await fetch("http://localhost:8000/api/flights/book-flight/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify(bookingPayloadSnakeCase),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Please Fill the details");
      }

      const data = await response.json();
      console.log("Booking API response:", data);

      // After success, redirect to booking summary page with bookingId in URL
      if (data.bookingId) {
        navigate(`/booking/${data.bookingId}`);
      } else {
        alert("Booking completed, but no booking ID found.");
      }
    } catch (err) {
      alert(err.message);
    }
  };
  // Fetch coupons/offers from backend on mount
  useEffect(() => {
    fetch("http://localhost:8000/api/flights/offers/")
      .then(res => res.json())
      .then(data => {
        const coupons = data.map(coupon => ({
          ...coupon,
          applied: false,
          expanded: false,
          bgColor: coupon.discount_percent >= 20 ? "yellow" : "blue",
        }));
        setCouponList(coupons);
      })
      .catch(e => console.error("Failed to fetch offers", e));
  }, []);

  // Fetch flight, seats, fare data when flightId changes
  useEffect(() => {
    if (!flightId) return;

    const fetchFlightData = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("User not authenticated. Please login.");
        const flightRes = await fetch(`http://localhost:8000/api/flights/flights/${flightId}/`);
        if (!flightRes.ok) throw new Error("Failed to fetch flight data.");
        const flightData = await flightRes.json();

        const seatRes = await fetch(`http://localhost:8000/api/flights/flights/${flightId}/seats/`);
        if (!seatRes.ok) throw new Error("Failed to fetch seat layout.");
        const seatData = await seatRes.json();
        setSeatLayout(seatData);

        const fareRes = await fetch(`http://localhost:8000/api/flights/flights/${flightId}/fare/`);
        if (!fareRes.ok) throw new Error("Failed to fetch fare details.");
        const fareData = await fareRes.json();

        setFlight({
          airlineLogo: flightData.airlinelogo || flightData.airlineLogo || flightData.airline_logo,
          airlineName: flightData.airline || flightData.airlineName || flightData.airline_name,
          flightNumber: flightData.flight_number || flightData.flightNumber,
          flightDate: flightData.flight_date,
          departureTime: flightData.departure_time,
          departureAirport: flightData.departure_airport || {},
          departureTerminal: flightData.departure_terminal || flightData.departureTerminal || '',
          departureGate: flightData.departure_gate || flightData.departureGate || '',
          arrivalTime: flightData.arrival_time,
          arrivalAirport: flightData.arrival_airport || {},
          arrivalTerminal: flightData.arrival_terminal || flightData.arrivalTerminal || '',
          arrivalGate: flightData.arrival_gate || flightData.arrivalGate || '',
          boardingTime: flightData.boarding_time || flightData.boardingTime || '',
          baggageAllowance: flightData.baggage_allowance || flightData.baggageAllowance || '',
          duration: flightData.duration,
          layover: flightData.layover,
          refundable: flightData.refundable ?? false,
          carbonEmission: flightData.carbon_emission || '',
          flightTrackerLink: flightData.flight_tracker_link || '',
        });

        setFare({
          baseFare: fareData.baseFare || fareData.base_fare || 0,
          convenienceFee: fareData.convenienceFee || fareData.convenience_fee || 0,
          taxes: fareData.taxes || 0,
          discounts: fareData.discounts || 0,
        });
      } catch (err) {
        setError(err.message || "Unexpected error occurred.");
      } finally {
        setLoading(false);
      }
    };

    fetchFlightData();
  }, [flightId]);

  // Coupon discount calculation

  if (!flightId) return <p>Please select a flight to view details.</p>;
  if (loading) return <p>Loading booking information...</p>;
  if (error) return <p style={{ color: "red" }}>Error: {error}</p>;
  if (!flight || !fare) return <p>Incomplete booking data.</p>;


  const toggleCouponExpand = id => {
    setCouponList(prev =>
      prev.map(c => (c.id === id ? { ...c, expanded: !c.expanded } : c))
    );
  };

  const applyCoupon = id => {
    if (appliedCoupons.includes(id)) {
      setAppliedCoupons(appliedCoupons.filter(c => c !== id));
      setCouponList(prev =>
        prev.map(c => (c.id === id ? { ...c, applied: false, expanded: false } : c))
      );
    } else {
      setAppliedCoupons([...appliedCoupons, id]);
      setCouponList(prev =>
        prev.map(c => (c.id === id ? { ...c, applied: true, expanded: false } : c))
      );
    }
  };




  const seatsCount = selectedSeats.length;
  const baseFarePerSeat = seatsCount > 0 ? fare.baseFare / seatsCount : 0;
  const baseFareDisplay = seatsCount > 0 ? `₹${baseFarePerSeat.toFixed(2)} per seat` : "Select seats to see price";

  return (
    <>
    <Navbar />
    <div className="flight-itinerary-page">
      
      <main className="main-content">
        <section className="card flight-detail-card" aria-labelledby="flight-detail-title">
          <h2 id="flight-detail-title" className="section-titles">Flight Details</h2>
          <article className="flight-summary" aria-label="Flight information">
            <div className="flight-info-top">
              <img
                src={flight.airlineLogo}
                alt={`${flight.airlineName} logo`}
                className="airline-logo"
                loading="lazy"
              />
              <div className="flight-number">{flight.airlineName} - {flight.flightNumber}</div>
                </div>
                {flight.refundable && (
                  <div style={{ marginTop: '10px', fontWeight: 'bold', color: '#2f855a' }}>
                    Refundable Ticket
                  </div>
                )}
                {flight.carbonEmission && (
                  <div style={{ marginTop: '4px', fontSize: '0.85rem', color: '#718096' }}>
                    Carbon Emission: {flight.carbonEmission}
                  </div>
                )}
                {flight.flightTrackerLink && (
                  <div style={{ marginTop: '6px' }}>
                    <a href={flight.flightTrackerLink} target="_blank" rel="noopener noreferrer" style={{ color: '#3182ce' }}>
                      Track Flight Live
                    </a>
                  </div>
                )}
            <div className="flight-timeline">
              <div className="airport-block departure-block">
                <time dateTime={flight.flightDate}>{flight.flightDate}</time>
                <div className="airport-code" title={flight.departureAirport?.name}>
                  {flight.departureAirport?.code}
                </div>
                <time dateTime={`${flight.flightDate} ${flight.departureTime}`}>
                  {flight.departureTime}
                </time>
                <div className="additional-info">
                  {flight.departureTerminal && <div><strong>Terminal:</strong> {flight.departureTerminal}</div>}
                  {flight.departureGate && <div><strong>Gate:</strong> {flight.departureGate}</div>}
                  {flight.baggageAllowance && <div><strong>Baggage:</strong> {flight.baggageAllowance}</div>}
                </div>
              </div>
              <div className="timeline-center" aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <span className="dot" />
                <div className="vertical-line" />
                <span className="arrow-right" />
                <div className="duration">
                  {flight.duration} {flight.layover && <small className="layover">{flight.layover}</small>}
                </div>
              </div>
              <div className="airport-block arrival-block">
                <time dateTime={flight.flightDate}>{flight.flightDate}</time>
                <div className="airport-code" title={flight.arrivalAirport?.name}>
                  {flight.arrivalAirport?.code}
                </div>
                <time dateTime={`${flight.flightDate} ${flight.arrivalTime}`}>
                  {flight.arrivalTime}
                </time>
                <div className="additional-info">
                  {flight.arrivalTerminal && <div><strong>Terminal:</strong> {flight.arrivalTerminal}</div>}
                  {flight.arrivalGate && <div><strong>Gate:</strong> {flight.arrivalGate}</div>}
                  {flight.boardingTime && <div><strong>Boarding:</strong> {flight.boardingTime}</div>}
                </div>
                
              </div>
            </div>

            {/* New descriptive and detail section */}
            <section className="important-information">
              
              <ImportantInformation />
              <TripSecureAccordion
                tripSecureSelected={tripSecureSelected}
                selectTripSecure={selectTripSecure}
                deselectTripSecure={deselectTripSecure}
              />
            </section>
          </article>
        </section>

        <SeatInformationAccordion
        seatLayout={seatLayout}
        selectedSeats={selectedSeats}
        toggleSeat={toggleSeat}
        passengers={passengers}
        setPassengers={setPassengers}
      />

      </main>

      {/* Coupons Side Panel */}
      <aside className="side-panel" aria-label="Coupons and Offers" role="complementary">
        
       <section className="card coupons-panel">
        <h2 className="section-titles" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          Available Coupons
          <button
            type="button"
            aria-label={couponsExpanded ? "Collapse coupons" : "Expand coupons"}
            onClick={toggleCouponsExpanded}
            className="expand-toggle"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              display: "flex",
              alignItems: "center",
            }}
          >
            <IconChevronDown className={`chevron-icon ${couponsExpanded ? "expanded" : ""}`} />
          </button>
        </h2>
          
        {couponsExpanded && (
          <>
            {couponList.length === 0 && <p>No coupons available.</p>}
        
            {couponList.map((coupon) => (
              <article key={coupon.id} className={`coupon-card ${coupon.bgColor}`} aria-expanded={coupon.expanded}>
                <header className="coupon-header">
                  <strong className="coupon-code">{coupon.code || coupon.title}</strong>
                  <button
                    type="button"
                    aria-label={coupon.expanded ? "Collapse coupon" : "Expand coupon"}
                    onClick={() => toggleCouponExpand(coupon.id)}
                    className="expand-toggle"
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      display: "flex",
                      alignItems: "center",
                    }}
                    
                  >
                    <IconChevronDown className={`chevron-icon ${coupon.expanded ? "expanded" : ""}`} />
                  </button>
                </header>
                <p className="coupon-desc">{coupon.description}</p>
                {coupon.expanded && (
                  <div className="coupon-terms" aria-live="polite">
                    <small>{coupon.terms || "No additional terms."}</small>
                  </div>
                )}
                <button
                  type="button"
                  className={`btn-apply ${coupon.applied ? "applied" : ""}`}
                  onClick={() => applyCoupon(coupon.id)}
                  aria-pressed={coupon.applied}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {coupon.applied ? "Applied" : "Apply"}
                </button>
              </article>
            ))}
          </>
        )}
      </section>
        <section className="card fare-breakdown" aria-live="polite" aria-labelledby="fare-breakdown-title">
              <h2 id="fare-breakdown-title" className="section-titles collapsible-header">
                Fare Summary
                <button
                  aria-expanded="true"
                  aria-controls="fare-breakdown-details"
                  className="collapsible-toggle"
                  type="button"
                  style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      display: "flex",
                      alignItems: "center",
                    }}
                >
                  <IconChevronDown className="chevron-icon" />
                </button>
                </h2>
                <article id="fare-breakdown-details" className="fare-detailes">
                  <div className="fare-row">
                    <span>Base Fare</span>
                    <span>{seatsCount > 0 ? `₹${baseFarePerSeat.toFixed(2)} per seat` : "Select seats to see price"}</span>
                  </div>
                  <div className="fare-row"><span>Convenience Fee</span><span>₹{fare.convenienceFee.toFixed(2)}</span></div>
                  <div className="fare-row"><span>Taxes</span><span>₹{fare.taxes.toFixed(2)}</span></div>
                  <div className="fare-row">
                    <span>Discounts</span>
                    <span className="discount">-₹{(fare.discounts + couponDiscountAmount).toFixed(2)}</span>
                  </div>
                  <div className="fare-row fare-total">
                    <strong>Total</strong>
                    <strong>₹{Math.max(finalTotalFare, 0).toFixed(2)}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={handleBookingSubmit}
                    className="btn-proceed"
                    aria-label="Submit booking"
                  >
                    Book Flight
                  </button>


                </article>

              </section>
      </aside>
    </div>
    </>
  );
};

export default FlightItineraryPage;
