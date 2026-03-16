import React, { useState, useEffect, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import "./HotelForm.css";

const AddHotel = ({ onCancel, onHotelAdded }) => {
  // Hotel info states
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [stateId, setStateId] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [address, setAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [amenitiesSelected, setAmenitiesSelected] = useState([]);
  const [facilitiesSelected, setFacilitiesSelected] = useState([]);

  // Dropdown data states
  const [states, setStates] = useState([]);
  const [places, setPlaces] = useState([]);
  const [amenitiesOptions, setAmenitiesOptions] = useState([]);
  const [facilitiesOptions, setFacilitiesOptions] = useState([]);

  // Hotel images (file uploads)
  const [hotelImages, setHotelImages] = useState([]);

  // Room info states
  const [roomCategoryId, setRoomCategoryId] = useState("");
  const [roomName, setRoomName] = useState("");
  const [roomDescription, setRoomDescription] = useState("");
  const [pricePerNight, setPricePerNight] = useState("");
  const [capacity, setCapacity] = useState(1);
  const [isAvailable, setIsAvailable] = useState(true);
  const [roomAmenitiesSelected, setRoomAmenitiesSelected] = useState([]);
  const [roomMainImage, setRoomMainImage] = useState(null);

  // Dropdown data for rooms
  const [roomCategories, setRoomCategories] = useState([]);
  const [roomAmenitiesOptions, setRoomAmenitiesOptions] = useState([]);

  // Loading state
  const [loading, setLoading] = useState(false);

  // Token from localStorage
  const userToken = localStorage.getItem("token");

  // Fetch dropdown options on mount or token change
  useEffect(() => {
    async function fetchDropdowns() {
      if (!userToken) return;
      const headers = { Authorization: `Token ${userToken}` };

      try {
        const [
          stateRes,
          placeRes,
          amenitiesRes,
          facilitiesRes,
          categoryRes,
          roomAmenitiesRes,
        ] = await Promise.all([
          fetch("http://127.0.0.1:8000/api/states/", { headers }),
          fetch("http://127.0.0.1:8000/api/places/", { headers }),
          fetch("http://127.0.0.1:8000/api/hotels/filters/amenities/", { headers }),
          fetch("http://127.0.0.1:8000/api/hotels/filters/facilities/", { headers }),
          fetch("http://127.0.0.1:8000/api/categories/", { headers }),
          fetch("http://127.0.0.1:8000/api/hotels/filters/room-facilities/", { headers }),
        ]);

        if (stateRes.ok) setStates(await stateRes.json());
        if (placeRes.ok) setPlaces(await placeRes.json());
        if (amenitiesRes.ok) setAmenitiesOptions(await amenitiesRes.json());
        if (facilitiesRes.ok) setFacilitiesOptions(await facilitiesRes.json());
        if (categoryRes.ok) setRoomCategories(await categoryRes.json());
        if (roomAmenitiesRes.ok) setRoomAmenitiesOptions(await roomAmenitiesRes.json());
      } catch (error) {
        console.error("Error fetching dropdown options:", error);
      }
    }
    fetchDropdowns();
  }, [userToken]);

  // Dropzone: accept only image files
  const onDrop = useCallback((acceptedFiles) => {
    const imageFiles = acceptedFiles.filter((file) => file.type.startsWith("image/"));
    setHotelImages((prev) => [...prev, ...imageFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: "image/*",
  });

  // Generic multi-select change handler
  const onMultiSelectChange = (e, setter) => {
    const selectedOptions = Array.from(e.target.selectedOptions, (opt) => opt.value);
    setter(selectedOptions);
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!userToken) {
      alert("Please login first.");
      return;
    }

    if (!name || !stateId || !address) {
      alert("Please fill all required hotel fields (Name, State, Address).");
      return;
    }
    if (!roomCategoryId || !roomName || !pricePerNight || !capacity) {
      alert("Please fill all required room fields (Category, Name, Price, Capacity).");
      return;
    }

    setLoading(true);

    try {
      const hotelFormData = new FormData();
      hotelFormData.append("name", name);
      hotelFormData.append("description", description);
      hotelFormData.append("state", stateId);
      if (placeId && placeId !== "") {
        hotelFormData.append("place", placeId);
      }
      hotelFormData.append("address", address);
      hotelFormData.append("contact_number", contactNumber);
      hotelFormData.append("email", email);
      if (mapUrl && mapUrl.trim() !== "") {
        hotelFormData.append("map_url", mapUrl);
      }
      hotelFormData.append("status", "Active");

      if (thumbnailFile) hotelFormData.append("thumbnail", thumbnailFile);

      amenitiesSelected.forEach((a) => hotelFormData.append("amenities", a));
      facilitiesSelected.forEach((f) => hotelFormData.append("facilities", f));

      const createHotelRes = await fetch("http://127.0.0.1:8000/api/hotels/owner/hotels/", {
        method: "POST",
        headers: {
          Authorization: `Token ${userToken}`, // correct header key casing
          // Do NOT add Content-Type header when sending FormData, let browser set it
        },
        body: hotelFormData,
      });

      if (!createHotelRes.ok) {
        const contentType = createHotelRes.headers.get("content-type");
        let errorMessage = "Failed to create hotel";
        if (contentType && contentType.includes("application/json")) {
          const errorJson = await createHotelRes.json();
          // Try to extract useful message(s)
          if (errorJson.detail) errorMessage = errorJson.detail;
          else errorMessage = JSON.stringify(errorJson);
        } else {
          errorMessage = await createHotelRes.text();
        }
        throw new Error(errorMessage);
      }

      const createdHotel = await createHotelRes.json();
      const hotelId = createdHotel.id;

      if (hotelImages.length > 0) {
        const photosFormData = new FormData();
        hotelImages.forEach((file) => photosFormData.append("photos", file));
        const uploadRes = await fetch(
          `http://127.0.0.1:8000/api/hotels/${hotelId}/upload-photos/`,
          {
            method: "POST",
            headers: { Authorization: `Token ${userToken}` },
            body: photosFormData,
          }
        );
        if (!uploadRes.ok) {
          console.warn("Hotel images upload failed");
        }
      }

      // Room creation
      const roomFormData = new FormData();
      roomFormData.append("hotel", hotelId);
      roomFormData.append("category", roomCategoryId);
      roomFormData.append("name", roomName);
      roomFormData.append("description", roomDescription);
      roomFormData.append("price_per_night", pricePerNight);
      roomFormData.append("capacity", capacity);
      roomFormData.append("is_available", isAvailable ? "true" : "false");

      roomAmenitiesSelected.forEach((a) => roomFormData.append("amenities", a));
      if (roomMainImage) roomFormData.append("main_image", roomMainImage);

      const roomCreateRes = await fetch("http://127.0.0.1:8000/api/hotels/rooms/", {
        method: "POST",
        headers: { Authorization: `Token ${userToken}` },
        body: roomFormData,
      });

      if (!roomCreateRes.ok) {
        console.warn("Room creation failed");
      }

      alert("Hotel and room added successfully!");
      onHotelAdded();
    } catch (error) {
      console.error("Submission error:", error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="addHotelTitle">
      <form className="add-hotel-form" onSubmit={handleSubmit} encType="multipart/form-data">
        <fieldset>
          <legend id="addHotelTitle">Hotel Information</legend>

          <label className="labe" htmlFor="hotel-name">
            Hotel Name:
            <input
              id="hotel-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>

          <label className="labe" htmlFor="hotel-description">
            Description:
            <textarea
              id="hotel-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <label className="labe" htmlFor="hotel-state">
            State:
            <select
              id="hotel-state"
              value={stateId}
              onChange={(e) => setStateId(e.target.value)}
              required
            >
              <option value="">Select State</option>
              {states.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </label>

          <label className="labe" htmlFor="hotel-place">
            Place:
            <select id="hotel-place" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
              <option value="">None</option>
              {places.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.name}
                </option>
              ))}
            </select>
          </label>

          <label className="labe" htmlFor="hotel-address">
            Address:
            <input
              id="hotel-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </label>

          <label className="labe" htmlFor="hotel-contact-number">
            Contact Number:
            <input
              id="hotel-contact-number"
              type="tel"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
            />
          </label>

          <label className="labe" htmlFor="hotel-email">
            Email:
            <input
              id="hotel-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="labe" htmlFor="hotel-map-url">
            Map URL:
            <input
              id="hotel-map-url"
              type="url"
              value={mapUrl}
              onChange={(e) => setMapUrl(e.target.value)}
            />
          </label>

          <label className="labe" htmlFor="hotel-thumbnail">
            Thumbnail Image:
            <input
              id="hotel-thumbnail"
              type="file"
              accept="image/*"
              onChange={(e) => setThumbnailFile(e.target.files[0])}
            />
          </label>

          <label className="labe" htmlFor="hotel-amenities">
            Amenities:
            <select
              multiple
              value={amenitiesSelected}
              onChange={(e) => onMultiSelectChange(e, setAmenitiesSelected)}
              size={Math.min(amenitiesOptions.length, 6)}
            >
              {amenitiesOptions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>

          <label className="labe" htmlFor="hotel-facilities">
            Facilities:
            <select
              multiple
              value={facilitiesSelected}
              onChange={(e) => onMultiSelectChange(e, setFacilitiesSelected)}
              size={Math.min(facilitiesOptions.length, 6)}
            >
              {facilitiesOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>Hotel Images</legend>

          <div
            {...getRootProps()}
            style={{
              border: "2px dashed #aaa",
              padding: 20,
              textAlign: "center",
              marginBottom: 10,
              cursor: "pointer",
              borderRadius: 6,
            }}
          >
            <input {...getInputProps()} />
            {isDragActive ? (
              <p>Drop the images here ...</p>
            ) : (
              <p>Drag and drop hotel photos here, or click to select files</p>
            )}
          </div>

          <ul style={{ maxHeight: 150, overflowY: "auto", paddingLeft: "1.5rem" }}>
            {hotelImages.map((file, idx) => (
              <li key={file.name + idx}>{file.name}</li>
            ))}
          </ul>
        </fieldset>

        <fieldset>
          <legend>Room Details</legend>

          <label className="labe" htmlFor="room-category">
            Room Category:
            <select
              id="room-category"
              value={roomCategoryId}
              onChange={(e) => setRoomCategoryId(e.target.value)}
              required
            >
              <option value="">Select Category</option>
              {roomCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="labe" htmlFor="room-name">
            Room Name:
            <input
              id="room-name"
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              required
            />
          </label>

          <label className="labe" htmlFor="room-description">
            Room Description:
            <textarea
              id="room-description"
              value={roomDescription}
              onChange={(e) => setRoomDescription(e.target.value)}
            />
          </label>

          <label className="labe" htmlFor="price-per-night">
            Price per Night:
            <input
              id="price-per-night"
              type="number"
              step="0.01"
              min="0"
              value={pricePerNight}
              onChange={(e) => setPricePerNight(e.target.value)}
              required
            />
          </label>

          <label className="labe" htmlFor="capacity">
            Capacity:
            <input
              id="capacity"
              type="number"
              min="1"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              required
            />
          </label>

          <label className="labe" htmlFor="is-available">
            Is Available:
            <input
              id="is-available"
              type="checkbox"
              checked={isAvailable}
              onChange={() => setIsAvailable((prev) => !prev)}
            />
          </label>

          <label className="labe" htmlFor="room-amenities">
            Room Amenities:
            <select
              multiple
              value={roomAmenitiesSelected}
              onChange={(e) => onMultiSelectChange(e, setRoomAmenitiesSelected)}
              size={Math.min(roomAmenitiesOptions.length, 6)}
            >
              {roomAmenitiesOptions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>

          <label className="labe" htmlFor="room-main-image">
            Room Main Image:
            <input
              id="room-main-image"
              type="file"
              accept="image/*"
              onChange={(e) => setRoomMainImage(e.target.files[0])}
            />
          </label>
        </fieldset>

        <div style={{ marginTop: "1rem" }}>
          <button className="butt" type="submit" disabled={loading}>
            {loading ? "Adding..." : "Add Hotel & Room"}
          </button>
          <button className="butt" type="button" onClick={onCancel} style={{ marginLeft: "1rem" }}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddHotel;
