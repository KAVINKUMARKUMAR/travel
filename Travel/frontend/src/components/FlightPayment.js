import React, { useEffect, useState } from "react";
import "./CarPayments.css";
export default function FlightPayments() {
  const [payments, setPayments] = useState([]);
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    status: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");
  const headers = { Authorization: `Token ${token}` };

  // === Fetch flight payments ===
  const fetchPayments = () => {
    setLoading(true);
    setError("");

    const query = new URLSearchParams();
    if (filters.from) query.append("from", filters.from);
    if (filters.to) query.append("to", filters.to);
    if (filters.status) query.append("status", filters.status);

    fetch(`http://localhost:8000/api/flights/flights/payments/?${query.toString()}`, { headers })
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        setPayments(data);
      })
      .catch((err) => {
        console.error("Error fetching flight payments:", err);
        setError("Failed to load payments");
      })
      .finally(() => setLoading(false));
  };

  // === Load on mount ===
  useEffect(() => {
    fetchPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // === Handle filter input changes ===
  const handleChange = (e) => {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // === Apply filters ===
  const handleFilter = (e) => {
    e.preventDefault();
    fetchPayments();
  };

  // === Clear filters ===
  const handleClearFilters = () => {
    setFilters({ from: "", to: "", status: "" });
    setTimeout(fetchPayments, 0);
  };

  return (
    <div>
      <h2 style={{ marginBottom: "10px" }}>Flight Payments</h2>
      <h3 style={{ marginBottom: "20px" }}>Generate Financial Report</h3>

      {/* Filter Form */}
      <form
        onSubmit={handleFilter}
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          alignItems: "flex-end",
          marginBottom: "20px"
        }}
      >
        <div>
          <label>From: </label>
          <input
            type="date"
            name="from"
            value={filters.from}
            onChange={handleChange}
          />
        </div>
        <div>
          <label>To: </label>
          <input
            type="date"
            name="to"
            value={filters.to}
            onChange={handleChange}
          />
        </div>
        <div>
          <label>Status: </label>
          <select
            name="status"
            value={filters.status}
            onChange={handleChange}
          >
            <option value="">All</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        <button
          type="submit"
          style={{ padding: "4px 12px", background: "#2b6cb0", color: "#fff" }}
        >
          Filter
        </button>
        <button
          type="button"
          onClick={handleClearFilters}
          style={{
            padding: "4px 12px",
            background: "#718096",
            color: "#fff"
          }}
        >
          Clear Filters
        </button>
      </form>

      {/* Loading / Error */}
      {loading && <p>Loading payments...</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {/* Data Table */}
      <table
        border="1"
        cellPadding="8"
        style={{ width: "100%", borderCollapse: "collapse" }}
      >
        <thead style={{ background: "#f5f5f5" }}>
          <tr>
            <th>ID</th>
            <th>Payment ID</th>
            <th>Passenger Name</th>
            <th>Amount</th>
            <th>Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {payments.length === 0 ? (
            <tr>
              <td colSpan="6" style={{ textAlign: "center" }}>
                No payments found
              </td>
            </tr>
          ) : (
            payments.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.payment_code || "N/A"}</td>
                <td>{p.passenger_name || "N/A"}</td>
                <td>₹{p.amount}</td>
                <td>
                  {p.payment_date
                    ? new Date(p.payment_date).toLocaleDateString()
                    : "N/A"}
                </td>
                <td style={{ textTransform: "capitalize" }}>{p.status}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
