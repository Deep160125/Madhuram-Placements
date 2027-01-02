import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, FileText, Info, Loader2, Upload, X } from 'lucide-react';
import ResumePreviewModal from '../cv/ResumePreviewModal.jsx';
import {
  ALLOWED_RESUME_EXTENSIONS,
  isCrmConfigured,
  MAX_RESUME_SIZE_BYTES,
} from '../../config/siteConfig.ts';
import {
  createCandidate,
  uploadResume,
  validateResumeFile,
} from '../../services/crm/crmClient.ts';
import { jobFilterOptions } from '../../data/mockJobs.ts';

const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function CandidateApplicationForm({
  jobId = '',
  jobTitle = '',
  onSuccessDone = null,
}) {
  const [form, setForm] = useState({
    fullName: '',
    mobileNumber: '',
    email: '',
    totalExperience: '',
    currentLocation: '',
    preferredIndustry: '',
    consentAccepted: false,
  });
  const [resumeFile, setResumeFile] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const update = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setResumeError('');
    setUploadProgress(0);
    if (!file) {
      setResumeFile(null);
      return;
    }
    const validationError = validateResumeFile(file);
    if (validationError) {
      setResumeError(validationError);
      setResumeFile(null);
      e.target.value = '';
      return;
    }
    setResumeFile(file);
  };

  const clearFile = () => {
    setResumeFile(null);
    setResumeError('');
    setUploadProgress(0);
  };

  const resetForm = () => {
    setResult(null);
    setError('');
    setResumeError('');
    setResumeFile(null);
    setUploadProgress(0);
    setForm({
      fullName: '',
      mobileNumber: '',
      email: '',
      totalExperience: '',
      currentLocation: '',
      preferredIndustry: '',
      consentAccepted: false,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.fullName.trim() || !form.mobileNumber.trim() || !form.email.trim()) {
      setError('Please enter your Full Name, Mobile Number, and Email Address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!/^[+\d\s-]{10,15}$/.test(form.mobileNumber.trim())) {
      setError('Please enter a valid 10–15 digit mobile number.');
      return;
    }
    if (!form.totalExperience.trim() || !form.currentLocation.trim()) {
      setError('Please provide your Total Experience and Current Location.');
      return;
    }
    if (!resumeFile) {
      setError('Please attach your resume (PDF, DOC, or DOCX, max 5 MB).');
      return;
    }
    if (!form.consentAccepted) {
      setError('Please confirm your consent to proceed.');
      return;
    }

    setSubmitting(true);
    try {
      const uploadResult = await uploadResume(resumeFile, (pct) => setUploadProgress(pct));
      if (!uploadResult.ok) {
        setError(uploadResult.message);
        setSubmitting(false);
        return;
      }

      const candidateResult = await createCandidate({
        jobId: jobId || undefined,
        jobTitle: jobTitle || undefined,
        ...form,
        resumeFile,
      });

      if (!candidateResult.ok) {
        setError(candidateResult.message);
        setSubmitting(false);
        return;
      }

      setResult(candidateResult);
    } catch {
      setError('An unexpected error occurred while processing the form.');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="success-state">
        <span className="success-icon">
          <CheckCircle2 size={30} />
        </span>
        <h2>
          {result.mode === 'demo'
            ? 'Demo validation complete'
            : 'Application submitted'}
        </h2>
        <p>{result.message}</p>
        {result.mode === 'demo' && (
          <div className="demo-banner" style={{ textAlign: 'left', marginBottom: 20 }}>
            <Info size={16} />
            <span>
              <strong>CRM Not Connected:</strong> Your details and resume ({resumeFile?.name}) were NOT transmitted to any external server or database.
            </span>
          </div>
        )}
        <button
          type="button"
          className="button button-orange"
          onClick={onSuccessDone || resetForm}
        >
          {onSuccessDone ? 'Done' : 'Test another application'}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="form-grid" noValidate>
      {!isCrmConfigured() && (
        <div className="demo-banner full-field">
          <Info size={16} />
          <span>
            <strong>Demo Mode:</strong> Live CRM Add Candidate and Resume Upload APIs are awaiting documentation. Submissions here validate inputs locally only and are NOT sent to the CRM.
          </span>
        </div>
      )}

      <label>
        Full Name *
        <input
          name="fullName"
          value={form.fullName}
          onChange={update}
          placeholder="Your full name"
          autoComplete="name"
        />
      </label>
      <label>
        Mobile Number *
        <input
          name="mobileNumber"
          type="tel"
          value={form.mobileNumber}
          onChange={update}
          placeholder="10-digit mobile number"
          autoComplete="tel"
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
        Total Experience *
        <select name="totalExperience" value={form.totalExperience} onChange={update}>
          <option value="">Select experience</option>
          <option value="Fresher (0 years)">Fresher (0 years)</option>
          <option value="0–2 years">0–2 years</option>
          <option value="2–5 years">2–5 years</option>
          <option value="5–8 years">5–8 years</option>
          <option value="8+ years">8+ years</option>
        </select>
      </label>
      <label>
        Current Location *
        <input
          name="currentLocation"
          value={form.currentLocation}
          onChange={update}
          placeholder="e.g. Ahmedabad, Vadodara"
        />
      </label>
      <label>
        Preferred Industry
        <select name="preferredIndustry" value={form.preferredIndustry} onChange={update}>
          <option value="">Select industry (optional)</option>
          {jobFilterOptions.industries
            .filter((x) => x !== 'All industries' && x !== 'BFSI')
            .map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
        </select>
      </label>

      <div className="full-field">
        <label htmlFor="resume-upload-input" style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#536278' }}>
          Resume Upload ({ALLOWED_RESUME_EXTENSIONS.join(', ').toUpperCase()} · max {Math.round(MAX_RESUME_SIZE_BYTES / (1024 * 1024))} MB) *
        </label>
        <div className="resume-drop">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: '#475569' }}>
            <Upload size={16} style={{ color: 'var(--orange)', flexShrink: 0 }} />
            <input
              id="resume-upload-input"
              type="file"
              accept={ALLOWED_RESUME_EXTENSIONS.join(',')}
              onChange={handleFileChange}
              style={{ border: 0, padding: 0, margin: 0, background: 'transparent' }}
            />
          </div>
          {resumeFile && (
            <div className="resume-file-meta" style={{ flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <FileText size={14} />
                {resumeFile.name} ({formatFileSize(resumeFile.size)})
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="quick-view-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--navy)' }}
                >
                  <Eye size={13} /> Preview CV
                </button>
                <button
                  type="button"
                  onClick={clearFile}
                  aria-label="Remove selected file"
                  style={{ border: 0, background: 'none', color: '#64748b', display: 'grid', placeItems: 'center' }}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
          <ResumePreviewModal
            open={previewOpen}
            onClose={() => setPreviewOpen(false)}
            title={resumeFile ? `Preview: ${resumeFile.name}` : 'Resume Preview'}
            file={resumeFile}
            fileName={resumeFile?.name || ''}
            mimeType={resumeFile?.type || ''}
            fileSize={resumeFile?.size || 0}
          />
          {uploadProgress > 0 && submitting && (
            <div>
              <small style={{ fontSize: 10, color: 'var(--muted)' }}>
                Validating file locally (demo): {uploadProgress}%
              </small>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}
          {resumeError && <p className="form-error" style={{ margin: 0 }}>{resumeError}</p>}
        </div>
      </div>

      <label className="consent-row full-field">
        <input
          type="checkbox"
          name="consentAccepted"
          checked={form.consentAccepted}
          onChange={update}
        />
        <span>
          I consent to the recruitment team reviewing my details and resume for suitable employment opportunities, in line with the Privacy Policy. I understand this preview operates in demo mode.
        </span>
      </label>

      {error && <p className="form-error full-field" role="alert">{error}</p>}

      <button
        className="button button-orange full-field"
        type="submit"
        disabled={submitting}
      >
        {submitting ? (
          <>
            <Loader2 size={16} className="spin-icon" /> Processing preview...
          </>
        ) : (
          <>
            Submit Application (Demo) <ArrowRight size={17} />
          </>
        )}
      </button>
    </form>
  );
}
