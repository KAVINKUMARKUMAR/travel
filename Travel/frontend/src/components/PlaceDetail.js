import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom"; // Import Link here
import { FaHotel, FaCarSide, FaPlane, FaTaxi } from "react-icons/fa";
import StateCard from './StateCard';
import "./PlaceDetail.css";

export default function PlaceDetail() {
  const { id } = useParams();
  const [relatedPlaces, setRelatedPlaces] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stateName, setStateName] = useState("");

  // Unified options array with paths
  const options = [
    { id: 1, title: "Hotels", icon: <FaHotel />, path: "/hotels" },
    { id: 2, title: "Car Rental", icon: <FaCarSide />, path: "/car-rental" },
    { id: 3, title: "Flight", icon: <FaPlane />, path: "/flights" },
    { id: 4, title: "Airport Taxi", icon: <FaTaxi />, path: "/airport-taxi" },
  ];

  useEffect(() => {
    fetch(`http://localhost:8000/api/places/${id}/`)
      .then((res) => {
        if (!res.ok) throw new Error("Place not found");
        return res.json();
      })
      .then((data) => {
        if (data.state?.name) {
          setStateName(data.state.name);
          return fetch(
            `http://localhost:8000/api/places/?state=${encodeURIComponent(
              data.state.name
            )}`
          );
        } else {
          setLoading(false);
          return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
        }
      })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("Failed to fetch related places");
      })
      .then((data) => {
        setRelatedPlaces(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (relatedPlaces.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % relatedPlaces.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [relatedPlaces]);

  if (loading) return <p>Loading banner...</p>;
  if (error) return <p className="error-text">{error}</p>;
  if (!relatedPlaces.length) return <p>No banner places found.</p>;

  const buildImageUrl = (img) => {
    if (!img) return "";
    return img.startsWith("http") ? img : `http://localhost:8000${img}`;
  };

  return (
    <div className="place-detail-page">
      {/* Sliding Banner */}
      <div className="navbar-slider-wrapper" style={{ height: "60vh" }}>
        <div
          className="navbar-slider-track"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {relatedPlaces.map((place) => {
            const bg = buildImageUrl(place.image);
            return (
              <div
                key={place.id}
                className="navbar-slider-slide"
                style={{ backgroundImage: `url('${bg}')` }}
              >
                <div className="navbar-slide-content">
                  <h2 className="navbar-slide-name">{place.name}</h2>
                  <p className="navbar-slide-desc">{place.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Existing Tourist Places Container */}
      <section className="tourist-places-container">
        <h2 className="container-title">Tourist places in {stateName}</h2>
        <div className="places-cards-row">
          {relatedPlaces.map((place) => (
            <div className="place-card" key={place.id}>
              <div
                className="place-image"
                style={{ backgroundImage: `url('${buildImageUrl(place.image)}')` }}
              ></div>
              <div className="overlay">
                <h3 className="place-name">{place.name}</h3>
                <p className="place-description">{place.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Stylish Options Container with Links */}
      <section className="services-options-container">
        <h2 className="container-title">Plan Your Travel</h2>
        <div className="options-row">
          {options.map(({ id, title, icon, path }) => (
            <Link key={id} to={path} className="service-option-card" tabIndex={0} aria-label={title}>
              <div className="service-icon">{icon}</div>
              <h3 className="service-title">{title}</h3>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
