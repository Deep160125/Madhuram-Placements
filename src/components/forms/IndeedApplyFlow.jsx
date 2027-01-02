import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Info,
  Loader2,
  Repeat2,
  Upload,
} from 'lucide-react';
import {
  ALLOWED_RESUME_EXTENSIONS,
  MAX_RESUME_SIZE_BYTES,
  MAX_SAVED_CVS,
} from '../../config/siteConfig.ts';
import {
  apiRequest,
  uploadAuthorizedFormData,
} from '../../services/auth/authApi.ts';
import { useToast } from '../../context/ToastContext.jsx';
import ResumePdfViewer from '../cv/ResumePdfViewer.jsx';
import ResumePreviewModal from '../cv/ResumePreviewModal.jsx';

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Indeed-style 3-step authenticated job application flow:
 * 1. Choose Current CV, an Older Saved CV, or Upload a New CV (older CVs are never removed).
 * 2. Preview the exact chosen CV inside the embedded in-website PDF viewer & explicitly confirm.
 * 3. Submit via backend with real duplicate ("Already Applied" 409) protection.
 */
export default function IndeedApplyFlow({ jobId, jobTitle, company = '', location = '' }) {
  const { showToast } = useToast();
  const [step, setStep] = useState(1); // 1 = Select CV, 2 = Review PDF & Confirm, 3 = Success
  const [loading, setLoading] = useState(true);
  const [candidate, setCandidate] = useState(null);
  const [resumes, setResumes] = useState([]);

  // selection: { mode: 'saved', resumeId } | { mode: 'new' }
  const [selectionMode, setSelectionMode] = useState('saved');
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [newFile, setNewFile] = useState(null);
  const [replaceResumeId, setReplaceResumeId] = useState('');
  const [maxSavedCvs, setMaxSavedCvs] = useState(MAX_SAVED_CVS);
  const [setNewAsCurrent, setSetNewAsCurrent] = useState(false);
  const [fileError, setFileError] = useState('');

  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [submittedApp, setSubmittedApp] = useState(null);
  const [previewModalTarget, setPreviewModalTarget] = useState(null);

  const loadCandidate = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/candidates/me', { auth: true });
      if (res.ok && res.data.candidate) {
        const c = res.data.candidate;
        setCandidate(c);
        const list = c.resumes || [];
        setResumes(list);
        if (c.maxSavedCvs) setMaxSavedCvs(c.maxSavedCvs);
        if (list.length > 0) {
          const active = list.find((r) => r.isCurrent) || list[0];
          setSelectionMode('saved');
          setSelectedResumeId(active.id);
          setSetNewAsCurrent(false);
        } else {
          setSelectionMode('new');
          setSetNewAsCurrent(true);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCandidate();
  }, [loadCandidate]);

  const isSlotsFull = resumes.length >= maxSavedCvs;

  const handleFilePick = (e, targetSwapId = '') => {
    const file = e.target.files?.[0] || null;
    setFileError('');
    if (!file) {
      setNewFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    const okExt = ALLOWED_RESUME_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!okExt) {
      setFileError(`Please upload a valid resume (${ALLOWED_RESUME_EXTENSIONS.join(', ').toUpperCase()}).`);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_RESUME_SIZE_BYTES) {
      setFileError(`Resume must be ${Math.round(MAX_RESUME_SIZE_BYTES / (1024 * 1024))} MB or smaller.`);
      e.target.value = '';
      return;
    }
    setSelectionMode('new');
    if (targetSwapId) {
      setReplaceResumeId(targetSwapId);
    } else if (isSlotsFull && !replaceResumeId) {
      setReplaceResumeId(resumes[resumes.length - 1]?.id || '');
    }
    setNewFile(file);
  };

  const selectedSavedResume = resumes.find((r) => r.id === selectedResumeId) || null;
  const swapTargetResume = resumes.find((r) => r.id === replaceResumeId) || null;
  const currentResume = resumes.find((r) => r.isCurrent) || resumes[0] || null;
  const olderResumes = resumes.filter((r) => r.id !== currentResume?.id);

  const handleContinueToReview = () => {
    setSubmitError('');
    setAlreadyApplied(false);
    if (selectionMode === 'saved' && !selectedSavedResume) {
      setSubmitError('Please select a saved CV or upload a new CV to continue.');
      return;
    }
    if (selectionMode === 'new' && !newFile) {
      setFileError('Please attach your new CV file before continuing.');
      return;
    }
    if (selectionMode === 'new' && isSlotsFull && !replaceResumeId) {
      setFileError(`All ${maxSavedCvs} CV slots are full. Select which saved CV to swap with your new one.`);
      return;
    }
    setConfirmed(false);
    setStep(2);
  };

  const handleConfirmSubmit = async () => {
    if (!confirmed) {
      setSubmitError('Please confirm that you want to apply with this CV.');
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    setAlreadyApplied(false);

    try {
      let resumeRecordIdToUse = selectedResumeId;

      if (selectionMode === 'new' && newFile) {
        const fd = new FormData();
        fd.append('resume', newFile);
        fd.append('purpose', 'apply');
        fd.append('setAsCurrent', setNewAsCurrent ? 'true' : 'false');
        if (replaceResumeId) {
          fd.append('replaceResumeId', replaceResumeId);
        }
        const uploadRes = await uploadAuthorizedFormData('/api/candidates/me/resume', fd, 'POST');
        if (!uploadRes.ok || !uploadRes.data?.resume?.id) {
          const msg = uploadRes.message || 'Unable to save your new CV.';
          setSubmitError(msg);
          showToast(msg, 'error');
          return;
        }
        resumeRecordIdToUse = uploadRes.data.resume.id;
        showToast(
          uploadRes.data.swapped
            ? `CV swapped successfully with ${newFile.name}`
            : `New CV uploaded: ${newFile.name}`,
          'success'
        );
      }

      const appRes = await apiRequest('/api/applications', {
        method: 'POST',
        auth: true,
        body: {
          jobId: String(jobId),
          jobTitle: jobTitle || `Job ${jobId}`,
          company: company || '',
          resumeRecordId: resumeRecordIdToUse,
          submissionSource: 'apply_form',
        },
      });

      if (appRes.status === 409 || appRes.code === 'ALREADY_APPLIED') {
        setAlreadyApplied(true);
        const dupMsg = 'Already Applied — you have already submitted an application for this job using this exact CV.';
        setSubmitError(dupMsg);
        showToast('Already Applied with this CV', 'info');
        return;
      }

      if (!appRes.ok) {
        const errMsg = appRes.message || 'Unable to submit application.';
        setSubmitError(errMsg);
        showToast(errMsg, 'error');
        return;
      }

      setSubmittedApp(appRes.data.application);
      showToast('Application submitted successfully!', 'success');
      setStep(3);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '44px 0' }}>
        <Loader2 size={26} className="spin-icon" style={{ color: 'var(--orange)' }} />
        <p style={{ color: 'var(--muted)', fontSize: 13 }}>Loading your saved profile &amp; CVs...</p>
      </div>
    );
  }

  return (
    <div className="indeed-apply-wrap">
      {/* Step indicator */}
      <div className="apply-steps" aria-label="Application progress">
        <div className={`apply-step ${step === 1 ? 'is-active' : step > 1 ? 'is-done' : ''}`}>
          <span>1</span>
          <strong>Select CV</strong>
        </div>
        <div className="apply-step-line" />
        <div className={`apply-step ${step === 2 ? 'is-active' : step > 2 ? 'is-done' : ''}`}>
          <span>2</span>
          <strong>Preview &amp; Confirm</strong>
        </div>
        <div className="apply-step-line" />
        <div className={`apply-step ${step === 3 ? 'is-active is-done' : ''}`}>
          <span>3</span>
          <strong>Submitted</strong>
        </div>
      </div>

      {/* STEP 1: Select Current, Older, or Upload New CV */}
      {step === 1 && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h4 style={{ margin: '0 0 6px', fontSize: 17, color: 'var(--navy)' }}>
                Which CV would you like to use for this role?
              </h4>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.6 }}>
                Choose your current CV, pick an older CV saved for another sector, or upload/swap a new CV. You will preview the selected PDF before submitting.
              </p>
            </div>
            <div className="cv-slot-meter" aria-label={`CV storage slots: ${resumes.length} of ${maxSavedCvs} used`}>
              <div className="cv-slot-dots">
                {Array.from({ length: maxSavedCvs }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`cv-slot-dot ${idx < resumes.length ? (isSlotsFull ? 'is-full' : 'is-used') : ''}`}
                  />
                ))}
              </div>
              <small>
                <b>{resumes.length}/{maxSavedCvs}</b> slots {isSlotsFull ? '· Full' : 'used'}
              </small>
            </div>
          </div>

          {resumes.length === 0 && (
            <div className="demo-banner">
              <Info size={16} />
              <span>
                You don&apos;t have a saved CV on your account yet. Upload one below (it will be saved permanently with your profile), or{' '}
                <Link to="/profile?edit=1" style={{ color: 'var(--orange)', fontWeight: 700 }}>
                  complete your full profile first
                </Link>
                .
              </span>
            </div>
          )}

          <div className="cv-option-list">
            {currentResume && (
              <label
                className={`cv-option-card ${
                  selectionMode === 'saved' && selectedResumeId === currentResume.id
                    ? 'cv-option-selected'
                    : ''
                }`}
              >
                <input
                  type="radio"
                  name="applyCvChoice"
                  checked={selectionMode === 'saved' && selectedResumeId === currentResume.id}
                  onChange={() => {
                    setSelectionMode('saved');
                    setSelectedResumeId(currentResume.id);
                    setSubmitError('');
                  }}
                />
                <div className="cv-option-body">
                  <div className="cv-option-title">
                    <FileText size={16} style={{ color: 'var(--orange)', flexShrink: 0 }} />
                    <strong>{currentResume.originalFileName}</strong>
                    <span className="badge-verified">Current CV</span>
                  </div>
                  <small>
                    {formatFileSize(currentResume.fileSize)} · Uploaded {new Date(currentResume.uploadedAt).toLocaleDateString()}
                  </small>
                </div>
                <div className="cv-saved-actions">
                  <button
                    type="button"
                    className="outline-button pdf-action-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      setPreviewModalTarget({
                        title: currentResume.originalFileName,
                        fileName: currentResume.originalFileName,
                        mimeType: currentResume.mimeType,
                        fileSize: currentResume.fileSize,
                        uploadedAt: currentResume.uploadedAt,
                        downloadPath: `/api/candidates/me/resumes/${currentResume.id}/download`,
                      });
                    }}
                  >
                    <Eye size={14} /> Preview
                  </button>
                  <label
                    className="cv-btn-swap pdf-action-btn"
                    title="Swap this CV with a newer file"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Repeat2 size={15} className="swap-icon" /> Swap
                    <input
                      type="file"
                      accept={ALLOWED_RESUME_EXTENSIONS.join(',')}
                      onChange={(e) => handleFilePick(e, currentResume.id)}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
              </label>
            )}

            {olderResumes.length > 0 && (
              <small className="cv-history-label" style={{ marginTop: 4 }}>
                Older Saved CVs ({olderResumes.length})
              </small>
            )}

            {olderResumes.map((r) => (
              <label
                key={r.id}
                className={`cv-option-card ${
                  selectionMode === 'saved' && selectedResumeId === r.id
                    ? 'cv-option-selected'
                    : ''
                }`}
              >
                <input
                  type="radio"
                  name="applyCvChoice"
                  checked={selectionMode === 'saved' && selectedResumeId === r.id}
                  onChange={() => {
                    setSelectionMode('saved');
                    setSelectedResumeId(r.id);
                    setSubmitError('');
                  }}
                />
                <div className="cv-option-body">
                  <div className="cv-option-title">
                    <FileText size={16} style={{ color: 'var(--navy)', flexShrink: 0 }} />
                    <strong>{r.originalFileName}</strong>
                    <span className="badge-unverified">Older CV</span>
                  </div>
                  <small>
                    {formatFileSize(r.fileSize)} · Uploaded {new Date(r.uploadedAt).toLocaleDateString()}
                  </small>
                </div>
                <div className="cv-saved-actions">
                  <button
                    type="button"
                    className="outline-button pdf-action-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      setPreviewModalTarget({
                        title: r.originalFileName,
                        fileName: r.originalFileName,
                        mimeType: r.mimeType,
                        fileSize: r.fileSize,
                        uploadedAt: r.uploadedAt,
                        downloadPath: `/api/candidates/me/resumes/${r.id}/download`,
                      });
                    }}
                  >
                    <Eye size={14} /> Preview
                  </button>
                  <label
                    className="cv-btn-swap pdf-action-btn"
                    title="Swap this CV with a newer file"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Repeat2 size={15} className="swap-icon" /> Swap
                    <input
                      type="file"
                      accept={ALLOWED_RESUME_EXTENSIONS.join(',')}
                      onChange={(e) => handleFilePick(e, r.id)}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
              </label>
            ))}

            {/* Upload a New CV Option */}
            <label
              className={`cv-option-card cv-option-upload ${
                selectionMode === 'new' ? 'cv-option-selected' : ''
              }`}
            >
              <input
                type="radio"
                name="applyCvChoice"
                checked={selectionMode === 'new'}
                onChange={() => {
                  setSelectionMode('new');
                  setSubmitError('');
                }}
              />
              <div className="cv-option-body" style={{ width: '100%' }}>
                <div className="cv-option-title">
                  {isSlotsFull ? (
                    <Repeat2 size={17} style={{ color: 'var(--orange)', flexShrink: 0 }} />
                  ) : (
                    <Upload size={16} style={{ color: 'var(--orange)', flexShrink: 0 }} />
                  )}
                  <strong>
                    {isSlotsFull
                      ? `Swap an existing CV with a new one (${maxSavedCvs}/${maxSavedCvs} full)`
                      : 'Upload a new CV for this application'}
                  </strong>
                </div>
                <small>
                  {isSlotsFull
                    ? `All ${maxSavedCvs} slots are used. Pick which saved CV to swap with your new upload.`
                    : `Supported: ${ALLOWED_RESUME_EXTENSIONS.join(', ').toUpperCase()} (max ${Math.round(MAX_RESUME_SIZE_BYTES / (1024 * 1024))} MB).`}
                </small>

                {selectionMode === 'new' && (
                  <div className="cv-upload-inline">
                    {isSlotsFull && (
                      <label style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 10, fontSize: 11.5, fontWeight: 700, color: 'var(--navy)' }}>
                        CV Slot to Swap *
                        <select
                          value={replaceResumeId}
                          onChange={(e) => setReplaceResumeId(e.target.value)}
                          style={{ padding: '9px 10px', border: '1px solid #d9e2ec', borderRadius: 7, fontSize: 12.5, background: '#fff' }}
                        >
                          {resumes.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.originalFileName} {r.isCurrent ? '(Current)' : '(Older)'}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    <div className="resume-drop-row">
                      <label className="outline-button" style={{ cursor: 'pointer', margin: 0 }}>
                        {isSlotsFull ? <Repeat2 size={15} className="swap-icon" /> : <Upload size={14} />}
                        {newFile ? 'Replace File' : isSlotsFull ? 'Choose Replacement CV' : 'Choose CV File'}
                        <input
                          type="file"
                          accept={ALLOWED_RESUME_EXTENSIONS.join(',')}
                          onChange={(e) => handleFilePick(e, replaceResumeId)}
                          style={{ display: 'none' }}
                        />
                      </label>
                      {newFile && (
                        <span style={{ fontSize: 12, color: 'var(--navy)', wordBreak: 'break-word' }}>
                          {swapTargetResume ? (
                            <>
                              <span className="cv-swap-badge">
                                <Repeat2 size={13} /> Swapping
                              </span>{' '}
                              {swapTargetResume.originalFileName} → <b>{newFile.name}</b>
                            </>
                          ) : (
                            <>
                              <b>{newFile.name}</b> ({formatFileSize(newFile.size)})
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    {resumes.length > 0 && (
                      <label className="consent-row" style={{ marginTop: 8 }}>
                        <input
                          type="checkbox"
                          checked={setNewAsCurrent}
                          onChange={(e) => setSetNewAsCurrent(e.target.checked)}
                        />
                        <span>Also set this new CV as my default Current CV</span>
                      </label>
                    )}

                    {fileError && <p className="form-error" role="alert">{fileError}</p>}
                  </div>
                )}
              </div>
            </label>
          </div>

          {submitError && <p className="form-error" role="alert">{submitError}</p>}

          <div className="form-actions-responsive">
            <button
              type="button"
              className="button button-orange"
              onClick={handleContinueToReview}
            >
              Preview CV &amp; Continue <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Embedded PDF Viewer + Confirmation */}
      {step === 2 && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div>
            <h4 style={{ margin: '0 0 6px', fontSize: 17, color: 'var(--navy)' }}>
              Review your CV before applying
            </h4>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.6 }}>
              Confirm this is the exact CV you want to share for <strong>{jobTitle || `Job ${jobId}`}</strong>
              {company ? ` at ${company}` : ''}.
            </p>
          </div>

          <div className="apply-confirm-meta">
            <div>
              <small>Applicant</small>
              <strong>{candidate?.fullName || '—'}</strong>
            </div>
            <div>
              <small>Email / Mobile</small>
              <strong>{candidate?.email || '—'} · {candidate?.mobile || '—'}</strong>
            </div>
            <div>
              <small>Role</small>
              <strong>{jobTitle || jobId}{location ? ` · ${location}` : ''}</strong>
            </div>
            <div>
              <small>Selected CV</small>
              <strong>
                {selectionMode === 'new'
                  ? swapTargetResume
                    ? `${newFile?.name} (Swapping ${swapTargetResume.originalFileName})`
                    : `${newFile?.name} (New Upload)`
                  : `${selectedSavedResume?.originalFileName} (${selectedSavedResume?.isCurrent ? 'Current' : 'Older CV'})`}
              </strong>
            </div>
          </div>

          <ResumePdfViewer
            file={selectionMode === 'new' ? newFile : null}
            downloadPath={
              selectionMode === 'saved' && selectedSavedResume
                ? `/api/candidates/me/resumes/${selectedSavedResume.id}/download`
                : ''
            }
            fileName={
              selectionMode === 'new'
                ? newFile?.name || ''
                : selectedSavedResume?.originalFileName || ''
            }
            mimeType={
              selectionMode === 'new'
                ? newFile?.type || ''
                : selectedSavedResume?.mimeType || ''
            }
            fileSize={
              selectionMode === 'new'
                ? newFile?.size || 0
                : selectedSavedResume?.fileSize || 0
            }
            uploadedAt={selectionMode === 'saved' ? selectedSavedResume?.uploadedAt : null}
            height="min(58vh, 520px)"
          />

          <label className="consent-row apply-confirm-check">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => {
                setConfirmed(e.target.checked);
                if (e.target.checked) setSubmitError('');
              }}
            />
            <span>
              I have reviewed the CV shown above and confirm I want to proceed with applying using{' '}
              <strong>
                {selectionMode === 'new' ? newFile?.name : selectedSavedResume?.originalFileName}
              </strong>
              .
            </span>
          </label>

          {submitError && (
            <div className={alreadyApplied ? 'demo-banner' : 'form-error'} role="alert">
              {alreadyApplied && <Info size={16} />}
              <span>{submitError}</span>
            </div>
          )}

          <div className="form-actions-responsive">
            <button
              type="button"
              className="outline-button"
              onClick={() => {
                setStep(1);
                setSubmitError('');
                setAlreadyApplied(false);
              }}
              disabled={submitting}
            >
              <ArrowLeft size={15} /> {alreadyApplied ? 'Choose a Different CV' : 'Change CV'}
            </button>
            <button
              type="button"
              className="button button-orange"
              onClick={handleConfirmSubmit}
              disabled={submitting || alreadyApplied}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin-icon" /> Submitting Application...
                </>
              ) : (
                <>
                  Confirm &amp; Submit Application <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Submitted */}
      {step === 3 && (
        <div className="success-state">
          <span className="success-icon">
            <CheckCircle2 size={30} />
          </span>
          <h2>Application submitted!</h2>
          <p>
            Your application for <strong>{submittedApp?.jobTitle || jobTitle}</strong> has been saved using{' '}
            <strong>{submittedApp?.resumeFileName}</strong>.
          </p>
          <div className="form-actions-responsive" style={{ justifyContent: 'center' }}>
            <Link to="/candidate/dashboard" className="button button-orange">
              View My Applications <ArrowRight size={15} />
            </Link>
            <Link to="/jobs" className="outline-button">
              Browse More Jobs
            </Link>
          </div>
        </div>
      )}

      <ResumePreviewModal
        open={Boolean(previewModalTarget)}
        onClose={() => setPreviewModalTarget(null)}
        title={previewModalTarget?.title || 'Resume Preview'}
        fileName={previewModalTarget?.fileName || ''}
        mimeType={previewModalTarget?.mimeType || ''}
        fileSize={previewModalTarget?.fileSize || 0}
        uploadedAt={previewModalTarget?.uploadedAt || null}
        downloadPath={previewModalTarget?.downloadPath || ''}
      />
    </div>
  );
}
