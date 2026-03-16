import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function HotelList() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [hotelToDelete, setHotelToDelete] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Pagination states
  const [page, setPage] = useState(0);
  const rowsPerPage = 5;

  const fetchHotels = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:8000/api/hotels/', {
        headers: { Authorization: `Token ${token}` },
      });
      if (!res.ok) {
        throw new Error('Failed to fetch hotels');
      }
      const data = await res.json();
      setHotels(data);
    } catch (err) {
      console.error(err);
      showSnackbar('Failed to load hotels.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHotels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDeleteClick = (hotel) => {
    setHotelToDelete(hotel);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!hotelToDelete) return;
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:8000/api/hotels/${hotelToDelete.id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Token ${token}` },
      });
      if (res.ok) {
        setHotels((prev) => prev.filter((h) => h.id !== hotelToDelete.id));
        showSnackbar('Hotel deleted successfully.', 'success');
      } else {
        showSnackbar('Failed to delete hotel.', 'error');
      }
    } catch {
      showSnackbar('Error deleting hotel.', 'error');
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
      setHotelToDelete(null);
    }
  };

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Pagination handlers
  const handleChangePage = (newPage) => {
    setPage(newPage);
  };

  // Snackbar auto close after 4s
  useEffect(() => {
    if (snackbar.open) {
      const timer = setTimeout(() => {
        handleCloseSnackbar();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [snackbar.open]);

  // Simple loading spinner component
  const Spinner = () => (
    <div style={{ textAlign: 'center', padding: 20 }}>
      <div style={{
        display: 'inline-block',
        width: 32,
        height: 32,
        border: '4px solid #ccc',
        borderTop: '4px solid #1976d2',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
      }} />
      <style>{`@keyframes spin {
          0% { transform: rotate(0deg);}
          100% { transform: rotate(360deg);}
        }`
      }</style>
    </div>
  );

  // Snackbar component
  const Snackbar = ({ message, severity, onClose }) => {
    const colors = {
      success: '#4caf50',
      error: '#f44336',
      warning: '#ff9800',
      info: '#2196f3',
    };
    return (
      <div
        role="alert"
        aria-live="assertive"
        style={{
          position: 'fixed',
          bottom: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: colors[severity] || '#333',
          color: 'white',
          padding: '10px 20px',
          borderRadius: 4,
          minWidth: 250,
          textAlign: 'center',
          zIndex: 9999,
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          cursor: 'pointer',
          userSelect: 'none',
        }}
        onClick={onClose}
      >
        {message}
      </div>
    );
  };

  // Dialog component (modal)
  const Dialog = ({ open, title, children, onClose }) => {
    if (!open) return null;

    return (
      <div 
        role="dialog"
        aria-modal="true"
        style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 10000,
        }}
        onClick={onClose}
      >
        <div
          onClick={e => e.stopPropagation()}
          style={{
            backgroundColor: 'white',
            borderRadius: 8,
            maxWidth: 400,
            width: '90%',
            padding: 24,
            boxShadow: '0 3px 15px rgba(0,0,0,0.3)',
          }}
        >
          <h3 style={{ marginTop: 0 }}>{title}</h3>
          {children}
        </div>
      </div>
    );
  };

  return (
    <div style={{ padding: 20, maxWidth: 900, margin: 'auto', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ color: '#1976d2', marginBottom: 20 }}>Hotels</h1>

      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/admin/hotels/new" style={{
          backgroundColor: '#1976d2',
          color: 'white',
          padding: '8px 16px',
          borderRadius: 4,
          textDecoration: 'none',
          fontWeight: 'bold',
        }}>
          Add New Hotel
        </Link>
        <button
          onClick={fetchHotels}
          disabled={loading}
          style={{
            backgroundColor: 'transparent',
            border: '1px solid #1976d2',
            color: '#1976d2',
            padding: '6px 14px',
            borderRadius: 4,
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: 'bold',
          }}
          aria-label="Refresh hotel list"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : hotels.length === 0 ? (
        <p>No hotels available.</p>
      ) : (
        <>
          <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="Hotels list">
            <thead>
              <tr style={{ backgroundColor: '#1976d2', color: 'white' }}>
                <th style={{ padding: '8px', border: '1px solid #ddd' }}>Name</th>
                <th style={{ padding: '8px', border: '1px solid #ddd' }}>State</th>
                <th style={{ padding: '8px', border: '1px solid #ddd' }}>Place</th>
                <th style={{ padding: '8px', border: '1px solid #ddd' }}>Star Rating</th>
                <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {hotels.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((hotel) => (
                <tr key={hotel.id} style={{ borderBottom: '1px solid #ddd', cursor: 'default' }} tabIndex={0}>
                  <td style={{ padding: '8px' }}>{hotel.name}</td>
                  <td style={{ padding: '8px' }}>{hotel.state}</td>
                  <td style={{ padding: '8px' }}>{hotel.place}</td>
                  <td style={{ padding: '8px' }}>{hotel.star_rating}</td>
                  <td style={{ padding: '8px', textAlign: 'center' }}>
                    <Link to={`/admin/hotels/edit/${hotel.id}`} aria-label={`Edit hotel ${hotel.name}`} style={{
                      color: '#1976d2',
                      marginRight: 8,
                      fontWeight: 'bold',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                    }}>
                      Edit
                    </Link>
                    <button
                      aria-label={`Delete hotel ${hotel.name}`}
                      onClick={() => handleDeleteClick(hotel)}
                      style={{
                        backgroundColor: '#f44336',
                        color: 'white',
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: 4,
                        cursor: 'pointer',
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination Controls */}
          <div style={{ marginTop: 15, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              onClick={() => handleChangePage(Math.max(page - 1, 0))}
              disabled={page === 0}
              aria-label="Previous page"
              style={{
                backgroundColor: 'transparent',
                border: '1px solid #1976d2',
                color: page === 0 ? '#ccc' : '#1976d2',
                padding: '6px 12px',
                borderRadius: 4,
                cursor: page === 0 ? 'not-allowed' : 'pointer',
                fontWeight: 'bold',
              }}
            >
              Previous
            </button>
            <span>
              Page {page + 1} of {Math.ceil(hotels.length / rowsPerPage)}
            </span>
            <button
              onClick={() => handleChangePage(Math.min(page + 1, Math.ceil(hotels.length / rowsPerPage) - 1))}
              disabled={page >= Math.ceil(hotels.length / rowsPerPage) - 1}
              aria-label="Next page"
              style={{
                backgroundColor: 'transparent',
                border: '1px solid #1976d2',
                color: page >= Math.ceil(hotels.length / rowsPerPage) - 1 ? '#ccc' : '#1976d2',
                padding: '6px 12px',
                borderRadius: 4,
                cursor: page >= Math.ceil(hotels.length / rowsPerPage) - 1 ? 'not-allowed' : 'pointer',
                fontWeight: 'bold',
              }}
            >
              Next
            </button>
          </div>
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title={`Are you sure you want to delete "${hotelToDelete?.name}"?`}
      >
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            onClick={() => setDeleteDialogOpen(false)}
            disabled={loading}
            style={{
              padding: '6px 14px',
              borderRadius: 4,
              border: '1px solid #ccc',
              backgroundColor: 'white',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            onClick={confirmDelete}
            disabled={loading}
            style={{
              padding: '6px 14px',
              borderRadius: 4,
              border: 'none',
              backgroundColor: '#f44336',
              color: 'white',
              cursor: 'pointer',
            }}
          >
            Delete
          </button>
        </div>
      </Dialog>

      {/* Snackbar Notifications */}
      {snackbar.open && (
        <Snackbar
          message={snackbar.message}
          severity={snackbar.severity}
          onClose={handleCloseSnackbar}
        />
      )}
    </div>
  );
}
