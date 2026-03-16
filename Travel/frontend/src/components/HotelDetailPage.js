import React, { useState, useEffect } from 'react';
import './HotelDetailPage.css';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

export function StarRating({ rating, onChange }) {
  const [username] = useState(''); // username not used here functionally, show 'Anonymous'
  return (
    <div className="star-rating" role="radiogroup" aria-label="Select rating">
      {[5, 4, 3, 2, 1].map((value) => (
        <React.Fragment key={value}>
          <input
            type="radio"
            id={`star${value}`}
            name="rating"
            value={value}
            checked={rating === value}
            onChange={() => onChange(value)}
          />
          <label htmlFor={`star${value}`} title={`${value} star${value > 1 ? 's' : ''}`}>
            ★
          </label>
        </React.Fragment>
      ))}
    </div>
  );
}

function ReviewForm({ hotelId, onReviewSubmitted }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');

      if (!token) {
        setError('You must be logged in to submit a review.');
        setSubmitting(false);
        return;
      }

      const response = await fetch(`http://localhost:8000/api/hotels/${hotelId}/reviews/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({ rating, comment }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || body.error || 'Failed to submit review');
      }

      const newReview = await response.json();
      onReviewSubmitted(newReview);
      setRating(5);
      setComment('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="review-form">
      <h3>Leave a Review</h3>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <label>
        Rating:
        <StarRating rating={rating} onChange={setRating} />
      </label>

      <label>
        Comment:
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} required />
      </label>

      <button type="submit" disabled={submitting}>
        {submitting ? 'Submitting...' : 'Submit Review'}
      </button>
    </form>
  );
}

export default function HotelPage() {
  const { hotelId } = useParams();
  const [hotel, setHotel] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [mainImageIndex, setMainImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Booking form state
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const fromDate = searchParams.get('from_date');
  const toDate = searchParams.get('to_date');
  useEffect(() => {
    const url = `http://localhost:8000/api/hotels/${hotelId}/photos/`; // ✅ corrected URL

    fetch(url, {
      headers: {
        Authorization: `Token ${localStorage.getItem('token')}`,
      },
    })
      .then(res => {
        if (!res.ok) throw new Error(`Failed to fetch photos: ${res.status}`);
        return res.json();
      })
      .then(data => setPhotos(data))
      .catch(err => setError(err.message));
  }, [hotelId]);
  // Calculate number of nights between check-in and check-out
  function calculateNights(start, end) {
    if (!start || !end) return 0;
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = endDate - startDate;
    const diffDays = Math.max(Math.ceil(diffTime / (1000 * 60 * 60 * 24)), 0);
    return diffDays;
  }

  const nightsCount = calculateNights(checkIn, checkOut);

  // Get min price per night among available rooms, or 0 fallback
  const minPricePerNight = hotel?.rooms?.length
    ? Math.min(...hotel.rooms.map((room) => room.price_per_night || 0))
    : 0;

  const totalPrice = nightsCount * minPricePerNight;

  // Booking handler
  const handleBookNow = (roomId) => {
    if (!checkIn || !checkOut) {
      alert('Please select check-in and check-out dates.');
      return;
    }
    const params = new URLSearchParams({
      hotelId,
      roomId,
      checkIn,
      checkOut,
      adults: adults.toString(),
      children: children.toString(),
    });
    navigate(`/booking?${params.toString()}`);
  };

  // Add a new review to hotel reviews state
  const addNewReview = (newReview) => {
    setHotel((prevHotel) => ({
      ...prevHotel,
      reviews: [newReview, ...(prevHotel.reviews || [])],
    }));
  };

  // Set initial checkIn and checkOut from query params on mount
  useEffect(() => {
    if (fromDate) setCheckIn(fromDate);
    if (toDate) setCheckOut(toDate);
  }, [fromDate, toDate]);

  // Fetch hotel details and photos
  useEffect(() => {
    if (!hotelId) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setError('You must be logged in to view hotel details.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    fetch(`http://localhost:8000/api/hotels/hotels/${hotelId}/`, {
      headers: {
        Authorization: `Token ${token}`,
        'Content-Type': 'application/json',
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch hotel details');
        return res.json();
      })
      .then((data) => {
        setHotel(data);

        if (data.hotelphotos && data.hotelphotos.length > 0) {
          setPhotos(
            data.hotelphotos.map((p) => ({
              url: p.image,
              alt: p.alt_text || 'Hotel photo',
            }))
          );
        } else {
          // Fetch photos separately if not embedded in hotel data
          return fetch(`http://localhost:8000/api/hotels/${hotelId}/photos/`, {
            headers: {
              Authorization: `Token ${token}`,
              'Content-Type': 'application/json',
            },
          })
            .then((res) => {
              if (!res.ok) throw new Error('Failed to fetch hotel photos');
              return res.json();
            })
            .then((photoData) => {
              setPhotos(
                photoData.length > 0
                  ? photoData.map((p) => ({
                      url: p.image,
                      alt: p.alt_text || 'Hotel photo',
                    }))
                  : [
                      {
                        url: 'https://via.placeholder.com/1280x900?text=No+Image',
                        alt: 'No photos available',
                      },
                    ]
              );
            });
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [hotelId]);

  if (loading) return <div>Loading hotel details...</div>;
  if (error) return <div style={{ color: 'red' }}>Error: {error}</div>;
  if (!hotel) return <div>Hotel not found.</div>;

  const galleryPhotos =
    photos.length > 0
      ? photos
      : [
          {
            url: 'https://via.placeholder.com/1280x900?text=No+Image',
            alt: 'No photos available',
          },
        ];

  return (
    <>
      <Navbar />
      <div style={{
        backgroundColor: "#ffffff",
        fontFamily: "'Poppins', sans-serif",
        color: "#333",
        maxWidth: "1562px",
        margin: "0 auto",
        padding: "59px 40px"
      }} className="hotel-container">
        {/* Image Gallery */}
        <section className="hotel-gallery" aria-label="Hotel image gallery">
          <div className="main-image-wrap">
            <button
              className="nav-arrow left-arrow"
              aria-label="Previous Image"
              onClick={() =>
                setMainImageIndex((prev) =>
                  prev === 0 ? galleryPhotos.length - 1 : prev - 1
                )
              }
              type="button"
            >
              ‹
            </button>

            <img
              key={galleryPhotos[mainImageIndex].url}
              src={galleryPhotos[mainImageIndex].url}
              alt={galleryPhotos[mainImageIndex].alt}
              className="main-image"
            />

            <button
              className="nav-arrow right-arrow"
              aria-label="Next Image"
              onClick={() =>
                setMainImageIndex((prev) =>
                  prev === galleryPhotos.length - 1 ? 0 : prev + 1
                )
              }
              type="button"
            >
              ›
            </button>
          </div>

          <div className="thumbnail-row" role="list">
            {galleryPhotos.map((img, idx) => (
              <button
                key={img.url}
                className={`thumbnail-button ${idx === mainImageIndex ? 'active' : ''}`}
                onClick={() => setMainImageIndex(idx)}
                type="button"
                aria-label={`View image ${idx + 1}`}
                role="listitem"
              >
                <img src={img.url} alt={img.alt} className="thumbnail-image" />
              </button>
            ))}
          </div>
        </section>

        <div className="hotel-content-wrapper">
          <main className="hotel-main-content">
            {/* Hotel Overview */}
            <section className="hotel-overview">
              <h1 className="hotel-titles">{hotel.name}</h1>
              <div className="hotel-stars" aria-label="Hotel star rating">
                {[...Array(hotel.star_rating || 0)].map((_, i) => (
                  <i key={i} className="star-icon" aria-hidden="true">
                    ★
                  </i>
                ))}
              </div>
              <address className="hotel-location">
                <svg
                  className="location-icon"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="#FDD835"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zM7 9a5 5 0 1 1 10 0c0 2.78-2.5 6.85-5 9.88C9.5 15.85 7 11.78 7 9z" />
                  <circle cx="12" cy="9" r="2.5" />
                </svg>
                {hotel.address}
              </address>
              <p className="hotel-description">{hotel.description}</p>
            </section>

            {/* Amenities */}
            <section className="hotel-amenities">
              <h2 className="section-title" style={{
                fontSize: '1.5rem',
                fontWeight: 600,
                marginBottom: '14px',
                color: '#111',
                textAlign: 'start',
              }}>Amenities</h2>
              <ul className="amenities-list">
                {(hotel.amenities_detail || []).map(({ id, name, icon }) => (
                  <li key={id} className="amenity-item" title={name} aria-label={name}>
                    <span className="amenity-icon" aria-hidden="true">
                      {icon ? (
                        <img
                          src={icon}
                          alt={`${name} icon`}
                          style={{ width: '20px', height: '20px' }}
                        />
                      ) : (
                        <span style={{
                          display: 'inline-block',
                          color: '#fdd835',
                          fontSize: '16px',
                          lineHeight: '1',
                        }}>
                          ✔
                        </span>
                      )}
                    </span>
                    <span className="amenity-name">{name}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Room Types */}
            <section className="hotel-rooms">
              <h2 className="section-title" style={{
                fontSize: '1.5rem',
                fontWeight: 600,
                marginBottom: '14px',
                color: '#111',
                textAlign: 'start',
              }}>Room Types</h2>
              <div className="room-cards">
                {(hotel.rooms || []).map(({ id, main_image, name, capacity, price_per_night }) => {
                  const totalPrice = price_per_night * nightsCount;

                  return (
                    <article key={id} className="room-card" tabIndex="0" aria-label={`${name} for ${capacity}`}>
                      <img
                        className="room-image"
                        src={main_image || 'https://via.placeholder.com/300x200'}
                        alt={name}
                      />
                      <div className="room-details">
                        <h3 className="room-name">{name}</h3>
                        <p className="room-capacity">{capacity} Guests</p>
                        <p className="room-price">
                          ₹{totalPrice} {nightsCount > 0 && <>per night</>}
                        </p>
                        <button type="button" className="book-button" onClick={() => handleBookNow(id)}>
                          Book Now
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Map & Address */}
            <section className="hotel-map-address">
              <h2 className="section-title" style={{
                 fontSize: '1.5rem',
                 fontWeight: 600,
                 marginBottom: '14px',
                 color: '#111',
                 textAlign: 'start',
               }}>Location & Map</h2>
              <div className="map-container" aria-label="Hotel location on map">
                <iframe
                  title="Hotel Location Map"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3890.083542316538!2d80.25685381509586!3d12.91734079106439!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a525daeafec3485%3A0x47941c071622b89f!2sCoastal%20Grand%20OMR!5e0!3m2!1sen!2sin!4v1690442520000!5m2!1sen!2sin"
                  width="100%"
                  height="280"
                  style={{ border: 0, borderRadius: '8px' }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                ></iframe>
              </div>
              <address className="address-text">
                Coastal Grand OMR, Rajiv Gandhi IT Expressway, Sholinganallur,
                Chennai - 600119, Tamil Nadu, India.
                <br />
                Near Major IT Parks, 7 Min from ECR Beaches.
              </address>
            </section>

            {/* Reviews Summary */}
            <section className="hotel-reviews">
              <h2>Guest Reviews</h2>
              <ul className="reviews-list">
                {(hotel.reviews || []).length === 0 && <li>No reviews yet.</li>}
                {(hotel.reviews || []).map(({ id, user, rating, comment }) => (
                  <li key={id}>
                    <strong>{user?.username || user || 'Anonymous'}</strong>
                    <p>{comment}</p>
                  </li>
                ))}
              </ul>
              <ReviewForm hotelId={hotelId} onReviewSubmitted={addNewReview} />
            </section>
          </main>

          {/* Booking Widget */}
          <aside className="booking-widget" aria-label="Booking form">
            <form onSubmit={(e) => e.preventDefault()} className="booking-form">
              <h2 className="booking-title">Check Availability</h2>

              {/* Check-in input */}
              <label htmlFor="check-in" className="booking-label">
                Check-in
              </label>
              <input
                id="check-in"
                name="check-in"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="booking-input"
                required
              />

              {/* Check-out input */}
              <label htmlFor="check-out" className="booking-label">
                Check-out
              </label>
              <input
                id="check-out"
                name="check-out"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="booking-input"
                required
              />

              {/* Adults */}
              <label htmlFor="adults" className="booking-label">
                Adults
              </label>
              <select
                id="adults"
                name="adults"
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                className="booking-select"
              >
                {[...Array(5)].map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>

              {/* Children */}
              <label htmlFor="children" className="booking-label">
                Children
              </label>
              <select
                id="children"
                name="children"
                value={children}
                onChange={(e) => setChildren(Number(e.target.value))}
                className="booking-select"
              >
                {[...Array(4)].map((_, i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>

              {/* Total price display */}
              {nightsCount > 0 && (
                <p>
                  Total Price for {nightsCount} night{nightsCount > 1 ? 's' : ''}: ₹{totalPrice}
                </p>
              )}

              <button type="submit" className="availability-button" disabled={nightsCount === 0}>
                Check Availability
              </button>
            </form>
          </aside>
        </div>
      </div>
      <Footer />
    </>
  );
}
