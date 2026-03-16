import React, { useState, useEffect } from "react";
import './Bookings.css';
const menu = [
  { label: "Dashboard", icon: "📊" },
  { label: "Bookings", icon: "📑" },
];

// Example statuses for filter
const BOOKING_STATUSES = ["all", "confirmed", "checkin", "checkout", "canceled"];

export default function Bookings() {
  const [sidebarSelected, setSidebarSelected] = useState("Bookings");

  // Data states
  const [bookings, setBookings] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);

  // Filters and inputs
  const [searchGuest, setSearchGuest] = useState("");
  const [hotelFilter, setHotelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roomTypeFilter, setRoomTypeFilter] = useState("all");

  // Suggestions for guest autocomplete
  const [guestSuggestions, setGuestSuggestions] = useState([]);

  // Booking form visibility
  const [showBookingForm, setShowBookingForm] = useState(false);

  // Booking form fields
  const [newBooking, setNewBooking] = useState({
    guestName: "",
    email: "",
    phone: "",
    roomType: "",
    checkInDate: "",
    checkOutDate: "",
    status: "confirmed",
    hotel: "",
  });

  // Loading and error state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Token for authentication
  const token =
    localStorage.getItem("token") || "0697a9dc83d4c9de20bc500bd48c77f006acbec2";
  const headers = { Authorization: `Token ${token}`, "Content-Type": "application/json" };

  // Fetch bookings, room types, and hotels on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch bookings
        const bookingsRes = await fetch("http://localhost:8000/api/hotels/bookings/", {
          headers,
        });
        const bookingsData = await bookingsRes.json();
        if (!bookingsRes.ok) {
          const errorDetail = bookingsData.detail || JSON.stringify(bookingsData);
          throw new Error(`Failed to fetch bookings: ${bookingsRes.status} - ${errorDetail}`);
        }

        // Fetch room types
        const roomTypesRes = await fetch("http://localhost:8000/api/hotels/room/categories/", {
          headers,
        });
        const roomTypesData = await roomTypesRes.json();
        if (!roomTypesRes.ok) {
          const errorDetail = roomTypesData.detail || JSON.stringify(roomTypesData);
          throw new Error(`Failed to fetch room types: ${roomTypesRes.status} - ${errorDetail}`);
        }

        // Fetch hotels (expect paginated result with .results)
        const hotelsRes = await fetch("http://localhost:8000/api/hotels/hotels/", { headers });
        const hotelsData = await hotelsRes.json();
        if (!hotelsRes.ok) {
          const errorDetail = hotelsData.detail || JSON.stringify(hotelsData);
          throw new Error(`Failed to fetch hotels: ${hotelsRes.status} - ${errorDetail}`);
        }

        // Set state variables, handling paginated response for hotels
        setBookings(bookingsData);
        setRoomTypes(roomTypesData);
        setHotels(Array.isArray(hotelsData.results) ? hotelsData.results : hotelsData);
      } catch (err) {
        console.error(err);
        setError(err.message || "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Update guest suggestions on searchGuest change
  useEffect(() => {
    if (!searchGuest) {
      setGuestSuggestions([]);
      return;
    }
    const lowerSearch = searchGuest.toLowerCase();
    const guests = bookings
      .map((b) => b.first_name || "")
      .filter(
        (name, index, self) =>
          name.toLowerCase().includes(lowerSearch) && self.indexOf(name) === index
      );
    setGuestSuggestions(guests.slice(0, 5)); // Limit to 5 suggestions
  }, [searchGuest, bookings]);

  // Filter bookings based on search, status, room type, and hotel
  const filteredBookings = bookings.filter((b) => {
    const guestName = (b.first_name || "").toLowerCase();
    const roomName = (b.room?.name || "").toLowerCase();
    const bookingStatus = (b.status || "").toLowerCase();
    const selectedHotelId = hotelFilter;
    const selectedStatus = statusFilter.toLowerCase();
    const selectedRoomType = roomTypeFilter.toLowerCase();

    const matchesGuest = guestName.includes(searchGuest.toLowerCase());
    const matchesRoomType =
      selectedRoomType === "all" || roomName === selectedRoomType;
    const matchesHotel =
      selectedHotelId === "all" || b.hotel?.id?.toString() === selectedHotelId;

    return matchesGuest && matchesRoomType && matchesHotel;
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
      !newBooking.guestName ||
      !newBooking.email ||
      !newBooking.phone ||
      !newBooking.roomType ||
      !newBooking.checkInDate ||
      !newBooking.checkOutDate ||
      !newBooking.hotel
    ) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      const response = await fetch("http://localhost:8000/api/hotels/bookings/", {
        method: "POST",
        headers,
        body: JSON.stringify({
          guest_name: newBooking.guestName,
          email: newBooking.email,
          phone: newBooking.phone,
          room_type: newBooking.roomType,
          check_in: newBooking.checkInDate,
          check_out: newBooking.checkOutDate,
          status: newBooking.status,
          hotel: newBooking.hotel,
        }),
      });
      const createdBooking = await response.json();
      if (!response.ok) {
        setError(createdBooking.detail || "Failed to create booking.");
        return;
      }
      // Add new booking to list & reset form
      setBookings((prev) => [createdBooking, ...prev]);
      setNewBooking({
        guestName: "",
        email: "",
        phone: "",
        roomType: "",
        checkInDate: "",
        checkOutDate: "",
        status: "confirmed",
        hotel: "",
      });
      setShowBookingForm(false);
    } catch (err) {
      console.error(err);
      setError("Network error while creating booking.");
    }
  };

  return (
    <div className="bookings-root" style={{ display: "flex", height: "100vh" }}>
      {/* Sidebar (optional) */}

      {/* Main content */}
      <main style={{ flex: 1, padding: 20, overflowY: "auto" }}>
        <h1>Bookings</h1>

        {/* Filter/search controls */}
        <div
          style={{
            display: "flex",
            gap: 16,
            flexWrap: "wrap",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          {/* Guest search input with suggestions */}
          <div className="guest-search-container">
            <input
              type="text"
              placeholder="Search guest..."
              value={searchGuest}
              onChange={(e) => setSearchGuest(e.target.value)}
              className="guest-search-input"
            />
          
            {guestSuggestions.length > 0 && searchGuest && (
              <ul className="guest-suggestions">
                {guestSuggestions.map((guest) => (
                  <li
                    key={guest}
                    onClick={() => {
                      setSearchGuest(guest);
                      setGuestSuggestions([]);
                    }}
                  >
                    {guest}
                  </li>
                ))}
              </ul>
            )}
          </div>


          {/* Hotel filter */}
          {/* Hotel filter */}
          <select
            value={hotelFilter}
            onChange={(e) => setHotelFilter(e.target.value)}
            className="custom-select"
          >
            <option value="all">All Hotels</option>
            {Array.isArray(hotels) &&
              hotels.map((hotel) => (
                <option key={hotel.id} value={hotel.id}>
                  {hotel.name}
                </option>
              ))}
          </select>
          
          {/* Room type filter */}
          <select
            value={roomTypeFilter}
            onChange={(e) => setRoomTypeFilter(e.target.value)}
            className="custom-select"
          >
            <option value="all">All Room Types</option>
            {roomTypes.map((type) => (
              <option key={type.id} value={type.name.toLowerCase()}>
                {type.name}
              </option>
            ))}
          </select>


          {/* Add new booking button */}
        </div>

        {/* New booking form */}
        {showBookingForm && (
          <form onSubmit={handleBookingSubmit} style={{ marginBottom: 30, maxWidth: 600 }}>
            {error && <p style={{ color: "red" }}>{error}</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input
                type="text"
                name="guestName"
                placeholder="Guest Name"
                value={newBooking.guestName}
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
                name="hotel"
                value={newBooking.hotel}
                onChange={handleFormChange}
                required
              >
                <option value="">Select Hotel</option>
                {Array.isArray(hotels) &&
                  hotels.map((hotel) => (
                    <option key={hotel.id} value={hotel.id}>
                      {hotel.name}
                    </option>
                  ))}
              </select>
              <select
                name="roomType"
                value={newBooking.roomType}
                onChange={handleFormChange}
                required
              >
                <option value="">Select Room Type</option>
                {roomTypes.map((type) => (
                  <option key={type.id} value={type.name}>
                    {type.name}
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
                <th>Guest Name</th>
                <th>Adults</th>
                <th>Hotel Name</th>
                <th>Mobile Number</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Room Type</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((b, index) => (
                <tr key={b.id}>
                  <td>{index + 1}</td>
                  <td>{b.first_name || ""}</td>
                  <td>{b.adults != null ? b.adults : ""}</td>
                  <td>{b.hotel?.name || ""}</td>
                  <td>{b.phone || ""}</td>
                  <td>{b.check_in || ""}</td>
                  <td>{b.check_out || ""}</td>
                  <td>{b.room?.name || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}
