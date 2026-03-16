import React, { useEffect, useState } from "react";
import "./CarPayments.css";

export default function CarPayments() {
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

  // === Fetch payments from car_rental backend ===
  const fetchPayments = () => {
    setLoading(true);
    setError("");

    const query = new URLSearchParams();
    if (filters.from) query.append("from", filters.from);
    if (filters.to) query.append("to", filters.to);
    if (filters.status) query.append("status", filters.status);

    // If no filters → backend will return all payments
    fetch(`http://localhost:8000/api/cars/payments/?${query.toString()}`, { headers })
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        setPayments(data);
      })
      .catch((err) => {
        console.error("Error fetching payments:", err);
        setError("Failed to load payments");
      })
      .finally(() => setLoading(false));
  };

  // === Load all payments on mount ===
  useEffect(() => {
    fetchPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // === Handle input changes ===
  const handleChange = (e) => {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // === Apply filter ===
  const handleFilter = (e) => {
    e.preventDefault();
    fetchPayments();
  };

  // === Clear all filters & load all ===
  const handleClearFilters = () => {
    setFilters({ from: "", to: "", status: "" });
    setTimeout(fetchPayments, 0); // ensure state update before fetch
  };

  return (
    <div>
      <h2 style={{ marginBottom: "10px" }}>Car Payments</h2>
      <h3 style={{ marginBottom: "20px" }}>Generate Car Rental Financial Report</h3>

      {/* Filter Form */}
      <form
        onSubmit={handleFilter}
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          alignItems: "flex-end",
          marginBottom: "20px",
          marginLeft: 618,
        }}
      >
        <div>
          <label
            style={{
              fontSize: "14px",
              fontWeight: 500,
              display: "block",
              marginBottom: "4px",
              color: "#333"
            }}
          >
            From:
          </label>
          <input
            type="date"
            name="from"
            value={filters.from}
            onChange={handleChange}
            style={{
              background: "#fff",
              border: "none",
              outline: "none",
              padding: "8px 12px",
              borderRadius: "6px",
              fontSize: "14px",
              color: "#333",
              boxShadow: "0 0 0 1px #ddd",
              transition: "all 0.3s ease"
            }}
          />
        </div>
          
        <div>
          <label
            style={{
              fontSize: "14px",
              fontWeight: 500,
              display: "block",
              marginBottom: "4px",
              color: "#333"
            }}
          >
            To:
          </label>
          <input
            type="date"
            name="to"
            value={filters.to}
            onChange={handleChange}
            style={{
              background: "#fff",
              border: "none",
              outline: "none",
              padding: "8px 12px",
              borderRadius: "6px",
              fontSize: "14px",
              color: "#333",
              boxShadow: "0 0 0 1px #ddd",
              transition: "all 0.3s ease"
            }}
          />
        </div>
          
        <div>
          <label
            style={{
              fontSize: "14px",
              fontWeight: 500,
              display: "block",
              marginBottom: "4px",
              color: "#333"
            }}
          >
            Status:
          </label>
          <select
            name="status"
            value={filters.status}
            onChange={handleChange}
            style={{
              background: "#fff",
              border: "none",
              outline: "none",
              padding: "8px 12px",
              borderRadius: "6px",
              fontSize: "14px",
              color: "#333",
              boxShadow: "0 0 0 1px #ddd",
              transition: "all 0.3s ease"
            }}
          >
            <option value="">All</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>
          
        <button
          type="submit"
          style={{
            border: "none",
            borderRadius: "6px",
            padding: "6px 14px",
            fontSize: "14px",
            cursor: "pointer",
            background: "#2b6cb0",
            color: "#fff",
            transition: "all 0.25s ease",
            height:'30px',
          }}
        >
          Filter
        </button>
      
        <button
          type="button"
          onClick={handleClearFilters}
          style={{
            border: "none",
            borderRadius: "6px",
            padding: "6px 14px",
            fontSize: "14px",
            cursor: "pointer",
            background: "#718096",
            color: "#fff",
            transition: "all 0.25s ease",
            height:'30px',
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
            <th>User Name</th>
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
                <td>{p.user_name || "N/A"}</td>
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
