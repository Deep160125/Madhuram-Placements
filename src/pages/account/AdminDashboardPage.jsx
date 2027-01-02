import React, { useCallback, useEffect, useState } from 'react';
import { Download, Eye, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHero from '../../components/PageHero.jsx';
import Seo from '../../components/common/Seo.jsx';
import ResumePreviewModal from '../../components/cv/ResumePreviewModal.jsx';
import { apiRequest, downloadAuthorizedBlob } from '../../services/auth/authApi.ts';
import { useAuth } from '../../context/AuthContext.tsx';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('verifications');
  const [verifications, setVerifications] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [applications, setApplications] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [referralSearch, setReferralSearch] = useState('');
  const [referralStatusFilter, setReferralStatusFilter] = useState('all');
  const [selectedReferral, setSelectedReferral] = useState(null);
  const [newReferrerId, setNewReferrerId] = useState('');
  const [attributionReason, setAttributionReason] = useState('');
  const [referralNotes, setReferralNotes] = useState('');
  const [users, setUsers] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [previewTarget, setPreviewTarget] = useState(null);
  const [crmIdInput, setCrmIdInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    const refQuery = new URLSearchParams();
    if (referralSearch.trim()) refQuery.set('q', referralSearch.trim());
    if (referralStatusFilter !== 'all') refQuery.set('status', referralStatusFilter);
    const refPath = refQuery.toString() ? `/api/admin/referrals?${refQuery.toString()}` : '/api/admin/referrals';

    const [vRes, cRes, aRes, uRes, rRes] = await Promise.all([
      apiRequest('/api/admin/candidate-verifications', { auth: true }),
      apiRequest('/api/admin/candidates', { auth: true }),
      apiRequest('/api/admin/applications', { auth: true }),
      apiRequest('/api/admin/users', { auth: true }),
      apiRequest(refPath, { auth: true }),
    ]);
    if (vRes.ok) setVerifications(vRes.data.verifications || []);
    if (cRes.ok) setCandidates(cRes.data.candidates || []);
    if (aRes.ok) setApplications(aRes.data.applications || []);
    if (uRes.ok) setUsers(uRes.data.users || []);
    if (rRes.ok) setReferrals(rRes.data.referrals || []);
  }, [referralSearch, referralStatusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCandidateDetail = async (candidateId) => {
    setMessage('');
    setError('');
    const res = await apiRequest(`/api/admin/candidates/${candidateId}`, { auth: true });
    if (!res.ok) {
      setError(res.message || 'Unable to load candidate details.');
      return;
    }
    setSelectedCandidate(res.data);
    setCrmIdInput(res.data.candidate?.crmCandidateId || '');
    setNotesInput(res.data.verification?.notes || '');
  };

  const performVerificationAction = async (action) => {
    if (!selectedCandidate?.candidate?._id) return;
    setMessage('');
    setError('');
    const res = await apiRequest(
      `/api/admin/candidates/${selectedCandidate.candidate._id}/verification`,
      {
        method: 'PATCH',
        auth: true,
        body: { action, crmCandidateId: crmIdInput.trim() || undefined, notes: notesInput },
      }
    );
    if (!res.ok) {
      setError(res.message || 'Verification action failed.');
      return;
    }
    setMessage(`Verification updated: ${action}`);
    await openCandidateDetail(selectedCandidate.candidate._id);
    await loadAll();
  };

  const triggerCrmSubmit = async () => {
    if (!selectedCandidate?.candidate?._id) return;
    setMessage('');
    setError('');
    const res = await apiRequest(
      `/api/admin/candidates/${selectedCandidate.candidate._id}/crm-submit`,
      { method: 'POST', auth: true }
    );
    if (!res.ok) {
      setError(res.message || 'CRM submission did not complete.');
    } else {
      setMessage(res.message || 'Submitted to CRM.');
    }
    await openCandidateDetail(selectedCandidate.candidate._id);
    await loadAll();
  };

  return (
    <>
      <Seo title="Admin Portal" canonicalPath="/admin" noIndex />
      <PageHero
        eyebrow="ADMINISTRATION · RBAC PROTECTED"
        title="Candidate Verification & Admin Portal"
        description={`Signed in with role(s): ${user?.roles?.join(', ') || 'none'}. Manual CRM verification, duplicate review and controlled Add Candidate submission.`}
        breadcrumbs={[{ label: 'Admin' }]}
        actions={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {user?.roles?.some((r) => ['hr_admin', 'super_admin'].includes(r)) && (
              <Link to="/hr" className="button button-orange">
                Open HR Portal
              </Link>
            )}
            {user?.roles?.some((r) => ['reward_admin', 'super_admin', 'hr_admin'].includes(r)) && (
              <Link to="/admin/rewards" className="button button-ghost">
                Reward Management
              </Link>
            )}
          </div>
        }
      />

      <section className="section soft-bg">
        <div className="container" style={{ display: 'grid', gap: 22 }}>
          <div className="category-pills" role="tablist">
            {[
              { id: 'verifications', label: `Verification Queue (${verifications.length})` },
              { id: 'candidates', label: `Candidates (${candidates.length})` },
              { id: 'applications', label: `Applications (${applications.length})` },
              { id: 'referrals', label: `Referrals (${referrals.length})` },
              { id: 'users', label: `Users (${users.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`category-pill ${tab === t.id ? 'pill-active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-notice"><ShieldCheck size={16} /> {message}</p>}

          {tab === 'verifications' && (
            <div className="dashboard-card">
              <h3>Manual CRM Verification Queue</h3>
              <div className="salary-table-wrap" style={{ marginTop: 10 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Email / Mobile</th>
                      <th>Review Status</th>
                      <th>CRM ID</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {verifications.map((v) => {
                      const c = v.candidateIdentityId;
                      if (!c) return null;
                      return (
                        <tr key={v._id}>
                          <td><b>{c.fullName}</b></td>
                          <td>{c.normalizedEmail}<br /><small>{c.normalizedMobile}</small></td>
                          <td>{v.reviewStatus}</td>
                          <td>{c.crmCandidateId || '—'}</td>
                          <td>
                            <button type="button" className="outline-button" onClick={() => openCandidateDetail(c._id)}>
                              Review
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'candidates' && (
            <div className="dashboard-card">
              <h3>Candidate Identities</h3>
              <div className="salary-table-wrap" style={{ marginTop: 10 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Mobile</th>
                      <th>CRM Status</th>
                      <th>Inspect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c) => (
                      <tr key={c._id}>
                        <td><b>{c.fullName}</b></td>
                        <td>{c.normalizedEmail}</td>
                        <td>{c.normalizedMobile}</td>
                        <td>{c.crmVerificationStatus}</td>
                        <td>
                          <button type="button" className="outline-button" onClick={() => openCandidateDetail(c._id)}>
                            Open
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'applications' && (
            <div className="dashboard-card">
              <h3>Candidate Applications</h3>
              <div className="salary-table-wrap" style={{ marginTop: 10 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Job</th>
                      <th>Resume</th>
                      <th>Duplicate Flag</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((a) => (
                      <tr key={a._id}>
                        <td><b>{a.candidateIdentityId?.fullName || '—'}</b></td>
                        <td>{a.jobTitleSnapshot} ({a.jobId})</td>
                        <td>{a.resumeRecordId?.originalFileName || '—'}</td>
                        <td>{a.needsDuplicateReview ? 'Different CV (Review)' : 'Clear'}</td>
                        <td>{new Date(a.applicationSubmittedAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'referrals' && (
            <div className="dashboard-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <h3 style={{ margin: 0 }}>Referral Management &amp; Attribution Audit</h3>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    value={referralSearch}
                    onChange={(e) => setReferralSearch(e.target.value)}
                    placeholder="Search code, referrer, candidate..."
                    style={{ padding: '7px 10px', border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}
                  />
                  <select
                    value={referralStatusFilter}
                    onChange={(e) => setReferralStatusFilter(e.target.value)}
                    style={{ padding: '7px 10px', border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}
                  >
                    <option value="all">All statuses</option>
                    <option value="attributed">Attributed</option>
                    <option value="flagged_duplicate">Flagged Duplicate</option>
                    <option value="voided_self_referral">Voided Self-Referral</option>
                    <option value="voided_admin">Voided Admin</option>
                  </select>
                </div>
              </div>
              <div className="salary-table-wrap" style={{ marginTop: 12 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Referrer</th>
                      <th>Referred Candidate</th>
                      <th>Attributed</th>
                      <th>Status</th>
                      <th>Reward</th>
                      <th>Review</th>
                    </tr>
                  </thead>
                  <tbody>
                    {referrals.map((r) => (
                      <tr key={r._id}>
                        <td><b>{r.referralCode}</b></td>
                        <td>{r.referrerUserId?.fullName || '—'}</td>
                        <td>{r.referredUserId?.fullName || r.candidateIdentityId?.fullName || '—'}</td>
                        <td>{new Date(r.attributedAt).toLocaleDateString()}</td>
                        <td>{r.referralStatus}</td>
                        <td>{r.rewardEligibilityStatus}</td>
                        <td>
                          <button
                            type="button"
                            className="outline-button"
                            onClick={() => {
                              setSelectedReferral(r);
                              setReferralNotes(r.notes || '');
                              setNewReferrerId(r.referrerUserId?._id || '');
                              setAttributionReason('');
                            }}
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedReferral && (
                <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--line)' }}>
                  <h4>Manage Referral ({selectedReferral.referralCode})</h4>
                  <div className="form-grid">
                    <label>
                      New Referrer User ID (Super Admin only)
                      <input value={newReferrerId} onChange={(e) => setNewReferrerId(e.target.value)} />
                    </label>
                    <label>
                      Reason for Attribution Correction *
                      <input value={attributionReason} onChange={(e) => setAttributionReason(e.target.value)} placeholder="Explain audited reason..." />
                    </label>
                    <label className="full-field">
                      Internal Admin Notes
                      <textarea rows="2" value={referralNotes} onChange={(e) => setReferralNotes(e.target.value)} />
                    </label>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
                    <button
                      type="button"
                      className="outline-button"
                      onClick={async () => {
                        const res = await apiRequest(`/api/admin/referrals/${selectedReferral._id}/review`, {
                          method: 'PATCH',
                          auth: true,
                          body: { referralStatus: 'flagged_duplicate', notes: referralNotes },
                        });
                        if (!res.ok) setError(res.message || 'Review update failed.');
                        else { setMessage('Referral flagged for duplicate review.'); await loadAll(); }
                      }}
                    >
                      Flag Duplicate
                    </button>
                    {user?.roles?.includes('super_admin') && (
                      <button
                        type="button"
                        className="button button-orange"
                        onClick={async () => {
                          const res = await apiRequest(`/api/admin/referrals/${selectedReferral._id}/attribution`, {
                            method: 'PATCH',
                            auth: true,
                            body: { newReferrerUserId: newReferrerId, reason: attributionReason, notes: referralNotes },
                          });
                          if (!res.ok) setError(res.message || 'Attribution correction failed.');
                          else { setMessage('Attribution corrected and audit-logged.'); await loadAll(); }
                        }}
                      >
                        Correct Attribution (Super Admin)
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="dashboard-card">
              <h3>Registered User Accounts</h3>
              <div className="salary-table-wrap" style={{ marginTop: 10 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Roles</th>
                      <th>Capabilities</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td><b>{u.fullName}</b></td>
                        <td>{u.email}</td>
                        <td>{u.roles?.join(', ')}</td>
                        <td>{u.capabilities?.join(', ')}</td>
                        <td>{u.accountStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Selected Candidate Review Panel */}
          {selectedCandidate?.candidate && (
            <div className="employer-form-card">
              <div className="form-card-heading">
                <div>
                  <span className="eyebrow">MANUAL CRM REVIEW</span>
                  <h3>{selectedCandidate.candidate.fullName}</h3>
                </div>
                <span className="badge-unverified">{selectedCandidate.candidate.crmVerificationStatus}</span>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                {selectedCandidate.candidate.normalizedEmail} · {selectedCandidate.candidate.normalizedMobile} · CRM ID:{' '}
                <b>{selectedCandidate.candidate.crmCandidateId || 'Not linked'}</b>
              </p>

              <h4 style={{ margin: '18px 0 8px', fontSize: 13 }}>Resumes &amp; Fingerprints</h4>
              {(selectedCandidate.resumes || []).map((r) => (
                <div key={r._id} className="status-row" style={{ flexWrap: 'wrap' }}>
                  <span>
                    <b>{r.originalFileName}</b> {r.isCurrent ? '(Current)' : '(History)'} · SHA-256: <code>{String(r.sha256Hash).slice(0, 14)}…</code>
                  </span>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="outline-button pdf-action-btn"
                      onClick={() =>
                        setPreviewTarget({
                          title: `${selectedCandidate.candidate.fullName} — ${r.originalFileName}`,
                          fileName: r.originalFileName,
                          mimeType: r.mimeType,
                          fileSize: r.fileSize,
                          uploadedAt: r.uploadedAt,
                          downloadPath: `/api/admin/candidates/${selectedCandidate.candidate._id}/resumes/${r._id}/download`,
                        })
                      }
                    >
                      <Eye size={13} /> Preview CV
                    </button>
                    <button
                      type="button"
                      className="outline-button pdf-action-btn"
                      onClick={() =>
                        downloadAuthorizedBlob(
                          `/api/admin/candidates/${selectedCandidate.candidate._id}/resumes/${r._id}/download`,
                          r.originalFileName
                        )
                      }
                    >
                      <Download size={13} /> Download CV
                    </button>
                  </div>
                </div>
              ))}

              <div className="form-grid" style={{ marginTop: 18 }}>
                <label>
                  Existing CRM Candidate ID (for Link / Reconciliation)
                  <input value={crmIdInput} onChange={(e) => setCrmIdInput(e.target.value)} placeholder="Enter CRM reference ID" />
                </label>
                <label className="full-field">
                  Internal Admin Review Notes
                  <textarea rows="2" value={notesInput} onChange={(e) => setNotesInput(e.target.value)} />
                </label>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
                <button type="button" className="outline-button" onClick={() => performVerificationAction('existing_crm_candidate')}>
                  Action A: Link Existing CRM Candidate
                </button>
                <button type="button" className="outline-button" onClick={() => performVerificationAction('new_crm_candidate')}>
                  Action B: Approve New CRM Candidate
                </button>
                <button type="button" className="outline-button" onClick={() => performVerificationAction('possible_duplicate')}>
                  Action C: Mark Possible Duplicate
                </button>
                <button type="button" className="button button-orange" onClick={triggerCrmSubmit}>
                  Submit Approved CV to CRM
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
      <ResumePreviewModal
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title={previewTarget?.title || 'Resume Preview'}
        fileName={previewTarget?.fileName || ''}
        mimeType={previewTarget?.mimeType || ''}
        fileSize={previewTarget?.fileSize || 0}
        uploadedAt={previewTarget?.uploadedAt || null}
        downloadPath={previewTarget?.downloadPath || ''}
      />
    </>
  );
}
