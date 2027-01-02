import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Info,
  Loader2,
  Upload,
} from 'lucide-react';
import PageHero from '../../components/PageHero.jsx';
import Seo from '../../components/common/Seo.jsx';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  apiRequest,
  downloadAuthorizedBlob,
  uploadAuthorizedFormData,
} from '../../services/auth/authApi.ts';

export default function CandidateDashboardPage() {
  const { user, referralSummary } = useAuth();
  const [candidate, setCandidate] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    currentCity: '',
    state: '',
    totalExperienceYears: '',
    currentEmploymentStatus: '',
    highestQualification: '',
    preferredJobRole: '',
    preferredIndustry: '',
    linkedinUrl: '',
    additionalInfo: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [applyForm, setApplyForm] = useState({ jobId: '', jobTitle: '', company: '' });
  const [applyStatus, setApplyStatus] = useState({ type: '', text: '' });

  const loadData = useCallback(async () => {
    const [candRes, resRes, appRes] = await Promise.all([
      apiRequest('/api/candidates/me', { auth: true }),
      apiRequest('/api/candidates/me/resumes', { auth: true }),
      apiRequest('/api/applications/me', { auth: true }),
    ]);

    if (candRes.ok && candRes.data.candidate) {
      const c = candRes.data.candidate;
      setCandidate(c);
      setForm({
        fullName: c.fullName || user?.fullName || '',
        email: c.email || user?.email || '',
        mobile: c.mobile || user?.mobile || '',
        currentCity: c.currentCity || '',
        state: c.state || '',
        totalExperienceYears:
          c.totalExperienceYears !== null && c.totalExperienceYears !== undefined
            ? String(c.totalExperienceYears)
            : '',
        currentEmploymentStatus: c.currentEmploymentStatus || '',
        highestQualification: c.highestQualification || '',
        preferredJobRole: c.preferredJobRole || '',
        preferredIndustry: c.preferredIndustry || '',
        linkedinUrl: c.linkedinUrl || '',
        additionalInfo: c.additionalInfo || '',
      });
    } else if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: user.fullName || '',
        email: user.email || '',
        mobile: user.mobile || '',
      }));
    }

    if (resRes.ok) setResumes(resRes.data.resumes || []);
    if (appRes.ok) setApplications(appRes.data.applications || []);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const update = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      const payload = {
        ...form,
        totalExperienceYears:
          form.totalExperienceYears === '' ? null : Number(form.totalExperienceYears),
      };
      const res = await apiRequest('/api/candidates/me', {
        method: 'PATCH',
        auth: true,
        body: payload,
      });
      if (!res.ok) {
        setErr(res.message || 'Unable to save candidate profile.');
        return;
      }
      setMsg('Candidate profile saved successfully.');
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr('');
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const res = await uploadAuthorizedFormData('/api/candidates/me/resume', fd);
      if (!res.ok) {
        setErr(res.message || 'Resume upload failed.');
        return;
      }
      setMsg(res.message || 'Resume uploaded securely.');
      await loadData();
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleQuickApply = async (e) => {
    e.preventDefault();
    setApplyStatus({ type: '', text: '' });
    const res = await apiRequest('/api/applications', {
      method: 'POST',
      auth: true,
      body: applyForm,
    });
    if (res.status === 409 || res.code === 'ALREADY_APPLIED') {
      setApplyStatus({ type: 'warn', text: 'Already Applied — you have already applied for this job with this resume.' });
      return;
    }
    if (!res.ok) {
      setApplyStatus({ type: 'error', text: res.message || 'Application submission failed.' });
      return;
    }
    setApplyStatus({ type: 'ok', text: 'Application submitted successfully.' });
    setApplyForm({ jobId: '', jobTitle: '', company: '' });
    await loadData();
  };

  return (
    <>
      <Seo title="Candidate Portal" canonicalPath="/candidate/dashboard" noIndex />
      <PageHero
        eyebrow="CANDIDATE PORTAL"
        title={`Welcome, ${user?.fullName || 'Candidate'}`}
        description={`Profile completion: ${candidate?.profileCompletionPercent ?? 0}% · Referral Code: ${user?.referralCode || ''} (${referralSummary?.attributedReferrals ?? 0} referrals)`}
        breadcrumbs={[{ label: 'Candidate Dashboard' }]}
        actions={
          <>
            <Link to="/jobs" className="button button-orange">
              Browse Available Jobs <ArrowRight size={16} />
            </Link>
            <Link to="/referrer/dashboard" className="button button-ghost">
              Referrer Hub
            </Link>
          </>
        }
      />

      <section className="section soft-bg">
        <div className="container" style={{ display: 'grid', gap: 26 }}>
          {/* Progress & Feedback */}
          <div className="dashboard-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ margin: 0 }}>Profile Completion</h3>
              <b style={{ color: 'var(--orange)' }}>{candidate?.profileCompletionPercent ?? 0}%</b>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${candidate?.profileCompletionPercent ?? 0}%` }} />
            </div>
            {err && <p className="form-error" role="alert">{err}</p>}
            {msg && <p className="form-notice"><CheckCircle2 size={15} /> {msg}</p>}
          </div>

          <div className="profile-layout">
            {/* Private Resume Management */}
            <aside className="dashboard-card">
              <span className="eyebrow">PRIVATE CV STORAGE</span>
              <h3>Manage Your Resume</h3>
              <p>Supported: PDF, DOC, DOCX (max 5 MB). Previous versions are preserved automatically and never made public.</p>
              <label className="outline-button" style={{ justifyContent: 'center', cursor: 'pointer', marginTop: 6 }}>
                {uploading ? <><Loader2 size={15} className="spin-icon" /> Uploading...</> : <><Upload size={15} /> Upload New / Updated CV</>}
                <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} style={{ display: 'none' }} disabled={uploading} />
              </label>

              <div style={{ marginTop: 14, display: 'grid', gap: 10 }}>
                {resumes.length === 0 && <small style={{ color: 'var(--muted)' }}>No resume uploaded yet.</small>}
                {resumes.map((r) => (
                  <div key={r.id} className="status-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--navy)' }}>
                        <FileText size={14} /> {r.originalFileName}
                      </span>
                      {r.isCurrent ? (
                        <span className="badge-verified">Current</span>
                      ) : (
                        <span className="badge-unverified">History</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="quick-view-btn"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      onClick={() => downloadAuthorizedBlob(`/api/candidates/me/resumes/${r.id}/download`, r.originalFileName)}
                    >
                      <Download size={13} /> Authorized Download
                    </button>
                  </div>
                ))}
              </div>
            </aside>

            {/* Candidate Profile Form */}
            <div className="employer-form-card">
              <div className="form-card-heading">
                <div>
                  <span className="eyebrow">CANDIDATE IDENTITY</span>
                  <h3>Complete your candidate profile</h3>
                </div>
              </div>
              <form className="form-grid" onSubmit={saveProfile}>
                <label>Full Name<input name="fullName" value={form.fullName} onChange={update} /></label>
                <label>Email<input name="email" type="email" value={form.email} onChange={update} /></label>
                <label>Mobile Number<input name="mobile" value={form.mobile} onChange={update} /></label>
                <label>Current City<input name="currentCity" value={form.currentCity} onChange={update} placeholder="e.g. Ahmedabad" /></label>
                <label>State<input name="state" value={form.state} onChange={update} placeholder="e.g. Gujarat" /></label>
                <label>Total Experience (Years)<input name="totalExperienceYears" type="number" min="0" max="60" step="0.5" value={form.totalExperienceYears} onChange={update} /></label>
                <label>Employment Status
                  <select name="currentEmploymentStatus" value={form.currentEmploymentStatus} onChange={update}>
                    <option value="">Select status</option>
                    <option value="employed">Employed</option>
                    <option value="notice_period">Serving Notice Period</option>
                    <option value="unemployed">Looking Immediately</option>
                    <option value="student">Student / Fresher</option>
                    <option value="freelance">Freelance / Contract</option>
                  </select>
                </label>
                <label>Highest Qualification<input name="highestQualification" value={form.highestQualification} onChange={update} placeholder="e.g. MBA Finance" /></label>
                <label>Preferred Job Role<input name="preferredJobRole" value={form.preferredJobRole} onChange={update} placeholder="e.g. Relationship Manager" /></label>
                <label>Preferred Industry<input name="preferredIndustry" value={form.preferredIndustry} onChange={update} placeholder="e.g. Banking / BFSI" /></label>
                <label className="full-field">LinkedIn URL (Optional)<input name="linkedinUrl" value={form.linkedinUrl} onChange={update} placeholder="https://linkedin.com/in/..." /></label>
                <label className="full-field">Additional Information<textarea name="additionalInfo" rows="3" value={form.additionalInfo} onChange={update} /></label>
                <button type="submit" className="button button-orange full-field" disabled={saving}>
                  {saving ? <><Loader2 size={15} className="spin-icon" /> Saving...</> : 'Save Candidate Profile'}
                </button>
              </form>
            </div>
          </div>

          {/* My Applications (NO recruitment stage timeline, NO CRM notes) */}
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
                      <th>Resume Used</th>
                      <th>Submitted On</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app.id}>
                        <td><b>{app.jobTitle}</b></td>
                        <td>{app.company || '—'}</td>
                        <td>{app.resumeFileName || '—'}</td>
                        <td>{new Date(app.applicationSubmittedAt).toLocaleDateString()}</td>
                        <td><span className="badge-verified">Submitted</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Backend Duplicate Check Tester / Direct Job Reference Apply */}
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--line)' }}>
              <div className="demo-banner" style={{ marginBottom: 12 }}>
                <Info size={15} />
                <span>
                  Submit by Job Vacancy ID using your current saved CV to exercise live backend <strong>Already Applied (409)</strong> protection.
                </span>
              </div>
              <form className="form-grid" onSubmit={handleQuickApply} style={{ gridTemplateColumns: '1fr 1fr 1fr auto', alignItems: 'end' }}>
                <label>Job ID *<input required value={applyForm.jobId} onChange={(e) => setApplyForm((p) => ({ ...p, jobId: e.target.value }))} placeholder="e.g. JOB-1001" /></label>
                <label>Job Title *<input required value={applyForm.jobTitle} onChange={(e) => setApplyForm((p) => ({ ...p, jobTitle: e.target.value }))} placeholder="e.g. Relationship Manager" /></label>
                <label>Company<input value={applyForm.company} onChange={(e) => setApplyForm((p) => ({ ...p, company: e.target.value }))} placeholder="Optional" /></label>
                <button type="submit" className="button button-orange">Apply</button>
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
    </>
  );
}
