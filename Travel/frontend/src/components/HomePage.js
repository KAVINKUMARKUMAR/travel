import React, { useState, useEffect, useRef } from "react";
import SearchBar from './SearchBar';
import "./HomePage.css";
import Navbar from './Navbar';
import { useNavigate, useSearchParams } from "react-router-dom";
import Footer from './Footer.js';
import AOS from 'aos';
import 'aos/dist/aos.css';

function HotelCard({ hotel }) {
  const navigate = useNavigate();
  const thumbnailUrl =
    hotel.thumbnail_url ||
    (hotel.thumbnail
      ? `http://localhost:8000/media/${hotel.thumbnail}`
      : "https://via.placeholder.com/300x200?text=No+Image");
  const starCount = Math.round(hotel.average_rating ?? 0);
  const stars = Array(5).fill().map((_, i) => (
    <span key={i} style={{ color: i < starCount ? "#FFD700" : "#ccc" }}>★</span>
  ));
  const [searchParams] = useSearchParams();
  const todayStr = new Date().toISOString().slice(0, 10);
  const fromDate = searchParams.get("from_date") || todayStr;
  const toDate = searchParams.get("to_date") || todayStr;

  const handleShowDetails = () =>
    navigate(`/hotels/${hotel.id}?from_date=${fromDate || ""}&to_date=${toDate || ""}`);

  return (
    <div className="state-card" onClick={handleShowDetails} data-aos="fade-up" data-aos-delay="100">
      <img src={thumbnailUrl} alt={hotel.name} className="state-card-image" />
      <div className="state-card-overlay">
        <h2 className="state-card-name">{hotel.name}</h2>
        <p className="state-card-banner-line">{hotel.place_detail.name}, {hotel.state_detail.name}</p>
        <div className="stars">{stars} ({hotel.review_count || 0})</div>
        <div className="hotel-price">₹{
          hotel.rooms && hotel.rooms.length > 0
            ? Math.min(...hotel.rooms.map(r => r.price_per_night ?? Infinity))
            : "N/A"
        } / night</div>
      </div>
    </div>
  );
}

