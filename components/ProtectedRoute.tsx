import React from 'react';
import { Navigate } from 'react-router-dom';
import { User, UserRole } from '../types';

interface ProtectedRouteProps {
  user: User | null;
  requiredRole?: UserRole;
  children: React.ReactElement;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ user, requiredRole, children }) => {
  if (!user) {
    return <div className="p-8 text-center text-stone-600">Please sign in to access this page.</div>;
  }

  if (requiredRole && user.role !== requiredRole) {
    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-4">
            <h2 className="text-3xl font-serif text-stone-900 mb-4">Access Denied</h2>
            <p className="text-stone-600 mb-6">You do not have permission to view this page.</p>
            <p className="text-xs text-stone-400 font-mono">Role Required: {requiredRole} | Current Role: {user.role}</p>
        </div>
    );
  }

  return children;
};
