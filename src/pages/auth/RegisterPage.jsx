import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Info, Loader2 } from 'lucide-react';
import Seo from '../../components/common/Seo.jsx';
import { useAuth } from '../../context/AuthContext.tsx';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    referralCode: searchParams.get('ref') || '',
    accountIntent: 'both',
    termsAccepted: false,
  });
  const fromReferralLink = Boolean(searchParams.get('ref'));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.fullName.trim() || !form.email.trim() || !form.mobile.trim()) {
      setError('Full name, email address, and mobile number are required.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long and include a letter and number.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.termsAccepted) {
      setError('Please accept the Terms & Conditions to create an account.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({
        fullName: form.fullName,
        email: form.email,
        mobile: form.mobile,
        password: form.password,
        confirmPassword: form.confirmPassword,
        termsAccepted: form.termsAccepted,
        referralCode: form.referralCode.trim() || undefined,
        attributionSource: fromReferralLink ? 'referral_link' : 'referral_code_entry',
        accountIntent: form.accountIntent,
      });

      if (!res.ok) {
        setError(res.message || 'Registration failed. Please check your details.');
        return;
      }

      if (form.accountIntent === 'referrer') {
        navigate('/referrer/dashboard', { replace: true });
      } else {
        navigate('/candidate/dashboard', { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="Create Account"
        description="Register a single account for candidate applications and referrals. No CV is required during registration."
        canonicalPath="/register"
        noIndex
      />
      <section className="auth-section">
        <div className="container">
          <div className="auth-card">
            <span className="eyebrow">ONE ACCOUNT · CANDIDATE &amp; REFERRER</span>
            <h1>Create your account</h1>
            <p className="auth-sub">
              Use one login to apply for jobs and refer candidates. No resume upload is required during registration.
            </p>

            <div className="demo-banner" style={{ marginBottom: 20 }}>
              <Info size={16} />
              <span>
                <strong>Note:</strong> Account creation requires the backend API server and MongoDB database to be running and configured.
              </span>
            </div>

            <form className="form-grid" onSubmit={handleSubmit} noValidate>
              <label className="full-field">
                Full Name *
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={update}
                  placeholder="Enter your full name"
                  autoComplete="name"
                />
              </label>
              <label>
                Email Address *
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={update}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </label>
              <label>
                Mobile Number *
                <input
                  name="mobile"
                  type="tel"
                  value={form.mobile}
                  onChange={update}
                  placeholder="10-digit mobile number"
                  autoComplete="tel"
                />
              </label>
              <label>
                Password *
                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={update}
                  placeholder="Min 8 chars, letter + number"
                  autoComplete="new-password"
                />
              </label>
              <label>
                Confirm Password *
                <input
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={update}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                />
              </label>
              <label>
                How will you start?
                <select name="accountIntent" value={form.accountIntent} onChange={update}>
                  <option value="both">Both Candidate &amp; Referrer</option>
                  <option value="candidate">Candidate (also gets referral code)</option>
                  <option value="referrer">Referrer only (no CV needed)</option>
                </select>
              </label>
              <label>
                Referral Code (Optional)
                <input
                  name="referralCode"
                  value={form.referralCode}
                  onChange={update}
                  placeholder="e.g. MJABCD123456"
                  style={{ textTransform: 'uppercase' }}
                />
              </label>

              <label className="consent-row full-field">
                <input
                  type="checkbox"
                  name="termsAccepted"
                  checked={form.termsAccepted}
                  onChange={update}
                />
                <span>
                  I accept the <Link to="/terms-and-conditions" style={{ color: 'var(--orange)', fontWeight: 600 }}>Terms &amp; Conditions</Link> and <Link to="/privacy-policy" style={{ color: 'var(--orange)', fontWeight: 600 }}>Privacy Policy</Link>.
                </span>
              </label>

              {error && <p className="form-error full-field" role="alert">{error}</p>}

              <button type="submit" className="button button-orange full-field" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={16} className="spin-icon" /> Creating account...
                  </>
                ) : (
                  <>
                    Create Account <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="auth-footer-links">
              <span>Already have an account? <Link to="/login">Log in</Link></span>
              <Link to="/jobs">Browse jobs without account</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
