import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, Info, ShieldCheck, X } from 'lucide-react';
import PageHero from '../../components/PageHero.jsx';
import Seo from '../../components/common/Seo.jsx';
import { apiRequest } from '../../services/auth/authApi.ts';

const PRESET_DURATIONS = [30, 45, 60, 90, 120, 180];

export default function HrDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [filters, setFilters] = useState({
    candidate: '',
    employer: '',
    status: 'all',
    expectedFrom: '',
    expectedTo: '',
    sort: 'asc',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Create employment form
  const [empForm, setEmpForm] = useState({
    candidateIdentityId: '',
    employerName: '',
    jobTitle: '',
    department: '',
    employmentType: 'Full-time',
    joiningDate: '',
    probationDurationDays: 90,
    internalRemarks: '',
  });

  // Action modal state
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [extendTarget, setExtendTarget] = useState(null);
  const [extendForm, setExtendForm] = useState({ additionalDays: 30, reason: '', internalRemarks: '' });
  const [failTarget, setFailTarget] = useState(null);
  const [failReason, setFailReason] = useState('');
  const [resignTarget, setResignTarget] = useState(null);
  const [resignDate, setResignDate] = useState('');

  const loadDashboard = useCallback(async () => {
    const qs = new URLSearchParams();
    if (filters.candidate.trim()) qs.set('candidate', filters.candidate.trim());
    if (filters.employer.trim()) qs.set('employer', filters.employer.trim());
    if (filters.status !== 'all') qs.set('status', filters.status);
    if (filters.expectedFrom) qs.set('expectedFrom', filters.expectedFrom);
    if (filters.expectedTo) qs.set('expectedTo', filters.expectedTo);
    qs.set('sort', filters.sort);

    const [sumRes, probRes, candRes, remRes] = await Promise.all([
      apiRequest('/api/admin/hr/dashboard', { auth: true }),
      apiRequest(`/api/admin/hr/probation?${qs.toString()}`, { auth: true }),
      apiRequest('/api/admin/candidates', { auth: true }),
      apiRequest('/api/admin/hr/reminders', { auth: true }),
    ]);

    if (sumRes.ok) setSummary(sumRes.data.summary);
    if (probRes.ok) setRecords(probRes.data.records || []);
    if (candRes.ok) setCandidates(candRes.data.candidates || []);
    if (remRes.ok) setReminders(remRes.data.reminders || []);
  }, [filters]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCreateEmploymentAndProbation = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    const empRes = await apiRequest('/api/admin/employment', {
      method: 'POST',
      auth: true,
      body: {
        candidateIdentityId: empForm.candidateIdentityId,
        employerName: empForm.employerName,
        jobTitle: empForm.jobTitle,
        department: empForm.department,
        employmentType: empForm.employmentType,
        joiningDate: empForm.joiningDate,
        internalRemarks: empForm.internalRemarks,
      },
    });
    if (!empRes.ok) {
      setError(empRes.message || 'Unable to create employment record.');
      return;
    }

    const empId = empRes.data.employment._id;
    const probRes = await apiRequest(`/api/admin/employment/${empId}/probation`, {
      method: 'POST',
      auth: true,
      body: {
        probationStartDate: empForm.joiningDate,
        probationDurationDays: Number(empForm.probationDurationDays),
        internalRemarks: empForm.internalRemarks,
      },
    });
    if (!probRes.ok) {
      setError(probRes.message || 'Employment saved, but probation configuration failed.');
      await loadDashboard();
      return;
    }

    setMessage('Employment record and individual probation schedule saved.');
    setEmpForm({
      candidateIdentityId: '',
      employerName: '',
      jobTitle: '',
      department: '',
      employmentType: 'Full-time',
      joiningDate: '',
      probationDurationDays: 90,
      internalRemarks: '',
    });
    await loadDashboard();
  };

  const handleConfirmComplete = async () => {
    if (!confirmTarget) return;
    setMessage('');
    setError('');
    const res = await apiRequest(`/api/admin/probation/${confirmTarget._id}/complete`, {
      method: 'POST',
      auth: true,
      body: { explicitlyConfirmed: true },
    });
    setConfirmTarget(null);
    if (!res.ok) {
      setError(res.message || 'Unable to confirm probation completion.');
      return;
    }
    const eligibleNote = res.data.referralRewardEligibility?.eligibleCreated
      ? ' Linked referral marked reward-eligible for Phase 6 review.'
      : '';
    setMessage(`Successful probation completion manually confirmed.${eligibleNote}`);
    await loadDashboard();
  };

  const handleExtend = async (e) => {
    e.preventDefault();
    if (!extendTarget) return;
    setMessage('');
    setError('');
    const res = await apiRequest(`/api/admin/probation/${extendTarget._id}/extend`, {
      method: 'PATCH',
      auth: true,
      body: {
        additionalDays: Number(extendForm.additionalDays),
        reason: extendForm.reason,
        internalRemarks: extendForm.internalRemarks,
      },
    });
    setExtendTarget(null);
    if (!res.ok) {
      setError(res.message || 'Probation extension failed.');
      return;
    }
    setMessage('Probation extended and history preserved.');
    setExtendForm({ additionalDays: 30, reason: '', internalRemarks: '' });
    await loadDashboard();
  };

  const handleFail = async (e) => {
    e.preventDefault();
    if (!failTarget) return;
    const res = await apiRequest(`/api/admin/probation/${failTarget._id}/fail`, {
      method: 'POST',
      auth: true,
      body: { failureReason: failReason },
    });
    setFailTarget(null);
    setFailReason('');
    if (!res.ok) setError(res.message || 'Could not mark probation failed.');
    else setMessage('Probation marked as Failed. Reward eligibility denied.');
    await loadDashboard();
  };

  const handleResign = async (e) => {
    e.preventDefault();
    if (!resignTarget) return;
    const res = await apiRequest(`/api/admin/probation/${resignTarget._id}/resign`, {
      method: 'POST',
      auth: true,
      body: { resignationDate: resignDate },
    });
    setResignTarget(null);
    setResignDate('');
    if (!res.ok) setError(res.message || 'Could not record resignation.');
    else setMessage('Candidate resignation recorded. Reward eligibility denied.');
    await loadDashboard();
  };

  const handleGenerateReminders = async () => {
    setMessage('');
    const res = await apiRequest('/api/admin/hr/reminders/generate', { method: 'POST', auth: true });
    if (res.ok) {
      setMessage(
        `Scanned ${res.data.scanned} active probation record(s). Created ${res.data.created} reminder(s), skipped ${res.data.skippedDuplicates} duplicate(s).`
      );
      await loadDashboard();
    } else {
      setError(res.message || 'Reminder scan failed.');
    }
  };

  const fmtDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '—');

  return (
    <>
      <Seo title="HR Portal — Employment & Probation" canonicalPath="/hr" noIndex />
      <PageHero
        eyebrow="HR PORTAL · HR ADMIN & SUPER ADMIN ONLY"
        title="Employment & Probation Management"
        description="Manually record candidate joining, configure individual probation periods, extend durations with full history, and explicitly confirm completion."
        breadcrumbs={[{ label: 'HR Portal' }]}
        actions={
          <button type="button" className="button button-ghost" onClick={handleGenerateReminders}>
            <Bell size={15} /> Run Reminder Check
          </button>
        }
      />

      <section className="section soft-bg">
        <div className="container" style={{ display: 'grid', gap: 24 }}>
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-notice"><CheckCircle2 size={16} /> {message}</p>}

          {/* Real Database Summary Cards */}
          <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            {[
              { label: 'Employment Records', val: summary?.totalEmploymentRecords ?? 0 },
              { label: 'On Probation', val: summary?.currentlyOnProbation ?? 0 },
              { label: 'Due for Review', val: summary?.dueForReview ?? 0 },
              { label: 'Extended', val: summary?.probationExtended ?? 0 },
              { label: 'Completed', val: summary?.successfullyCompleted ?? 0 },
              { label: 'Failed', val: summary?.probationFailed ?? 0 },
              { label: 'Resigned', val: summary?.resigned ?? 0 },
            ].map((item) => (
              <div key={item.label} className="dashboard-card" style={{ padding: 18 }}>
                <span className="eyebrow" style={{ fontSize: 9 }}>{item.label}</span>
                <p style={{ fontSize: 26, fontWeight: 800, color: 'var(--navy)' }}>{item.val}</p>
              </div>
            ))}
          </div>

          {/* Create Employment + Configure Individual Probation */}
          <div className="employer-form-card">
            <div className="form-card-heading">
              <div>
                <span className="eyebrow">MANUAL JOINING RECORD</span>
                <h3>Record Candidate Joining &amp; Probation</h3>
              </div>
              <ShieldCheck size={22} style={{ color: 'var(--orange)' }} />
            </div>

            <div className="demo-banner" style={{ marginBottom: 14 }}>
              <Info size={15} />
              <span>
                Expected completion dates use <strong>UTC calendar days</strong> and are purely informational. Passing the date never confirms completion automatically.
              </span>
            </div>

            <form className="form-grid" onSubmit={handleCreateEmploymentAndProbation}>
              <label className="full-field">
                Candidate Identity *
                <select
                  required
                  value={empForm.candidateIdentityId}
                  onChange={(e) => setEmpForm((p) => ({ ...p, candidateIdentityId: e.target.value }))}
                >
                  <option value="">Select existing candidate...</option>
                  {candidates.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.fullName} — {c.normalizedEmail} {c.crmCandidateId ? `(CRM: ${c.crmCandidateId})` : '(CRM Unverified)'}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Employer / Company *
                <input required value={empForm.employerName} onChange={(e) => setEmpForm((p) => ({ ...p, employerName: e.target.value }))} />
              </label>
              <label>
                Job Title / Designation *
                <input required value={empForm.jobTitle} onChange={(e) => setEmpForm((p) => ({ ...p, jobTitle: e.target.value }))} />
              </label>
              <label>
                Department
                <input value={empForm.department} onChange={(e) => setEmpForm((p) => ({ ...p, department: e.target.value }))} />
              </label>
              <label>
                Joining Date *
                <input required type="date" value={empForm.joiningDate} onChange={(e) => setEmpForm((p) => ({ ...p, joiningDate: e.target.value }))} />
              </label>
              <label className="full-field">
                Individual Probation Duration (Days) *
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                  {PRESET_DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`category-pill ${Number(empForm.probationDurationDays) === d ? 'pill-active' : ''}`}
                      onClick={() => setEmpForm((p) => ({ ...p, probationDurationDays: d }))}
                    >
                      {d} days
                    </button>
                  ))}
                  <input
                    type="number"
                    min="1"
                    max="730"
                    style={{ width: 110, marginTop: 0 }}
                    value={empForm.probationDurationDays}
                    onChange={(e) => setEmpForm((p) => ({ ...p, probationDurationDays: e.target.value }))}
                  />
                </div>
              </label>
              <label className="full-field">
                Internal HR Remarks
                <textarea rows="2" value={empForm.internalRemarks} onChange={(e) => setEmpForm((p) => ({ ...p, internalRemarks: e.target.value }))} />
              </label>
              <button type="submit" className="button button-orange full-field">
                Save Employment &amp; Configure Probation
              </button>
            </form>
          </div>

          {/* Probation Management Table */}
          <div className="dashboard-card">
            <h3>Probation Management Table</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '10px 0 14px' }}>
              <input placeholder="Filter candidate..." value={filters.candidate} onChange={(e) => setFilters((p) => ({ ...p, candidate: e.target.value }))} style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }} />
              <input placeholder="Filter employer..." value={filters.employer} onChange={(e) => setFilters((p) => ({ ...p, employer: e.target.value }))} style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }} />
              <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}>
                <option value="all">All statuses</option>
                <option value="Probation Active">Probation Active</option>
                <option value="Probation Extended">Probation Extended</option>
                <option value="Successfully Completed">Successfully Completed</option>
                <option value="Failed">Failed</option>
                <option value="Resigned">Resigned</option>
              </select>
              <select value={filters.sort} onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))} style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}>
                <option value="asc">Expected Date (Earliest)</option>
                <option value="desc">Expected Date (Latest)</option>
              </select>
            </div>

            <div className="salary-table-wrap">
              <table className="salary-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Employer / Title</th>
                    <th>Joining</th>
                    <th>Duration</th>
                    <th>Expected Completion</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => {
                    const isOpen = ['Probation Active', 'Probation Extended'].includes(rec.probationStatus);
                    return (
                      <tr key={rec._id}>
                        <td><b>{rec.candidateIdentityId?.fullName || '—'}</b></td>
                        <td>{rec.employmentRecordId?.employerName}<br /><small>{rec.employmentRecordId?.jobTitle}</small></td>
                        <td>{fmtDate(rec.employmentRecordId?.joiningDate)}</td>
                        <td>{rec.probationDurationDays} days {rec.isExtended ? '(Ext.)' : ''}</td>
                        <td>{fmtDate(rec.expectedCompletionDate)}</td>
                        <td>{rec.probationStatus}</td>
                        <td>
                          {isOpen ? (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button type="button" className="button button-orange" style={{ padding: '6px 10px', fontSize: 11 }} onClick={() => setConfirmTarget(rec)}>
                                Confirm Complete
                              </button>
                              <button type="button" className="outline-button" style={{ padding: '6px 9px', fontSize: 11 }} onClick={() => setExtendTarget(rec)}>
                                Extend
                              </button>
                              <button type="button" className="outline-button" style={{ padding: '6px 9px', fontSize: 11 }} onClick={() => setFailTarget(rec)}>
                                Fail
                              </button>
                              <button type="button" className="outline-button" style={{ padding: '6px 9px', fontSize: 11 }} onClick={() => setResignTarget(rec)}>
                                Resign
                              </button>
                            </div>
                          ) : (
                            <small style={{ color: 'var(--muted)' }}>Closed</small>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* In-App HR Reminders */}
          <div className="dashboard-card">
            <h3>HR Probation Reminders (In-App)</h3>
            {reminders.length === 0 ? (
              <p>No active reminders yet. External SMTP/WhatsApp reminder delivery is inactive until configured.</p>
            ) : (
              reminders.slice(0, 10).map((rem) => (
                <div key={rem._id} className="status-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <b>{rem.title}</b>
                  <small style={{ color: 'var(--muted)' }}>{rem.message}</small>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Manual Confirmation Dialog */}
      {confirmTarget && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={() => setConfirmTarget(null)}><X /></button>
            <span className="eyebrow">EXPLICIT HR CONFIRMATION</span>
            <h2>Confirm Successful Probation Completion</h2>
            <p className="modal-intro">
              Review all details carefully. Confirming will update employment status, write an immutable audit log, and unlock referral reward eligibility (without approving a reward automatically).
            </p>
            <div className="status-row"><span>Candidate</span><b>{confirmTarget.candidateIdentityId?.fullName}</b></div>
            <div className="status-row"><span>Employer</span><b>{confirmTarget.employmentRecordId?.employerName}</b></div>
            <div className="status-row"><span>Job Title</span><b>{confirmTarget.employmentRecordId?.jobTitle}</b></div>
            <div className="status-row"><span>Joining Date</span><b>{fmtDate(confirmTarget.employmentRecordId?.joiningDate)}</b></div>
            <div className="status-row"><span>Probation Duration</span><b>{confirmTarget.probationDurationDays} days</b></div>
            <div className="status-row"><span>Expected Completion</span><b>{fmtDate(confirmTarget.expectedCompletionDate)}</b></div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button type="button" className="button button-orange" onClick={handleConfirmComplete}>
                Confirm Successful Probation Completion
              </button>
              <button type="button" className="outline-button" onClick={() => setConfirmTarget(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Extension Dialog */}
      {extendTarget && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={() => setExtendTarget(null)}><X /></button>
            <h2>Extend Probation</h2>
            <form className="form-grid" onSubmit={handleExtend}>
              <label className="full-field">Additional Days *<input type="number" min="1" max="365" required value={extendForm.additionalDays} onChange={(e) => setExtendForm((p) => ({ ...p, additionalDays: e.target.value }))} /></label>
              <label className="full-field">Reason for Extension *<textarea required rows="3" value={extendForm.reason} onChange={(e) => setExtendForm((p) => ({ ...p, reason: e.target.value }))} /></label>
              <label className="full-field">Internal Remarks<input value={extendForm.internalRemarks} onChange={(e) => setExtendForm((p) => ({ ...p, internalRemarks: e.target.value }))} /></label>
              <button type="submit" className="button button-orange full-field">Save Probation Extension</button>
            </form>
          </div>
        </div>
      )}

      {/* Fail Dialog */}
      {failTarget && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={() => setFailTarget(null)}><X /></button>
            <h2>Mark Probation Failed</h2>
            <form className="form-grid" onSubmit={handleFail}>
              <label className="full-field">Failure Reason *<textarea required rows="3" value={failReason} onChange={(e) => setFailReason(e.target.value)} /></label>
              <button type="submit" className="button button-orange full-field">Confirm Failed Status</button>
            </form>
          </div>
        </div>
      )}

      {/* Resign Dialog */}
      {resignTarget && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={() => setResignTarget(null)}><X /></button>
            <h2>Record Resignation</h2>
            <form className="form-grid" onSubmit={handleResign}>
              <label className="full-field">Resignation Date *<input required type="date" value={resignDate} onChange={(e) => setResignDate(e.target.value)} /></label>
              <button type="submit" className="button button-orange full-field">Save Resignation</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