export default function HomePage() {
  // --- State declarations ---
  const [slides, setSlides] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const [states, setStates] = useState([]);
  const [loadingStates, setLoadingStates] = useState(true);
  const [statesError, setStatesError] = useState(null);

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoriesError, setCategoriesError] = useState(null);
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');

  const [pageLoaded, setPageLoaded] = useState(false);

  const token = localStorage.getItem('token');
  const navigate = useNavigate();
  const handleStateClick = (stateId) => {
    navigate(`/states/${stateId}/places`);
  };
  const [hotels, setHotels] = useState([]);
  const horizontalScrollRef = useRef(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollStart = useRef(0);

  const stateCardsRefs = useRef(new Map());
  const [visibleStates, setVisibleStates] = useState(new Set());

  const toggleMenu = () => {
    setMenuOpen(prev => {
      const isOpening = !prev;
      document.body.style.overflow = isOpening ? 'hidden' : 'auto';
      return isOpening;
    });
  };

  // --- Horizontal scroll handlers unchanged ---
  const onMouseDown = (e) => {
    isDragging.current = true;
    if (horizontalScrollRef.current) {
      horizontalScrollRef.current.style.cursor = 'grabbing';
      startX.current = e.pageX - horizontalScrollRef.current.offsetLeft;
      scrollStart.current = horizontalScrollRef.current.scrollLeft;
    }
  };
  const onMouseLeave = () => { isDragging.current = false; if (horizontalScrollRef.current) horizontalScrollRef.current.style.cursor = 'grab'; };
  const onMouseUp = () => { isDragging.current = false; if (horizontalScrollRef.current) horizontalScrollRef.current.style.cursor = 'grab'; };
  const onMouseMove = (e) => {
    if (!isDragging.current || !horizontalScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - horizontalScrollRef.current.offsetLeft;
    const walk = (x - startX.current);
    horizontalScrollRef.current.scrollLeft = scrollStart.current - walk;
  };
  const onTouchStart = (e) => {
    isDragging.current = true;
    if (horizontalScrollRef.current) {
      startX.current = e.touches[0].pageX - horizontalScrollRef.current.offsetLeft;
      scrollStart.current = horizontalScrollRef.current.scrollLeft;
    }
  };
  const onTouchEnd = () => { isDragging.current = false; };
  const onTouchMove = (e) => {
    if (!isDragging.current || !horizontalScrollRef.current) return;
    const x = e.touches.pageX - horizontalScrollRef.current.offsetLeft;
    const walk = (x - startX.current);
    horizontalScrollRef.current.scrollLeft = scrollStart.current - walk;
  };

  const scrollLeft = () => { if (horizontalScrollRef.current) horizontalScrollRef.current.scrollBy({ left: -300, behavior: "smooth" }); };
  const scrollRight = () => { if (horizontalScrollRef.current) horizontalScrollRef.current.scrollBy({ left: 300, behavior: "smooth" }); };

  const buildHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Token ${token}`;
    return headers;
  };

  const handleLogout = () => { localStorage.removeItem("token"); window.location.href = "/login"; };

  const handleSearchSubmit = ({ state, fromDate, toDate }) => {
    const params = new URLSearchParams();
    if (state) params.append("state", state);
    if (fromDate) params.append("from_date", fromDate);
    if (toDate) params.append("to_date", toDate);
    navigate(`/hotels?${params.toString()}`);
  };

  const handle401 = (res, setError) => {
    if (res.status === 401) { setError('You are not authorized to access this resource.'); return true; }
    return false;
  };

  const [featuredHotels, setFeaturedHotels] = useState([]);
  const [loadingHotels, setLoadingHotels] = useState(true);
  const [hotelsError, setHotelsError] = useState(null);

  // --- Init AOS on mount ---
  useEffect(() => {
    AOS.init({ duration: 800, once: true, easing: 'ease-out-cubic' });
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { setLoadingHotels(false); return; }

    fetch("http://localhost:8000/api/hotels/hotels/?limit=6", {
      headers: {
        Authorization: `Token ${token}`,
        "Content-Type": "application/json",
      },
    })
      .then(res => { if (!res.ok) throw new Error(`Failed to fetch hotels: ${res.status}`); return res.json(); })
      .then(data => {
        if (Array.isArray(data)) setFeaturedHotels(data);
        else if (Array.isArray(data.results)) setFeaturedHotels(data.results);
        setHotelsError(null);
      })
      .catch(err => setHotelsError(err.message || "Error loading hotels"))
      .finally(() => setLoadingHotels(false));
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch("http://localhost:8000/api/slides/", { headers: buildHeaders() })
      .then(res => { if (handle401(res, setErrorMsg)) return null; if (!res.ok) throw new Error(`Server error: ${res.status}`); return res.json(); })
      .then(json => { if (!json) return; if (Array.isArray(json) && json.length > 0) { setSlides(json); setErrorMsg(null); } else { setErrorMsg("No slide data available"); } })
      .catch(error => setErrorMsg(error.message || "Failed to fetch slides"))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (slides.length === 0) return;
    const interval = setInterval(() => { setCurrentIndex(prevIndex => (prevIndex + 1) % slides.length); }, 3000);
    return () => clearInterval(interval);
  }, [slides]);

  useEffect(() => {
    setLoadingStates(true);
    const url = searchTerm.trim()
      ? `http://localhost:8000/api/states/?search=${encodeURIComponent(searchTerm.trim())}`
      : "http://localhost:8000/api/states/";
    fetch(url, { headers: buildHeaders() })
      .then(res => { if (handle401(res, setStatesError)) return null; if (!res.ok) throw new Error(`States fetch error: ${res.status}`); return res.json(); })
      .then(data => { if (!data) return; setStates(data); setStatesError(null); })
      .catch(error => { setStatesError(error.message || 'States fetch failed'); setStates([]); })
      .finally(() => setLoadingStates(false));
  }, [token, searchTerm]);

  useEffect(() => {
    fetch("http://localhost:8000/api/categories/", { headers: buildHeaders() })
      .then(res => { if (handle401(res, setCategoriesError)) return null; if (!res.ok) throw new Error(`Categories fetch error: ${res.status}`); return res.json(); })
      .then(data => { if (!data) return; setCategories(data); setCategoriesError(null); })
      .catch(err => setCategoriesError(err.message || "Categories fetch failed"));
  }, [token]);

  // --- FIX: Proper filtering logic for states ---
  const filteredStates = selectedCategory
    ? states.filter(state =>
        Array.isArray(state.categories) &&
        state.categories.some(cat => cat.id === selectedCategory)
      )
    : states;

  useEffect(() => { setPageLoaded(true); }, []);

  useEffect(() => {
    if (filteredStates.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const newVisible = new Set(visibleStates);
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const stateId = entry.target.getAttribute('data-stateid');
            if (stateId) newVisible.add(stateId);
          }
        });
        if (newVisible.size !== visibleStates.size) { setVisibleStates(newVisible); }
      },
      { root: horizontalScrollRef.current, threshold: 0.3 }
    );
    stateCardsRefs.current.forEach((element) => { if (element) observer.observe(element); });
    return () => { if (stateCardsRefs.current) { stateCardsRefs.current.forEach((element) => { if (element) observer.unobserve(element); }); } };
  }, [filteredStates, visibleStates]);

  if (loading) return <div className="loading-text">Loading...</div>;
  if (errorMsg) return <div className="error-text">Error: {errorMsg}</div>;
  if (categoriesError) return <div className="error-text">Error: {categoriesError}</div>;
  if (slides.length === 0) return <div className="loading-text">No slide data found</div>;

  return (
    <>
      <Navbar />

      <main style={{ backgroundColor: "#fffde7" }} className={`homepage-content ${pageLoaded ? "page-loaded" : ""}`}>
        <div className="slider-wrapper" role="region" aria-label="Promotional Slides" data-aos="fade-in">
          <div
            className="slider-track"
            style={{
              width: `${slides.length * 100}%`,
              display: "flex",
              transition: "transform 0.7s ease-in-out",
              transform: `translateX(-${currentIndex * (100 / slides.length)}%)`
            }}
          >
            {slides.map((slide, index) => {
              const bg = slide.image?.startsWith("http")
                ? slide.image
                : `http://localhost:8000${slide.image}`;
              return (
                <div
                  key={slide.id || index}
                  className="slide"
                  style={{
                    flex: `0 0 ${100 / slides.length}%`,
                    backgroundImage: `url('${bg}')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                  aria-hidden={index !== currentIndex}
                  role="group"
                >
                  <div className="home_about" data-aos="fade-up">
                    <h1>{slide.title || "No Title"}</h1>
                    <p>{slide.description || "No Description"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div data-aos="fade-up">
          <SearchBar onSearch={handleSearchSubmit} />
        </div>

        <div className="homepage-heading-container" data-aos="fade-up">
          <h1 className="section-title">Discover the Heart of India</h1>
          <p className="main-tagline" style={{ maxWidth: '1064px', margin: '1.5rem auto 1rem', fontSize: '1.15rem', lineHeight: '1.6', color: '#2c3e50' }}>
            India is a land of contrasts and harmony, where ancient traditions coexist with modern vibrance. From snow-capped mountains and lush green forests to sun-kissed beaches and iconic monuments, every corner offers a unique story. Immerse yourself in diverse cultures, savor timeless cuisines, explore majestic heritage sites, and experience the warmth of its people. Let your journey unfold in the world's most captivating destinations.
          </p>
          <p className="small-tagline" style={{ fontSize: '1rem', color: '#556677', fontWeight: '600', marginBottom: '0' }}>
            Start your unforgettable adventure today.
          </p>
        </div>

        <div className="category-tags left-aligned" data-aos="fade-right">
          <button className={`category-tag ${selectedCategory === null ? "active" : ""}`} onClick={() => setSelectedCategory(null)}>All</button>
          {categories.map(category => (
            <button key={category.id} className={`category-tag ${selectedCategory === category.id ? "active" : ""}`} onClick={() => setSelectedCategory(category.id)}>
              {category.name}
            </button>
          ))}
        </div>

        {/* FIXED: Use filteredStates below */}
        <div className="places-container-wrapper" data-aos="fade-left">
          <div
            className="states-horizontal-scroll"
            ref={horizontalScrollRef}
            onMouseDown={onMouseDown}
            onMouseLeave={onMouseLeave}
            onMouseUp={onMouseUp}
            onMouseMove={onMouseMove}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            onTouchMove={onTouchMove}
            style={{ cursor: isDragging.current ? 'grabbing' : 'grab' }}
            tabIndex={0}
            role="list"
          >
            {loadingStates && <p>Loading states...</p>}
            {statesError && <p className="error-text">{statesError}</p>}
            {!loadingStates && !statesError && filteredStates.length === 0 && (
              <p>No states found{selectedCategory ? " for this category." : "."}</p>
            )}
            {filteredStates.map(state => (
              <div
                key={state.id}
                className={`state-card ${visibleStates.has(String(state.id)) ? "state-visible" : "state-hidden"}`}
                data-stateid={String(state.id)}
                tabIndex={0}
                role="listitem"
                onClick={() => handleStateClick(state.id)}
                aria-label={state.name}
                style={{ cursor: "pointer" }}
                // ...
              >
                {state.image && (
                  <img
                    src={state.image.startsWith("http") ? state.image : `http://localhost:8000${state.image}`}
                    alt={state.name}
                    className="state-card-image"
                  />
                )}
                <div className="state-card-overlay">
                  <h2 className="state-card-name">{state.name}</h2>
                  <p className="state-card-banner-line">{state.banner_line}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="homepage-heading-container" data-aos="fade-up">
          <h1 className="section-title">Find Your Perfect Stay in India</h1>
          <p className="main-tagline" style={{ maxWidth: '1064px', margin: '1.5rem auto 1rem', fontSize: '1.15rem', lineHeight: '1.6', color: '#2c3e50' }}>
            Discover a wide range of hotels across India, from luxury resorts to cozy boutique stays. Whether you seek tranquil retreats nestled in nature or vibrant city hotels close to the action, we help you find accommodations tailored to your preferences and budget. Enjoy seamless booking, trusted reviews, and exclusive deals as you plan your ideal trip.
          </p>
          <p className="small-tagline" style={{ fontSize: '1rem', color: '#556677', fontWeight: '600', marginBottom: '0' }}>
            Book your stay today and make every journey memorable.
          </p>
        </div>

        <div className="homepage-heading-containers" data-aos="fade-right">
          <h2 className="section-titlees">Top Hotel in India</h2>
        </div>

        <div className="places-container-wrapper" data-aos="fade-up">
          {loadingHotels && <p>Loading featured hotels...</p>}
          {hotelsError && <p className="error-text">{hotelsError}</p>}
          {!loadingHotels && !hotelsError && (
            <div className="states-horizontal-scroll">
              {featuredHotels.map((hotel) => (
                <HotelCard key={hotel.id} hotel={hotel} />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
