import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import AOS from "aos";
import "aos/dist/aos.css";

export default function PlacesPage() {
  const { stateId } = useParams();
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    AOS.init({ duration: 800, easing: "ease-in-out", once: true });
  }, []);

  useEffect(() => {
    fetch(`http://localhost:8000/api/places?state=${stateId}`)
      .then((res) => res.json())
      .then((data) => {
        setPlaces(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load places");
        setLoading(false);
      });
  }, [stateId]);

  if (loading) return <p style={{ padding: "2rem" }}>Loading places...</p>;
  if (error) return <p style={{ padding: "2rem", color: "red" }}>{error}</p>;
  if (places.length === 0)
    return <p style={{ padding: "2rem" }}>No places found for this state.</p>;

  return (
    <div
      style={{
        width: "100vw",
        minHeight: "100vh",
        backgroundColor: "#fefefe",
        fontFamily: "'Poppins', sans-serif",
        overflowX: "hidden",
        padding: 0,
        margin: 0,
      }}
    >
      {places.slice(0, 8).map((place, index) => (
        <div
          key={place.id}
          data-aos={index % 2 === 0 ? "fade-right" : "fade-left"}
          style={{
            position: "relative",
            width: "100vw",
            height: "50vh",
            overflow: "hidden",
          }}
        >
          <img
            src={
              place.pictures
                ? place.pictures.startsWith("http")
                  ? place.pictures
                  : `http://localhost:8000${place.pictures}`
                : "https://via.placeholder.com/1920x1080?text=No+Image"
            }
            alt={place.name}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "brightness(0.6)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              color: "white",
              textAlign: "center",
              padding: "0 1rem",
              textShadow: "0 4px 15px rgba(0, 0, 0, 0.8)",
              maxWidth: "90vw",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: "3rem",
                fontWeight: 800,
                lineHeight: 1.1,
              }}
            >
              {place.name}
            </h2>
            <p
              style={{
                marginTop: "0.5rem",
                fontSize: "1.25rem",
                fontWeight: 400,
                lineHeight: 1.4,
              }}
            >
              {place.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
