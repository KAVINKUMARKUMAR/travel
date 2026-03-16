import React, { useState, useEffect } from "react";
import "./CarForm.css";

export function DragDropFileInput({ onFilesSelected, multiple = false }) {
  const [isDragOver, setIsDragOver] = useState(false);

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      onFilesSelected(multiple ? Array.from(files) : files[0]);
    }
  };

  const onInputChange = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onFilesSelected(multiple ? Array.from(files) : files[0]);
    }
  };

  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`drag-drop-zone ${isDragOver ? "dragover" : ""}`}
      style={{
        border: "3px dashed #2f58d5",
        borderRadius: "12px",
        padding: "20px",
        textAlign: "center",
        cursor: "pointer",
        backgroundColor: isDragOver ? "#e6f0ff" : "white",
        transition: "background-color 0.3s ease, border-color 0.3s ease",
        position: "relative",
      }}
    >
      <input
        type="file"
        multiple={multiple}
        accept="image/*"
        onChange={onInputChange}
        style={{
          opacity: 0,
          position: "absolute",
          height: "100%",
          width: "100%",
          top: 0,
          left: 0,
          cursor: "pointer",
        }}
      />
      <p style={{ color: "#2f58d5", fontWeight: "bold" }}>
        Drag & drop {multiple ? "images" : "an image"} here, or click to select
      </p>
    </div>
  );
}

