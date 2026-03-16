import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import "./HotelPages.css";
import Navbar from "../components/Navbar";
import Footer from "./Footer";

export default function HotelsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const stateName = searchParams.get("state");
  const fromDate = searchParams.get("from_date");
  const toDate = searchParams.get("to_date");

  // Data & UI state
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortOption, setSortOption] = useState("price_low_high");

  // Filter options dynamically fetched
  const [facilitiesOptions, setFacilitiesOptions] = useState([]);
  const [ratingOptions, setRatingOptions] = useState([]);
  const [roomFacilitiesOptions, setRoomFacilitiesOptions] = useState([]);
  const [placesOptions, setPlacesOptions] = useState([]);
  const [certificationsOptions, setCertificationsOptions] = useState([]);

  // Selected filters
  const [filters, setFilters] = useState({
    facilities: {},
    rating: {},
    roomFacilities: {},
    certifications: {},
    place: {},
  });

  // Favorite hotels stored locally by hotel id
  const [favoriteHotels, setFavoriteHotels] = useState(new Set());

  // Helper: Get array of keys for which filter checkboxes are checked
  const getSelectedFilterKeys = (filterCategoryObj = {}) =>
    Object.entries(filterCategoryObj)
      .filter(([_, checked]) => checked)
      .map(([key]) => key);

  // Determine display title based on selected places or fallback to stateName param
  let displayTitle = "All Hotels";
  

  // Fetch filter options only once on mount
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please log in to view hotels.");
      setLoading(false);
      return;
    }

    const fetchWithToken = async (url, onSuccess, onError) => {
      try {
        const res = await fetch(url, {
          headers: {
            Authorization: `Token ${token}`,
            "Content-Type": "application/json",
          },
        });
        if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
        const data = await res.json();
        onSuccess(data);
      } catch {
        if (onError) onError();
      }
    };

    fetchWithToken("http://localhost:8000/api/places", setPlacesOptions, () =>
      setPlacesOptions([])
    );
    fetchWithToken(
      "http://localhost:8000/api/hotels/filters/facilities/",
      setFacilitiesOptions,
      () => setFacilitiesOptions([])
    );
    fetchWithToken(
      "http://localhost:8000/api/hotels/filters/room-facilities/",
      setRoomFacilitiesOptions,
      () => setRoomFacilitiesOptions([])
    );
    fetchWithToken(
      "http://localhost:8000/api/hotels/filters/ratings/",
      setRatingOptions,
      () => setRatingOptions([])
    );
    fetchWithToken(
      "http://localhost:8000/api/hotels/filters/certifications/",
      setCertificationsOptions,
      () => setCertificationsOptions([])
    );
  }, []);

  // Fetch hotels on filter, sort, date or stateName changes
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please log in to view hotels.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const urlParams = new URLSearchParams();
    const selectedPlaces = getSelectedFilterKeys(filters.place);
    if (selectedPlaces.length === 1) {
      displayTitle = selectedPlaces[0];
    } else if (selectedPlaces.length > 1) {
      displayTitle = selectedPlaces.join(", ");
    } else if (stateName) {
      displayTitle = stateName;
    }
    // Append place filter (comma separated)
    if (selectedPlaces.length > 0) {
      urlParams.append("place", selectedPlaces.join(","));
    } else if (stateName) {
      urlParams.append("state", stateName);
    }

    // Append other filters
    const selectedFacilities = getSelectedFilterKeys(filters.facilities);
    if (selectedFacilities.length > 0) {
      urlParams.append("facilities", selectedFacilities.join(","));
    }

    const selectedRatings = getSelectedFilterKeys(filters.rating);
    if (selectedRatings.length > 0) {
      urlParams.append("ratings", selectedRatings.join(","));
    }

    const selectedRoomFacilities = getSelectedFilterKeys(filters.roomFacilities);
    if (selectedRoomFacilities.length > 0) {
      urlParams.append("room_facilities", selectedRoomFacilities.join(","));
    }

    const selectedCertifications = getSelectedFilterKeys(filters.certifications);
    if (selectedCertifications.length > 0) {
      urlParams.append("certifications", selectedCertifications.join(","));
    }

    if (fromDate) urlParams.append("from_date", fromDate);
    if (toDate) urlParams.append("to_date", toDate);

    // Build the final URL with correct repeated "hotels" path and trailing slash
    const url = `http://localhost:8000/api/hotels/hotels/?${urlParams.toString()}`;
    console.log("Fetching hotels with URL:", url);

    fetch(url, {
      headers: {
        Authorization: `Token ${token}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch hotels: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        console.log("Hotels API response:", data);

        if (Array.isArray(data)) {
          setHotels(data);
        } else if (data.results && Array.isArray(data.results)) {
          setHotels(data.results);
        } else {
          setHotels([]);
        }
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
        setHotels([]);
      })
      .finally(() => setLoading(false));
  }, [filters, fromDate, toDate, stateName]);

  // Toggle filter checkbox
  const handleFilterToggle = (category, option) => {
    setFilters((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [option]: !prev[category]?.[option],
      },
    }));
  };

  // Sorting option change
  const handleSortChange = (e) => setSortOption(e.target.value);

  // Toggle favorite
  const toggleFavoriteHotel = (hotelId) => {
    setFavoriteHotels((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(hotelId)) newSet.delete(hotelId);
      else newSet.add(hotelId);
      return newSet;
    });
  };

  // Get minimum room price for sorting
  const getHotelMinPrice = (hotel) => {
    if (!hotel.rooms || !Array.isArray(hotel.rooms) || hotel.rooms.length === 0)
      return Infinity;
    return Math.min(...hotel.rooms.map((r) => r.price_per_night ?? Infinity));
  };

  // Sorted hotels
  const sortedHotels = (Array.isArray(hotels) ? hotels : [])
    .slice()
    .sort((a, b) => {
      switch (sortOption) {
        case "price_low_high":
          return getHotelMinPrice(a) - getHotelMinPrice(b);
        case "price_high_low":
          return getHotelMinPrice(b) - getHotelMinPrice(a);
        case "rating_low_high":
          return (a.average_rating ?? 0) - (b.average_rating ?? 0);
        case "rating_high_low":
          return (b.average_rating ?? 0) - (a.average_rating ?? 0);
        default:
          return 0;
      }
    });

  // Total rooms available count
  const totalRoomsAvailable = (Array.isArray(hotels) ? hotels : []).reduce(
    (sum, hotel) => {
      if (hotel.rooms && Array.isArray(hotel.rooms)) {
        return sum + hotel.rooms.length;
      }
      return sum;
    },
    0
  );

  if (loading) return <div>Loading hotels...</div>;
  if (error) return <div style={{ color: "red" }}>Error: {error}</div>;

  return (
    <>
      <Navbar />
      <div className="hotels-container">
        <div className="top-row">
          <div className="state-rooms">
            <div className="state-name">{displayTitle}</div>
            <div className="rooms-badge">
              {totalRoomsAvailable} Available
              {totalRoomsAvailable !== 1 ? " Rooms" : " Room"}
            </div>
          </div>
          <div>
            <select
              id="sortOptions"
              value={sortOption}
              onChange={handleSortChange}
              className="sort-select"
            >
              <option value="price_low_high">Price: Low to High</option>
              <option value="price_high_low">Price: High to Low</option>
              <option value="rating_high_low">Rating: High to Low</option>
              <option value="rating_low_high">Rating: Low to High</option>
            </select>
          </div>
        </div>

        <div className="content-wrapper">
          <aside className="filters-sidebar">
            <h2>Filter by</h2>

            <section className="filter-category">
              <h3>Facilities</h3>
              {facilitiesOptions.length === 0 && <p>Loading...</p>}
              {facilitiesOptions.map((option) => (
                <FilterToggle
                  key={option.id}
                  category="facilities"
                  option={option.name}
                  checked={!!filters.facilities[option.name]}
                  onToggle={handleFilterToggle}
                />
              ))}
            </section>

            <section className="filter-category">
              <h3>Rating</h3>
              {ratingOptions.length === 0 && <p>Loading...</p>}
              {ratingOptions.map((option) => (
                <FilterToggle
                  key={option}
                  category="rating"
                  option={option.toString()}
                  checked={!!filters.rating[option]}
                  onToggle={handleFilterToggle}
                />
              ))}
            </section>

            <section className="filter-category">
              <h3>Room Facilities</h3>
              {roomFacilitiesOptions.length === 0 && <p>Loading...</p>}
              {roomFacilitiesOptions.map((option) => (
                <FilterToggle
                  key={option}
                  category="roomFacilities"
                  option={option}
                  checked={!!filters.roomFacilities[option]}
                  onToggle={handleFilterToggle}
                />
              ))}
            </section>

            <section className="filter-category">
              <h3>Place</h3>
              {placesOptions.length === 0 && <p>Loading...</p>}
              {placesOptions.map((option) => (
                <FilterToggle
                  key={option.id}
                  category="place"
                  option={option.name}
                  checked={!!filters.place?.[option.name]}
                  onToggle={handleFilterToggle}
                />
              ))}
            </section>

            <section className="filter-category">
              <h3>Certifications</h3>
              {certificationsOptions.length === 0 && <p>Loading...</p>}
              {certificationsOptions.map((option) => (
                <FilterToggle
                  key={option}
                  category="certifications"
                  option={option}
                  checked={!!filters.certifications[option]}
                  onToggle={handleFilterToggle}
                />
              ))}
            </section>
          </aside>

          <main className="hotels-list">
            {!Array.isArray(sortedHotels) || sortedHotels.length === 0 ? (
              <p>No hotels found for the selected criteria.</p>
            ) : (
              <div className="hotels-grid">
                {sortedHotels.map((hotel) => (
                  <HotelCard
                    key={hotel.id}
                    hotel={hotel}
                    isFavorite={favoriteHotels.has(hotel.id)}
                    toggleFavorite={() => toggleFavoriteHotel(hotel.id)}
                    fromDate={fromDate}
                    toDate={toDate}
                  />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
      <Footer />
    </>
  );
}

function FilterToggle({ category, option, checked, onToggle }) {
  const id = `${category}-${option}`.replace(/\s+/g, "-").toLowerCase();

  return (
    <div className="filter-toggle">
      <label htmlFor={id} className="filter-labels">
        {option}
      </label>
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={() => onToggle(category, option)}
        className="filter-switch"
      />
    </div>
  );
}

function HotelCard({ hotel, isFavorite, toggleFavorite, fromDate, toDate }) {
  const thumbnailUrl =
    hotel.thumbnail_url ||
    (hotel.thumbnail
      ? `http://localhost:8000/media/${hotel.thumbnail}`
      : "https://via.placeholder.com/300x200?text=No+Image");

  const navigate = useNavigate();

  const starCount = Math.round(hotel.average_rating ?? 0);
  const stars = Array(5)
    .fill()
    .map((_, i) => (
      <span key={i} style={{ color: i < starCount ? "#FFD700" : "#ccc" }}>
        ★
      </span>
    ));

  const placeName = hotel.place_detail.name || "Unknown Place";
  const stateName = hotel.state_detail.name || "Unknown State";

  const price =
    hotel.rooms && Array.isArray(hotel.rooms) && hotel.rooms.length > 0
      ? Math.min(...hotel.rooms.map((r) => r.price_per_night ?? Infinity))
      : "N/A";

  const reviewCount = hotel.review_count ?? 0;

  const handleShowDetails = () => {
    let url = `/hotels/${hotel.id}`;
    if (fromDate || toDate) {
      const params = new URLSearchParams();
      if (fromDate) params.append("from_date", fromDate);
      if (toDate) params.append("to_date", toDate);
      url += `?${params.toString()}`;
    }
    navigate(url);
  };

  return (
    <div className="hotel-card">
      <div className="hotel-card-left">
        <img src={thumbnailUrl} alt={hotel.name} className="hotel-thumbnail" />
        <button
          className={`favorite-btn ${isFavorite ? "favorited" : ""}`}
          onClick={toggleFavorite}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
        >
          {isFavorite ? "❤️" : "🤍"}
        </button>
      </div>
      <div className="hotel-card-right">
        <h3 className="hotel-names" title={hotel.name}>
          {hotel.name}
        </h3>
        <div className="hotel-ratings-reviews">
          <div className="stars">{stars}</div>
          <div className="review-count">({reviewCount} reviews)</div>
        </div>
        <div className="hotel-location" title={`${placeName}, ${stateName}`}>
          {placeName}, {stateName}
        </div>
        <div className="bottom-row">
          <div className="hotel-price">₹{price} / day</div>
          <button className="show-details-btn" onClick={handleShowDetails}>
            Show Details
          </button>
        </div>
      </div>
    </div>
  );
}
