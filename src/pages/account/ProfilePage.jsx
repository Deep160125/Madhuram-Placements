import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Info, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import PageHero from '../../components/PageHero.jsx';
import Seo from '../../components/common/Seo.jsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../services/auth/authApi.ts';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, refreshUser } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
    currentLocation: '',
    preferredIndustry: '',
    bio: '',
    linkedinUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [emailVerifyMessage, setEmailVerifyMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.fullName || '',
      email: user.email || '',
      mobile: user.mobile || '',
      address: user.profile?.address || '',
      city: user.profile?.city || '',
      state: user.profile?.state || '',
      country: user.profile?.country || 'India',
      currentLocation: user.profile?.currentLocation || '',
      preferredIndustry: user.profile?.preferredIndustry || '',
      bio: user.profile?.bio || '',
      linkedinUrl: user.profile?.linkedinUrl || '',
    });
  }, [user]);

  const update = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaveMessage('');
    try {
      const res = await apiRequest('/api/users/me/profile', {
        method: 'PATCH',
        auth: true,
        body: form,
      });
      if (!res.ok) {
        setSaveError(res.message || 'Unable to update profile.');
        return;
      }
      setSaveMessage(res.message || 'Profile updated successfully.');
      await refreshUser();
    } finally {
      setSaving(false);
    }
  };

  const handleResendEmail = async () => {
    setEmailVerifyMessage('');
    const target = user?.pendingEmail || user?.email;
    const res = await apiRequest('/api/auth/resend-verification', {
      method: 'POST',
      body: { email: target },
    });
    setEmailVerifyMessage(res.message || 'Verification request processed.');
  };

  const handleSendOtp = async () => {
    setOtpMessage('');
    const res = await apiRequest('/api/auth/mobile-otp/send', {
      method: 'POST',
      auth: true,
      body: {},
    });
    setOtpMessage(res.message || 'OTP request processed.');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setOtpMessage('');
    const res = await apiRequest('/api/auth/mobile-otp/verify', {
      method: 'POST',
      auth: true,
      body: { otp: otpCode.trim() },
    });
    setOtpMessage(res.message || 'OTP verification attempted.');
    if (res.ok) {
      setOtpCode('');
      await refreshUser();
    }
  };

  const handleEnableCandidate = async () => {
    await apiRequest('/api/users/me/capabilities/enable-candidate', {
      method: 'POST',
      auth: true,
    });
    await refreshUser();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      <Seo title="My Profile" canonicalPath="/profile" noIndex />
      <PageHero
        eyebrow="ACCOUNT & PROFILE"
        title={user?.fullName || 'Your Profile'}
        description="Manage personal details, verification status and account capabilities. Roles cannot be self-modified."
        breadcrumbs={[{ label: 'Profile' }]}
        actions={
          <button type="button" className="button button-ghost" onClick={handleLogout}>
            <LogOut size={15} /> Log Out
          </button>
        }
      />

      <section className="section soft-bg">
        <div className="container profile-layout">
          <aside className="dashboard-card">
            <span className="eyebrow">ACCOUNT STATUS</span>
            <div className="status-row">
              <span>Email</span>
              {user?.isEmailVerified ? (
                <span className="badge-verified"><CheckCircle2 size={12} /> Verified</span>
              ) : (
                <span className="badge-unverified">Unverified</span>
              )}
            </div>
            <div className="status-row">
              <span>Mobile</span>
              {user?.isMobileVerified ? (
                <span className="badge-verified"><CheckCircle2 size={12} /> Verified</span>
              ) : (
                <span className="badge-unverified">Unverified</span>
              )}
            </div>
            <div className="status-row">
              <span>Capabilities</span>
              <b style={{ color: 'var(--navy)' }}>{user?.capabilities?.join(', ')}</b>
            </div>
            <div className="status-row">
              <span>Referral Code</span>
              <b style={{ color: 'var(--orange)' }}>{user?.referralCode}</b>
            </div>

            {!user?.isEmailVerified && (
              <div style={{ marginTop: 10 }}>
                <button type="button" className="outline-button full-width-btn" onClick={handleResendEmail}>
                  Resend Email Verification
                </button>
                {emailVerifyMessage && (
                  <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>{emailVerifyMessage}</p>
                )}
              </div>
            )}

            {!user?.isMobileVerified && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
                <small style={{ fontWeight: 700, color: 'var(--navy)' }}>Mobile OTP Verification</small>
                <button type="button" className="outline-button full-width-btn" style={{ marginTop: 8 }} onClick={handleSendOtp}>
                  Request SMS OTP
                </button>
                <form onSubmit={handleVerifyOtp} style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <input
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="6-digit OTP"
                    style={{ flex: 1, padding: '8px', border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}
                  />
                  <button type="submit" className="button button-orange" style={{ padding: '8px 12px' }}>Verify</button>
                </form>
                {otpMessage && (
                  <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>{otpMessage}</p>
                )}
              </div>
            )}

            {!user?.capabilities?.includes('candidate') && (
              <button
                type="button"
                className="button button-orange full-width-btn"
                style={{ marginTop: 14 }}
                onClick={handleEnableCandidate}
              >
                Enable Candidate Capability
              </button>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <Link to="/candidate/dashboard" className="text-button">Candidate Dashboard</Link>
              <Link to="/referrer/dashboard" className="text-button">Referrer Dashboard</Link>
            </div>
          </aside>

          <div className="employer-form-card">
            <div className="form-card-heading">
              <div>
                <span className="eyebrow">PERSONAL DETAILS</span>
                <h3>Update your profile</h3>
              </div>
              <ShieldCheck size={22} style={{ color: 'var(--orange)' }} />
            </div>

            <div className="demo-banner" style={{ marginBottom: 16 }}>
              <Info size={15} />
              <span>
                Changing your email or mobile number stages it as pending and resets verification until the new value is confirmed.
              </span>
            </div>

            <form className="form-grid" onSubmit={handleSave}>
              <label className="full-field">
                Full Name
                <input name="fullName" value={form.fullName} onChange={update} />
              </label>
              <label>
                Email Address
                <input name="email" type="email" value={form.email} onChange={update} />
              </label>
              <label>
                Mobile Number
                <input name="mobile" type="tel" value={form.mobile} onChange={update} />
              </label>
              <label className="full-field">
                Address
                <input name="address" value={form.address} onChange={update} />
              </label>
              <label>
                City
                <input name="city" value={form.city} onChange={update} />
              </label>
              <label>
                State
                <input name="state" value={form.state} onChange={update} />
              </label>
              <label>
                Country
                <input name="country" value={form.country} onChange={update} />
              </label>
              <label>
                Current Location
                <input name="currentLocation" value={form.currentLocation} onChange={update} />
              </label>
              <label>
                Preferred Industry
                <input name="preferredIndustry" value={form.preferredIndustry} onChange={update} />
              </label>
              <label>
                LinkedIn URL
                <input name="linkedinUrl" value={form.linkedinUrl} onChange={update} />
              </label>
              <label className="full-field">
                Short Bio
                <textarea name="bio" rows="3" value={form.bio} onChange={update} />
              </label>

              {saveError && <p className="form-error full-field" role="alert">{saveError}</p>}
              {saveMessage && <p className="form-notice full-field"><CheckCircle2 size={15} />{saveMessage}</p>}

              <button type="submit" className="button button-orange full-field" disabled={saving}>
                {saving ? <><Loader2 size={16} className="spin-icon" /> Saving...</> : 'Save Profile Changes'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
