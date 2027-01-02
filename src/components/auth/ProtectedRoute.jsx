import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export default function ProtectedRoute({
  children,
  requireAdmin = false,
  allowedRoles = null,
}) {
  const { loading, isAuthenticated, isAdmin, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <section className="section">
        <div className="container" style={{ textAlign: 'center', padding: '70px 0' }}>
          <Loader2 size={28} className="spin-icon" style={{ color: 'var(--orange)' }} />
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>Checking your session...</p>
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  const roleAllowed = allowedRoles
    ? allowedRoles.some((role) => user?.roles?.includes(role))
    : true;

  if ((requireAdmin && !isAdmin) || !roleAllowed) {
    return (
      <section className="section">
        <div className="container auth-card" style={{ textAlign: 'center', maxWidth: 520, margin: '40px auto' }}>
          <span className="not-found-icon" style={{ marginBottom: 14 }}>
            <ShieldAlert size={28} />
          </span>
          <h1 style={{ fontSize: 24, margin: '0 0 10px', color: 'var(--navy)' }}>Access Restricted</h1>
          <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7, marginBottom: 22 }}>
            Your account does not have permission to view this administrative page. Permissions are enforced strictly on the backend.
          </p>
          <Link to="/profile" className="button button-orange">
            Go to Your Profile
          </Link>
        </div>
      </section>
    );
  }

  return children;
}
