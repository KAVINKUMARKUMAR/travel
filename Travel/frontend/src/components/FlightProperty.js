import React, { useState, useEffect } from "react";

export default function FlightProperty() {
  // Flight list and states
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Dropdowns
  const [airports, setAirports] = useState([]);
  const [fareTypes, setFareTypes] = useState([]);

  // For add/edit flight
  const [showForm, setShowForm] = useState(false);
  const [newFlight, setNewFlight] = useState({
    airline: "",
    airlinelogo: null,
    flight_number: "",
    flight_date: "",
    departure_time: "",
    departure_airport: "", // airport id
    departure_terminal: "",
    departure_gate: "",
    arrival_time: "",
    arrival_airport: "", // airport id
    arrival_terminal: "",
    arrival_gate: "",
    duration: "",
    stops: 0,
    refundable: false,
    fare_type: "",
    base_fare: "",
    taxes: "",
    convenience_fee: "",
    baggage_allowance: "",
    seat_selection: false,
    real_time_seats_left: "",
    status: "Active",
    saved: false,
  });
  const [airlineLogoPreview, setAirlineLogoPreview] = useState(null);

  // Seats for add/edit
  const [seats, setSeats] = useState([]);
  const [showSeatForm, setShowSeatForm] = useState(false);
  const [newSeat, setNewSeat] = useState({
    row: "",
    label: "",
    seat_class: "",
    booked: false,
  });

  const token = localStorage.getItem("token") || "0697a9dc83d4c9de20bc500bd48c77f006acbec2";
  const headers = {
    Authorization: `Token ${token}`,
    "Content-Type": "application/json",
  };

  // Fetch dropdowns and flights on mount
  useEffect(() => {
    async function fetchDropdowns() {
      try {
        const [airportsRes, fareTypesRes] = await Promise.all([
          fetch("http://localhost:8000/api/flights/airports/", { headers }),
          fetch("http://localhost:8000/api/flights/faretypes/", { headers }),
        ]);
        const airportsData = await airportsRes.json();
        const fareTypesData = await fareTypesRes.json();
        setAirports(Array.isArray(airportsData.results) ? airportsData.results : airportsData);
        setFareTypes(Array.isArray(fareTypesData.results) ? fareTypesData.results : fareTypesData);
      } catch (err) {
        console.error("Error fetching flight dropdowns:", err);
      }
    }
    async function fetchFlights() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("http://localhost:8000/api/flights/flights/", { headers });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || `Error fetching flights: ${res.status}`);
        setFlights(Array.isArray(data.results) ? data.results : data);
      } catch (err) {
        setError(err.message || "Unknown error fetching flights.");
      } finally {
        setLoading(false);
      }
    }
    fetchDropdowns();
    fetchFlights();
  }, []);

  // Handle input change for flight form
  const handleFlightInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setNewFlight((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Airline logo (file/image) handler
  const handleAirlineLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setNewFlight((prev) => ({ ...prev, airlinelogo: file }));
      setAirlineLogoPreview(URL.createObjectURL(file));
    }
  };

  // Seat form change handler
  const handleSeatChange = (e) => {
    const { name, value, type, checked } = e.target;
    setNewSeat((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Add new seat to seats array
  const handleAddSeatToList = (e) => {
    e.preventDefault();
    if (!newSeat.row || !newSeat.label || !newSeat.seat_class)
      return setError("Seat row, label, and class are required.");
    setSeats((prev) => [...prev, newSeat]);
    setNewSeat({
      row: "",
      label: "",
      seat_class: "",
      booked: false,
    });
    setError(null);
  };

  // Submit flight (and seats) to backend
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    // Basic validation
    if (!newFlight.airline.trim()) return setError("Airline name required.");
    if (!newFlight.flight_number.trim()) return setError("Flight number required.");
    if (!newFlight.flight_date) return setError("Flight date required.");
    if (!newFlight.departure_airport || !newFlight.arrival_airport)
      return setError("Both departure and arrival airports required.");
    if (!newFlight.base_fare) return setError("Base fare is required.");

    try {
      // 1. Create flight with FormData (file/image support)
      const formData = new FormData();
      Object.entries(newFlight).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== "")
          formData.append(key, value);
      });
      if (newFlight.airlinelogo) formData.append("airlinelogo", newFlight.airlinelogo);

      // If backend expects int for airport/fare_type, cast here.
      formData.set("departure_airport", Number(newFlight.departure_airport));
      formData.set("arrival_airport", Number(newFlight.arrival_airport));
      formData.set("fare_type", Number(newFlight.fare_type));

      // Backend expects true/false boolean for status, saved, refundable, seat_selection
      formData.set("refundable", newFlight.refundable ? "true" : "false");
      formData.set("seat_selection", newFlight.seat_selection ? "true" : "false");
      formData.set("saved", newFlight.saved ? "true" : "false");

      const res = await fetch("http://localhost:8000/api/flights/flights/", {
        
        method: "POST",
        headers: { Authorization: `Token ${token}` },
        body: formData,
      });
      const createdFlight = await res.json();
      if (!res.ok) {
        console.log("Backend validation error:", createdFlight);
        setError(JSON.stringify(createdFlight));
        return;
      }
      if (!res.ok) throw new Error(createdFlight.detail || "Failed to create flight.");

      // 2. Create seats for the flight
      for (let seat of seats) {
        const seatForm = new FormData();
        seatForm.append("flight", createdFlight.id);
        seatForm.append("row", seat.row);
        seatForm.append("label", seat.label);
        seatForm.append("seat_class", seat.seat_class);
        seatForm.append("booked", seat.booked ? "true" : "false");
        const seatUrl = `http://localhost:8000/api/flights/seats/`;

        const rRes = await fetch(seatUrl, {
          method: "POST",
          headers: { Authorization: `Token ${token}` },
          body: seatForm,
        });
        const createdSeat = await rRes.json();
        if (!rRes.ok) throw new Error(createdSeat.detail || "Failed to add seat.");
      }

      // Update UI, reset form
      setFlights(prev => [createdFlight, ...prev]);
      setNewFlight({
        airline: "",
        airlinelogo: null,
        flight_number: "",
        flight_date: "",
        departure_time: "",
        departure_airport: "",
        departure_terminal: "",
        departure_gate: "",
        arrival_time: "",
        arrival_airport: "",
        arrival_terminal: "",
        arrival_gate: "",
        duration: "",
        stops: 0,
        refundable: false,
        fare_type: "",
        base_fare: "",
        taxes: "",
        convenience_fee: "",
        baggage_allowance: "",
        seat_selection: false,
        real_time_seats_left: "",
        status: "Active",
        saved: false,
      });
      setSeats([]);
      setAirlineLogoPreview(null);
      setShowForm(false);
      setError(null);
    } catch (err) {
      setError(err.message || "Network error.");
    }
  };

  return (
    <div className="property-container">
      <h1>Flights</h1>
      <button
        onClick={() => setShowForm((v) => !v)}
        style={{
          marginTop: 12,
          padding: "10px 20px",
          borderRadius: 8,
          border: "none",
          backgroundColor: "#2f58d5",
          color: "white",
          cursor: "pointer",
        }}
      >
        {showForm ? "Cancel" : "Add Flight"}
      </button>

      {/* --- New Flight Form --- */}
      {showForm && (
        <form onSubmit={handleSubmit} className="form-container">
          {error && <p className="error-text">{error}</p>}
          <div className="form-grid-2">
            <div className="form-group">
              <input type="text" name="airline" value={newFlight.airline} onChange={handleFlightInputChange} placeholder=" " required />
              <label htmlFor="airline">Airline</label>
            </div>
            <div className="form-group">
              <input type="text" name="flight_number" value={newFlight.flight_number} onChange={handleFlightInputChange} placeholder=" " required />
              <label htmlFor="flight_number">Flight Number</label>
            </div>
          </div>
          <div className="form-group">
            <input type="date" name="flight_date" value={newFlight.flight_date} onChange={handleFlightInputChange} required />
            <label htmlFor="flight_date">Flight Date</label>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <select name="departure_airport" value={newFlight.departure_airport} onChange={handleFlightInputChange} required>
                <option value="">Select Departure Airport</option>
                {airports.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </select>
              <label htmlFor="departure_airport">Departure Airport</label>
            </div>
            <div className="form-group">
              <select name="arrival_airport" value={newFlight.arrival_airport} onChange={handleFlightInputChange} required>
                <option value="">Select Arrival Airport</option>
                {airports.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </select>
              <label htmlFor="arrival_airport">Arrival Airport</label>
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <input type="time" name="departure_time" value={newFlight.departure_time} onChange={handleFlightInputChange} />
              <label htmlFor="departure_time">Departure Time</label>
            </div>
            <div className="form-group">
              <input type="time" name="arrival_time" value={newFlight.arrival_time} onChange={handleFlightInputChange} />
              <label htmlFor="arrival_time">Arrival Time</label>
            </div>
          </div>
          <div className="form-group">
            <input type="text" name="duration" value={newFlight.duration} onChange={handleFlightInputChange} placeholder="e.g. 2h 15m" />
            <label htmlFor="duration">Duration</label>
          </div>
          <div className="form-group">
            <input type="number" name="stops" value={newFlight.stops} onChange={handleFlightInputChange} min="0" />
            <label htmlFor="stops">Stops</label>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <select name="fare_type" value={newFlight.fare_type} onChange={handleFlightInputChange} required>
                <option value="">Select Fare Type</option>
                {fareTypes.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              <label htmlFor="fare_type">Fare Type</label>
            </div>
            <div className="form-group">
              <input type="number" name="base_fare" value={newFlight.base_fare} onChange={handleFlightInputChange} min="0" required />
              <label htmlFor="base_fare">Base Fare (₹)</label>
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <input type="number" name="taxes" value={newFlight.taxes} onChange={handleFlightInputChange} min="0" />
              <label htmlFor="taxes">Taxes (₹)</label>
            </div>
            <div className="form-group">
              <input type="number" name="convenience_fee" value={newFlight.convenience_fee} onChange={handleFlightInputChange} min="0" />
              <label htmlFor="convenience_fee">Convenience Fee (₹)</label>
            </div>
          </div>
          <div className="form-group">
            <input type="text" name="baggage_allowance" value={newFlight.baggage_allowance} onChange={handleFlightInputChange} />
            <label htmlFor="baggage_allowance">Baggage Allowance</label>
          </div>
          <div className="form-checkbox">
            <input type="checkbox" name="refundable" checked={newFlight.refundable} onChange={handleFlightInputChange} />
            <label htmlFor="refundable">Refundable</label>
          </div>
          <div className="form-checkbox">
            <input type="checkbox" name="seat_selection" checked={newFlight.seat_selection} onChange={handleFlightInputChange} />
            <label htmlFor="seat_selection">Seat Selection Allowed</label>
          </div>
          <div className="form-group">
            <input type="number" name="real_time_seats_left" value={newFlight.real_time_seats_left} onChange={handleFlightInputChange} min="0" />
            <label htmlFor="real_time_seats_left">Seats Left</label>
          </div>
          <div className="form-group">
            <select name="status" value={newFlight.status} onChange={handleFlightInputChange}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <label htmlFor="status">Status</label>
          </div>
          <div className="form-file">
            <label htmlFor="airline-logo-upload" className="file-label">Upload Airline Logo</label>
            <input type="file" id="airline-logo-upload" accept="image/*" onChange={handleAirlineLogoChange} />
            {airlineLogoPreview && <img src={airlineLogoPreview} alt="Logo Preview" className="img-preview" />}
          </div>

          {/* Seats Section */}
          <h3 className="form-heading">Add Seats</h3>
          <div className="form-grid-3">
            <div className="form-group">
              <input type="text" name="row" value={newSeat.row} onChange={handleSeatChange} placeholder="Row" required />
            </div>
            <div className="form-group">
              <input type="text" name="label" value={newSeat.label} onChange={handleSeatChange} placeholder="Seat Label" required />
            </div>
            <div className="form-group">
              <input type="text" name="seat_class" value={newSeat.seat_class} onChange={handleSeatChange} placeholder="Class (Economy/Business)" required />
            </div>
            <div className="form-checkbox">
              <input type="checkbox" name="booked" checked={newSeat.booked} onChange={handleSeatChange} />
              <label htmlFor="booked">Booked</label>
            </div>
            <button type="button" onClick={handleAddSeatToList} className="btn-secondary">+ Add Seat</button>
          </div>
          {seats.length > 0 && (
            <div className="form-room-list">
              <h4>Seats List:</h4>
              {seats.map((s, idx) => (
                <div key={idx}>
                  <strong>Row {s.row} - Seat {s.label} ({s.seat_class})</strong> {s.booked ? " [BOOKED]" : ""}
                </div>
              ))}
            </div>
          )}
          <button type="submit" className="btn-primary">Save Flight & Seats</button>
        </form>
      )}

      {/* --- Flights List --- */}
      {loading ? (
        <p>Loading flights...</p>
      ) : error ? (
        <p style={{ color: "red" }}>Error: {error}</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          {Array.isArray(flights) && flights.length > 0 ? (
            flights.map((flight) => (
              <div
                key={flight.id}
                style={{
                  border: "1px solid #ccc",
                  borderRadius: 12,
                  width: 300,
                  background: "white",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {flight.airlinelogo ? (
                  <img
                    src={flight.airlinelogo}
                    alt={flight.airline}
                    style={{ width: "100%", height: 100, objectFit: "contain", backgroundColor: "#eee" }}
                    loading="lazy"
                  />
                ) : (
                  <div style={{
                    width: "100%",
                    height: 100,
                    backgroundColor: "#ddd",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#888",
                    fontSize: 14,
                  }}>
                    No Logo
                  </div>
                )}
                <div style={{ padding: 12 }}>
                  <h3 style={{ margin: "0 0 8px 0" }}>
                    {flight.airline} {flight.flight_number}
                  </h3>
                  <div style={{ fontSize: 14 }}>
                    <span style={{ color: "#2f58d5" }}>
                      {flight.departure_airport?.code}
                    </span>{" → "}
                    <span style={{ color: "#ea4744" }}>
                      {flight.arrival_airport?.code}
                    </span>
                    <br />
                    Date: {flight.flight_date} | {flight.departure_time} – {flight.arrival_time}
                    <br />
                    Fare: ₹{flight.total_fare || flight.base_fare}
                    <br />
                    Seats left: {flight.real_time_seats_left || "?"}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p>No flights found.</p>
          )}
        </div>
      )}
    </div>
  );
}
