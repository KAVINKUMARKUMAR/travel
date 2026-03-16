import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './SearchBar.css'; // <-- import the CSS

export default function SearchBar() {
  const [state, setState] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [stateSuggestions, setStateSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [btnHover, setBtnHover] = useState(false);
  const [focusedInput, setFocusedInput] = useState(null);

  const navigate = useNavigate();
  const todayStr = new Date().toISOString().split('T')[0];
  const suggestionsRef = useRef(null);

  useEffect(() => {
    if (!state.trim()) {
      setStateSuggestions([]);
      return;
    }
    fetch(`http://localhost:8000/api/states/?search=${encodeURIComponent(state.trim())}`)
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch states');
        return res.json();
      })
      .then(data => setStateSuggestions(data))
      .catch(() => setStateSuggestions([]));
  }, [state]);

  const handleSelectSuggestion = (name) => {
    setState(name);
    setShowSuggestions(false);
  };

  const validateDates = () => {
    if (!fromDate || !toDate) return false;
    if (fromDate > toDate) return false;
    if (fromDate < todayStr) return false;
    return true;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!state.trim()) {
      alert('Please enter a state.');
      return;
    }
    if (!validateDates()) {
      alert('Please select valid dates.');
      return;
    }

    const params = new URLSearchParams({
      state: state.trim(),
      from_date: fromDate,
      to_date: toDate,
    }).toString();

    navigate(`/hotels?${params}`);
  };

  return (
    <form onSubmit={handleSubmit} autoComplete="off" className="searchbar-container">
      
      {/* State input */}
      <div className="searchbar-input-wrapper">
        <label htmlFor="state-input" className="searchbar-label">Search State</label>
        <input
          id="state-input"
          type="text"
          placeholder="Enter state"
          value={state}
          onChange={(e) => {
            setState(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => {
            setShowSuggestions(true);
            setFocusedInput('state');
          }}
          onBlur={() =>
            setTimeout(() => {
              setShowSuggestions(false);
              setFocusedInput(null);
            }, 150)
          }
          className={`searchbar-input ${focusedInput === 'state' ? 'focused' : ''}`}
          required
          spellCheck={false}
        />
        {showSuggestions && stateSuggestions.length > 0 && (
          <ul ref={suggestionsRef} className="suggestions-list no-scrollbar">
            {stateSuggestions.map(({ id, name }) => (
              <li
                key={id}
                onClick={() => handleSelectSuggestion(name)}
                className="suggestion-item"
                onMouseDown={(e) => e.preventDefault()}
              >
                {name}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Check-in date */}
      <div className="searchbar-input-wrapper">
        <label htmlFor="from-date" className="searchbar-label">Check-in</label>
        <input
          id="from-date"
          type="date"
          value={fromDate}
          min={todayStr}
          onChange={(e) => setFromDate(e.target.value)}
          onFocus={() => setFocusedInput('from')}
          onBlur={() => setFocusedInput(null)}
          className={`searchbar-input ${focusedInput === 'from' ? 'focused' : ''}`}
          required
        />
      </div>

      {/* Check-out date */}
      <div className="searchbar-input-wrapper">
        <label htmlFor="to-date" className="searchbar-label">Check-out</label>
        <input
          id="to-date"
          type="date"
          value={toDate}
          min={fromDate || todayStr}
          onChange={(e) => setToDate(e.target.value)}
          onFocus={() => setFocusedInput('to')}
          onBlur={() => setFocusedInput(null)}
          className={`searchbar-input ${focusedInput === 'to' ? 'focused' : ''}`}
          required
        />
      </div>

      {/* Submit button */}
      <button
        type="submit"
        className={`searchbar-button ${btnHover ? 'hover' : ''}`}
        onMouseEnter={() => setBtnHover(true)}
        onMouseLeave={() => setBtnHover(false)}
      >
        Search
      </button>
    </form>
  );
}
