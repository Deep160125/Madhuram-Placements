import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import Seo from '../../components/common/Seo.jsx';
import { useAuth } from '../../context/AuthContext.tsx';

const ADMIN_ROLES = ['super_admin', 'recruitment_admin', 'hr_admin', 'reward_admin'];

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Enter your email address or mobile number and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(identifier.trim(), password);
      if (!res.ok || !res.user) {
        setError(res.message || 'Invalid email/mobile number or password.');
        return;
      }

      const next = searchParams.get('next');
      if (next && next.startsWith('/')) {
        navigate(next, { replace: true });
        return;
      }

      const isAdmin = res.user.roles.some((r) => ADMIN_ROLES.includes(r));
      if (isAdmin) {
        navigate('/admin', { replace: true });
      } else if (res.user.capabilities.includes('candidate')) {
        navigate('/candidate/dashboard', { replace: true });
      } else {
        navigate('/referrer/dashboard', { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="Log In"
        description="Sign in to manage your candidate profile, referral code and account settings."
        canonicalPath="/login"
        noIndex
      />
      <section className="auth-section">
        <div className="container">
          <div className="auth-card auth-card-narrow">
            <span className="eyebrow">WELCOME BACK</span>
            <h1>Log in to your account</h1>
            <p className="auth-sub">
              Sign in using your registered email address or mobile number.
            </p>

            <form className="form-grid" onSubmit={handleSubmit} noValidate>
              <label className="full-field">
                Email Address or Mobile Number *
                <input
                  name="identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or 10-digit mobile"
                  autoComplete="username"
                />
              </label>
              <label className="full-field">
                Password *
                <input
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </label>

              {error && <p className="form-error full-field" role="alert">{error}</p>}

              <button type="submit" className="button button-orange full-field" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={16} className="spin-icon" /> Signing in...
                  </>
                ) : (
                  <>
                    Log In <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="auth-footer-links">
              <Link to="/forgot-password">Forgot password?</Link>
              <span>New here? <Link to="/register">Create account</Link></span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
