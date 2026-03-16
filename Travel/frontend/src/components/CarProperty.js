import React, { useEffect, useState } from "react";
import "./AdminUserManagement.css";
import CarForm from "./CarForm";

export default function CarProperty() {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const token = localStorage.getItem("token");
  const headers = { Authorization: `Token ${token}` };

  const fetchCars = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:8000/api/cars/cars/", { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `Error fetching cars: ${res.status}`);
      setCars(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(err.message || "Unknown error fetching cars.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCars();
  }, []);

  const handleCarAdded = (newCar) => {
    setCars((prev) => [newCar, ...prev]);
  };
  const truncateDescription = (desc, wordLimit) => {
    if (!desc) return "No description.";
    const words = desc.split(" ");
    if (words.length <= wordLimit) return desc;
    return words.slice(0, wordLimit).join(" ") + "...";
  };


  return (
    <div className="property-container">
      <h1>Cars</h1>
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
          marginLeft: 1136,
        }}
      >
        {showForm ? "Cancel" : "Add Car"}
      </button>

      {showForm && (
        <div className={`slide-in-form`}>
          <CarForm
            onCarAdded={handleCarAdded}
            onCancel={() => setShowForm(false)}
            token={token}
          />
        </div>
      )}

      {loading ? (
        <p>Loading cars...</p>
      ) : error ? (
        <p style={{ color: "red" }}>Error: {error}</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 20, marginLeft: 20 }}>
          {cars.length > 0 ? (
            cars.map((car) => (
              <div
                key={car.id}
                style={{
                  border: "1px solid #ccc",
                  borderRadius: 12,
                  width: 284,
                  height: 325,
                  background: "white",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {car.thumbnail ? (
                  <img src={car.thumbnail} alt={car.name} style={{ width: "100%", height: 202, objectFit: "cover" }} loading="lazy" />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      minHeight: 203,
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
                  <h3 style={{ margin: "0 0 8px 0" }}>{car.name}</h3>
                  <p style={{ fontSize: 14, color: "#555" }}>
                    {truncateDescription(car.description, 8)}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p>No cars found.</p>
          )}
        </div>
      )}
    </div>
  );
}
