import React, { useEffect, useState } from "react";
import "./AdminUserManagement.css";
import Bookings from "./FlightBookings";
import Property from "./FlightProperty";
import UserManagement from "./UserManagement";
import Payments from "./FlightPayment";
import Profile from "./Profile";
import { useNavigate } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// Sidebar menu config
const menu = [
  { label: "Dashboard", icon: "" },
  { label: "Bookings", icon: "" },
  { label: "Flights", icon: "" },
  { label: "User", icon: "" },
  { label: "Payments", icon: "" },
  { label: "Profile", icon: "" },
];

// Chart using Chart.js (Flights)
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
    labels: labels,
    datasets: [
      {
        label: "Monthly Revenue (₹)",
        data: data,
        backgroundColor: "rgba(255, 99, 132, 0.6)", // Flight color style
        borderColor: "rgba(255, 99, 132, 1)",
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
      y: { beginAtZero: true, ticks: { callback: v => `₹${v}` } },
    },
  };
  return (
    <div
      className="chart-wrap"
      style={{ width: "100%", background: "#fff", padding: "10px", borderRadius: "8px" }}
    >
      <Bar data={chartData} options={options} />
    </div>
  );
}

// Notification/Toast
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

// Dashboard Summary Cards
function DashboardSummary({ stats }) {
  if (!stats) return <p>Loading stats...</p>;
  return (
    <div className="dashboard-summary">
      <SummaryBox title="Total Revenue" value={`₹${stats.totalRevenue ?? 0}`} />
      <SummaryBox title="Total Bookings" value={stats.totalBookings ?? 0} />
      <SummaryBox title="Total Users" value={stats.totalUsers ?? 0} />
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
        <div key={idx} className="recent-activity rice-animate">{act}</div>
      ))}
    </div>
  );
}

// --- Main Flights Admin Dashboard ---
export default function FlightAdminDashboard() {
  const [sidebarSelected, setSidebarSelected] = useState("Dashboard");
  const [stats, setStats] = useState(null);
  const [monthlyLabels, setMonthlyLabels] = useState([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [notification, setNotification] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (sidebarSelected !== "Dashboard") return;
    if (!localStorage.getItem("token")) {
      localStorage.setItem("token", "0697a9dc83d4c9de20bc500bd48c77f006acbec2");
    }
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Token ${token}` };

        // === Fetch stats from flight app ===
        const statsRes = await fetch("http://localhost:8000/api/flights/flights/admin-stats/", { headers });
        if (!statsRes.ok) throw new Error(`Failed to fetch stats: ${statsRes.status}`);
        setStats(await statsRes.json());

        // === Fetch monthly revenue ===
        const revenueRes = await fetch("http://localhost:8000/api/flights/flights/admin-dashboard/monthly-revenue/", { headers });
        if (!revenueRes.ok) throw new Error(`Monthly revenue fetch failed: ${revenueRes.status}`);
        const revenueData = await revenueRes.json();
        setMonthlyLabels(revenueData.monthlyLabels || []);
        setMonthlyRevenue(revenueData.monthlyRevenue || []);

        // === Fetch alerts ===
        const alertsRes = await fetch("http://localhost:8000/api/flights/flights/admin/alerts/", { headers });
        if (!alertsRes.ok) throw new Error(`Alerts fetch failed: ${alertsRes.status}`);
        const alertsData = await alertsRes.json();
        setRecentActivities(alertsData.alerts || []);
      } catch (err) {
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
        <h1 className="sidebar-heading">Flight Panel</h1>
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
                <span className="nav-tab selected">Flights</span>
                <span className="nav-tab" onClick={() => navigate("/admin/cars")}>
                  Car Rental
                </span>
              </nav>
              <div
                className="nav-notification"
                style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                onClick={handleLogout}  // Make whole div clickable or just icon if you prefer
              >
                <img
                  src="http://localhost:8000/media/icons/turn-off.png" // your actual icon URL
                  alt="Logout Icon"
                  style={{ width: 20, height: 20 }}
                />
                {/* Remove the Logout button text */}
                {notification && <span className="notification-dot"></span>}
              </div>
            </header>
            <NotificationToast message={notification} onClose={() => setNotification("")} />
            {loading && <p>Loading dashboard data...</p>}
            {error && <p>Error: {error}</p>}
            {!loading && !error && (
              <>
                <DashboardSummary stats={stats} />
                <div className="dashboard-main-row" style={{ display: "flex", gap: 20 }}>
                  <RevenueChart labels={monthlyLabels} data={monthlyRevenue} />
                  <RecentActivities activities={recentActivities} />
                </div>
              </>
            )}
          </>
        )}

        {sidebarSelected === "Bookings" && <Bookings />}
        {sidebarSelected === "Flights" && <Property />}
        {sidebarSelected === "User" && <UserManagement />}
        {sidebarSelected === "Payments" && <Payments />}
        {sidebarSelected === "Profile" && <Profile />}
      </div>
    </div>
  );
}
