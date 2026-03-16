import React, { useState, useEffect } from "react";

export default function Property() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);

  const [states, setStates] = useState([]);
  const [places, setPlaces] = useState([]);
  const [amenitiesOptions, setAmenitiesOptions] = useState([]);
  const [facilitiesOptions, setFacilitiesOptions] = useState([]);

  const [newHotel, setNewHotel] = useState({
    name: "",
    description: "",
    state: "",
    place: "",
    address: "",
    star_rating: 1,
    amenities: [],
    facilities: [],
    contact_number: "",
    email: "",
    map_url: "",
    status: "Active",
    thumbnail: null,
    hotelPhotos: [],
  });
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [hotelPhotosPreviews, setHotelPhotosPreviews] = useState([]);

  const [rooms, setRooms] = useState([]);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [newRoom, setNewRoom] = useState({
    hotel: "",
    category: "",
    name: "",
    description: "",
    price_per_night: "",
    capacity: 1,
    amenities: [],
    is_available: true,
    main_image: null,
  });
  const [mainImagePreview, setMainImagePreview] = useState(null);

  const token = localStorage.getItem("token");
  const headers = {
    Authorization: `Token ${token}`,
  };

  useEffect(() => {
    async function fetchDropdowns() {
      try {
        const [resStates, resPlaces, resAmenities, resFacilities] = await Promise.all([
          fetch("http://localhost:8000/api/hotels/states/", { headers }),
          fetch("http://localhost:8000/api/hotels/places/", { headers }),
          fetch("http://localhost:8000/api/hotels/filters/amenities/", { headers }),
          fetch("http://localhost:8000/api/hotels/facilities/", { headers }),
        ]);

        const statesData = await resStates.json();
        const placesData = await resPlaces.json();
        const amenitiesData = await resAmenities.json();
        const facilitiesData = await resFacilities.json();

        setStates(Array.isArray(statesData.results) ? statesData.results : statesData);
        setPlaces(Array.isArray(placesData.results) ? placesData.results : placesData);
        setAmenitiesOptions(Array.isArray(amenitiesData.results) ? amenitiesData.results : amenitiesData);
        setFacilitiesOptions(Array.isArray(facilitiesData.results) ? facilitiesData.results : facilitiesData);
      } catch (err) {
        console.error("Error fetching dropdown data:", err);
      }
    }

    async function fetchHotels() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("http://localhost:8000/api/hotels/hotels/", { headers });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || `Error fetching hotels: ${res.status}`);
        setHotels(Array.isArray(data.results) ? data.results : data);
      } catch (err) {
        setError(err.message || "Unknown error fetching hotels.");
      } finally {
        setLoading(false);
      }
    }

    fetchDropdowns();
    fetchHotels();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewHotel((prev) => ({ ...prev, [name]: value }));
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setNewHotel((prev) => ({ ...prev, thumbnail: file }));
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  const handleHotelPhotosChange = (e) => {
    const files = Array.from(e.target.files);
    setNewHotel((prev) => ({ ...prev, hotelPhotos: files }));
    const previews = files.map((file) => URL.createObjectURL(file));
    setHotelPhotosPreviews(previews);
  };

  const handleAmenitiesChange = (e) => {
    const selected = Array.from(e.target.selectedOptions).map((opt) => parseInt(opt.value));
    setNewHotel((prev) => ({ ...prev, amenities: selected }));
  };

  const handleFacilitiesChange = (e) => {
    const selected = Array.from(e.target.selectedOptions).map((opt) => parseInt(opt.value));
    setNewHotel((prev) => ({ ...prev, facilities: selected }));
  };

  const filteredPlaces = places.filter((p) => p.state === parseInt(newHotel.state));

  const handleEditClick = (hotel) => {
    setEditingHotel(hotel);
    setNewHotel({
      name: hotel.name || "",
      description: hotel.description || "",
      state: hotel.state?.id || "",
      place: hotel.place?.id || "",
      address: hotel.address || "",
      star_rating: hotel.star_rating || 1,
      amenities: hotel.amenities?.map((a) => a.id) || [],
      facilities: hotel.facilities?.map((f) => f.id) || [],
      contact_number: hotel.contact_number || "",
      email: hotel.email || "",
      map_url: hotel.map_url || "",
      status: hotel.status || "Active",
      thumbnail: null,
      hotelPhotos: [],
    });
    setThumbnailPreview(hotel.thumbnail || null);
    setHotelPhotosPreviews([]);
    setShowForm(true);
  };

  const handleDeleteClick = async (hotel) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${hotel.name}"?`);
    if (!confirmed) return;

    try {
      const res = await fetch(`http://localhost:8000/api/hotels/hotels/${hotel.id}/`, {
        method: "DELETE",
        headers,
      });
      if (res.ok) {
        setHotels((prev) => prev.filter((h) => h.id !== hotel.id));
        if (editingHotel && editingHotel.id === hotel.id) {
          setShowForm(false);
          setEditingHotel(null);
          resetNewHotel();
        }
      } else {
        const data = await res.json();
        alert(data.detail || "Failed to delete hotel.");
      }
    } catch {
      alert("Network error while deleting hotel.");
    }
  };

  const resetNewHotel = () => {
    setNewHotel({
      name: "",
      description: "",
      state: "",
      place: "",
      address: "",
      star_rating: 1,
      amenities: [],
      facilities: [],
      contact_number: "",
      email: "",
      map_url: "",
      status: "Active",
      thumbnail: null,
      hotelPhotos: [],
    });
    setThumbnailPreview(null);
    setHotelPhotosPreviews([]);
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const formData = new FormData();
      formData.append("name", newHotel.name);
      formData.append("description", newHotel.description);
      formData.append("state", newHotel.state);
      formData.append("place", newHotel.place);
      formData.append("address", newHotel.address);
      formData.append("star_rating", newHotel.star_rating);
      formData.append("contact_number", newHotel.contact_number);
      formData.append("email", newHotel.email);
      formData.append("map_url", newHotel.map_url);
      formData.append("status", newHotel.status);
      newHotel.amenities.forEach((a) => formData.append("amenities", a));
      newHotel.facilities.forEach((f) => formData.append("facilities", f));
      if (newHotel.thumbnail) formData.append("thumbnail", newHotel.thumbnail);
      if (newHotel.hotelPhotos.length) {
        newHotel.hotelPhotos.forEach((file) => formData.append("hotelphotos", file));
      }

      let url = "http://localhost:8000/api/hotels/hotels/";
      let method = "POST";
      if (editingHotel) {
        url += `${editingHotel.id}/`;
        method = "PUT";
      }

      const res = await fetch(url, {
        method,
        headers: { Authorization: `Token ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to save hotel.");

      if (editingHotel) {
        setHotels((prev) => prev.map((h) => (h.id === data.id ? data : h)));
      } else {
        setHotels((prev) => [data, ...prev]);
      }

      setShowForm(false);
      setEditingHotel(null);
      resetNewHotel();
    } catch (err) {
      setError(err.message || "Network error.");
    }
  };

  const truncateDescription = (desc, wordLimit) => {
    if (!desc) return "No description.";
    const words = desc.split(" ");
    if (words.length <= wordLimit) return desc;
    return words.slice(0, wordLimit).join(" ") + "...";
  };

  return (
    <div className="property-container">
      <h1>Hotels</h1>
      <button
        onClick={() => {
          if (showForm) {
            setShowForm(false);
            setEditingHotel(null);
            resetNewHotel();
          } else {
            setShowForm(true);
          }
        }}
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
        {showForm ? "Cancel" : "Add Hotels"}
      </button>

      {showForm && (
        <form onSubmit={handleSubmit} className="form-container" encType="multipart/form-data">
          {error && <p className="error-text">{error}</p>}

          {/* Hotel fields */}
          <div className="form-grid-2">
            <div className="form-group">
              <input
                type="text"
                id="hotel_name"
                name="name"
                value={newHotel.name}
                onChange={handleInputChange}
                placeholder=" "
                required
              />
              <label htmlFor="hotel_name">Hotel Name</label>
            </div>
            <div className="form-group">
              <input
                type="text"
                id="hotel_address"
                name="address"
                value={newHotel.address}
                onChange={handleInputChange}
                placeholder=" "
                required
              />
              <label htmlFor="hotel_address">Address</label>
            </div>
          </div>

          <div className="form-group">
            <textarea
              id="hotel_desc"
              name="description"
              value={newHotel.description}
              onChange={handleInputChange}
              placeholder=" "
              rows={3}
            ></textarea>
            <label htmlFor="hotel_desc">Description</label>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <select
                id="hotel_state"
                name="state"
                value={newHotel.state}
                onChange={handleInputChange}
                required
              >
                <option value="" disabled>
                  Select State
                </option>
                {states.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <label htmlFor="hotel_state">State*</label>
            </div>
            <div className="form-group">
              <select
                id="hotel_place"
                name="place"
                value={newHotel.place}
                onChange={handleInputChange}
                required
                disabled={!newHotel.state}
              >
                <option value="" disabled>
                  Select Place
                </option>
                {filteredPlaces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <label htmlFor="hotel_place">Place*</label>
            </div>
          </div>

          <div className="form-group">
            <select
              id="hotel_star_rating"
              name="star_rating"
              value={newHotel.star_rating}
              onChange={handleInputChange}
              required
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} Star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
            <label htmlFor="hotel_star_rating">Star Rating</label>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <input
                type="text"
                id="hotel_contact"
                name="contact_number"
                value={newHotel.contact_number}
                onChange={handleInputChange}
                placeholder=" "
              />
              <label htmlFor="hotel_contact">Contact Number</label>
            </div>
            <div className="form-group">
              <input
                type="email"
                id="hotel_email"
                name="email"
                value={newHotel.email}
                onChange={handleInputChange}
                placeholder=" "
              />
              <label htmlFor="hotel_email">Email</label>
            </div>
          </div>

          <div className="form-group">
            <input
              type="url"
              id="hotel_map_url"
              name="map_url"
              value={newHotel.map_url}
              onChange={handleInputChange}
              placeholder=" "
            />
            <label htmlFor="hotel_map_url">Map URL</label>
          </div>

          <div className="form-group">
            <select
              id="hotel_status"
              name="status"
              value={newHotel.status}
              onChange={handleInputChange}
              required
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <label htmlFor="hotel_status">Status</label>
          </div>

          <div className="form-group">
            <select
              multiple
              id="hotel_amenities"
              name="amenities"
              value={newHotel.amenities.map(String)}
              onChange={handleAmenitiesChange}
              size={5}
            >
              {amenitiesOptions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <label htmlFor="hotel_amenities">Amenities</label>
          </div>

          <div className="form-group">
            <select
              multiple
              id="hotel_facilities"
              name="facilities"
              value={newHotel.facilities.map(String)}
              onChange={handleFacilitiesChange}
              size={5}
            >
              {facilitiesOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <label htmlFor="hotel_facilities">Facilities</label>
          </div>

          <div className="form-file">
            <label htmlFor="thumbnail-upload" className="file-label">
              Upload Thumbnail
            </label>
            <input
              type="file"
              id="thumbnail-upload"
              accept="image/*"
              onChange={handleThumbnailChange}
            />
            {thumbnailPreview && (
              <img
                src={thumbnailPreview}
                alt="Thumbnail Preview"
                className="img-preview"
              />
            )}
          </div>

          <div className="form-file">
            <label htmlFor="hotelphotos-upload" className="file-label">
              Upload Multiple Hotel Photos
            </label>
            <input
              type="file"
              id="hotelphotos-upload"
              accept="image/*"
              multiple
              onChange={handleHotelPhotosChange}
            />
            <div className="img-preview-list">
              {hotelPhotosPreviews.map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`Hotel Photo Preview ${idx + 1}`}
                  className="img-preview"
                />
              ))}
            </div>
          </div>

          {/* Add your room fields and handlers here, omitted for brevity */}

          <button type="submit" className="btn-primary">
            {editingHotel ? "Update Hotel" : "Save Hotel & Rooms"}
          </button>
        </form>
      )}

      {loading ? (
        <p>Loading hotels...</p>
      ) : error ? (
        <p style={{ color: "red" }}>Error: {error}</p>
      ) : (
        <div
          className="ca"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            marginTop: 20,
            marginLeft: 20,
          }}
        >
          {Array.isArray(hotels) && hotels.length > 0 ? (
            hotels.map((hotel) => (
              <div
                key={hotel.id}
                style={{
                  position: "relative",
                  border: "1px solid #ccc",
                  borderRadius: 12,
                  width: 284,
                  height: 325,
                  background: "white",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  cursor: "default",
                }}
              >
                {hotel.thumbnail ? (
                  <>
                    <img
                      src={hotel.thumbnail}
                      alt={hotel.name}
                      style={{ width: "100%", height: 202, objectFit: "cover" }}
                      loading="lazy"
                    />
                    <div
                      className="hover-icons"
                      style={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        display: "flex",
                        gap: 8,
                        transition: "opacity 0.3s ease",
                      }}
                    >
                      <button
                        type="button"
                        title="Edit hotel"
                        onClick={() => handleEditClick(hotel)}
                        style={{
                          backgroundColor: "rgba(255,255,255,0%)",
                          borderRadius: "50%",
                          border: "none",
                          padding: 6,
                          cursor: "pointer",
                        }}
                      >
                        ✏️
                      </button>
                      <button
                        type="button"
                        title="Delete hotel"
                        onClick={() => handleDeleteClick(hotel)}
                        style={{
                          backgroundColor: "rgba(255,255,255,0%)",
                          borderRadius: "50%",
                          border: "none",
                          padding: 6,
                          cursor: "pointer",
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: 150,
                      backgroundColor: "#ddd",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#888",
                      fontSize: 14,
                    }}
                  >
                    No Image
                  </div>
                )}
                <div style={{ padding: 12 }}>
                  <h3 style={{ margin: "0 0 8px 0" }}>{hotel.name}</h3>
                  <p style={{ fontSize: 14, color: "#555" }}>
                    {truncateDescription(hotel.description, 8)}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p>No hotels found.</p>
          )}
        </div>
      )}

      <style>{`
        .ca div:hover .hover-icons {
          opacity: 1;
        }
      `}</style>
    </div>
  );
}
