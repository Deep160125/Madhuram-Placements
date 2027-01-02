import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Gift,
  MessageCircle,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import PageHero from '../../components/PageHero.jsx';
import Seo from '../../components/common/Seo.jsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../services/auth/authApi.ts';

export default function ReferrerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [myRewards, setMyRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/api/referrals/me', { auth: true }),
      apiRequest('/api/rewards/my', { auth: true }),
    ])
      .then(([res, rwRes]) => {
        if (!active) return;
        if (!res.ok) {
          setError(res.message || 'Unable to load referral data.');
        } else {
          setData(res.data);
        }
        if (rwRes.ok) {
          setMyRewards(rwRes.data.rewards || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const referralCode = data?.referralCode || user?.referralCode || '';
  const referralLink =
    data?.referralLink || `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`;
  const whatsappUrl =
    data?.whatsappShareUrl ||
    `https://wa.me/?text=${encodeURIComponent(
      `Hello! You can explore job opportunities and register through my referral link: ${referralLink}`
    )}`;
  const summary = data?.summary || {
    totalRegistrations: 0,
    totalWithWebsiteApplications: 0,
    totalRewardEligible: 0,
    totalApprovedRewards: 0,
    totalRedeemedRewards: 0,
  };
  const referrals = data?.list || [];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: 'Explore Job Opportunities',
        text: 'Hello! You can explore job opportunities and register through my referral link:',
        url: referralLink,
      });
    } catch {
      // User dismissed share dialog
    }
  };

  const formatEligibility = (status) => {
    if (status === 'redeemed') return 'Redeemed';
    if (status === 'approved') return 'Approved';
    if (status === 'eligible') return 'Eligible';
    if (status === 'pending_hr_probation') return 'Pending HR Probation';
    return 'Not yet eligible';
  };

  return (
    <>
      <Seo title="Referral Dashboard" canonicalPath="/referrer/dashboard" noIndex />
      <PageHero
        eyebrow="REFERRER PORTAL · PRIVACY SAFE"
        title="Your Referral Hub"
        description="Share your unique referral link with qualified candidates. No CV upload is required to refer people. Candidate private contact details and CVs are never exposed."
        breadcrumbs={[{ label: 'Referral Dashboard' }]}
        actions={
          <>
            <Link to="/candidate/dashboard" className="button button-orange">
              Candidate Dashboard <ArrowRight size={15} />
            </Link>
            <Link to="/profile" className="button button-ghost">
              Account Profile
            </Link>
          </>
        }
      />

      <section className="section soft-bg">
        <div className="container" style={{ display: 'grid', gap: 24 }}>
          {error && <p className="form-error" role="alert">{error}</p>}

          {/* Share Box */}
          <div className="dashboard-card">
            <span className="eyebrow">UNIQUE REFERRAL CODE &amp; SHAREABLE LINK</span>
            <div className="referral-code-box" style={{ flexWrap: 'wrap' }}>
              <span>{referralCode || '—'}</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="outline-button" onClick={handleCopy}>
                  {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy Link</>}
                </button>
                <a
                  className="button button-green"
                  style={{ width: 'auto', marginTop: 0, padding: '9px 14px', fontSize: 11.5 }}
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={15} /> Share on WhatsApp
                </a>
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button type="button" className="outline-button" onClick={handleNativeShare}>
                    <Share2 size={14} /> Share
                  </button>
                )}
              </div>
            </div>
            <p style={{ wordBreak: 'break-all', fontSize: 12 }}>{referralLink}</p>
          </div>

          {/* Real Database Summary Counts */}
          <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
            <div className="dashboard-card">
              <span className="eyebrow">REGISTRATIONS</span>
              <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy)' }}>{summary.totalRegistrations}</p>
              <small style={{ color: 'var(--muted)' }}>Successful referral sign-ups</small>
            </div>
            <div className="dashboard-card">
              <span className="eyebrow">APPLIED ON SITE</span>
              <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy)' }}>{summary.totalWithWebsiteApplications}</p>
              <small style={{ color: 'var(--muted)' }}>Unique referred candidates</small>
            </div>
            <div className="dashboard-card">
              <span className="eyebrow">REWARD ELIGIBLE</span>
              <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--orange)' }}>{summary.totalRewardEligible}</p>
              <small style={{ color: 'var(--muted)' }}>After HR probation confirmation</small>
            </div>
            <div className="dashboard-card">
              <span className="eyebrow">APPROVED</span>
              <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy)' }}>{summary.totalApprovedRewards}</p>
              <small style={{ color: 'var(--muted)' }}>Approved referral rewards</small>
            </div>
            <div className="dashboard-card">
              <span className="eyebrow">REDEEMED</span>
              <p style={{ fontSize: 28, fontWeight: 800, color: '#166534' }}>{summary.totalRedeemedRewards}</p>
              <small style={{ color: 'var(--muted)' }}>Completed reward payouts</small>
            </div>
          </div>

          {/* Privacy-Safe Referral List */}
          <div className="dashboard-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={18} style={{ color: 'var(--orange)' }} />
                <h3 style={{ margin: 0 }}>Your Referred Candidates</h3>
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--muted)' }}>
                <ShieldCheck size={14} /> Emails, mobiles, CVs &amp; CRM IDs are hidden for privacy.
              </span>
            </div>

            {loading ? (
              <p style={{ marginTop: 12 }}>Loading referral records...</p>
            ) : referrals.length === 0 ? (
              <p style={{ marginTop: 12 }}>No referrals recorded yet. Share your link above to get started.</p>
            ) : (
              <div className="salary-table-wrap" style={{ marginTop: 12 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Registered On</th>
                      <th>Website Application</th>
                      <th>Reward Eligibility</th>
                    </tr>
                  </thead>
                  <tbody>
                    {referrals.map((item) => (
                      <tr key={item.id}>
                        <td><b>{item.displayName}</b></td>
                        <td>{new Date(item.registeredAt).toLocaleDateString()}</td>
                        <td>
                          {item.hasSubmittedApplication ? (
                            <span className="badge-verified">Submitted</span>
                          ) : (
                            <span className="badge-unverified">Not yet</span>
                          )}
                        </td>
                        <td>{formatEligibility(item.rewardEligibilityStatus)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* My Referral Rewards (Read-only, strictly privacy-safe) */}
          <div className="dashboard-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Gift size={18} style={{ color: 'var(--orange)' }} />
              <h3 style={{ margin: 0 }}>Your Referral Rewards</h3>
            </div>
            {myRewards.length === 0 ? (
              <p>
                No eligible rewards yet. Rewards unlock only after HR manually confirms successful probation completion and admin review.
              </p>
            ) : (
              <div className="salary-table-wrap" style={{ marginTop: 10 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Reward</th>
                      <th>Type</th>
                      <th>Value / Points</th>
                      <th>Status</th>
                      <th>Assigned</th>
                      <th>Approved</th>
                      <th>Redeemed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myRewards.map((rw) => (
                      <tr key={rw.id}>
                        <td>
                          <b>{rw.rewardName}</b>
                          {rw.termsAndConditions && <><br /><small>{rw.termsAndConditions}</small></>}
                        </td>
                        <td>{rw.rewardType || '—'}</td>
                        <td>
                          {rw.monetaryValue !== null ? `${rw.currency} ${rw.monetaryValue}` : ''}
                          {rw.pointsValue ? ` ${rw.pointsValue} pts` : ''}
                          {rw.monetaryValue === null && !rw.pointsValue ? '—' : ''}
                        </td>
                        <td>{rw.status}</td>
                        <td>{rw.assignedAt ? new Date(rw.assignedAt).toLocaleDateString() : '—'}</td>
                        <td>{rw.approvedAt ? new Date(rw.approvedAt).toLocaleDateString() : '—'}</td>
                        <td>{rw.redemptionDate ? new Date(rw.redemptionDate).toLocaleDateString() : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
