import React, { useState, useEffect } from 'react';
import './SearchResults.css';
import { FaBed, FaHome, FaUsers, FaMoneyCheckAlt, FaBullhorn, FaChartBar, FaBell } from 'react-icons/fa';
import { Chart } from 'chart.js/auto';
import Calendar from 'react-calendar';

const SIDEBAR_MENU = [
  { name: "Dashboard", icon: <FaChartBar /> },
  { name: "Bookings", icon: <FaBed /> },
  { name: "Property", icon: <FaHome /> },
  { name: "Users", icon: <FaUsers /> },
  { name: "Payments", icon: <FaMoneyCheckAlt /> },
  { name: "Marketing", icon: <FaBullhorn /> },
];

const DUMMY_NOTIFICATIONS = [
  { id: 1, text: "New booking: John Doe (Deluxe Room)" },
  { id: 2, text: "Check-in: Jane Smith" },
  { id: 3, text: "Payment received: $225 from Mike B." },
];

export default function AdminDashboard() {
  const [activeSection, setActiveSection] = useState('Dashboard');
  // Dashboard
  const [dashboardMetrics, setDashboardMetrics] = useState({
    revenue: 15000,
    totalBookings: 250,
    occupancy: 85,
    checkins: 15,
    monthlyRevenue: [2000, 2500, 2200, 2800, 3200, 2300],
    monthlyLabels: ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    recentActivity: [
      { id: 1, type: 'Booking', content: 'John Doe booked Deluxe Room.' },
      { id: 2, type: 'Check-in', content: 'Sarah Lee checked in.' },
      { id: 3, type: 'Cancellation', content: 'Mike Brown cancelled Standard Room.' },
    ]
  });
  // Bookings
  const [bookings, setBookings] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(true);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingFilters, setBookingFilters] = useState({
    status: '', roomType: '', date: ''
  });
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    guest: '', room: '', checkIn: '', checkOut: '', status: 'Confirmed'
  });
  // Property/Rooms
  const [rooms, setRooms] = useState([]);
  const [propertyLoading, setPropertyLoading] = useState(true);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [roomForm, setRoomForm] = useState({
    name: '', description: '', photo: '', amenities: '', capacity: '', price: '', status: 'Available'
  });
  const [calendarDate, setCalendarDate] = useState(new Date());
  // Users
  const [users, setUsers] = useState([]);
  const [userLoading, setUserLoading] = useState(true);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showUserHistory, setShowUserHistory] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '', email: '', password: '', role: 'Customer'
  });
  // Payments
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [reportParams, setReportParams] = useState({
    start: '', end: '', status: '', type: ''
  });
  // Marketing/Promotions
  const [promotions, setPromotions] = useState([]);
  const [promoForm, setPromoForm] = useState({
    name: '', code: '', discountType: '', value: '', start: '', end: ''
  });
  // Notifications
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState(DUMMY_NOTIFICATIONS);

  useEffect(() => {
    if (activeSection === 'Dashboard') {
      fetch('/api/hotels/admin-dashboard/monthly-revenue')
        .then(response => {
          if (!response.ok) throw new Error('Network response was not ok');
          return response.json();
        })
        .then(data => {
          setDashboardMetrics(dm => ({
            ...dm,
            monthlyLabels: data.monthlyLabels || dm.monthlyLabels,
            monthlyRevenue: data.monthlyRevenue || dm.monthlyRevenue,
            revenue: data.totalRevenue ?? dm.revenue,
            totalBookings: data.totalBookings ?? dm.totalBookings,
            // Add more updates if your API returns them
          }));
        })
        .catch(error => {
          console.error('Failed to fetch monthly revenue:', error);
        });
    }
  }, [activeSection]);
  // Dashboard Chart
  useEffect(() => {
    if (activeSection !== 'Dashboard') return;
    const canvas = canvasRef.current;
    if (!canvas) return; // Canvas might not be rendered yet

    const ctx = canvas.getContext('2d');

    if (chartRef.current) {
      // update existing chart
      chartRef.current.data.labels = dashboardMetrics.monthlyLabels;
      chartRef.current.data.datasets[0].data = dashboardMetrics.monthlyRevenue;
      chartRef.current.update();
    } else {
      // create a new chart
      chartRef.current = new Chart(ctx, {
        type: 'line',
        data: {
          labels: dashboardMetrics.monthlyLabels,
          datasets: [{
            label: 'Monthly Revenue',
            backgroundColor: '#6366f1',
            borderColor: '#6366f1',
            data: dashboardMetrics.monthlyRevenue,
            fill: false,
            tension: 0.4,
            pointRadius: 5,
            pointHoverRadius: 7,
          }],
        },
        options: {
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        },
      });
    }
  }, [activeSection, dashboardMetrics.monthlyRevenue, dashboardMetrics.monthlyLabels]);

  // API FETCH EXAMPLES
  useEffect(() => {
    // Bookings
    setBookingLoading(true);
    fetch('/api/bookings')
      .then(res => res.json())
      .then(data => setBookings(data))
      .catch(() => {})
      .finally(() => setBookingLoading(false));
    // Property/Rooms
    setPropertyLoading(true);
    fetch('/api/rooms')
      .then(res => res.json())
      .then(data => setRooms(data))
      .catch(() => {})
      .finally(() => setPropertyLoading(false));
    // Users
    setUserLoading(true);
    fetch('/api/users')
      .then(res => res.json())
      .then(data => setUsers(data))
      .catch(() => {})
      .finally(() => setUserLoading(false));
    // Payments
    setPaymentsLoading(true);
    fetch('/api/payments')
      .then(res => res.json())
      .then(data => setPayments(data))
      .catch(() => {})
      .finally(() => setPaymentsLoading(false));
    // Promotions
    fetch('/api/promotions')
      .then(res => res.json())
      .then(data => setPromotions(data))
      .catch(() => {});
  }, []);

  // --- HANDLERS ---

  // Demo: Replace these with POST/DELETE API calls as needed
  const handleCreateBooking = e => {
    e.preventDefault();
    // API POST example
    fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingForm)
    })
      .then(res => res.json())
      .then(newBooking => setBookings(prev => [newBooking, ...prev]));
    setShowBookingModal(false);
  };

  const handleEditBooking = id => {};
  const handleCancelBooking = id => {};
  const handleCheckinCheckout = (id, status) => {};

  const handleFilterBookings = () => {};
  const filteredBookings = bookings.filter(b =>
    (bookingSearch === '' || b.guest.toLowerCase().includes(bookingSearch.toLowerCase())) &&
    (bookingFilters.status === '' || b.status === bookingFilters.status) &&
    (bookingFilters.roomType === '' || b.roomType === bookingFilters.roomType)
  );
  // Room Handlers
  const handleCreateRoom = e => {
    e.preventDefault();
    fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(roomForm)
    })
      .then(res => res.json())
      .then(newRoom => setRooms(prev => [newRoom, ...prev]));
    setShowRoomModal(false);
  };
  // User Handlers
  const handleCreateUser = e => {
    e.preventDefault();
    fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userForm)
    })
      .then(res => res.json())
      .then(newUser => setUsers(prev => [newUser, ...prev]));
    setShowUserModal(false);
  };
  // Promo Handlers
  const handleCreatePromotion = e => {
    e.preventDefault();
    fetch('/api/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(promoForm)
    })
      .then(res => res.json())
      .then(newPromo => setPromotions(prev => [newPromo, ...prev]));
  };

  // ---- RENDERS ----

  const renderSidebar = () => (
    <aside className="sidebar">
      <div className="sidebar-header">
        <FaHome className="sidebar-logo" />
        <span>Hotel Admin</span>
      </div>
      <nav>
        {SIDEBAR_MENU.map(item => (
          <button
            key={item.name}
            className={`sidebar-link ${activeSection === item.name ? 'active' : ''}`}
            onClick={() => setActiveSection(item.name)}
            aria-label={item.name}
          >
            {item.icon}
            <span>{item.name}</span>
          </button>
        ))}
      </nav>
    </aside>
  );

  const renderHeader = () => (
    <header className="main-header">
      <h1>{activeSection}</h1>
      <div className="header-actions">
        <button className="notification-bell" aria-label="Show notifications"
          onClick={() => setShowNotifications(!showNotifications)}
        >
          <FaBell />
          {notifications.length > 0 && <span className="bell-dot">{notifications.length}</span>}
        </button>
        {/* Account/profile can go here */}
      </div>
      {showNotifications && (
        <div className="notifications-dropdown">
          <h4>Notifications</h4>
          <ul>
            {notifications.length === 0 && <li>No new notifications.</li>}
            {notifications.map(n => (
              <li key={n.id}>{n.text}</li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );

  const renderDashboard = () => (
    <div className="dashboard">
      <div className="metrics">
        <div className="metric-card">
          <span className="metric-label">Total Revenue</span>
          <span className="metric-value">${dashboardMetrics.revenue.toLocaleString()}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Total Bookings</span>
          <span className="metric-value">{dashboardMetrics.totalBookings}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Occupancy Rate</span>
          <span className="metric-value">{dashboardMetrics.occupancy}%</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Upcoming Check-ins</span>
          <span className="metric-value">{dashboardMetrics.checkins}</span>
        </div>
      </div>
      <div className="dashboard-visuals">
        <section className="analytics-section">
          <h3>Monthly Revenue</h3>
          <canvas id="monthlyRevenueChart" width="300" height="160" />
        </section>
        <section className="recent-activity">
          <h3>Recent Activity</h3>
          <ul>
            {dashboardMetrics.recentActivity.map(item => (
              <li key={item.id}>
                <span className={`activity-type ${item.type.toLowerCase()}`}>{item.type}:</span>
                {item.content}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );

  const renderBookings = () => (
    <div className="bookings-section">
      <div className="bookings-controls">
        <input
          type="text"
          placeholder="Search Guest"
          value={bookingSearch}
          onChange={e => setBookingSearch(e.target.value)}
        />
        <select
          value={bookingFilters.status}
          onChange={e => setBookingFilters(f => ({ ...f, status: e.target.value }))}
        >
          <option value="">All Statuses</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Checked-in">Checked-in</option>
          <option value="Checked-out">Checked-out</option>
          <option value="Canceled">Canceled</option>
        </select>
        <select
          value={bookingFilters.roomType}
          onChange={e => setBookingFilters(f => ({ ...f, roomType: e.target.value }))}
        >
          <option value="">All Room Types</option>
          <option value="Standard">Standard</option>
          <option value="Deluxe">Deluxe</option>
          <option value="Suite">Suite</option>
        </select>
        <button className="btn-primary" onClick={() => setShowBookingModal(true)}>
          + New Booking
        </button>
      </div>
      <div className="table-scroll">
        <table className="bookings-table">
          <thead>
            <tr>
              <th>Guest Name</th><th>Room Type</th><th>Check-in</th><th>Check-out</th>
              <th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookingLoading && <tr><td colSpan={6}>Loading...</td></tr>}
            {!bookingLoading && filteredBookings.length === 0 &&
              <tr><td colSpan={6}>No bookings found.</td></tr>}
            {filteredBookings.map(b => (
              <tr key={b.id}>
                <td>{b.guest}</td>
                <td>{b.roomType}</td>
                <td>{b.checkIn}</td>
                <td>{b.checkOut}</td>
                <td><span className={`booking-status ${b.status.toLowerCase()}`}>{b.status}</span></td>
                <td>
                  <button onClick={() => handleEditBooking(b.id)}>Edit</button>
                  <button onClick={() => handleCancelBooking(b.id)}>Cancel</button>
                  {b.status === "Confirmed" && <button onClick={() => handleCheckinCheckout(b.id, "Checked-in")}>Check-in</button>}
                  {b.status === "Checked-in" && <button onClick={() => handleCheckinCheckout(b.id, "Checked-out")}>Check-out</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Create Booking Modal */}
      {showBookingModal &&
        <div className="modal">
          <form className="modal-content" onSubmit={handleCreateBooking}>
            <h3>New Booking</h3>
            <label>Guest Name
              <input type="text" value={bookingForm.guest} required
                onChange={e => setBookingForm(f => ({ ...f, guest: e.target.value }))}
              />
            </label>
            <label>Room
              <select value={bookingForm.room} required
                onChange={e => setBookingForm(f => ({ ...f, room: e.target.value }))}
              >
                <option value="">Select Room</option>
                {rooms.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
              </select>
            </label>
            <label>Check-in Date
              <input type="date" value={bookingForm.checkIn} required
                onChange={e => setBookingForm(f => ({ ...f, checkIn: e.target.value }))}
              />
            </label>
            <label>Check-out Date
              <input type="date" value={bookingForm.checkOut} required
                onChange={e => setBookingForm(f => ({ ...f, checkOut: e.target.value }))}
              />
            </label>
            <label>Status
              <select value={bookingForm.status}
                onChange={e => setBookingForm(f => ({ ...f, status: e.target.value }))}
              >
                <option value="Confirmed">Confirmed</option>
                <option value="Checked-in">Checked-in</option>
                <option value="Checked-out">Checked-out</option>
                <option value="Canceled">Canceled</option>
              </select>
            </label>
            <div className="modal-actions">
              <button type="button" onClick={() => setShowBookingModal(false)}>Cancel</button>
              <button className="btn-primary" type="submit">Save</button>
            </div>
          </form>
        </div>
      }
    </div>
  );

  const renderProperty = () => (
    <div className="property-section">
      <div className="property-header">
        <span>Rooms</span>
        <button className="btn-primary" onClick={() => setShowRoomModal(true)}>+ Add New Room</button>
      </div>
      <div className="rooms-list">
        {propertyLoading && <div>Loading rooms...</div>}
        {!propertyLoading && rooms.length === 0 && <div>No rooms available.</div>}
        {rooms.map(room => (
          <div className="room-card" key={room.id}>
            <img src={room.photo || 'https://via.placeholder.com/120x80'} alt={room.name} />
            <div className="room-info">
              <h4>{room.name}</h4>
              <p className="room-desc">{room.description}</p>
              <div className="room-meta">
                <span className="price">${room.price}</span>
                <span className={`room-status ${room.status.toLowerCase().replace(' ', '-')}`}>{room.status}</span>
              </div>
              <div className="room-actions">
                <button>Edit</button>
                <button>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* New Room Modal */}
      {showRoomModal &&
        <div className="modal">
          <form className="modal-content" onSubmit={handleCreateRoom}>
            <h3>Add New Room</h3>
            <label>Room Name
              <input type="text" value={roomForm.name} required
                onChange={e => setRoomForm(f => ({ ...f, name: e.target.value }))}
              />
            </label>
            <label>Description
              <textarea value={roomForm.description} required
                onChange={e => setRoomForm(f => ({ ...f, description: e.target.value }))}
              />
            </label>
            <label>Photo URL
              <input type="url" value={roomForm.photo}
                onChange={e => setRoomForm(f => ({ ...f, photo: e.target.value }))}
              />
            </label>
            <label>Amenities
              <input type="text" value={roomForm.amenities} placeholder="WiFi, AC, etc" required
                onChange={e => setRoomForm(f => ({ ...f, amenities: e.target.value }))}
              />
            </label>
            <label>Capacity
              <input type="number" value={roomForm.capacity} required
                onChange={e => setRoomForm(f => ({ ...f, capacity: e.target.value }))}
              />
            </label>
            <label>Price per Night
              <input type="number" value={roomForm.price} required
                onChange={e => setRoomForm(f => ({ ...f, price: e.target.value }))}
              />
            </label>
            <label>Status
              <select value={roomForm.status}
                onChange={e => setRoomForm(f => ({ ...f, status: e.target.value }))}
              >
                <option>Available</option>
                <option>Occupied</option>
                <option>Under Maintenance</option>
              </select>
            </label>
            <div className="modal-actions">
              <button type="button" onClick={() => setShowRoomModal(false)}>Cancel</button>
              <button className="btn-primary" type="submit">Save</button>
            </div>
          </form>
        </div>
      }
      <div className="availability-calendar">
        <h4>Room Availability Calendar</h4>
        <Calendar value={calendarDate} onChange={setCalendarDate} />
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className="users-section">
      <div className="users-header">
        <span>Users</span>
        <button className="btn-primary" onClick={() => setShowUserModal(true)}>+ Add New User</button>
      </div>
      {userLoading ? <div>Loading users...</div> :
        <div className="table-scroll">
          <table className="users-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>
                    <button className="link" onClick={() => { setSelectedUser(u); setShowUserHistory(true); }}>
                      {u.name}
                    </button>
                  </td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    <button>Edit</button>
                    <button>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
      {/* Add User Modal */}
      {showUserModal &&
        <div className="modal">
          <form className="modal-content" onSubmit={handleCreateUser}>
            <h3>Add New User</h3>
            <label>Name
              <input type="text" value={userForm.name} required
                onChange={e => setUserForm(f => ({ ...f, name: e.target.value }))}
              />
            </label>
            <label>Email
              <input type="email" value={userForm.email} required
                onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))}
              />
            </label>
            <label>Password
              <input type="password" value={userForm.password} required
                onChange={e => setUserForm(f => ({ ...f, password: e.target.value }))}
              />
            </label>
            <label>Role
              <select value={userForm.role}
                onChange={e => setUserForm(f => ({ ...f, role: e.target.value }))}
              >
                <option>Admin</option>
                <option>Staff</option>
                <option>Customer</option>
              </select>
            </label>
            <div className="modal-actions">
              <button type="button" onClick={() => setShowUserModal(false)}>Cancel</button>
              <button className="btn-primary" type="submit">Save</button>
            </div>
          </form>
        </div>
      }
      {/* User Booking History Modal */}
      {showUserHistory && selectedUser &&
        <div className="modal">
          <div className="modal-content">
            <h3>{selectedUser.name}'s Booking History</h3>
            {/* You could fetch or show booking data related to selectedUser */}
            <ul>
              {bookings.filter(b => b.guest === selectedUser.name).map(b => (
                <li key={b.id}>
                  Room: {b.roomType}, From: {b.checkIn} to {b.checkOut}, Status: {b.status}
                </li>
              ))}
            </ul>
            <div className="modal-actions">
              <button type="button" onClick={() => setShowUserHistory(false)}>Close</button>
            </div>
          </div>
        </div>
      }
    </div>
  );

  const renderPayments = () => (
    <div className="payments-section">
      <div className="table-scroll">
        <table className="payments-table">
          <thead>
            <tr>
              <th>Transaction ID</th>
              <th>Guest Name</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paymentsLoading && <tr><td colSpan={6}>Loading payments...</td></tr>}
            {!paymentsLoading && payments.length === 0 && <tr><td colSpan={6}>No payments found.</td></tr>}
            {payments.map(p => (
              <tr key={p.id}>
                <td>{p.transactionId}</td>
                <td>{p.guest}</td>
                <td>${p.amount}</td>
                <td>{p.date}</td>
                <td><span className={`payment-status ${p.status.toLowerCase()}`}>{p.status}</span></td>
                <td>
                  {p.status === 'Completed' &&
                    <button onClick={() => {/* API call for refund */}}>Process Refund</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form className="report-form">
        <h4>Generate Financial Report</h4>
        <label>Date Range
          <input type="date" value={reportParams.start}
            onChange={e => setReportParams(f => ({ ...f, start: e.target.value }))}
          /> -
          <input type="date" value={reportParams.end}
            onChange={e => setReportParams(f => ({ ...f, end: e.target.value }))}
          />
        </label>
        <label>Status
          <select value={reportParams.status}
            onChange={e => setReportParams(f => ({ ...f, status: e.target.value }))}
          >
            <option value="">All</option>
            <option>Completed</option>
            <option>Refunded</option>
            <option>Pending</option>
          </select>
        </label>
        <label>Type
          <select value={reportParams.type}
            onChange={e => setReportParams(f => ({ ...f, type: e.target.value }))}
          >
            <option value="">All</option>
            <option>Booking</option>
            <option>Refund</option>
          </select>
        </label>
        <button className="btn-primary" type="button">Generate Report</button>
      </form>
    </div>
  );

  const renderMarketing = () => (
    <div className="marketing-section">
      <div className="marketing-header">
        <span>Active Promotions & Coupons</span>
      </div>
      <div className="promo-list">
        {promotions.length === 0 && <div>No promotions defined.</div>}
        {promotions.map(p => (
          <div className="promo-item" key={p.id}>
            <div className="promo-main">
              <span className="promo-name">{p.name} <span className="promo-code">{p.code}</span></span>
              <span className={`promo-discount ${p.discountType}`}>{p.discountType} {p.value}</span>
            </div>
            <div className="promo-validity">
              Valid: {p.start} - {p.end}
            </div>
          </div>
        ))}
      </div>
      <form className="promo-form" onSubmit={handleCreatePromotion}>
        <h4>Create New Promotion</h4>
        <label>Promotion Name
          <input type="text" value={promoForm.name} required
            onChange={e => setPromoForm(f => ({ ...f, name: e.target.value }))}
          />
        </label>
        <label>Code
          <input type="text" value={promoForm.code} required
            onChange={e => setPromoForm(f => ({ ...f, code: e.target.value }))}
          />
        </label>
        <label>Discount Type
          <select value={promoForm.discountType} required
            onChange={e => setPromoForm(f => ({ ...f, discountType: e.target.value }))}
          >
            <option value="">Select</option>
            <option value="% off">% off</option>
            <option value="Fixed amount">Fixed amount</option>
          </select>
        </label>
        <label>Value
          <input type="number" value={promoForm.value} required
            onChange={e => setPromoForm(f => ({ ...f, value: e.target.value }))}
          />
        </label>
        <label>Valid From
          <input type="date" value={promoForm.start} required
            onChange={e => setPromoForm(f => ({ ...f, start: e.target.value }))}
          />
        </label>
        <label>Valid To
          <input type="date" value={promoForm.end} required
            onChange={e => setPromoForm(f => ({ ...f, end: e.target.value }))}
          />
        </label>
        <button className="btn-primary" type="submit">Create</button>
      </form>
    </div>
  );

  // ---- MAIN RENDER ----
  return (
    <div className="admin-dashboard">
      {renderSidebar()}
      <div className="main-area">
        {renderHeader()}
        <main>
          {activeSection === "Dashboard" && renderDashboard()}
          {activeSection === "Bookings" && renderBookings()}
          {activeSection === "Property" && renderProperty()}
          {activeSection === "Users" && renderUsers()}
          {activeSection === "Payments" && renderPayments()}
          {activeSection === "Marketing" && renderMarketing()}
        </main>
      </div>
    </div>
  );
}