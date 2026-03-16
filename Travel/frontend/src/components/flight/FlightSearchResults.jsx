import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import isEqual from 'lodash.isequal';
import Navbar from '../Navbar';
import Footer from '../Footer';

import {
  PencilIcon,
  ArrowLeftIcon,
  ArrowsRightLeftIcon,
  ClockIcon,
  CurrencyRupeeIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  FunnelIcon,
  XMarkIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  UserIcon,
} from '@heroicons/react/24/outline';


import './FlightSearchResult.css';

// Utility to format 24h decimal (e.g. 18.5) to h:mm AM/PM string
function formatHour24(decimalHour) {
  const h = Math.floor(decimalHour);
  const m = Math.round((decimalHour - h) * 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
}

export default function FlightResults() {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const navigate = useNavigate();

  // Extract search query params
  const originCode = queryParams.get("from");
  const destinationCode = queryParams.get("to");
  const fromDate = queryParams.get("from_date");
  const toDate = queryParams.get("to_date");
  const passengers = queryParams.get("passengers");
  const travelClass = queryParams.get("class");

  // Flights data state
  const [flights, setFlights] = useState([]);
  const [shownFlights, setShownFlights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Memoize price min and max from flights for filter slider bounds
  // Default min = 0 if no flights, max = 100000 fallback
  const priceMin = useMemo(() => (flights.length > 0 ? Math.min(...flights.map(f => f.price)) : 0), [flights]);
  const priceMax = useMemo(() => (flights.length > 0 ? Math.max(...flights.map(f => f.price)) : 100000), [flights]);

  // Filters state - initialize priceRange with [priceMin, priceMax], but syncing happens below with useEffect
  const [filters, setFilters] = useState({
    airlines: new Set(),
    priceRange: [priceMin, priceMax],
    stops: new Set(),
    departureRange: [0, 24],
    arrivalRange: [0, 24],
    refundableOnly: false,
  });

  // Sync price range filter to priceMin and priceMax when flights load or priceMin/priceMax changes
  useEffect(() => {
    setFilters(f => {
      if (f.priceRange[0] !== priceMin || f.priceRange[1] !== priceMax) {
        return { ...f, priceRange: [priceMin, priceMax] };
      }
      return f;
    });
  }, [priceMin, priceMax]);

  // Sort state: field + ascending
  const [sort, setSort] = useState({ field: 'price', asc: true });

  // Search summary info
  const [searchSummary, setSearchSummary] = useState({
    origin: { code: '', city: '' },
    destination: { code: '', city: '' },
    date: '',
    passengers: { adults: 1, children: 0 },
    travelClass: '',
  });

  // Fare details accordion open state
  const [fareDetailsOpenId, setFareDetailsOpenId] = useState(null);

  // Compare flights modal and selected set
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [compareSet, setCompareSet] = useState(new Set());

  // Search panel visible toggle
  const [searchPanelVisible, setSearchPanelVisible] = useState(false);

  // Convert Set to CSV string for params
  const setToParam = (set) => [...set].join(',');

  // Convert HH:MM:SS string to decimal hours (e.g., "13:30:00" => 13.5)
  const convertTimeToHours = (timeStr) => {
    if (!timeStr) return 0;
    const [h, m, s] = timeStr.split(':').map(Number);
    return h + m / 60 + (s ? s / 3600 : 0);
  };

  // Fetch flights whenever search params or filters change (server-side filtering)
  useEffect(() => {
    if (!originCode || !destinationCode || !fromDate) {
      setFlights([]);
      setShownFlights([]);
      return;
    }

    async function fetchFlights() {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          from: originCode,
          to: destinationCode,
          from_date: fromDate,
          to_date: toDate || fromDate,
          passengers: passengers || '1',
          class: travelClass || 'economy',
        });

        if (filters.airlines.size > 0) {
          params.append('airlines', setToParam(filters.airlines));
        }
        if (filters.stops.size > 0) {
          params.append('stops', setToParam(filters.stops));
        }
        if (filters.refundableOnly) {
          params.append('refundable_only', 'true');
        }
        params.append('departure_min_hour', filters.departureRange[0]);
        params.append('departure_max_hour', filters.departureRange[1]);
        params.append('arrival_min_hour', filters.arrivalRange[0]);
        params.append('arrival_max_hour', filters.arrivalRange[1]);

        const url = `http://localhost:8000/api/flights/flights/search/?${params.toString()}`;

        const response = await fetch(url, { cache: 'no-cache' });

        if (!response.ok) {
          throw new Error(`Failed to fetch flights: ${response.statusText}`);
        }

        const data = await response.json();

        // Map backend keys to frontend and parse numeric fields
        const mappedFlights = data.map(flight => ({
          id: flight.id,
          airline: flight.airline,
          airlineLogo:flight.airlinelogo || flight.airlineLogo || flight.airline_logo? flight.airlinelogo || flight.airlineLogo || flight.airline_logo: '',
          flightNumber: flight.flight_number,
          departureTime: flight.departure_time,
          arrivalTime: flight.arrival_time,
          duration: flight.duration,
          stops: flight.stops,
          stopsAt: flight.stops_locations || [],
          fareType: flight.fare_type?.name || flight.fare_type,
          refundable: flight.refundable,
          base_fare: parseFloat(flight.base_fare) || 0,
          taxes: parseFloat(flight.taxes) || 0,
          convenience_fee: parseFloat(flight.convenience_fee) || 0,
          total_fare: parseFloat(flight.total_fare) || 0,
          price: parseFloat(flight.total_fare) || 0,
          seatsLeft: flight.real_time_seats_left || 0,
          baggage_allowance: flight.baggage_allowance,
          carbon_emission: flight.carbon_emission,
          departureTimestamp: convertTimeToHours(flight.departure_time),
          arrivalTimestamp: convertTimeToHours(flight.arrival_time),
          luggage: flight.baggage_allowance,
          
        }));

        setFlights(mappedFlights);

      } catch (err) {
        setError(err.message || 'Failed to fetch flights');
        setFlights([]);
        setShownFlights([]);
      } finally {
        setLoading(false);
      }
    }
      
    fetchFlights();
  }, [originCode, destinationCode, fromDate, toDate, passengers, travelClass, filters]);

  // Update search summary for header
  useEffect(() => {
    if (!originCode || !destinationCode || !fromDate) return;
    const airportCityMap = {
      DEL: 'New Delhi',
      BOM: 'Mumbai',
      GOI: 'Goa',
      BLR: 'Bangalore',
      // Add as needed
    };
    setSearchSummary({
      origin: {
        code: originCode.toUpperCase(),
        city: airportCityMap[originCode.toUpperCase()] || originCode.toUpperCase(),
      },
      destination: {
        code: destinationCode.toUpperCase(),
        city: airportCityMap[destinationCode.toUpperCase()] || destinationCode.toUpperCase(),
      },
      date: fromDate,
      passengers: {
        adults: Number(passengers) || 1,
        children: 0,
      },
      travelClass: travelClass
        ? travelClass.charAt(0).toUpperCase() + travelClass.slice(1).toLowerCase()
        : 'Economy',
    });
  }, [originCode, destinationCode, fromDate, passengers, travelClass]);

  // Memoized filtered and sorted flights for UI display
  const filteredAndSortedFlights = useMemo(() => {
    let filtered = [...flights];

    const parseDuration = (durStr) => {
      if (!durStr || typeof durStr !== 'string') return 0;
      const match = /(\d+)h\s*(\d+)?m?/.exec(durStr);
      if (!match) return 0;
      const hours = Number(match[1]);
      const minutes = match[2] ? Number(match[2]) : 0;
      return hours * 60 + minutes;
    };

    if (filters.airlines.size > 0) {
      filtered = filtered.filter(f => filters.airlines.has(f.airline));
    }

    if (filters.stops.size > 0) {
      filtered = filtered.filter(f => filters.stops.has(f.stops));
    }

    if (filters.refundableOnly) {
      filtered = filtered.filter(f => f.refundable === true);
    }

    filtered = filtered.filter(f =>
      typeof f.price === 'number' &&
      f.price >= filters.priceRange[0] &&
      f.price <= filters.priceRange[1]
    );

    filtered = filtered.filter(f =>
      typeof f.departureTimestamp === 'number' &&
      f.departureTimestamp >= filters.departureRange[0] &&
      f.departureTimestamp <= filters.departureRange[1]
    );

    filtered = filtered.filter(f =>
      typeof f.arrivalTimestamp === 'number' &&
      f.arrivalTimestamp >= filters.arrivalRange[0] &&
      f.arrivalTimestamp <= filters.arrivalRange[1]
    );

    filtered.sort((a, b) => {
      let comp = 0;
      switch (sort.field) {
        case 'price':
          comp = (a.price ?? 0) - (b.price ?? 0);
          break;
        case 'duration':
          comp = parseDuration(a.duration) - parseDuration(b.duration);
          break;
        case 'departure':
          comp = (a.departureTimestamp ?? 0) - (b.departureTimestamp ?? 0);
          break;
        case 'arrival':
          comp = (a.arrivalTimestamp ?? 0) - (b.arrivalTimestamp ?? 0);
          break;
        default:
          comp = 0;
      }
      return sort.asc ? comp : -comp;
    });

    return filtered;
  }, [flights, filters, sort]);

  // Avoid unnecessary updates to shown flights
  useEffect(() => {
    setShownFlights(prev => {
      if (isEqual(prev, filteredAndSortedFlights)) return prev;
      return filteredAndSortedFlights;
    });
  }, [filteredAndSortedFlights]);

  // Filter and sort handlers
  const toggleFilterSet = (key, val) => {
    setFilters(f => {
      const copy = new Set(f[key]);
      if (copy.has(val)) copy.delete(val);
      else copy.add(val);
      return { ...f, [key]: copy };
    });
  };

  const updatePriceRange = (idx, val) => {
    setFilters(f => {
      let [min, max] = f.priceRange;
      if (idx === 0) {
        min = Math.min(Number(val), max);
      } else {
        max = Math.max(Number(val), min);
      }
      return { ...f, priceRange: [min, max] };
    });
  };

  const updateTimeRange = (key, idx, val) => {
    setFilters(f => {
      const newRange = [...f[key]];
      newRange[idx] = Number(val);
      if (idx === 0 && newRange[0] > newRange[1]) newRange[1] = newRange[0];
      if (idx === 1 && newRange[1] < newRange[0]) newRange[0] = newRange[1];
      return { ...f, [key]: newRange };
    });
  };

  const toggleRefundable = () => setFilters(f => ({ ...f, refundableOnly: !f.refundableOnly }));

  const clearFilters = () => {
    setFilters({
      airlines: new Set(),
      priceRange: [priceMin, priceMax],
      stops: new Set(),
      departureRange: [0, 24],
      arrivalRange: [0, 24],
      refundableOnly: false,
    });
  };

  const toggleSort = (field) => {
    setSort(cur => {
      if (cur.field === field) return { field, asc: !cur.asc };
      return { field, asc: true };
    });
  };

  const toggleCompare = (flightId) => {
    setCompareSet(cur => {
      const newSet = new Set(cur);
      if (newSet.has(flightId)) newSet.delete(flightId);
      else {
        if (newSet.size < 3) newSet.add(flightId);
        else alert('You can compare up to 3 flights only.');
      }
      return newSet;
    });
  };

  const toggleFareDetails = (flightId) => {
    setFareDetailsOpenId(cur => (cur === flightId ? null : flightId));
  };

  const toggleSearchPanel = () => setSearchPanelVisible(v => !v);

  const closeCompareModal = () => setCompareModalOpen(false);

  useEffect(() => {
    if (compareSet.size >= 2) setCompareModalOpen(true);
    else setCompareModalOpen(false);
  }, [compareSet]);

  const formattedDate = useMemo(() => {
    const dt = new Date(searchSummary.date);
    return dt.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }, [searchSummary.date]);

  return (
  <>
    <div className="flight-results">
      {/* 1. Flight Summary Header */}
      <header className="summary-header">
        <div className="route-summary" aria-live="polite">
          <h1>
            {searchSummary.origin.city} ({searchSummary.origin.code}){' '}
            <ArrowsRightLeftIcon className="icon-arrow" aria-hidden="true" />{' '}
            {searchSummary.destination.city} ({searchSummary.destination.code})
          </h1>
          <p className="date-passengers">
            {formattedDate} | {searchSummary.passengers.adults} Adult{searchSummary.passengers.adults > 1 ? 's' : ''}
            {searchSummary.passengers.children > 0 ? `, ${searchSummary.passengers.children} Child${searchSummary.passengers.children > 1 ? 'ren' : ''}` : ''} | {searchSummary.travelClass}
          </p>
        </div>
        <button
          className="modify-search-btn"
          type="button"
          aria-expanded={searchPanelVisible}
          aria-controls="search-panel"
          onClick={toggleSearchPanel}
        >
          Search
        </button>
      </header>

      {/* Optional: Search panel (toggle) */}
      {searchPanelVisible && (
        <section id="search-panel" className="search-panel" aria-label="Modify search panel">
          <p>Search panel open. Here you can integrate or embed the FlightBooking form.</p>
          <button type="button" onClick={toggleSearchPanel} className="close-search-panel-btn">Close</button>
        </section>
      )}

      {/* 4. Sort Options */}
      <div className="sort-bar" role="region" aria-label="Sort flight results">
        {['price', 'duration', 'departure', 'arrival'].map(field => (
          <button
            key={field}
            type="button"
            className={`sort-btn ${sort.field === field ? 'active' : ''}`}
            onClick={() => toggleSort(field)}
            aria-pressed={sort.field === field}
          >
            {field.charAt(0).toUpperCase() + field.slice(1)}
            {sort.field === field && (sort.asc ? <ChevronUpIcon className="icon-sort" /> : <ChevronDownIcon className="icon-sort" />)}
          </button>
        ))}
      </div>

      <div className="content-area">
        {/* 2. Filters Sidebar */}
        <aside className="filters-sidebar" aria-label="Flight filters">
          <section className="filter-group">
            <h2>Airlines</h2>
            {Array.from(new Set(flights.map(f => f.airline))).sort().map(airline => (
              <label key={airline} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.airlines.has(airline)}
                  onChange={() => toggleFilterSet("airlines", airline)}
                  aria-checked={filters.airlines.has(airline)}
                />
                <span className="switch-slider"></span>
                {airline}
              </label>
            ))}
          </section>

          <section className="filter-group">
            <h2>Price Range (₹)</h2>
            <div className="range-slider-wrapper" style={{ position: "relative", height: "40px" }}>
              {/* Minimum Price Slider */}
              <input
                type="range"
                min={priceMin}
                max={filters.priceRange[1]}
                step={100}
                value={filters.priceRange[0]}
                onChange={e => updatePriceRange(0, e.target.value)}
                aria-label="Minimum price"
                className="range-slider range-min"
              />
              {/* Maximum Price Slider */}
              {/* <input
                type="range"
                min={filters.priceRange[0]}
                max={priceMax}
                step={100}
                value={filters.priceRange[1]}
                onChange={e => updatePriceRange(1, e.target.value)}
                aria-label="Maximum price"
                className="range-slider range-max"
              /> */}
            </div>
            <div className="range-labels" style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
              <span>₹{filters.priceRange[0]}</span>
              <span>₹{filters.priceRange[1]}</span>
            </div>
            {/* Optionally add number inputs for exact value */}
          </section>

          <section className="filter-group">
            <h2>Flight Stops</h2>
            {[0, 1].map(stopCount => (
              <label key={stopCount} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.stops.has(stopCount)}
                  onChange={() => toggleFilterSet("stops", stopCount)}
                  aria-checked={filters.stops.has(stopCount)}
                />
                <span className="switch-slider" />
                {stopCount === 0 ? 'Non-stop' : `${stopCount} Stop`}
              </label>
            ))}
          </section>

          <section className="filter-group">
            <h2>Departure Time</h2>
            <div className="range-slider-wrapper" style={{ position: 'relative', height: '40px' }}>
              <input
                type="range"
                min={0}
                max={24}
                step={0.25}
                value={filters.departureRange[0]}
                onChange={(e) => updateTimeRange('departureRange', 0, Number(e.target.value))}
                aria-label="Earliest departure hour"
                className="range-slider range-min"
              />
              
            </div>
            <div className="time-labels" style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#666' }}>
              <time>{formatHour24(filters.departureRange[0])}</time>
              <time>{formatHour24(filters.departureRange[1])}</time>
            </div>
          </section>

          <section className="filter-group">
            <h2>Arrival Time</h2>
            <div className="range-slider-wrapper" style={{ position: 'relative', height: '40px' }}>
              <input
                type="range"
                min={0}
                max={24}
                step={0.25}
                value={filters.arrivalRange[0]}
                onChange={(e) => updateTimeRange('arrivalRange', 0, Number(e.target.value))}
                aria-label="Earliest arrival hour"
                className="range-slider range-min"
              />
            
            </div>
            <div className="time-labels" style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#666' }}>
              <time>{formatHour24(filters.arrivalRange[0])}</time>
              <time>{formatHour24(filters.arrivalRange[1])}</time>
            </div>
          </section>

          <section className="filter-group refundable-toggle">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={filters.refundableOnly}
                onChange={toggleRefundable}
                aria-checked={filters.refundableOnly}
              />
              <span className="switch-slider" />
              Refundable only
            </label>
          </section>

          <button
            type="button"
            className="clear-filters-btn"
            onClick={clearFilters}
          >
            Clear All Filters
          </button>
        </aside>

        {/* 3. Flight Results List */}
        <main className="flights-list" aria-live="polite" aria-label="Flight results list">
          {loading && <p>Loading flights...</p>}
          {error && <p className="error-message">Error: {error}</p>}

          {!loading && !error && shownFlights.length === 0 && (
            <div className="no-results">
              <p style={{ color: 'red', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                No flights available for your search. Please try different dates or expand your search criteriaTry other flights
              </p>
            </div>

          )}

          {!loading && !error && shownFlights.map(flight => {
            const isComparing = compareSet.has(flight.id);
            return (
              <article
                key={flight.id}
                className="flight-card"
                tabIndex={0}
                aria-label={`Flight ${flight.airline} ${flight.flightNumber}, departs at ${flight.departureTime}, arrives at ${flight.arrivalTime}, duration ${flight.duration}, ${flight.fareType}, price ₹${flight.price}`}
              >
                <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={isComparing}
                      onChange={() => toggleCompare(flight.id)}
                      aria-checked={isComparing}
                      aria-label={`Compare flight ${flight.airline} ${flight.flightNumber}`}
                    />
                    Compare
                    <span className="switch-slider" />
                  </label>
                <header className="flight-card-header">
                  <div className="airline-info">
                    <img
                      src={flight.airlineLogo}
                      alt={`${flight.airline} logo`}
                      loading="lazy"
                      className="airline-logo"
                    />
                    <div>
                      <h3>{flight.airline}</h3>
                      <p className="flight-number">{flight.flightNumber}</p>
                    </div>
                  </div>
                </header>

                <div className="times-duration">
                  <div className="times">
                    <time className="departure-time">{flight.departureTime}</time>
                    <span aria-hidden="true" className="arrow-icon">→</span>
                    <time className="arrival-time">{flight.arrivalTime}</time>
                  </div>
                </div>

                <div className="fare-info">
                  <span
                    className={`fare-type ${flight.refundable ? 'refundable' : 'non-refundable'}`}
                    aria-label={flight.refundable ? 'Refundable fare' : 'Non-refundable fare'}
                  >
                    {flight.fareType}
                    {flight.refundable && <CheckCircleIcon className="icon-check" aria-hidden="true" />}
                  </span>
                  <div className="price-and-seats">
                    <CurrencyRupeeIcon className="icon-rupee" aria-hidden="true" />
                    <span className="price">{flight.price}</span>
                    <span className="seats-left" aria-live="polite">
                      {flight.seatsLeft} seat{flight.seatsLeft !== 1 ? 's' : ''} left
                    </span>
                  </div>
                </div>

                {/* Fare Details accordion */}
                <button
                  className="fare-details-toggle"
                  onClick={() => toggleFareDetails(flight.id)}
                  aria-expanded={fareDetailsOpenId === flight.id}
                  aria-controls={`fare-details-${flight.id}`}
                  type="button"
                >
                  {fareDetailsOpenId === flight.id ? 'Hide Fare Details' : 'View Fare Details'}
                  {fareDetailsOpenId === flight.id ? (
                    <ChevronUpIcon className="icon-chevron" aria-hidden="true" />
                  ) : (
                    <ChevronDownIcon className="icon-chevron" aria-hidden="true" />
                  )}
                </button>

                {fareDetailsOpenId === flight.id && (
                  <section
                    className="fare-details"
                    id={`fare-details-${flight.id}`}
                    aria-live="polite"
                  >
                    <div className="fare-row">
                      <span>Base Fare:</span>
                      <span>₹{Math.round(flight.base_fare)}</span>
                    </div>
                    <div className="fare-row">
                      <span>Taxes & Fees:</span>
                      <span>₹{Math.round(flight.taxes + flight.convenience_fee)}</span>
                    </div>
                    <div className="fare-row">
                      <span>Luggage Allowance:</span>
                      <span>{flight.baggage_allowance || 'N/A'}</span>
                    </div>
                    <div className="fare-row total">
                      <span>Total:</span>
                      <span>₹{Math.round(flight.total_fare)}</span>
                    </div>
                    <div className="carbon-emission">
                      Estimated Carbon Emission: {flight.carbon_emission || 'N/A'}
                    </div>
                  </section>
                )}

                <button
                  className="btn-book-now"
                  type="button"
                  onClick={() => navigate(`/flights/${flight.id}`)}
                >
                  Book Now
                </button>
              </article>
            );
          })}
        </main>
      </div>

      {/* 5. Compare Flights Modal */}
      {compareModalOpen && (
        <div
          className="compare-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Compare selected flights"
        >
          <div className="compare-modal-content">
            <header className="compare-modal-header">
              <h2>Compare Flights</h2>
              <button
                onClick={closeCompareModal}
                aria-label="Close compare flights modal"
                className="btn-close"
                type="button"
              >
                <XMarkIcon className="icon-close" />
              </button>
            </header>
            <div className="compare-flights-container">
              {[...compareSet].map(id => {
                const flight = flights.find(f => f.id === id);
                if (!flight) return null;
                return (
                  <div key={flight.id} className="compare-flight-card">
                    <div className="compare-airline">
                      <img src={flight.airlineLogo} alt={`${flight.airline} logo`} loading="lazy" />
                      <h3>{flight.airline}</h3>
                      <p>{flight.flightNumber}</p>
                    </div>
                    <div className="compare-times">
                      <div><strong>Departure:</strong> {flight.departureTime}</div>
                      <div><strong>Arrival:</strong> {flight.arrivalTime}</div>
                    </div>
                    <div className="compare-fare">
                      <strong>Fare Type:</strong> {flight.fareType}
                    </div>
                    <div className="compare-luggage">
                      <strong>Luggage:</strong> {flight.luggage}
                    </div>
                    <div className="compare-refund">
                      <strong>Refund Policy:</strong> {flight.refundable ? 'Refundable' : 'Non-refundable'}
                    </div>
                    <div className="compare-price">
                      <CurrencyRupeeIcon className="icon-rupee" aria-hidden="true" /> {flight.price}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
    <Footer />
  </>
  );
}
