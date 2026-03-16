import React, { useEffect, useState } from "react";
import SearchBar from './SearchBar';
import "./HomePage.css";
import "./StateCard.css"

export default function HomePage() {
  // State declarations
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

  // Toggle menu (for example usage)
  const toggleMenu = () => {
    setMenuOpen(prev => {
      const isOpening = !prev;
      document.body.style.overflow = isOpening ? 'hidden' : 'auto';
      return isOpening;
    });
  };

  // Logout example
  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  // Handle Search form submit placeholder
  const handleSearchSubmit = ({ state, fromDate, toDate }) => {
    console.log('Searching for:', state, fromDate, toDate);
    // Add search/filter logic here if needed
  };

  // Fetch slides on mount
  useEffect(() => {
    fetch("http://localhost:8000/api/slides/")
      .then(res => {
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setSlides(data);
        } else {
          setErrorMsg("No slide data available");
        }
      })
      .catch(err => setErrorMsg(err.message || "Failed to fetch slides"))
      .finally(() => setLoading(false));
  }, []);

  // Slide auto rotation effect
  useEffect(() => {
    if (slides.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex(prevIndex => (prevIndex + 1) % slides.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [slides]);

  // Fetch states on mount
  useEffect(() => {
    fetch("http://localhost:8000/api/states/")
      .then(res => {
        if (!res.ok) throw new Error(`States fetch error: ${res.status}`);
        return res.json();
      })
      .then(data => setStates(data))
      .catch(err => setStatesError(err.message || "States fetch failed"))
      .finally(() => setLoadingStates(false));
  }, []);

  // Fetch categories on mount
  useEffect(() => {
    fetch("http://localhost:8000/api/categories/")
      .then(res => {
        if (!res.ok) throw new Error(`Categories fetch error: ${res.status}`);
        return res.json();
      })
      .then(data => setCategories(data))
      .catch(err => setStatesError(err.message || "Categories fetch failed"));
  }, []);

  // Find the selected category object by name (case insensitive)
  const selectedCategoryObj = selectedCategory
    ? categories.find(cat => cat.name.toLowerCase() === selectedCategory.toLowerCase())
    : null;
  const selectedCategoryId = selectedCategoryObj ? selectedCategoryObj.id : null;

  // Filter states by category id if selected, else all states
  const filteredStates = selectedCategoryId
    ? states.filter(state =>
        Array.isArray(state.categories) &&
        state.categories.includes(selectedCategoryId)
      )
    : states;

  // Early returns for loading/errors
  if (loading) return <div className="loading-text">Loading...</div>;
  if (errorMsg) return <div className="error-text">Error: {errorMsg}</div>;
  if (slides.length === 0) return <div className="loading-text">No slide data found</div>;

  const currentSlide = slides[currentIndex];
  const bgUrl =
    typeof currentSlide.image === "string" && currentSlide.image.startsWith("http")
      ? currentSlide.image
      : currentSlide.image
        ? `http://localhost:8000${currentSlide.image}`
        : "";

  return (
    <>
      {/* Sliding Banner */}
      <div className="slider-wrapper">
        <div
          className="slider-track"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {slides.map((slide, index) => {
            const bg =
              slide.image?.startsWith("http")
                ? slide.image
                : `http://localhost:8000${slide.image}`;

            return (
              <div
                key={index}
                className="slide"
                style={{ backgroundImage: `url('${bg}')` }}
              >
                <div className="home_about">
                  <h1>{slide.title || "No Title"}</h1>
                  <p>{slide.description || "No Description"}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Search Bar */}
      <SearchBar onSearch={handleSearchSubmit} />

      {/* Section Heading */}
      <div className="homepage-heading-container">
        <h1 className="section-title">India Tourist Places</h1>
        <p className="slogan-text">Discover the beauty of India.<br /></p>
      </div>

      {/* Category Filter Buttons */}
      <div className="category-tags left-aligned">
        <button
          className={`category-tag ${selectedCategory === null ? "active" : ""}`}
          onClick={() => setSelectedCategory(null)}
        >
          All
        </button>
        {categories.map(category => (
          <button
            key={category.id}
            className={`category-tag ${selectedCategory === category.name ? "active" : ""}`}
            onClick={() => setSelectedCategory(category.name)}
          >
            {category.name}
          </button>
        ))}
      </div>

      {/* States Cards Section */}
      <div className="places-container">
        {loadingStates && <p>Loading states...</p>}
        {statesError && <p className="error-text">{statesError}</p>}

        {!loadingStates && !statesError && filteredStates.length === 0 && (
          <p>No states found{selectedCategory ? " for this category." : "."}</p>
        )}

        {!loadingStates && !statesError && filteredStates.map(state => (
          <div
            key={state.id}
            className="state-card"
            style={{
              border: "1px solid #ccc",
              borderRadius: 8,
              padding: 16,
              marginBottom: 16
            }}
          >
            {state.image && (
              <img
                src={state.image.startsWith("http") ? state.image : `http://localhost:8000${state.image}`}
                alt={state.name}
                style={{ width: "100%", borderRadius: 8, marginBottom: 8 }}
              />
            )}
            <h2>{state.name}</h2>
            <p>{state.banner_line}</p>
            {/* Optional: Add Link to state details here */}
          </div>
        ))}
      </div>
    </>
  );
}
