import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import Seo from '../../components/common/Seo.jsx';
import { apiRequest } from '../../services/auth/authApi.ts';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [state, setState] = useState(token ? 'loading' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    apiRequest('/api/auth/verify-email', {
      method: 'POST',
      body: { token },
    }).then((res) => {
      if (res.ok) {
        setState('success');
        setMessage(res.message || 'Your email address has been verified.');
      } else {
        setState('error');
        setMessage(res.message || 'This verification link is invalid or expired.');
      }
    });
  }, [token]);

  return (
    <>
      <Seo title="Verify Email" canonicalPath="/verify-email" noIndex />
      <section className="auth-section">
        <div className="container">
          <div className="auth-card auth-card-narrow" style={{ textAlign: 'center' }}>
            {state === 'loading' && (
              <>
                <Loader2 size={32} className="spin-icon" style={{ color: 'var(--orange)' }} />
                <h1>Verifying email...</h1>
                <p className="auth-sub">Please wait while we validate your verification link.</p>
              </>
            )}
            {state === 'success' && (
              <>
                <span className="success-icon"><CheckCircle2 size={30} /></span>
                <h1>Email verified!</h1>
                <p className="auth-sub">{message}</p>
                <Link to="/profile" className="button button-orange">Go to Profile</Link>
              </>
            )}
            {(state === 'error' || state === 'missing') && (
              <>
                <span className="not-found-icon"><AlertTriangle size={28} /></span>
                <h1>Verification unavailable</h1>
                <p className="auth-sub">
                  {state === 'missing'
                    ? 'No verification token was included in this link.'
                    : message}
                </p>
                <Link to="/login" className="button button-orange">Go to Log In</Link>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