export default function CarForm({ onCarAdded, onCancel, token }) {
  const [locations, setLocations] = useState([]);
  const [tripTypes, setTripTypes] = useState([]);
  const [groups, setGroups] = useState([]);
  const [variants, setVariants] = useState([]);
  const [colors, setColors] = useState([]);
  const [transmissions, setTransmissions] = useState([]);
  const [features, setFeatures] = useState([]);

  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [carPhotosPreviews, setCarPhotosPreviews] = useState([]);
  const [error, setError] = useState(null);

  const [newCar, setNewCar] = useState({
    name: "",
    description: "",
    address: "",
    car_type: "",
    trip_types: [],
    model_year: 2025,
    group: "",
    variant: "",
    registration_number: "",
    location: "",
    engine: "",
    mileage: "",
    boot_space: "",
    wheels: "",
    hybrid_tech: "",
    seats: 5,
    color: "",
    transmission: "",
    luggage: 0,
    ac: false,
    is_fulfillment_center: false,
    features: [],
    base_fare: "",
    tax: "",
    unit_fare: "",
    unit_fare_after_km: "",
    price_per_km_extra: "",
    insurance: "",
    status: "Active",
    thumbnail: null,
    carPhotos: [],
  });

  const headers = { Authorization: `Token ${token}` };

  // Fetch dropdown lists
  useEffect(() => {
    async function fetchDropdowns() {
      try {
        const [
          resLocations,
          resTripTypes,
          resGroups,
          resVariants,
          resColors,
          resTransmissions,
          resFeatures
        ] = await Promise.all([
          fetch("http://localhost:8000/api/cars/location/", { headers }),
          fetch("http://localhost:8000/api/cars/triptypes/", { headers }),
          fetch("http://localhost:8000/api/cars/groups/", { headers }),
          fetch("http://localhost:8000/api/cars/variants/", { headers }),
          fetch("http://localhost:8000/api/cars/colors/", { headers }),
          fetch("http://localhost:8000/api/cars/transmissions/", { headers }),
          fetch("http://localhost:8000/api/cars/features/", { headers }),
        ]);

        setLocations(await resLocations.json());
        setTripTypes(await resTripTypes.json());
        setGroups(await resGroups.json());
        setVariants(await resVariants.json());
        setColors(await resColors.json());
        setTransmissions(await resTransmissions.json());
        setFeatures(await resFeatures.json());
      } catch (err) {
        console.error("Error fetching dropdown data:", err);
      }
    }
    fetchDropdowns();
  }, []);

  // Handle normal inputs
  const handleInputChange = (e) => {
    const { name, value, type, checked, multiple, options } = e.target;
    if (multiple) {
      const values = Array.from(options).filter(o => o.selected).map(o => o.value);
      setNewCar((prev) => ({ ...prev, [name]: values }));
    } else {
      setNewCar((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
    }
  };

  // Thumbnail change
  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setNewCar((prev) => ({ ...prev, thumbnail: file }));
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  // Car photos change
  const handleCarPhotosChange = (e) => {
    const files = Array.from(e.target.files);
    setNewCar((prev) => ({ ...prev, carPhotos: files }));
    setCarPhotosPreviews(files.map((file) => URL.createObjectURL(file)));
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!newCar.name.trim()) return setError("Car name is required.");
    if (!newCar.car_type) return setError("Car type is required.");
    if (!newCar.base_fare) return setError("Base fare is required.");
    if (!newCar.location) return setError("Location is required.");

    try {
      const formData = new FormData();
      Object.entries(newCar).forEach(([key, value]) => {
        if (key === "carPhotos") {
          value.forEach((file) => formData.append("images", file));
        } else if (Array.isArray(value)) {
          value.forEach((v) => formData.append(key, v));
        } else if (typeof value === "boolean") {
          formData.append(key, value ? "true" : "false");
        } else {
          formData.append(key, value);
        }
      });

      const res = await fetch("http://localhost:8000/api/cars/cars/", {
        method: "POST",
        headers: { Authorization: `Token ${token}` },
        body: formData,
      });

      const createdCar = await res.json();
      if (!res.ok) throw new Error(createdCar.detail || "Failed to create car.");

      onCarAdded(createdCar);
      onCancel();
    } catch (err) {
      setError(err.message || "Network error.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form-container">
      {error && <p className="error-text">{error}</p>}

      {/* Name & Car type */}
      <div className="form-grid-2">
        <div className="form-group">
          <label>Name</label>
          <input type="text" name="name" value={newCar.name} onChange={handleInputChange} placeholder=" " required />
        </div>
        <div className="form-group">
          <label>Car Type</label>
          <select name="car_type" value={newCar.car_type} onChange={handleInputChange} required>
            <option value="">Select Type</option>
            <option value="Hatchback">Hatchback</option>
            <option value="Sedan">Sedan</option>
            <option value="SUV">SUV</option>
          </select>
        </div>
      </div>

      {/* Address */}
      <div className="form-group">
        <label>Address</label>
        <input type="text" name="address" value={newCar.address} onChange={handleInputChange} placeholder=" " />
      </div>

      {/* Trip Types Multi */}
      <div className="form-group">
        <label>Trip Types</label>
        <select name="trip_types" multiple value={newCar.trip_types} onChange={handleInputChange}>
          {tripTypes.map(tt => (
            <option key={tt.id} value={tt.id}>{tt.name}</option>
          ))}
        </select>
      </div>

      {/* Model Year, Group, Variant */}
      <div className="form-grid-3">
        <div className="form-group">
          <label>Model Year</label>
          <input type="number" name="model_year" value={newCar.model_year} onChange={handleInputChange} />
        </div>
        <div className="form-group">
          <label>Group</label>
          <select name="group" value={newCar.group} onChange={handleInputChange}>
            <option value="">Select Group</option>
            {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Variant</label>
          <select name="variant" value={newCar.variant} onChange={handleInputChange}>
            <option value="">Select Variant</option>
            {variants.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>
      </div>

      {/* Registration Number */}
      <div className="form-group">
        <label>Registration Number</label>
        <input type="text" name="registration_number" value={newCar.registration_number} onChange={handleInputChange} placeholder=" " />
      </div>

      {/* Location */}
      <div className="form-group">
          <label>Location</label>
        <select name="location" value={newCar.location} onChange={handleInputChange} required>
          <option value="">Select Location</option>
          {locations.map(loc => (
            <option key={loc.id} value={loc.id}>{loc.name}</option>
          ))}
        </select>
      </div>

      {/* Engine, Mileage */}
      <div className="form-grid-2">
        <div className="form-group">
          <label>Engine</label>
          <input type="text" name="engine" value={newCar.engine} onChange={handleInputChange} placeholder=" " />
        </div>
        <div className="form-group">
          <label>Mileage</label>
          <input type="text" name="mileage" value={newCar.mileage} onChange={handleInputChange} placeholder=" " />
        </div>
      </div>

      {/* Boot Space, Wheels, Hybrid */}
      <div className="form-grid-3">
        <div className="form-group">
          <label>Boot Space</label>
          <input type="text" name="boot_space" value={newCar.boot_space} onChange={handleInputChange} placeholder=" " />
        </div>
        <div className="form-group">
          <label>Wheels</label>
          <input type="text" name="wheels" value={newCar.wheels} onChange={handleInputChange} placeholder=" " />
        </div>
        <div className="form-group">
          <label>Hybrid Tech</label>
          <input type="text" name="hybrid_tech" value={newCar.hybrid_tech} onChange={handleInputChange} placeholder=" " />
        </div>
      </div>

      {/* Seats, Color, Transmission */}
      <div className="form-grid-3">
        <div className="form-group">
          <label>Seats</label>
          <input type="number" name="seats" value={newCar.seats} onChange={handleInputChange} />
        </div>
        <div className="form-group">
          <label>Color</label>
          <select name="color" value={newCar.color} onChange={handleInputChange}>
            <option value="">Select Color</option>
            {colors.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Transmission</label>
          <select name="transmission" value={newCar.transmission} onChange={handleInputChange}>
            <option value="">Select Transmission</option>
            {transmissions.map(t => <option key={t.id} value={t.id}>{t.type}</option>)}
          </select>
        </div>
      </div>

      {/* Luggage, AC, Fulfillment */}
      <div className="form-grid-3">
        <div className="form-group">
          <label>Luggage</label>
          <input type="number" name="luggage" value={newCar.luggage} onChange={handleInputChange} />
        </div>
        <div className="form-checkbox">
          <input type="checkbox" name="ac" checked={newCar.ac} onChange={handleInputChange} />
          <label>AC</label>
        </div>
        <div className="form-checkbox">
          <input type="checkbox" name="is_fulfillment_center" checked={newCar.is_fulfillment_center} onChange={handleInputChange} />
          <label>Is Fulfillment Center</label>
        </div>
      </div>

      {/* Features Multi */}
      <div className="form-group">
        <label>Features</label>
        <select name="features" multiple value={newCar.features} onChange={handleInputChange}>
          {features.map(f => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      </div>

      {/* Pricing */}
      <div className="form-grid-3">
        <div className="form-group">
          <label>Base Fare</label>
          <input type="number" name="base_fare" value={newCar.base_fare} onChange={handleInputChange} />
        </div>
        <div className="form-group">
          <label>Tax</label>
          <input type="number" name="tax" value={newCar.tax} onChange={handleInputChange} />
        </div>
        <div className="form-group">
          <label>Unit Fare</label>
          <input type="number" name="unit_fare" value={newCar.unit_fare} onChange={handleInputChange} />
        </div>
      </div>

      <div className="form-grid-3">
        <div className="form-group">
          <label>Unit Fare After Km</label>
          <input type="number" name="unit_fare_after_km" value={newCar.unit_fare_after_km} onChange={handleInputChange} />
        </div>
        <div className="form-group">
          <label>Price Per Km Extra</label>
          <input type="number" name="price_per_km_extra" value={newCar.price_per_km_extra} onChange={handleInputChange} />
        </div>
        <div className="form-group">
          <label>Insurance</label>
          <input type="number" name="insurance" value={newCar.insurance} onChange={handleInputChange} />
        </div>
      </div>

      {/* Thumbnail */}
      <DragDropFileInput
        multiple={true}
        onFilesSelected={(files) => {
          setNewCar(prev => ({ ...prev, carPhotos: files }));
          setCarPhotosPreviews(files.map(file => URL.createObjectURL(file)));
        }}
      />
      <div className="img-preview-list">
        {carPhotosPreviews.map((src, idx) => (
          <img key={idx} src={src} alt={`Car Photo ${idx + 1}`} className="img-preview" />
        ))}
      </div>

      <button type="submit" className="btn-primary">Save Car</button>
      <button type="button" onClick={onCancel} style={{ marginLeft: 10 }}>Cancel</button>
    </form>
  );
}
