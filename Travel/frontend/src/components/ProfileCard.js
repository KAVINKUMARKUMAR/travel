import React, { useState, useEffect } from "react";

export default function ProfileCard() {
  const [user, setUser] = useState({
    name: "John Doe",
    email: "john@example.com",
    bio: "Frontend Developer passionate about design and UX.",
    photo: null,
  });

  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState(user);
  const [previewPhoto, setPreviewPhoto] = useState(null);

  useEffect(() => {
    setFormData(user);
    setPreviewPhoto(user.photo);
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewPhoto(reader.result);
      setFormData((prev) => ({ ...prev, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    setUser(formData);
    setEditMode(false);
  };

  const handleCancel = () => {
    setFormData(user);
    setPreviewPhoto(user.photo);
    setEditMode(false);
  };

  return (
    <div style={styles.card}>
      <div style={styles.photoContainer}>
        <img
          src={
            previewPhoto ||
            "https://via.placeholder.com/150?text=Upload+Photo"
          }
          alt="Profile"
          style={styles.photo}
        />
        {editMode && (
          <label style={styles.uploadLabel}>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              style={{ display: "none" }}
            />
            <span style={styles.uploadText}>Change Photo</span>
          </label>
        )}
      </div>

      <div style={styles.details}>
        <div style={styles.row}>
          <label style={styles.label}>Name:</label>
          {editMode ? (
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              style={styles.input}
              placeholder="Enter your full name"
            />
          ) : (
            <span style={styles.text}>{user.name}</span>
          )}
        </div>

        <div style={styles.row}>
          <label style={styles.label}>Email:</label>
          {editMode ? (
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              style={styles.input}
              placeholder="Enter your email"
            />
          ) : (
            <span style={styles.text}>{user.email}</span>
          )}
        </div>

        <div style={styles.row}>
          <label style={styles.label}>Bio:</label>
          {editMode ? (
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              rows={4}
              style={styles.textarea}
              placeholder="Tell us about yourself"
            />
          ) : (
            <p style={{ ...styles.text, whiteSpace: "pre-wrap" }}>{user.bio}</p>
          )}
        </div>
      </div>

      <div style={styles.buttons}>
        {editMode ? (
          <>
            <button onClick={handleSave} style={styles.buttonSave}>
              Save
            </button>
            <button onClick={handleCancel} style={styles.buttonCancel}>
              Cancel
            </button>
          </>
        ) : (
          <button onClick={() => setEditMode(true)} style={styles.buttonEdit}>
            Edit Profile
          </button>
        )}
      </div>
    </div>
  );
}

const styles = {
  card: {
    maxWidth: 450,
    margin: "3rem auto",
    padding: 32,
    backgroundColor: "#fafafa",
    borderRadius: 16,
    boxShadow:
      "0 4px 8px rgba(0,0,0,0.1), 0 6px 20px rgba(0,0,0,0.1)",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    color: "#333",
    textAlign: "center",
  },

  photoContainer: {
    position: "relative",
    marginBottom: 30,
  },

  photo: {
    width: 160,
    height: 160,
    borderRadius: "50%",
    objectFit: "cover",
    border: "5px solid #ffd700",
    boxShadow: "0 4px 12px rgba(255, 198, 0, 0.4)",
    transition: "transform 0.3s ease",
  },

  uploadLabel: {
    display: "inline-block",
    marginTop: 12,
    padding: "8px 20px",
    backgroundColor: "#ffd700",
    borderRadius: 30,
    fontWeight: "600",
    cursor: "pointer",
    userSelect: "none",
    boxShadow: "0 2px 8px rgba(255, 198, 0, 0.6)",
    transition: "background-color 0.3s",
  },

  uploadText: {
    color: "#444",
    fontSize: 14,
  },

  details: {
    textAlign: "left",
    marginTop: 10,
  },

  row: {
    marginBottom: 20,
  },

  label: {
    fontWeight: "700",
    fontSize: 15,
    marginBottom: 6,
    display: "block",
    color: "#444",
  },

  text: {
    fontSize: 17,
    color: "#222",
  },

  input: {
    width: "100%",
    padding: "10px 14px",
    fontSize: 15,
    borderRadius: 8,
    border: "1.8px solid #ddd",
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.3s",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  },

  textarea: {
    width: "100%",
    padding: "12px 14px",
    fontSize: 15,
    borderRadius: 8,
    border: "1.8px solid #ddd",
    outline: "none",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    transition: "border-color 0.3s",
    resize: "vertical",
  },

  buttons: {
    marginTop: 30,
    textAlign: "center",
  },

  buttonEdit: {
    backgroundColor: "#ffd700",
    color: "#333",
    fontWeight: "700",
    border: "none",
    borderRadius: 50,
    padding: "14px 48px",
    fontSize: 16,
    cursor: "pointer",
    boxShadow: "0 5px 10px rgba(255, 198, 0, 0.7)",
    transition: "all 0.3s ease",
  },

  buttonSave: {
    backgroundColor: "#4caf50",
    color: "#fff",
    fontWeight: "700",
    border: "none",
    borderRadius: 50,
    padding: "14px 48px",
    fontSize: 16,
    cursor: "pointer",
    marginRight: 15,
    boxShadow: "0 5px 15px rgba(76, 175, 80, 0.7)",
    transition: "all 0.3s ease",
  },

  buttonCancel: {
    backgroundColor: "#f44336",
    color: "#fff",
    fontWeight: "700",
    border: "none",
    borderRadius: 50,
    padding: "14px 48px",
    fontSize: 16,
    cursor: "pointer",
    boxShadow: "0 5px 15px rgba(244, 67, 54, 0.7)",
    transition: "all 0.3s ease",
  },
};
