import React, { useState, useEffect, useRef } from "react";
import "./FlightHome.css";
import Navbar from '../Navbar';
import Footer from '../Footer';
import { useNavigate } from "react-router-dom";
import {
  FaChevronRight,
  FaPlaneDeparture,
  FaPlaneArrival,
  FaCalendarAlt,
  FaUserFriends,
  FaSuitcase,
  FaMoneyCheckAlt,
  FaRegCreditCard,
  FaCheckCircle,
  FaHeadset,
  FaTicketAlt,
  FaShieldAlt,
  FaMobileAlt,
  FaSearch,
  FaComments,
} from "react-icons/fa";



const howItWorks = [
  {
    icon: <FaSearch />,
    label: "Enter travel info",
    desc: "Provide journey details & preferences."
  },
  {
    icon: <FaPlaneDeparture />,
    label: "Compare flights",
    desc: "Browse flights from 50+ airlines instantly."
  },
  {
    icon: <FaSuitcase />,
    label: "Choose airline",
    desc: "Pick your airline and fare class."
  },
  {
    icon: <FaUserFriends />,
    label: "Passenger info",
    desc: "Fill traveler details securely."
  },
  {
    icon: <FaMoneyCheckAlt />,
    label: "Pay & download ticket",
    desc: "Pay safely & get instant tickets."
  }
];

const whyBookWithUs = [
  {
    icon: <FaRegCreditCard />,
    title: "Transparent Pricing",
    desc: "No hidden fees, ever—see full cost upfront."
  },
  {
    icon: <FaCheckCircle />,
    title: "Fast Refunds",
    desc: "Cancellations processed in hours, not weeks."
  },
  {
    icon: <FaTicketAlt />,
    title: "Seat Selection",
    desc: "Pick preferred seats on most flights."
  },
  {
    icon: <FaShieldAlt />,
    title: "Travel Insurance",
    desc: "Comprehensive coverage at checkout."
  },
  {
    icon: <FaMobileAlt />,
    title: "Mobile App Access",
    desc: "Book & manage trips on our modern app."
  },
  {
    icon: <FaPlaneArrival />,
    title: "Real-time Tracking",
    desc: "Check flight status & alerts in real time."
  }
];

