// PrivateRoute.js
import React from 'react';
import { Navigate } from 'react-router-dom';

export function AdminRoute({ children }) {
  const token = localStorage.getItem('token');
  const isAdmin = localStorage.getItem('isAdmin') === 'true';
  if (!token || !isAdmin) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export function StaffRoute({ children }) {
  const token = localStorage.getItem('token');
  const isStaff = localStorage.getItem('isStaff') === 'true';
  if (!token || !isStaff) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
