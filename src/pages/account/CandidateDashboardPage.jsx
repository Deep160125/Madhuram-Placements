import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  Eye,
  FileText,
  Info,
  PencilLine,
} from 'lucide-react';
import PageHero from '../../components/PageHero.jsx';
import Seo from '../../components/common/Seo.jsx';
import ResumePreviewModal from '../../components/cv/ResumePreviewModal.jsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest, downloadAuthorizedBlob } from '../../services/auth/authApi.ts';
import { MAX_SAVED_CVS } from '../../config/siteConfig.ts';

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CandidateDashboardPage() {
  const { user, referralSummary } = useAuth();
  const [candidate, setCandidate] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [applications, setApplications] = useState([]);
  const [previewTarget, setPreviewTarget] = useState(null);
  const [applyForm, setApplyForm] = useState({
    jobId: '',
    jobTitle: '',
    company: '',
    resumeRecordId: '',
  });
  const [applyStatus, setApplyStatus] = useState({ type: '', text: '' });

  const loadData = useCallback(async () => {
    const [candRes, appRes] = await Promise.all([
      apiRequest('/api/candidates/me', { auth: true }),
      apiRequest('/api/applications/me', { auth: true }),
    ]);

    if (candRes.ok && candRes.data.candidate) {
      const c = candRes.data.candidate;
      setCandidate(c);
      const list = c.resumes || [];
      setResumes(list);
      const active = list.find((r) => r.isCurrent) || list[0];
      setApplyForm((prev) => ({
        ...prev,
        resumeRecordId: prev.resumeRecordId || active?.id || '',
      }));
    }

    if (appRes.ok) setApplications(appRes.data.applications || []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickApply = async (e) => {
    e.preventDefault();
    setApplyStatus({ type: '', text: '' });
    const res = await apiRequest('/api/applications', {
      method: 'POST',
      auth: true,
      body: {
        jobId: applyForm.jobId,
        jobTitle: applyForm.jobTitle,
        company: applyForm.company,
        resumeRecordId: applyForm.resumeRecordId || undefined,
      },
    });
    if (res.status === 409 || res.code === 'ALREADY_APPLIED') {
      setApplyStatus({
        type: 'warn',
        text: 'Already Applied — you have already applied for this job with this resume.',
      });
      return;
    }
    if (!res.ok) {
      setApplyStatus({ type: 'error', text: res.message || 'Application submission failed.' });
      return;
    }
    setApplyStatus({ type: 'ok', text: 'Application submitted successfully.' });
    setApplyForm((p) => ({ ...p, jobId: '', jobTitle: '', company: '' }));
    await loadData();
  };

  const currentResume = resumes.find((r) => r.isCurrent) || resumes[0] || null;
  const olderResumes = resumes.filter((r) => r.id !== currentResume?.id);

  return (
    <>
      <Seo title="Candidate Portal" canonicalPath="/candidate/dashboard" noIndex />
      <PageHero
        eyebrow="CANDIDATE PORTAL"
        title={`Welcome, ${candidate?.fullName || user?.fullName || 'Candidate'}`}
        description={`Profile completion: ${candidate?.profileCompletionPercent ?? 0}% · Saved CVs: ${resumes.length} · Referral Code: ${user?.referralCode || ''}`}
        breadcrumbs={[{ label: 'Candidate Dashboard' }]}
        actions={
          <>
            <Link to="/jobs" className="button button-orange">
              Browse Available Jobs <ArrowRight size={16} />
            </Link>
            <Link to="/profile?edit=1" className="button button-ghost">
              <PencilLine size={15} /> Update Profile &amp; CV
            </Link>
          </>
        }
      />

      <section className="section soft-bg">
        <div className="container" style={{ display: 'grid', gap: 24 }}>
          {/* Progress */}
          <div className="dashboard-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ margin: 0 }}>Profile Completion</h3>
              <b style={{ color: 'var(--orange)' }}>{candidate?.profileCompletionPercent ?? 0}%</b>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${candidate?.profileCompletionPercent ?? 0}%` }} />
            </div>
            {!currentResume && (
              <div className="demo-banner" style={{ marginTop: 10 }}>
                <Info size={16} />
                <span>
                  Your CV is mandatory with your profile. Click{' '}
                  <Link to="/profile?edit=1" style={{ color: 'var(--orange)', fontWeight: 700 }}>
                    Update Profile &amp; CV
                  </Link>{' '}
                  to attach your resume.
                </span>
              </div>
            )}
          </div>

          <div className="profile-layout">
            {/* Read-only Saved CVs Summary (NO standalone CV upload outside Update Profile / Apply) */}
            <aside className="dashboard-card">
              <span className="eyebrow">SAVED RESUMES · READ-ONLY</span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <h3>Your CV Library</h3>
                <div className="cv-slot-meter" aria-label={`CV storage slots: ${resumes.length} of ${candidate?.maxSavedCvs || MAX_SAVED_CVS} used`}>
                  <div className="cv-slot-dots">
                    {Array.from({ length: candidate?.maxSavedCvs || MAX_SAVED_CVS }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`cv-slot-dot ${idx < resumes.length ? (resumes.length >= (candidate?.maxSavedCvs || MAX_SAVED_CVS) ? 'is-full' : 'is-used') : ''}`}
                      />
                    ))}
                  </div>
                  <small><b>{resumes.length}/{candidate?.maxSavedCvs || MAX_SAVED_CVS}</b></small>
                </div>
              </div>
              <p>
                Up to {candidate?.maxSavedCvs || MAX_SAVED_CVS} CVs can be saved. Update, swap, or delete CVs anytime inside <strong>Update Profile</strong>.
              </p>

              <div className="cv-saved-list" style={{ marginTop: 6 }}>
                {resumes.length === 0 && (
                  <small style={{ color: 'var(--muted)' }}>No resume saved yet.</small>
                )}
                {currentResume && (
                  <div className="status-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--navy)', wordBreak: 'break-word' }}>
                        <FileText size={14} style={{ color: 'var(--orange)', flexShrink: 0 }} /> {currentResume.originalFileName}
                      </span>
                      <span className="badge-verified">Current</span>
                    </div>
                    <small style={{ color: 'var(--muted)' }}>
                      {formatFileSize(currentResume.fileSize)} · {new Date(currentResume.uploadedAt).toLocaleDateString()}
                    </small>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="outline-button pdf-action-btn"
                        onClick={() =>
                          setPreviewTarget({
                            title: currentResume.originalFileName,
                            fileName: currentResume.originalFileName,
                            mimeType: currentResume.mimeType,
                            fileSize: currentResume.fileSize,
                            uploadedAt: currentResume.uploadedAt,
                            downloadPath: `/api/candidates/me/resumes/${currentResume.id}/download`,
                          })
                        }
                      >
                        <Eye size={13} /> Preview
                      </button>
                      <button
                        type="button"
                        className="outline-button pdf-action-btn"
                        onClick={() =>
                          downloadAuthorizedBlob(
                            `/api/candidates/me/resumes/${currentResume.id}/download`,
                            currentResume.originalFileName
                          )
                        }
                      >
                        <Download size={13} /> Download
                      </button>
                    </div>
                  </div>
                )}

                {olderResumes.length > 0 && (
                  <small className="cv-history-label">Older Saved CVs ({olderResumes.length})</small>
                )}
                {olderResumes.map((r) => (
                  <div key={r.id} className="status-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--navy)', wordBreak: 'break-word' }}>
                        <FileText size={14} style={{ flexShrink: 0 }} /> {r.originalFileName}
                      </span>
                      <span className="badge-unverified">Older CV</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="quick-view-btn"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--navy)' }}
                        onClick={() =>
                          setPreviewTarget({
                            title: r.originalFileName,
                            fileName: r.originalFileName,
                            mimeType: r.mimeType,
                            fileSize: r.fileSize,
                            uploadedAt: r.uploadedAt,
                            downloadPath: `/api/candidates/me/resumes/${r.id}/download`,
                          })
                        }
                      >
                        <Eye size={13} /> Preview
                      </button>
                      <button
                        type="button"
                        className="quick-view-btn"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={() =>
                          downloadAuthorizedBlob(
                            `/api/candidates/me/resumes/${r.id}/download`,
                            r.originalFileName
                          )
                        }
                      >
                        <Download size={13} /> Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <Link
                to="/profile?edit=1"
                className="button button-orange"
                style={{ marginTop: 10, justifyContent: 'center' }}
              >
                <PencilLine size={15} /> Update Profile &amp; CV
              </Link>
            </aside>

            {/* Saved Profile Snapshot */}
            <div className="employer-form-card">
              <div className="form-card-heading">
                <div>
                  <span className="eyebrow">CANDIDATE PROFILE SNAPSHOT</span>
                  <h3>Your saved details</h3>
                </div>
                <Link to="/profile" className="outline-button">
                  View Full Profile
                </Link>
              </div>
              <div className="profile-view-grid">
                <div className="profile-field-item">
                  <small>Full Name</small>
                  <strong>{candidate?.fullName || user?.fullName || 'Not provided'}</strong>
                </div>
                <div className="profile-field-item">
                  <small>Email</small>
                  <strong>{candidate?.email || user?.email || 'Not provided'}</strong>
                </div>
                <div className="profile-field-item">
                  <small>Mobile</small>
                  <strong>{candidate?.mobile || user?.mobile || 'Not provided'}</strong>
                </div>
                <div className="profile-field-item">
                  <small>Location</small>
                  <strong>
                    {candidate?.currentLocation ||
                      [candidate?.currentCity, candidate?.state].filter(Boolean).join(', ') ||
                      'Not provided'}
                  </strong>
                </div>
                <div className="profile-field-item">
                  <small>Experience</small>
                  <strong>
                    {candidate?.totalExperienceYears !== null &&
                    candidate?.totalExperienceYears !== undefined
                      ? `${candidate.totalExperienceYears} years`
                      : 'Not provided'}
                  </strong>
                </div>
                <div className="profile-field-item">
                  <small>Highest Qualification</small>
                  <strong>{candidate?.highestQualification || 'Not provided'}</strong>
                </div>
                <div className="profile-field-item">
                  <small>Preferred Role</small>
                  <strong>{candidate?.preferredJobRole || 'Not provided'}</strong>
                </div>
                <div className="profile-field-item">
                  <small>Preferred Industry</small>
                  <strong>{candidate?.preferredIndustry || 'Not provided'}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* My Applications (with CV preview for the exact CV submitted) */}
          <div className="dashboard-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <span className="eyebrow">MY APPLICATIONS</span>
                <h3>Submitted Job Applications</h3>
              </div>
              <small style={{ color: 'var(--muted)' }}>
                Only submission confirmation &amp; duplicate prevention (&ldquo;Already Applied&rdquo;) are displayed.
              </small>
            </div>

            {applications.length === 0 ? (
              <p style={{ marginTop: 10 }}>No applications submitted yet.</p>
            ) : (
              <div className="salary-table-wrap" style={{ marginTop: 12 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Job Title</th>
                      <th>Company</th>
                      <th>CV Used</th>
                      <th>Submitted On</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app.id}>
                        <td><b>{app.jobTitle}</b></td>
                        <td>{app.company || '—'}</td>
                        <td>
                          {app.resumeRecordId ? (
                            <button
                              type="button"
                              className="quick-view-btn"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--navy)' }}
                              onClick={() =>
                                setPreviewTarget({
                                  title: `CV submitted for ${app.jobTitle}`,
                                  fileName: app.resumeFileName,
                                  mimeType: app.resumeMimeType,
                                  downloadPath: `/api/candidates/me/resumes/${app.resumeRecordId}/download`,
                                })
                              }
                            >
                              <Eye size={13} /> {app.resumeFileName || 'View CV'}
                            </button>
                          ) : (
                            app.resumeFileName || '—'
                          )}
                        </td>
                        <td>{new Date(app.applicationSubmittedAt).toLocaleDateString()}</td>
                        <td><span className="badge-verified">Submitted</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Responsive Direct Job Reference Apply */}
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--line)' }}>
              <div className="demo-banner" style={{ marginBottom: 12 }}>
                <Info size={15} />
                <span>
                  Quick-apply by Job Vacancy ID using any saved CV (tests live backend <strong>Already Applied (409)</strong> duplicate protection).
                </span>
              </div>
              <form className="quick-apply-grid" onSubmit={handleQuickApply}>
                <label>
                  Job ID *
                  <input required value={applyForm.jobId} onChange={(e) => setApplyForm((p) => ({ ...p, jobId: e.target.value }))} placeholder="e.g. JOB-1001" />
                </label>
                <label>
                  Job Title *
                  <input required value={applyForm.jobTitle} onChange={(e) => setApplyForm((p) => ({ ...p, jobTitle: e.target.value }))} placeholder="e.g. Relationship Manager" />
                </label>
                <label>
                  Company
                  <input value={applyForm.company} onChange={(e) => setApplyForm((p) => ({ ...p, company: e.target.value }))} placeholder="Optional" />
                </label>
                <label>
                  CV to Submit
                  <select
                    value={applyForm.resumeRecordId}
                    onChange={(e) => setApplyForm((p) => ({ ...p, resumeRecordId: e.target.value }))}
                  >
                    {resumes.length === 0 && <option value="">No CV saved</option>}
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.originalFileName} {r.isCurrent ? '(Current)' : '(Older)'}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="submit" className="button button-orange" disabled={resumes.length === 0}>
                  Apply
                </button>
              </form>
              {applyStatus.text && (
                <p
                  className={applyStatus.type === 'ok' ? 'form-notice' : 'form-error'}
                  style={{ marginTop: 10 }}
                >
                  {applyStatus.text}
                </p>
              )}
            </div>
          </div>

          {/* Refer Other Candidates (Unified Account) */}
          <div className="dashboard-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <span className="eyebrow">REFER &amp; EARN · SAME ACCOUNT</span>
                <h3 style={{ marginTop: 4 }}>Refer other candidates with your unique code</h3>
                <p style={{ marginTop: 6 }}>
                  Code: <b style={{ color: 'var(--orange)' }}>{user?.referralCode || '—'}</b> · Referred sign-ups:{' '}
                  <b>{referralSummary?.attributedReferrals ?? 0}</b>
                </p>
              </div>
              <Link to="/referrer/dashboard" className="button button-orange">
                Open Referral Dashboard <ArrowRight size={15} />
              </Link>
            </div>
          </div>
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
