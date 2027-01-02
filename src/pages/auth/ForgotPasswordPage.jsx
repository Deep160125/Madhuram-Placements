import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import Seo from '../../components/common/Seo.jsx';
import { apiRequest } from '../../services/auth/authApi.ts';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      if (!res.ok) {
        setError(res.message || 'Could not process request.');
        return;
      }
      setMessage(
        res.message ||
          'If an account matches that email address, password reset instructions have been prepared.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo title="Forgot Password" canonicalPath="/forgot-password" noIndex />
      <section className="auth-section">
        <div className="container">
          <div className="auth-card auth-card-narrow">
            <span className="eyebrow">ACCOUNT RECOVERY</span>
            <h1>Forgot password?</h1>
            <p className="auth-sub">
              Enter your registered email address to request a secure, expiring password reset link.
            </p>

            {message ? (
              <div className="success-state" style={{ padding: '16px 0' }}>
                <span className="success-icon"><CheckCircle2 size={28} /></span>
                <p style={{ marginTop: 14 }}>{message}</p>
                <Link to="/login" className="button button-orange">Back to Log In</Link>
              </div>
            ) : (
              <form className="form-grid" onSubmit={handleSubmit} noValidate>
                <label className="full-field">
                  Email Address *
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </label>
                {error && <p className="form-error full-field" role="alert">{error}</p>}
                <button type="submit" className="button button-orange full-field" disabled={submitting}>
                  {submitting ? (
                    <><Loader2 size={16} className="spin-icon" /> Submitting...</>
                  ) : (
                    <>Request Reset Link <ArrowRight size={16} /></>
                  )}
                </button>
              </form>
            )}

            <div className="auth-footer-links">
              <Link to="/login">Back to login</Link>
              <Link to="/register">Create account</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
