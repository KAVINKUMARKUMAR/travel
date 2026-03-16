import React, { useEffect, useState } from "react";
import "./AdminUserManagement.css"; // reuse same CSS
import CarBookings from "./CarBookings"; 
import CarProperty from "./CarProperty";
import UserManagement from "./UserManagement";
import CarPayments from "./CarPayments";
import Profile from "./Profile";
import { useNavigate } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// Sidebar menu config
const menu = [
  { label: "Dashboard", icon: "" },
  { label: "Bookings", icon: "" },
  { label: "Cars", icon: "" },     // ✅ changed
  { label: "User", icon: "" },
  { label: "Payments", icon: "" },
  { label: "Profile", icon: "" },
];

function RevenueChart({ labels = [], data = [] }) {
  if (!labels.length) {
    return (
      <div className="chart-wrap">
        <div className="chart-title">Monthly Income</div>
        <p>No data available</p>
      </div>
    );
  }

  const chartData = {
    labels,
    datasets: [
      {
        label: "Monthly Revenue (₹)",
        data,
        backgroundColor: "rgba(54, 162, 235, 0.6)",
        borderColor: "rgba(54, 162, 235, 1)",
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "Monthly Revenue" },
      tooltip: {
        callbacks: {
          label: function (tooltipItem) {
            const value = tooltipItem.raw;
            return `₹${value.toLocaleString()}`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function (value) {
            return `₹${value}`;
          },
        },
      },
    },
  };

  return (
    <div className="chart-wrap" style={{ width: "100%", background: "#fff", padding: "10px", borderRadius: "8px" , margin: 0,}}>
      <Bar data={chartData} options={options} />
    </div>
  );
}

function NotificationToast({ message, onClose }) {
  useEffect(() => {
    if (message) {
      const timer = setTimeout(onClose, 5000);
      return () => clearTimeout(timer);
    }
  }, [message, onClose]);

  if (!message) return null;
  return <div className="notification-toast">{message}</div>;
}

function DashboardSummary({ stats }) {
  if (!stats) return <p>Loading stats...</p>;
  return (
    <div className="dashboard-summary">
      <SummaryBox title="Total Revenue" value={`₹${stats.totalRevenue ?? 0}`} />
      <SummaryBox title="Total Bookings" value={stats.totalBookings ?? 0} />
      <SummaryBox title="Available Cars" value={stats.availableCars ?? 0} />
      <SummaryBox title="Average Booking" value={`₹${stats.averageBookingValue ?? 0}`} />
    </div>
  );
}


function SummaryBox({ title, value }) {
  return (
    <div className="summary-box rice-animate">
      <div className="summary-title">{title}</div>
      <div className="summary-value">{value}</div>
    </div>
  );
}

function RecentActivities({ activities = [] }) {
  if (!activities.length) return <p>No recent activities found.</p>;
  return (
    <div className="recent-activities">
      <div className="recent-heading">Recent Activities</div>
      {activities.map((act, idx) => (
        <div key={idx} className="recent-activity rice-animate">
          {act}
        </div>
      ))}
    </div>
  );
}

export default function CarAdminUserManagement() {
  const [sidebarSelected, setSidebarSelected] = useState("Dashboard");
  const [stats, setStats] = useState(null);
  const [monthlyLabels, setMonthlyLabels] = useState([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [notification, setNotification] = useState("");
  const [occupancy, setOccupancy] = useState(85);
  const [upcoming, setUpcoming] = useState(3);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  // disable back navigation
  useEffect(() => {
    if (token) {
      const handlePopState = () => window.history.go(1);
      window.history.pushState(null, null, window.location.href);
      window.addEventListener("popstate", handlePopState);
      return () => window.removeEventListener("popstate", handlePopState);
    }
  }, [token]);

  useEffect(() => {
    if (sidebarSelected !== "Dashboard") return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Authentication token not found. Please login.");
        const headers = { Authorization: `Token ${token}` };

        // ✅ Car API endpoints
        const statsRes = await fetch("http://localhost:8000/api/cars/admin-stats/", { headers });
        if (statsRes.status === 401) throw new Error("Unauthorized - please login again.");
        if (!statsRes.ok) throw new Error(`Failed to fetch stats: ${statsRes.status}`);
        const statsData = await statsRes.json();
        setStats(statsData);

        const revenueRes = await fetch("http://localhost:8000/api/cars/admin-dashboard/monthly-revenue/", { headers });
        if (!revenueRes.ok) throw new Error(`Monthly revenue fetch failed: ${revenueRes.status}`);
        const revenueData = await revenueRes.json();
        setMonthlyLabels(revenueData.monthlyLabels || []);
        setMonthlyRevenue(revenueData.monthlyRevenue || []);

        const alertsRes = await fetch("http://localhost:8000/api/cars/admin/alerts/", { headers });
        if (!alertsRes.ok) throw new Error(`Alerts fetch failed: ${alertsRes.status}`);
        const alertsData = await alertsRes.json();
        setRecentActivities(alertsData.alerts || []);
      } catch (err) {
        console.error("Error fetching car admin dashboard data:", err);
        setError(err.message || "Unknown error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [sidebarSelected]);

  useEffect(() => {
    if (recentActivities.length) {
      setNotification(recentActivities[0]);
    }
  }, [recentActivities]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  return (
    <div className="admin-dashboard-root" style={{ display: "flex", minHeight: "100vh" }}>
      {/* Sidebar */}
      <aside className="sidebar" style={{ width: 220 }}>
        <h1 className="sidebar-heading">Car Rental Panel</h1>
        <nav>
          {menu.map((m) => (
            <div
              key={m.label}
              className={`sidebar-item${sidebarSelected === m.label ? " active" : ""}`}
              onClick={() => setSidebarSelected(m.label)}
              style={{ cursor: "pointer" }}
            >
              <span className="sidebar-icon">{m.icon}</span> <span>{m.label}</span>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <div className="admin-content" style={{ flex: 1, padding: 20 }}>
        {sidebarSelected === "Dashboard" && (
          <>
            <header className="top-navbar">
              <div className="nav-title">Dashboard</div>
              <nav className="nav-tabs">
                <span
                  className="nav-tab"
                  onClick={() => navigate("/admin-user-management")}
                  style={{ cursor: "pointer" }}
                >
                  Hotels
                </span>
                <span className="nav-tab" onClick={() => navigate("/admin/flights")}>
                  Flights
                </span>
                <span className="nav-tab selected">Car Rental</span>
              </nav>
              <div
                className="nav-notification"
                style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                onClick={handleLogout}
              >
                <img
                  src="http://localhost:8000/media/icons/turn-off.png"
                  alt="Logout Icon"
                  style={{ width: 20, height: 20 }}
                />
                {notification && <span className="notification-dot"></span>}
              </div>
            </header>

            <NotificationToast message={notification} onClose={() => setNotification("")} />

            {loading && <p>Loading dashboard data...</p>}
            {error && <p>Error: {error}</p>}
            {!loading && !error && (
              <>
                <DashboardSummary stats={stats} occupancy={occupancy} upcoming={upcoming} />
                <div className="dashboard-main-row" style={{ display: "flex", gap: 20 }}>
                  <RevenueChart labels={monthlyLabels} data={monthlyRevenue} />
                  <RecentActivities activities={recentActivities} />
                </div>
              </>
            )}
          </>
        )}
        {sidebarSelected === "Profile" && <Profile />}
        {sidebarSelected === "Bookings" && <CarBookings />}
        {sidebarSelected === "Cars" && <CarProperty />}
        {sidebarSelected === "User" && <UserManagement />}
        {sidebarSelected === "Payments" && <CarPayments />}
      </div>
    </div>
  );
}
