import React from 'react';
import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  allowedRoles?: string[];
  children: React.ReactElement;
}

const COMPANY_ROLES = ['superadmin', 'subscription_manager', 'field_support'];

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
  const token = localStorage.getItem('portal_token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  let userRole = '';
  try {
    const user = JSON.parse(localStorage.getItem('portal_user') || '{}');
    userRole = user.role || '';
  } catch {
    userRole = '';
  }

  if (!COMPANY_ROLES.includes(userRole)) {
    localStorage.removeItem('portal_token');
    localStorage.removeItem('portal_user');
    return <Navigate to="/login?reason=company_only" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
