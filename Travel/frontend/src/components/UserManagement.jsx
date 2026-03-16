import React, { useEffect, useState } from "react";
// Import the floating label/grid CSS from earlier!

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    role: "customer",
  });
  const [editIdx, setEditIdx] = useState(null);
  const [editData, setEditData] = useState({});
  const [error, setError] = useState(null);

  const token = localStorage.getItem("token");
  const headers = { Authorization: `Token ${token}`, "Content-Type": "application/json" };

  // --- Initial fetch of users ---
  useEffect(() => {
    fetch("http://localhost:8000/api/users/", { headers })
      .then((res) => res.json())
      .then(setUsers)
      .catch((err) => setError("Error fetching users"));
  }, []);

  // --- Handle add new user form changes ---
  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // --- Handle add new user POST ---
  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.username || !formData.email || !formData.password) {
      setError("All fields required");
      return;
    }

    const payload = {
      username: formData.username,
      email: formData.email,
      password: formData.password,
      is_staff: formData.role === "admin" || formData.role === "staff",
      is_superuser: formData.role === "admin",
    };

    fetch("http://localhost:8000/api/users/", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const user = await res.json();
        if (!res.ok) throw new Error(user.detail || user.error || "Add failed");
        setUsers((prev) => [...prev, user]);
        setShowForm(false);
        setFormData({ username: "", email: "", password: "", role: "customer" });
      })
      .catch((err) => setError(err.message));
  };

  // --- Handle start edit ---
  const handleEdit = (idx) => {
    setEditIdx(idx);
    const u = users[idx];
    setEditData({
      username: u.username,
      email: u.email,
      password: "",
      role: u.is_superuser ? "admin" : u.is_staff ? "staff" : "customer",
    });
  };

  // --- Edit form handlers ---
  const handleEditChange = (e) => {
    setEditData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // --- PATCH user ---
  const handleUpdate = (user, idx) => {
    setError(null);
    const payload = {
      username: editData.username,
      email: editData.email,
      is_staff: editData.role === "admin" || editData.role === "staff",
      is_superuser: editData.role === "admin",
    };
    if (editData.password) payload.password = editData.password;

    fetch(`http://localhost:8000/api/users/${user.id}/`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const updated = await res.json();
        if (!res.ok) throw new Error(updated.detail || updated.error || "Update failed");
        setUsers((prev) =>
          prev.map((u, i) => (i === idx ? { ...u, ...updated } : u))
        );
        setEditIdx(null);
      })
      .catch((err) => setError(err.message));
  };

  // --- Cancel edit ---
  const handleCancelEdit = () => {
    setEditIdx(null);
    setError(null);
  };

  return (
    <div style={{paddingTop: "105px"}}>
      <button className="btn-primary" style={{ marginBottom: 20, marginLeft: 1130,  }} onClick={() => setShowForm((f) => !f)}>
        Add New User
      </button>

      {showForm && (
        <form onSubmit={handleSubmit} className="form-container" style={{ maxWidth: 500, marginBottom: 30 }}>
          {error && <p className="error-text">{error}</p>}

          <div className="form-group">
            <input
              name="username"
              id="add_username"
              placeholder=" "
              value={formData.username}
              onChange={handleChange}
              required
            />
            <label htmlFor="add_username">Username</label>
          </div>
          <div className="form-group">
            <input
              name="email"
              id="add_email"
              type="email"
              placeholder=" "
              value={formData.email}
              onChange={handleChange}
              required
            />
            <label htmlFor="add_email">Email</label>
          </div>
          <div className="form-group">
            <input
              name="password"
              id="add_password"
              type="password"
              placeholder=" "
              value={formData.password}
              onChange={handleChange}
              required
            />
            <label htmlFor="add_password">Password</label>
          </div>
          <div className="form-group">
            <select name="role" id="add_role" value={formData.role} onChange={handleChange} required>
              <option value="customer">Customer</option>
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
            </select>
            <label htmlFor="add_role">Role</label>
          </div>
          <button type="submit" className="btn-primary">Save User</button>
        </form>
      )}

      <h3 style={{ fontWeight: 600, margin: "16px 0 6px" }}>User List</h3>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#f7fafb", textAlign: "left" }}>
            <th style={{ padding: "10px" }}>S.No</th>
            <th style={{ padding: "10px" }}>Username</th>
            <th style={{ padding: "10px" }}>Email</th>
            <th style={{ padding: "10px" }}>Password</th>
            <th style={{ padding: "10px" }}>Role</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u, idx) =>
            editIdx === idx ? (
              <tr key={u.id} style={{ background: "#f4f8ff" }}>
                <td style={{ padding: "8px" }}>{idx + 1}</td>
                <td style={{ padding: "8px" }}>
                  <input
                    value={editData.username}
                    name="username"
                    onChange={handleEditChange}
                    style={{
                      width: "100%",
                      minWidth: 70,
                      backgroundColor: "#fff",
                      border: "none",
                      outline: "none",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                      padding: "6px 8px",
                      borderRadius: "4px"
                    }}
                  />
                </td>
                  
                <td style={{ padding: "8px" }}>
                  <input
                    value={editData.email}
                    name="email"
                    type="email"
                    onChange={handleEditChange}
                    style={{
                      width: "100%",
                      minWidth: 110,
                      backgroundColor: "#fff",
                      border: "none",
                      outline: "none",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                      padding: "6px 8px",
                      borderRadius: "4px"
                    }}
                  />
                </td>
                  
                <td style={{ padding: "8px" }}>
                  <input
                    value={editData.password}
                    name="password"
                    type="password"
                    placeholder="New password"
                    autoComplete="new-password"
                    onChange={handleEditChange}
                    style={{
                      width: "100px",
                      backgroundColor: "#fff",
                      border: "none",
                      outline: "none",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                      padding: "6px 8px",
                      borderRadius: "4px"
                    }}
                  />
                </td>
                  
                <td style={{ padding: "8px" }}>
                  <select
                    name="role"
                    value={editData.role}
                    onChange={handleEditChange}
                    style={{
                      backgroundColor: "#fff",
                      border: "none",
                      outline: "none",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                      padding: "6px 8px",
                      borderRadius: "4px",
                      width: "100%"
                    }}
                  >
                    <option value="customer">Customer</option>
                    <option value="admin">Admin</option>
                    <option value="staff">Staff</option>
                  </select>
                </td>

                <td>
                  <button
                    className="btn-secondary"
                    style={{
                      marginRight: 5,
                      border: "none",
                      outline: "none",
                      backgroundColor: "#6c757d", // bootstrap secondary color
                      color: "#fff",
                      padding: "6px 12px",
                      borderRadius: "4px",
                      cursor: "pointer"
                    }}
                    onClick={() => handleUpdate(u, idx)}
                  >
                    Save
                  </button>
                  
                  <button
                    className="btn-secondary"
                    type="button"
                    style={{
                      border: "none",
                      outline: "none",
                      backgroundColor: "#6c757d",
                      color: "#fff",
                      padding: "6px 12px",
                      borderRadius: "4px",
                      cursor: "pointer"
                    }}
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </button>

                </td>
              </tr>
            ) : (
              <tr key={u.id}>
                <td style={{ padding: "8px" }}>{idx + 1}</td>
                <td style={{ padding: "8px" }}>{u.username}</td>
                <td style={{ padding: "8px" }}>{u.email}</td>
                <td style={{ padding: "8px" }}>•••••••</td>
                <td style={{ padding: "8px" }}>
                  {u.is_superuser ? "Admin" : u.is_staff ? "Staff" : "Customer"}
                </td>
                <td>
                  <button className="btn-secondary" style={{
                      marginRight: 5,
                      border: "none",
                      outline: "none",
                      backgroundColor: "#6c757d", // bootstrap secondary color
                      color: "#fff",
                      padding: "6px 12px",
                      borderRadius: "4px",
                      cursor: "pointer"
                    }} type="button" onClick={() => handleEdit(idx)}>Edit</button>
                </td>
              </tr>
            )
          )}
        </tbody>
      </table>
    </div>
  );
}