const trustIndicators = [
  { icon: <FaRegCreditCard />, text: "Verified Payments" },
  { icon: <FaHeadset />, text: "24x7 Support" },
  { icon: <FaCheckCircle />, text: "15M+ Happy Customers" },
  { icon: <FaTicketAlt />, text: "Instant Ticket Confirmation" }
];
// Debounce utility function to limit frequent API calls
function debounce(func, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

export default function FlightBooking() {
  const navigate = useNavigate();

  // Flight search form state
  const [form, setForm] = useState({
    from: "",
    to: "",
    depart: "",
    return: "",
    passengers: 1,
    cls: "", // fare class
  });

  // Autocomplete suggestions
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);

  // Fetched flights after search submit
  const [flights, setFlights] = useState(null);

  // Fare types fetched from backend
  const [fareTypes, setFareTypes] = useState([]);

  // Offers fetched from backend
  const [offers, setOffers] = useState([]);
  const [offersLoading, setOffersLoading] = useState(true);
  const [offersError, setOffersError] = useState(null);

  // Debounced airport suggestions fetch
  const debouncedFetchFrom = useRef(
    debounce((query) => fetchAirportSuggestions(query, setFromSuggestions), 300)
  ).current;

  const debouncedFetchTo = useRef(
    debounce((query) => fetchAirportSuggestions(query, setToSuggestions), 300)
  ).current;

  // Fetch fare types on mount
  useEffect(() => {
    async function fetchFareTypes() {
      try {
        const res = await fetch("http://localhost:8000/api/flights/faretypes/");
        if (!res.ok) throw new Error("Failed to fetch fare types");
        const data = await res.json();
        setFareTypes(data);
        if (data.length > 0) {
          setForm((f) => ({ ...f, cls: data[0].name }));
        }
      } catch (e) {
        console.error(e);
      }
    }
    fetchFareTypes();
  }, []);

  // Fetch offers on mount
  useEffect(() => {
    async function fetchOffers() {
      try {
        const res = await fetch("http://localhost:8000/api/flights/offers/");
        if (!res.ok) throw new Error(`Error ${res.status}: Failed to load offers`);
        const data = await res.json();
        setOffers(data);
      } catch (e) {
        setOffersError(e.message);
      } finally {
        setOffersLoading(false);
      }
    }
    fetchOffers();
  }, []);

  // Fetch airport suggestions helper
  async function fetchAirportSuggestions(query, setSuggestions) {
    if (!query || query.length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await fetch(`http://localhost:8000/api/flights/airports/?search=${query}`);
      if (!res.ok) throw new Error("Failed to fetch airports");
      const data = await res.json();
      setSuggestions(data);
    } catch (err) {
      setSuggestions([]);
    }
  }

  // Input change handler
  const handleInput = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));

    if (name === "from") {
      debouncedFetchFrom(value);
    } else if (name === "to") {
      debouncedFetchTo(value);
    }
  };

  // Select from autocomplete suggestions
  const selectFromSuggestion = (code) => {
    setForm((f) => ({ ...f, from: code }));
    setFromSuggestions([]);
  };
  const selectToSuggestion = (code) => {
    setForm((f) => ({ ...f, to: code }));
    setToSuggestions([]);
  };

  // Form submission: fetch flights matching criteria
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      from: form.from,
      to: form.to,
      from_date: form.depart,
      to_date: form.return || form.depart,
      passengers: form.passengers,
      class: form.cls.toLowerCase(),
    });

    try {
      const res = await fetch(`http://localhost:8000/api/flights/search/?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to fetch flights");
      }
      const data = await res.json();
      setFlights(data);
    } catch (err) {
      console.error(err);
      setFlights([]); // Treat error as no flights found
    }
  };

  // Form submit to navigate to search results page with query params
  const handleSubmitNavigate = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      from: form.from,
      to: form.to,
      from_date: form.depart,
      to_date: form.return || form.depart,
      passengers: form.passengers,
      class: form.cls.toLowerCase(),
    });
    navigate(`/search-results?${params.toString()}`);
  };

  return (
    <div className="flightbooking-bg">
      <Navbar />
      <div className="flightbooking-container">
        <section className="search-section fade-in">
          {/* You can choose handleSubmitForm to fetch flights here or handleSubmitNavigate to navigate */}
          <form className="flight-search-form" onSubmit={handleSubmitNavigate} autoComplete="off">
            <div className="form-row">
              {/* FROM input with autocomplete */}
              <div className="input-group autocomplete" style={{ position: "relative" }}>
                <FaPlaneDeparture className="input-icon" />
                <input
                  name="from"
                  value={form.from}
                  onChange={handleInput}
                  type="text"
                  placeholder="From (airport code/name)"
                  required
                  autoComplete="off"
                  spellCheck="false"
                />
                {fromSuggestions.length > 0 && (
                  <ul
                    className="suggestions-list"
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      maxHeight: 253,
                      overflowY: "auto",
                      overflowX:"hidden",
                      backgroundColor: "white",
                      border: "1px solid #ccc",
                      zIndex: 10,
                      marginTop: 2,
                      listStyleType: "none",
                      padding: 0,
                    }}
                  >
                    {fromSuggestions.map((airport) => (
                      <li
                        key={airport.id}
                        onClick={() => selectFromSuggestion(airport.code)}
                        className="suggestion-item"
                        style={{
                          padding: 8,
                          cursor: "pointer",
                          borderBottom: "1px solid #eee",
                        }}
                        onMouseDown={(e) => e.preventDefault()} // prevent input losing focus
                      >
                        {airport.name} ({airport.code}) - {airport.city}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* TO input with autocomplete */}
              <div className="input-group autocomplete" style={{ position: "relative" }}>
                <FaPlaneArrival className="input-icon" />
                <input
                  name="to"
                  value={form.to}
                  onChange={handleInput}
                  type="text"
                  placeholder="To (airport code/name)"
                  required
                  autoComplete="off"
                  spellCheck="false"
                />
                {toSuggestions.length > 0 && (
                  <ul
                    className="suggestions-list"
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      maxHeight: 253,
                      overflowY: "auto",
                      overflowX:"hidden",
                      backgroundColor: "white",
                      border: "1px solid #ccc",
                      zIndex: 10,
                      marginTop: 2,
                      listStyleType: "none",
                      padding: 0,
                    }}
                  >
                    {toSuggestions.map((airport) => (
                      <li
                        key={airport.id}
                        onClick={() => selectToSuggestion(airport.code)}
                        className="suggestion-item"
                        style={{
                          padding: 8,
                          cursor: "pointer",
                          borderBottom: "1px solid #eee",
                        }}
                        onMouseDown={(e) => e.preventDefault()}
                      >
                        {airport.name} ({airport.code}) - {airport.city}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Departure date input */}
              <div className="input-group">
                <FaCalendarAlt className="input-icon" />
                <input
                  name="depart"
                  value={form.depart}
                  onChange={handleInput}
                  type="date"
                  placeholder="Departure"
                  required
                />
              </div>

              {/* Return date input */}
              <div className="input-group">
                <FaCalendarAlt className="input-icon" />
                <input
                  name="return"
                  value={form.return}
                  onChange={handleInput}
                  type="date"
                  placeholder="Return (optional)"
                  min={form.depart || undefined}
                />
              </div>
            </div>

            <div className="form-row">
              {/* Passengers input */}
              <div className="input-group small">
                <FaUserFriends className="input-icon" />
                <input
                  name="passengers"
                  type="number"
                  min={1}
                  max={8}
                  value={form.passengers}
                  onChange={handleInput}
                  placeholder="Passengers"
                  required
                />
              </div>

              {/* Fare class select */}
              <div className="input-group small">
                <FaSuitcase className="input-icon" />
                <select name="cls" value={form.cls} onChange={handleInput} required>
                  {fareTypes.length === 0 && <option>Loading classes...</option>}
                  {fareTypes.map((ft) => (
                    <option key={ft.id} value={ft.name}>
                      {ft.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Submit button */}
              <button className="gradient-btn search-btn" type="submit">
                <FaSearch /> Search Flights
              </button>
            </div>
          </form>

          {/* Show no flights found message if fetched flights are empty array */}
          {flights && flights.length === 0 && (
            <p style={{ color: "red", marginTop: 16, fontWeight: 600 }}>
              No flights found for the selected criteria.
            </p>
          )}
        </section>

        {/* Exclusive Offers Section */}
        <section className="offers-sections slide-in">
          <h2>Exclusive Offers</h2>

          {offersLoading && <p>Loading offers...</p>}
          {offersError && <p style={{ color: "red" }}>Failed to load offers: {offersError}</p>}

          {/* Offers carousel */}
          {!offersLoading && !offersError && (
            <div className="offers-carousel">
              {offers.length === 0 ? (
                <p>No offers available currently.</p>
              ) : (
                offers.map((offer, idx) => (
                  <div className="offeres-card" key={idx}>
                    <img
                      className="offer-img"
                      src={offer.img_url || offer.img}
                      alt={offer.title || "airline logo"}
                    />
                    <div className="offer-text">
                      <h4>{offer.title}</h4>
                      <p>{offer.description || offer.desc}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        {/* HOW IT WORKS */}
        <section className="hiw-section fade-up">
          <h2>How It Works</h2>
          <div className="hiw-timeline">
            {howItWorks.map((step, idx) => (
              <div className="hiw-step" key={idx}>
                <div className="hiw-icon">{step.icon}</div>
                <div className="hiw-label">{step.label}</div>
                <div className="hiw-desc">{step.desc}</div>
                {idx < howItWorks.length - 1 && <span className="timeline-bar"></span>}
              </div>
            ))}
          </div>
        </section>

        {/* WHY BOOK WITH US */}
        <section className="why-section fade-in">
          <h2>Why Book With Us?</h2>
          <div className="why-cards">
            {whyBookWithUs.map((item, i) => (
              <div className="why-card" key={i}>
                <div className="why-icon">{item.icon}</div>
                <div className="why-title">{item.title}</div>
                <div className="why-desc">{item.desc}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
      <Footer />
    </div>
  );
}