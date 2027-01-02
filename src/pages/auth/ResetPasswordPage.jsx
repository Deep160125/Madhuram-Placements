import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import Seo from '../../components/common/Seo.jsx';
import { apiRequest } from '../../services/auth/authApi.ts';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Reset token is missing from the link.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { token, newPassword, confirmPassword },
      });
      if (!res.ok) {
        setError(res.message || 'Unable to reset password.');
        return;
      }
      setSuccess(res.message || 'Password reset successfully. Existing sessions have been revoked.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo title="Reset Password" canonicalPath="/reset-password" noIndex />
      <section className="auth-section">
        <div className="container">
          <div className="auth-card auth-card-narrow">
            <span className="eyebrow">SET NEW PASSWORD</span>
            <h1>Reset your password</h1>
            <p className="auth-sub">
              Choose a strong new password. All existing sessions will be logged out after reset.
            </p>

            {success ? (
              <div className="success-state" style={{ padding: '16px 0' }}>
                <span className="success-icon"><CheckCircle2 size={28} /></span>
                <p style={{ marginTop: 14 }}>{success}</p>
                <Link to="/login" className="button button-orange">Log In Now</Link>
              </div>
            ) : (
              <form className="form-grid" onSubmit={handleSubmit} noValidate>
                <label className="full-field">
                  New Password *
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, letter + number"
                  />
                </label>
                <label className="full-field">
                  Confirm New Password *
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                  />
                </label>
                {error && <p className="form-error full-field" role="alert">{error}</p>}
                <button type="submit" className="button button-orange full-field" disabled={submitting}>
                  {submitting ? (
                    <><Loader2 size={16} className="spin-icon" /> Updating...</>
                  ) : (
                    <>Update Password <ArrowRight size={16} /></>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
