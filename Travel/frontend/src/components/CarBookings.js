import React, { useState, useEffect } from "react";
import './Bookings.css';

const BOOKING_STATUSES = ["all", "confirmed", "pending", "cancelled"];

export default function CarBookings() {
  const [bookings, setBookings] = useState([]);
  const [cars, setCars] = useState([]);
  const [tripTypes, setTripTypes] = useState([]);

  const [searchUser, setSearchUser] = useState("");
  const [carFilter, setCarFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tripTypeFilter, setTripTypeFilter] = useState("all");

  const [guestSuggestions, setGuestSuggestions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token =
    localStorage.getItem("token") || "0697a9dc83d4c9de20bc500bd48c77f006acbec2";
  const headers = { Authorization: `Token ${token}`, "Content-Type": "application/json" };

  // Fetch bookings, cars, and trip types on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Get bookings
        const bookingsRes = await fetch("http://localhost:8000/api/cars/bookings/", {
          headers,
        });
        const bookingsData = await bookingsRes.json();
        if (!bookingsRes.ok) {
          throw new Error(`Failed to fetch bookings: ${bookingsRes.status}`);
        }

        // Get cars
        const carsRes = await fetch("http://localhost:8000/api/cars/cars/", {
          headers,
        });
        const carsData = await carsRes.json();
        if (!carsRes.ok) {
          throw new Error(`Failed to fetch cars: ${carsRes.status}`);
        }

        // Get trip types
        const tripTypesRes = await fetch("http://localhost:8000/api/cars/triptypes/", {
          headers,
        });
        const tripTypesData = await tripTypesRes.json();
        if (!tripTypesRes.ok) {
          throw new Error(`Failed to fetch trip types: ${tripTypesRes.status}`);
        }

        setBookings(bookingsData);
        setCars(Array.isArray(carsData) ? carsData : carsData.results || []);
        setTripTypes(Array.isArray(tripTypesData) ? tripTypesData : []);
      } catch (err) {
        console.error(err);
        setError(err.message || "Error fetching data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Autocomplete for user search
  useEffect(() => {
    if (!searchUser) {
      setGuestSuggestions([]);
      return;
    }
    const lower = searchUser.toLowerCase();
    const usersList = bookings
      .map((b) => b.user || "")
      .filter(
        (name, idx, self) =>
          name.toLowerCase().includes(lower) && self.indexOf(name) === idx
      );
    setGuestSuggestions(usersList.slice(0, 5));
  }, [searchUser, bookings]);

  // Filter bookings
  const filteredBookings = bookings.filter((b) => {
    const userName = (b.user || "").toLowerCase();
    const carName = (b.car?.name || "").toLowerCase();
    const tripTypeName = (b.trip_type?.name || "").toLowerCase();
    const bookingStatus = (b.status || "").toLowerCase();

    const matchesUser = userName.includes(searchUser.toLowerCase());
    const matchesCar = carFilter === "all" || b.car?.id?.toString() === carFilter;
    const matchesStatus = statusFilter === "all" || bookingStatus === statusFilter;
    const matchesTripType =
      tripTypeFilter === "all" || tripTypeName === tripTypeFilter;

    return matchesUser && matchesCar && matchesStatus && matchesTripType;
  });

  return (
    <div className="bookings-root" style={{ display: "flex", height: "100vh" }}>
      <main style={{ flex: 1, padding: 20, overflowY: "auto" }}>
        <h1>Car Bookings</h1>

        {/* Filters */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
          {/* User search */}
          <div className="guest-search-container">
            <input
              type="text"
              placeholder="Search user..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              className="guest-search-input"
            />
            {guestSuggestions.length > 0 && searchUser && (
              <ul className="guest-suggestions">
                {guestSuggestions.map((guest) => (
                  <li
                    key={guest}
                    onClick={() => {
                      setSearchUser(guest);
                      setGuestSuggestions([]);
                    }}
                  >
                    {guest}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Car filter */}
          <select
            value={carFilter}
            onChange={(e) => setCarFilter(e.target.value)}
            className="custom-select"
          >
            <option value="all">All Cars</option>
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.name}
              </option>
            ))}
          </select>

          {/* Trip Type filter */}
          <select
            value={tripTypeFilter}
            onChange={(e) => setTripTypeFilter(e.target.value)}
            className="custom-select"
          >
            <option value="all">All Trip Types</option>
            {tripTypes.map((tt) => (
              <option key={tt.id} value={tt.name.toLowerCase()}>
                {tt.name}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="custom-select"
          >
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* Bookings Table */}
        {loading ? (
          <p>Loading bookings...</p>
        ) : error ? (
          <p style={{ color: "red" }}>Error: {error}</p>
        ) : filteredBookings.length === 0 ? (
          <p>No bookings found.</p>
        ) : (
          <table
            border="1"
            cellPadding="8"
            style={{ width: "100%", borderCollapse: "collapse" }}
          >
            <thead>
              <tr style={{ backgroundColor: "#f2f2f2" }}>
                <th>S.No</th>
                <th>User</th>
                <th>Car</th>
                <th>Rg.No</th>
                <th>Pickup Location</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th>Final Price</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((b, index) => (
                <tr key={b.id}>
                  <td>{index + 1}</td>
                  <td>{b.user || ""}</td>
                  <td>{b.car?.name || ""}</td>
                  <td>{b.car?.registration_number || ""}</td>
                  <td>{b.pickup_location || ""}</td>
                  <td>{b.start_datetime || "-"}</td>
                  <td>{b.end_datetime || "-"}</td>
                  <td>{b.status || ""}</td>
                  <td>{b.final_price != null ? `₹${b.final_price}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}
