import React, { useState, useEffect } from "react";

const menu = [
  { label: "Dashboard", icon: "📊" },
  { label: "Bookings", icon: "📑" },
];

// Booking statuses example for filter
const BOOKING_STATUSES = ["all", "confirmed", "checkedin", "checkedout", "canceled"];

export default function FlightBookings() {
  const [sidebarSelected, setSidebarSelected] = useState("Bookings");

  // Data states
  const [bookings, setBookings] = useState([]);
  const [flights, setFlights] = useState([]);
  const [seatClasses, setSeatClasses] = useState([]); // e.g. Economy, Business

  // Filters and inputs
  const [searchPassenger, setSearchPassenger] = useState("");
  const [flightFilter, setFlightFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [seatClassFilter, setSeatClassFilter] = useState("all");

  // Suggestions for autocomplete passenger names
  const [passengerSuggestions, setPassengerSuggestions] = useState([]);

  // Booking form visibility & fields
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [newBooking, setNewBooking] = useState({
    passengerName: "",
    email: "",
    phone: "",
    seatClass: "",
    checkInDate: "",
    checkOutDate: "",
    status: "confirmed",
    flight: "",
  });

  // Loading and error state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Auth token and headers
  const token = localStorage.getItem("token") || "0697a9dc83d4c9de20bc500bd48c77f006acbec2";
  const headers = { Authorization: `Token ${token}`, "Content-Type": "application/json" };

  // Fetch flights, bookings, seat classes on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch flight bookings
        const bookingsRes = await fetch("http://localhost:8000/api/flights/flights/bookings/", { headers });
        const bookingsData = await bookingsRes.json();
        if (!bookingsRes.ok) {
          const errDetail = bookingsData.detail || JSON.stringify(bookingsData);
          throw new Error(`Failed to fetch bookings: ${bookingsRes.status} - ${errDetail}`);
        }

        // Fetch flights
        const flightsRes = await fetch("http://localhost:8000/api/flights/flights/", { headers });
        const flightsData = await flightsRes.json();
        if (!flightsRes.ok) {
          const errDetail = flightsData.detail || JSON.stringify(flightsData);
          throw new Error(`Failed to fetch flights: ${flightsRes.status} - ${errDetail}`);
        }

        // Derive seatClasses from bookings or hardcode here if fixed set
        // Example: collect unique seat_classes from bookings
        const seatClassesSet = new Set(bookingsData.map(b => b.seat_class || "").filter(Boolean));
        const seatClassesArray = Array.from(seatClassesSet);
        // Alternatively, hardcode like:
        // const seatClassesArray = ["Economy", "Business", "First"];

        setBookings(bookingsData);
        setFlights(Array.isArray(flightsData.results) ? flightsData.results : flightsData);
        setSeatClasses(seatClassesArray);
      } catch (err) {
        console.error(err);
        setError(err.message || "Unknown error");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Update passenger suggestions on searchPassenger change
  useEffect(() => {
    if (!searchPassenger) {
      setPassengerSuggestions([]);
      return;
    }
    const lowerSearch = searchPassenger.toLowerCase();
    const passengers = bookings
      .map((b) => b.passenger_name || "")
      .filter((name, index, self) => name.toLowerCase().includes(lowerSearch) && self.indexOf(name) === index);
    setPassengerSuggestions(passengers.slice(0, 5));
  }, [searchPassenger, bookings]);

  // Filter bookings based on searchPassenger, status, seatClass, and flight
  const filteredBookings = bookings.filter((b) => {
    const passenger = (b.passenger_name || "").toLowerCase();
    const seatClass = (b.seat_class || "").toLowerCase();
    const bookingStatus = (b.status || "").toLowerCase();
    const selectedFlightId = flightFilter;
    const selectedStatus = statusFilter.toLowerCase();
    const selectedSeatClass = seatClassFilter.toLowerCase();

    const matchesPassenger = passenger.includes(searchPassenger.toLowerCase());
    const matchesSeatClass = selectedSeatClass === "all" || seatClass === selectedSeatClass;
    const matchesFlight = selectedFlightId === "all" || b.flight?.id?.toString() === selectedFlightId;

    return matchesPassenger && matchesSeatClass && matchesFlight;
  });

  // Booking form field change handler
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setNewBooking((prev) => ({ ...prev, [name]: value }));
  };

  // Submit new booking handler
  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Basic validation
    if (
      !newBooking.passengerName ||
      !newBooking.email ||
      !newBooking.phone ||
      !newBooking.seatClass ||
      !newBooking.checkInDate ||
      !newBooking.checkOutDate ||
      !newBooking.flight
    ) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      const response = await fetch("http://localhost:8000/api/flights/bookings/", {
        method: "POST",
        headers,
        body: JSON.stringify({
          passenger_name: newBooking.passengerName,
          passenger_email: newBooking.email,
          passenger_phone: newBooking.phone,
          seat_class: newBooking.seatClass,
          check_in: newBooking.checkInDate,
          check_out: newBooking.checkOutDate,
          status: newBooking.status,
          flight: newBooking.flight,
        }),
      });
      const createdBooking = await response.json();
      if (!response.ok) {
        setError(createdBooking.detail || "Failed to create booking.");
        return;
      }
      setBookings((prev) => [createdBooking, ...prev]);
      setNewBooking({
        passengerName: "",
        email: "",
        phone: "",
        seatClass: "",
        checkInDate: "",
        checkOutDate: "",
        status: "confirmed",
        flight: "",
      });
      setShowBookingForm(false);
    } catch (err) {
      console.error(err);
      setError("Network error while creating booking.");
    }
  };

  return (
    <div className="bookings-root" style={{ display: "flex", height: "100vh" }}>
      <main style={{ flex: 1, padding: 20, overflowY: "auto" }}>
        <h1>Flight Bookings</h1>

        {/* Filter/Search controls */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", marginBottom: 20 }}>
          {/* Passenger search input with suggestions */}
          <div style={{ position: "relative", flex: "1 1 250px" }}>
            <input
              type="text"
              placeholder="Search passenger..."
              value={searchPassenger}
              onChange={(e) => setSearchPassenger(e.target.value)}
              style={{ width: "100%", padding: "8px", borderRadius: 4, border: "1px solid #ccc" }}
            />
            {passengerSuggestions.length > 0 && searchPassenger && (
              <ul
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  right: 0,
                  background: "white",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
                  maxHeight: 120,
                  overflowY: "auto",
                  margin: 0,
                  padding: "4px 0",
                  listStyle: "none",
                  zIndex: 10,
                  borderRadius: 4,
                }}
              >
                {passengerSuggestions.map((guest) => (
                  <li
                    key={guest}
                    onClick={() => {
                      setSearchPassenger(guest);
                      setPassengerSuggestions([]);
                    }}
                    style={{ padding: "6px 8px", cursor: "pointer", borderBottom: "1px solid #eee" }}
                  >
                    {guest}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Flight filter */}
          <select
            value={flightFilter}
            onChange={(e) => setFlightFilter(e.target.value)}
            style={{ padding: "8px", borderRadius: 4, border: "1px solid #ccc" }}
          >
            <option value="all">All Flights</option>
            {Array.isArray(flights) &&
              flights.map((flight) => (
                <option key={flight.id} value={flight.id}>
                  {flight.airline} {flight.flight_number} ({flight.flight_date})
                </option>
              ))}
          </select>

        </div>


        {showBookingForm && (
          <form onSubmit={handleBookingSubmit} style={{ marginBottom: 30, maxWidth: 600 }}>
            {error && <p style={{ color: "red" }}>{error}</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input
                type="text"
                name="passengerName"
                placeholder="Passenger Name"
                value={newBooking.passengerName}
                onChange={handleFormChange}
                required
              />
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={newBooking.email}
                onChange={handleFormChange}
                required
              />
              <input
                type="tel"
                name="phone"
                placeholder="Phone"
                value={newBooking.phone}
                onChange={handleFormChange}
                required
              />
              <select
                name="flight"
                value={newBooking.flight}
                onChange={handleFormChange}
                required
              >
                <option value="">Select Flight</option>
                {Array.isArray(flights) &&
                  flights.map((flight) => (
                    <option key={flight.id} value={flight.id}>
                      {flight.airline} {flight.flight_number} ({flight.flight_date})
                    </option>
                  ))}
              </select>
              <select
                name="seatClass"
                value={newBooking.seatClass}
                onChange={handleFormChange}
                required
              >
                <option value="">Select Seat Class</option>
                {seatClasses.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
              <input
                type="date"
                name="checkInDate"
                value={newBooking.checkInDate}
                onChange={handleFormChange}
                required
              />
              <input
                type="date"
                name="checkOutDate"
                value={newBooking.checkOutDate}
                onChange={handleFormChange}
                required
              />
              <select
                name="status"
                value={newBooking.status}
                onChange={handleFormChange}
                required
              >
                {BOOKING_STATUSES.filter((s) => s !== "all").map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
              <button type="submit" style={{ padding: "8px 16px" }}>
                Submit Booking
              </button>
            </div>
          </form>
        )}

        {/* Bookings table */}
        {loading ? (
          <p>Loading bookings...</p>
        ) : error ? (
          <p style={{ color: "red" }}>Error: {error}</p>
        ) : filteredBookings.length === 0 ? (
          <p>No bookings found.</p>
        ) : (
          <table border="1" cellPadding="8" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ backgroundColor: "#f2f2f2" }}>
                <th>S.No</th>
                <th>Passenger Name</th>
                <th>Flight No</th>
                <th>Flight</th>
                <th>Mobile Number</th>
                <th>Seat No</th>
                <th>Mail ID</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((b, index) => (
                <tr key={b.id}>
                  <td>{index + 1}</td>
                  <td>{b.passenger_name || ""}</td>
                  <td>{b.flight_number || ""}</td>
                  <td>{b.airline || ""}</td>
                  <td>{b.passenger_phone || ""}</td>
                  <td>{b.seat_number || ""}</td>
                  <td>{b.passenger_email || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}
