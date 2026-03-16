import React, { useState, useEffect, useRef } from "react";

const DEFAULT_PROFILE_PIC =
  "https://via.placeholder.com/80?text=User";
const DEFAULT_PROFILE_PIC_URL =
  "http://localhost:8000/media/default/vecteezy_profile-flat-icon-symbol_47398976.jpg";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState(null);
  const [profileImageFile, setProfileImageFile] = useState(null);

  const inputFileRef = useRef(null);

  // For live time display
  const [dateTime, setDateTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch user profile on mount
  useEffect(() => {
    fetch("http://localhost:8000/api/user/profile/", {
      headers: {
        Authorization: `Token ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch user data");
        return res.json();
      })
      .then((data) => {
        console.log("Profile API data:", data);

        // Extract profile object if available
        const profile = data.profile || {};

        // Map backend (nested snake_case) → frontend (flat camelCase)
        const mappedUser = {
          ...data,
          profilePicUrl: profile.profile_image || "",
          firstName: profile.first_name || data.first_name || "",
          lastName: profile.last_name || data.last_name || "",
          gender: profile.gender || "",
          country: profile.country || "",
          language: profile.language || "",
          email: data.email || "",
        };

        setUser(mappedUser);

        setFormData({
          firstName: mappedUser.firstName,
          lastName: mappedUser.lastName,
          email: mappedUser.email,
          gender: mappedUser.gender,
          country: mappedUser.country,
          language: mappedUser.language,
        });

        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading && !editing) return <div>Loading profile...</div>;
  if (error) return <div style={{ color: "red" }}>Error: {error}</div>;

  const timeString = dateTime.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateString = dateTime.toLocaleDateString();
  const yearString = dateTime.getFullYear();

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle save/edit toggle
  const handleEditToggle = async () => {
    if (editing) {
      try {
        setLoading(true);

        const updateForm = new FormData();
        Object.entries(formData).forEach(([key, val]) => {
          updateForm.append(key, val ?? "");
        });
        if (profileImageFile) {
          updateForm.append("profile.profile_image", profileImageFile);
        }

        const isFirstTimeFill =
          !user.firstName && !user.lastName && !user.gender;

        const method = isFirstTimeFill ? "POST" : "PUT";

        const res = await fetch(
          "http://localhost:8000/api/user/profile/",
          {
            method,
            headers: {
              Authorization: `Token ${localStorage.getItem("token")}`,
            },
            body: updateForm,
          }
        );

        const updatedUserData = await res.json();

        if (!res.ok) {
          setError(JSON.stringify(updatedUserData));
          return;
        }

        // Re-map updated data
        const profile = updatedUserData.profile || {};
        const mappedUpdatedUser = {
          ...updatedUserData,
          profilePicUrl: profile.profile_image || "",
          firstName: profile.first_name || updatedUserData.first_name || "",
          lastName: profile.last_name || updatedUserData.last_name || "",
          gender: profile.gender || "",
          country: profile.country || "",
          language: profile.language || "",
          email: updatedUserData.email || "",
        };

        setUser(mappedUpdatedUser);
        setFormData({
          firstName: mappedUpdatedUser.firstName,
          lastName: mappedUpdatedUser.lastName,
          email: mappedUpdatedUser.email,
          gender: mappedUpdatedUser.gender,
          country: mappedUpdatedUser.country,
          language: mappedUpdatedUser.language,
        });

        setEditing(false);
        setProfileImageFile(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else {
      setEditing(true);
    }
  };

  // Handle clicking image to upload
  const handleImageClick = () => {
    if (!editing) return;
    inputFileRef.current?.click();
  };

  // Handle file input
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImageFile(file);
      setUser((prev) => ({
        ...prev,
        profilePicUrl: URL.createObjectURL(file),
      }));
    }
  };

  // Styles
  const containerStyle = {
    width: "60vw",
    height: "80vh",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
    margin: "auto",
    marginTop: "62px",
    display: "flex",
    flexDirection: "column",
    padding: 24,
    position: "relative",
    borderRadius: 0,
    backgroundColor: "white",
  };

  const headingStyle = {
    position: "absolute",
    top: 20,
    left: 20,
    fontWeight: "bold",
    fontSize: 24,
  };

  const dateStyle = {
    position: "absolute",
    top: 54,
    left: 20,
    fontSize: 12,
    color: "grey",
  };

  const profileRowStyle = {
    display: "flex",
    alignItems: "center",
    marginTop: 100,
    gap: 16,
    position: "relative",
  };

  const circleStyle = {
    width: 80,
    height: 80,
    borderRadius: "50%",
    overflow: "hidden",
    flexShrink: 0,
    backgroundColor: "#eee",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    cursor: editing ? "pointer" : "default",
  };

  const imgStyle = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  };

  const userInfoStyle = {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  };

  const fullNameStyle = {
    fontWeight: "600",
    fontSize: 18,
  };

  const emailStyle = {
    fontSize: 12,
    color: "grey",
    marginTop: 4,
  };

  const editButtonStyle = {
    background: "none",
    border: "none",
    borderRadius: 0,
    padding: "4px 8px",
    fontSize: 14,
    cursor: "pointer",
    color: "#2f58d5",
    alignSelf: "flex-start",
    marginLeft: "auto",
    fontWeight: "600",
  };

  const formStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "16px",
  padding: "20px",
  borderRadius: "8px",
  maxWidth: "800px"
};

const formGroupStyle = {
  flex: "1 1 250px",
  display: "flex",
  flexDirection: "column"
};

  const labelStyle = {
  fontSize: "14px",
  fontWeight: "500",
  marginBottom: "6px",
  color: "#333"
};

const inputStyle = {
  backgroundColor: "#fff",
  border: "none",
  outline: "none",
  boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
  padding: "8px 10px",
  borderRadius: "4px",
  fontSize: "14px"
};

  return (
    <div style={containerStyle}>
      <div style={headingStyle}>Welcome, {user.firstName}</div>
      <div style={dateStyle}>
        {timeString} | {dateString} | {yearString}
      </div>

      <div style={profileRowStyle}>
        <div
          style={circleStyle}
          onClick={handleImageClick}
          title={editing ? "Click to upload profile image" : ""}
        >
          <img
            src={
              user.profilePicUrl
                ? `http://localhost:8000${user.profilePicUrl}`
                : DEFAULT_PROFILE_PIC_URL
            }
            alt="Profile"
            style={imgStyle}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = DEFAULT_PROFILE_PIC_URL;
            }}
          />
        </div>

        <input
          ref={inputFileRef}
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          style={{ display: "none" }}
        />

        <div style={userInfoStyle}>
          <div style={fullNameStyle}>
            {user.firstName} {user.lastName}
          </div>
          <div style={emailStyle}>{user.email}</div>
        </div>

        <button style={editButtonStyle} onClick={handleEditToggle}>
          {editing ? "Done" : "Edit"}
        </button>
      </div>

      {/* Form Fields */}
      <form style={formStyle} onSubmit={(e) => e.preventDefault()}>
        <div style={formGroupStyle}>
          <label style={labelStyle} htmlFor="firstName">First Name</label>
          <input
            id="firstName"
            name="firstName"
            type="text"
            value={formData.firstName}
            onChange={handleInputChange}
            style={inputStyle}
            readOnly={!editing}
          />
        </div>

        <div style={formGroupStyle}>
          <label style={labelStyle} htmlFor="lastName">Last Name</label>
          <input
            id="lastName"
            name="lastName"
            type="text"
            value={formData.lastName}
            onChange={handleInputChange}
            style={inputStyle}
            readOnly={!editing}
          />
        </div>

        <div style={formGroupStyle}>
          <label style={labelStyle} htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            style={inputStyle}
            readOnly={!editing}
          />
        </div>

        <div style={formGroupStyle}>
          <label style={labelStyle} htmlFor="gender">Gender</label>
          <input
            id="gender"
            name="gender"
            type="text"
            value={formData.gender}
            onChange={handleInputChange}
            style={inputStyle}
            readOnly={!editing}
          />
        </div>

        <div style={formGroupStyle}>
          <label style={labelStyle} htmlFor="country">Country</label>
          <input
            id="country"
            name="country"
            type="text"
            value={formData.country}
            onChange={handleInputChange}
            style={inputStyle}
            readOnly={!editing}
          />
        </div>

        <div style={formGroupStyle}>
          <label style={labelStyle} htmlFor="language">Language</label>
          <input
            id="language"
            name="language"
            type="text"
            value={formData.language}
            onChange={handleInputChange}
            style={inputStyle}
            readOnly={!editing}
          />
        </div>
      </form>


      {error && <div style={{ color: "red", marginTop: 16 }}>{error}</div>}
      {loading && editing && <div>Saving...</div>}
    </div>
  );
}
