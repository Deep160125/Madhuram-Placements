import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Info,
  Loader2,
  LogOut,
  PencilLine,
  Repeat2,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import PageHero from '../../components/PageHero.jsx';
import Seo from '../../components/common/Seo.jsx';
import ResumePreviewModal from '../../components/cv/ResumePreviewModal.jsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  apiRequest,
  downloadAuthorizedBlob,
  uploadAuthorizedFormData,
} from '../../services/auth/authApi.ts';
import {
  ALLOWED_RESUME_EXTENSIONS,
  MAX_RESUME_SIZE_BYTES,
  MAX_SAVED_CVS,
} from '../../config/siteConfig.ts';

const EMPLOYMENT_LABELS = {
  employed: 'Employed',
  notice_period: 'Serving Notice Period',
  unemployed: 'Looking Immediately',
  student: 'Student / Fresher',
  freelance: 'Freelance / Contract',
};

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function buildFormFromData(user, candidate) {
  return {
    fullName: candidate?.fullName || user?.fullName || '',
    email: user?.email || candidate?.email || '',
    mobile: user?.mobile || candidate?.mobile || '',
    address: candidate?.address || user?.profile?.address || '',
    currentCity: candidate?.currentCity || user?.profile?.city || '',
    state: candidate?.state || user?.profile?.state || '',
    country: candidate?.country || user?.profile?.country || 'India',
    currentLocation: candidate?.currentLocation || user?.profile?.currentLocation || '',
    totalExperienceYears:
      candidate?.totalExperienceYears !== null && candidate?.totalExperienceYears !== undefined
        ? String(candidate.totalExperienceYears)
        : user?.profile?.totalExperienceYears !== null &&
            user?.profile?.totalExperienceYears !== undefined
          ? String(user.profile.totalExperienceYears)
          : '',
    currentEmploymentStatus: candidate?.currentEmploymentStatus || '',
    highestQualification: candidate?.highestQualification || '',
    preferredJobRole: candidate?.preferredJobRole || '',
    preferredIndustry: candidate?.preferredIndustry || user?.profile?.preferredIndustry || '',
    linkedinUrl: candidate?.linkedinUrl || user?.profile?.linkedinUrl || '',
    bio: candidate?.bio || user?.profile?.bio || '',
    additionalInfo: candidate?.additionalInfo || '',
  };
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, logout, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [candidate, setCandidate] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [editMode, setEditMode] = useState(searchParams.get('edit') === '1');

  const [form, setForm] = useState(() => buildFormFromData(user, null));
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [newResumeFile, setNewResumeFile] = useState(null);
  const [swapTargetId, setSwapTargetId] = useState('');
  const [maxSavedCvs, setMaxSavedCvs] = useState(MAX_SAVED_CVS);
  const [resumeError, setResumeError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingResumeId, setDeletingResumeId] = useState('');
  const [deleteMessage, setDeleteMessage] = useState('');
  const [previewTarget, setPreviewTarget] = useState(null);

  const [saving, setSaving] = useState(false);
  const [swappingCvId, setSwappingCvId] = useState('');
  const [uploadingNewCv, setUploadingNewCv] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const [otpCode, setOtpCode] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [emailVerifyMessage, setEmailVerifyMessage] = useState('');

  const loadProfileData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingProfile(true);
    try {
      const candRes = await apiRequest('/api/candidates/me', { auth: true });
      if (candRes.ok && candRes.data.candidate) {
        const c = candRes.data.candidate;
        setCandidate(c);
        const list = c.resumes || [];
        setResumes(list);
        if (c.maxSavedCvs) setMaxSavedCvs(c.maxSavedCvs);
        const active = list.find((r) => r.isCurrent) || list[0];
        setSelectedResumeId(active?.id || '');
        setForm(buildFormFromData(user, c));
      } else if (user) {
        setForm(buildFormFromData(user, null));
      }
    } finally {
      setLoadingProfile(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    loadProfileData(true);
  }, [loadProfileData]);

  useEffect(() => {
    if (searchParams.get('edit') === '1') {
      setEditMode(true);
    }
  }, [searchParams]);

  const update = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const enterEditMode = () => {
    setSaveError('');
    setSaveMessage('');
    setResumeError('');
    setNewResumeFile(null);
    setForm(buildFormFromData(user, candidate));
    const active = resumes.find((r) => r.isCurrent) || resumes[0];
    setSelectedResumeId(active?.id || '');
    setEditMode(true);
  };

  const cancelEditMode = () => {
    setEditMode(false);
    setNewResumeFile(null);
    setSwapTargetId('');
    setResumeError('');
    setSaveError('');
    setConfirmDeleteId('');
    setDeleteMessage('');
    setForm(buildFormFromData(user, candidate));
    if (searchParams.get('edit') === '1') {
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      setSearchParams(next, { replace: true });
    }
  };

  const handleDeleteCv = async (resumeId) => {
    setResumeError('');
    setDeleteMessage('');
    setDeletingResumeId(resumeId);
    try {
      const res = await apiRequest(`/api/candidates/me/resumes/${resumeId}`, {
        method: 'DELETE',
        auth: true,
      });
      if (!res.ok) {
        setResumeError(res.message || 'Unable to delete CV.');
        return;
      }
      const nextList = res.data.resumes || [];
      setResumes(nextList);
      setCandidate((prev) =>
        prev
          ? {
              ...prev,
              resumes: nextList,
              currentResume: nextList.find((r) => r.isCurrent) || nextList[0] || null,
            }
          : prev
      );
      if (selectedResumeId === resumeId) {
        const nextActive = nextList.find((r) => r.isCurrent) || nextList[0];
        setSelectedResumeId(nextActive?.id || '');
      }
      setConfirmDeleteId('');
      const successText = res.message || 'CV deleted successfully.';
      setDeleteMessage(successText);
      showToast(successText, 'info');
    } finally {
      setDeletingResumeId('');
    }
  };

  const handleCvPick = async (e, targetSwapId = '') => {
    const file = e.target.files?.[0] || null;
    e.target.value = '';
    setResumeError('');
    setDeleteMessage('');
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = ALLOWED_RESUME_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      const msg = `Please choose a ${ALLOWED_RESUME_EXTENSIONS.join(', ').toUpperCase()} file.`;
      setResumeError(msg);
      showToast(msg, 'error');
      return;
    }
    if (file.size > MAX_RESUME_SIZE_BYTES) {
      const msg = `CV size must be ${Math.round(MAX_RESUME_SIZE_BYTES / (1024 * 1024))} MB or smaller.`;
      setResumeError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!targetSwapId && resumes.length >= maxSavedCvs) {
      const msg = `All ${maxSavedCvs} CV slots are full. Click Swap on any existing CV to replace it, or delete one first.`;
      setResumeError(msg);
      showToast(msg, 'error');
      return;
    }

    // First-time profile completion with 0 saved CVs: stage file with mandatory profile save
    if (!targetSwapId && resumes.length === 0) {
      setSwapTargetId('');
      setNewResumeFile(file);
      showToast(`Attached "${file.name}". Click Save Profile & CV to finish.`, 'info');
      return;
    }

    // Existing profile: swap or upload IMMEDIATELY and STAY in Update Profile
    // so the updated CV list is visible right away and user can choose Current CV cleanly.
    const oldName = targetSwapId
      ? resumes.find((x) => x.id === targetSwapId)?.originalFileName || 'previous CV'
      : '';

    if (targetSwapId) setSwappingCvId(targetSwapId);
    else setUploadingNewCv(true);

    try {
      const fd = new FormData();
      fd.append('resume', file);
      if (targetSwapId) {
        fd.append('replaceResumeId', targetSwapId);
      }
      const res = await uploadAuthorizedFormData('/api/candidates/me', fd, 'PATCH');
      if (!res.ok) {
        const errMsg = res.message || 'Unable to update CV.';
        setResumeError(errMsg);
        showToast(errMsg, 'error');
        return;
      }

      const updated = res.data.candidate;
      if (updated) {
        setCandidate(updated);
        const list = updated.resumes || [];
        setResumes(list);
        if (updated.maxSavedCvs) setMaxSavedCvs(updated.maxSavedCvs);
        const active = list.find((r) => r.isCurrent) || list[0];
        setSelectedResumeId(active?.id || '');
      }
      setNewResumeFile(null);
      setSwapTargetId('');

      const confirmText = targetSwapId
        ? `CV swapped: ${oldName} → ${file.name}`
        : `New CV uploaded: ${file.name}`;
      setDeleteMessage(confirmText);
      showToast(confirmText, 'success');
    } finally {
      setSwappingCvId('');
      setUploadingNewCv(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveMessage('');
    setResumeError('');

    if (!form.fullName.trim()) {
      setSaveError('Full Name is required.');
      return;
    }
    // CV is strictly mandatory with the profile data section
    if (!newResumeFile && resumes.length === 0) {
      setResumeError('Your CV is mandatory. Please attach a PDF, DOC, or DOCX resume to save your profile.');
      return;
    }

    setSaving(true);
    try {
      // Preserve email/mobile pending verification flow if email or mobile changed
      const emailChanged = form.email.trim().toLowerCase() !== (user?.email || '').trim().toLowerCase();
      const mobileChanged = form.mobile.trim() !== (user?.mobile || '').trim();
      if (emailChanged || mobileChanged) {
        const contactRes = await apiRequest('/api/users/me/profile', {
          method: 'PATCH',
          auth: true,
          body: {
            fullName: form.fullName.trim(),
            ...(emailChanged ? { email: form.email.trim() } : {}),
            ...(mobileChanged ? { mobile: form.mobile.trim() } : {}),
          },
        });
        if (!contactRes.ok) {
          setSaveError(contactRes.message || 'Unable to update email or mobile number.');
          return;
        }
      }

      const fd = new FormData();
      fd.append('fullName', form.fullName.trim());
      fd.append('address', form.address);
      fd.append('currentCity', form.currentCity);
      fd.append('state', form.state);
      fd.append('country', form.country || 'India');
      fd.append('currentLocation', form.currentLocation);
      fd.append('totalExperienceYears', form.totalExperienceYears);
      fd.append('currentEmploymentStatus', form.currentEmploymentStatus);
      fd.append('highestQualification', form.highestQualification);
      fd.append('preferredJobRole', form.preferredJobRole);
      fd.append('preferredIndustry', form.preferredIndustry);
      fd.append('linkedinUrl', form.linkedinUrl);
      fd.append('bio', form.bio);
      fd.append('additionalInfo', form.additionalInfo);

      if (newResumeFile) {
        fd.append('resume', newResumeFile);
        if (swapTargetId) {
          fd.append('replaceResumeId', swapTargetId);
        }
      } else if (selectedResumeId) {
        fd.append('selectedResumeId', selectedResumeId);
      }

      const res = await uploadAuthorizedFormData('/api/candidates/me', fd, 'PATCH');
      if (!res.ok) {
        setSaveError(res.message || 'Unable to save profile.');
        return;
      }

      const updated = res.data.candidate;
      if (updated) {
        setCandidate(updated);
        const list = updated.resumes || [];
        setResumes(list);
        if (updated.maxSavedCvs) setMaxSavedCvs(updated.maxSavedCvs);
        const active = list.find((r) => r.isCurrent) || list[0];
        setSelectedResumeId(active?.id || '');
      }

      setNewResumeFile(null);
      setSwapTargetId('');
      setEditMode(false);
      if (searchParams.get('edit') === '1') {
        const next = new URLSearchParams(searchParams);
        next.delete('edit');
        setSearchParams(next, { replace: true });
      }
      const finalMsg =
        emailChanged || mobileChanged
          ? `${res.message} Please verify your updated email/mobile number.`
          : res.message || 'Profile and CV updated successfully.';
      setSaveMessage(finalMsg);
      showToast(finalMsg, 'success');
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

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const currentResume = resumes.find((r) => r.isCurrent) || resumes[0] || null;
  const olderResumes = resumes.filter((r) => r.id !== currentResume?.id);
  const completionPercent = candidate?.profileCompletionPercent ?? 0;

  return (
    <>
      <Seo title="My Profile" canonicalPath="/profile" noIndex />
      <PageHero
        eyebrow="ACCOUNT & CANDIDATE PROFILE"
        title={candidate?.fullName || user?.fullName || 'Your Profile'}
        description={`Profile completion: ${completionPercent}% · CV is managed together with your profile details and all older CV versions are kept safely for future applications.`}
        breadcrumbs={[{ label: 'Profile' }]}
        actions={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {!editMode && (
              <button type="button" className="button button-orange" onClick={enterEditMode}>
                <PencilLine size={15} /> Update Profile
              </button>
            )}
            <button type="button" className="button button-ghost" onClick={handleLogout}>
              <LogOut size={15} /> Log Out
            </button>
          </div>
        }
      />

      <section className="section soft-bg">
        <div className="container profile-layout">
          <aside className="dashboard-card">
            <span className="eyebrow">ACCOUNT STATUS</span>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
              <span>Profile Completion</span>
              <b style={{ color: 'var(--orange)' }}>{completionPercent}%</b>
            </div>
            <div className="progress-track" style={{ marginBottom: 6 }}>
              <div className="progress-fill" style={{ width: `${completionPercent}%` }} />
            </div>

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
              <span>Saved CVs</span>
              <b style={{ color: 'var(--navy)' }}>
                {resumes.length} {resumes.length === 1 ? 'version' : 'versions'}
              </b>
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
                    style={{ flex: 1, minWidth: 0, padding: '8px', border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}
                  />
                  <button type="submit" className="button button-orange" style={{ padding: '8px 12px' }}>Verify</button>
                </form>
                {otpMessage && (
                  <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>{otpMessage}</p>
                )}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <Link to="/candidate/dashboard" className="text-button">Candidate Dashboard</Link>
              <Link to="/referrer/dashboard" className="text-button">Referrer Dashboard</Link>
              <Link to="/jobs" className="text-button">Browse Jobs</Link>
            </div>
          </aside>

          <div className="employer-form-card">
            <div className="form-card-heading">
              <div>
                <span className="eyebrow">{editMode ? 'EDIT MODE' : 'SAVED PROFILE DATA'}</span>
                <h3>{editMode ? 'Update your profile & CV' : 'Your personal & career details'}</h3>
              </div>
              {!editMode ? (
                <button type="button" className="button button-orange" onClick={enterEditMode}>
                  <PencilLine size={15} /> Update Profile
                </button>
              ) : (
                <button type="button" className="outline-button" onClick={cancelEditMode}>
                  <X size={15} /> Cancel
                </button>
              )}
            </div>

            {saveMessage && (
              <p className="form-notice" style={{ marginBottom: 16 }}>
                <CheckCircle2 size={15} /> {saveMessage}
              </p>
            )}
            {saveError && (
              <p className="form-error" role="alert" style={{ marginBottom: 16 }}>
                {saveError}
              </p>
            )}

            {loadingProfile ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <Loader2 size={24} className="spin-icon" style={{ color: 'var(--orange)' }} />
                <p style={{ color: 'var(--muted)', fontSize: 12.5 }}>Loading your profile...</p>
              </div>
            ) : !editMode ? (
              /* VIEW MODE — Shows ALL saved data + Current & Older CVs (read-only) */
              <div style={{ display: 'grid', gap: 22 }}>
                <div className="profile-view-grid">
                  <div className="profile-field-item">
                    <small>Full Name</small>
                    <strong>{form.fullName || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Email Address</small>
                    <strong>{form.email || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Mobile Number</small>
                    <strong>{form.mobile || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Current Location</small>
                    <strong>{form.currentLocation || [form.currentCity, form.state].filter(Boolean).join(', ') || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>City / State / Country</small>
                    <strong>{[form.currentCity, form.state, form.country].filter(Boolean).join(', ') || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Address</small>
                    <strong>{form.address || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Total Experience</small>
                    <strong>
                      {form.totalExperienceYears !== '' ? `${form.totalExperienceYears} years` : 'Not provided'}
                    </strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Employment Status</small>
                    <strong>{EMPLOYMENT_LABELS[form.currentEmploymentStatus] || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Highest Qualification</small>
                    <strong>{form.highestQualification || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Preferred Job Role</small>
                    <strong>{form.preferredJobRole || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>Preferred Industry</small>
                    <strong>{form.preferredIndustry || 'Not provided'}</strong>
                  </div>
                  <div className="profile-field-item">
                    <small>LinkedIn URL</small>
                    <strong>
                      {form.linkedinUrl ? (
                        <a href={form.linkedinUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--orange)' }}>
                          {form.linkedinUrl}
                        </a>
                      ) : (
                        'Not provided'
                      )}
                    </strong>
                  </div>
                  <div className="profile-field-item full-field">
                    <small>Short Bio</small>
                    <p>{form.bio || 'Not provided'}</p>
                  </div>
                  <div className="profile-field-item full-field">
                    <small>Additional Information</small>
                    <p>{form.additionalInfo || 'Not provided'}</p>
                  </div>
                </div>

                {/* Read-only CV Section inside Profile Data */}
                <div className="profile-cv-box">
                  <div className="profile-cv-box-head">
                    <div>
                      <span className="eyebrow">MANDATORY CV · LINKED TO PROFILE</span>
                      <h4 style={{ margin: '4px 0 0', color: 'var(--navy)' }}>Saved Resumes</h4>
                    </div>
                    <button type="button" className="outline-button" onClick={enterEditMode}>
                      <PencilLine size={14} /> Change via Update Profile
                    </button>
                  </div>

                  <p style={{ fontSize: 12, color: 'var(--muted)', margin: '8px 0 12px', lineHeight: 1.6 }}>
                    Your CV cannot be edited alone. Click <strong>Update Profile</strong> to upload a new CV or switch which older saved CV is set as current. Older CVs are always preserved for sector-specific job applications.
                  </p>

                  {!currentResume ? (
                    <div className="demo-banner">
                      <Info size={16} />
                      <span>
                        <strong>CV Missing:</strong> Please click <strong>Update Profile</strong> to attach your mandatory resume before applying to jobs.
                      </span>
                    </div>
                  ) : (
                    <div className="cv-saved-list">
                      <div className="cv-saved-item is-current">
                        <div className="cv-saved-info">
                          <FileText size={17} style={{ color: 'var(--orange)', flexShrink: 0 }} />
                          <div>
                            <strong>{currentResume.originalFileName}</strong>
                            <small>
                              {formatFileSize(currentResume.fileSize)} · Uploaded {new Date(currentResume.uploadedAt).toLocaleDateString()}
                            </small>
                          </div>
                          <span className="badge-verified">Current</span>
                        </div>
                        <div className="cv-saved-actions">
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
                            <Eye size={14} /> Preview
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
                            <Download size={14} /> Download
                          </button>
                        </div>
                      </div>

                      {olderResumes.length > 0 && (
                        <>
                          <small className="cv-history-label">
                            Older Saved CVs ({olderResumes.length}) — available when applying to jobs
                          </small>
                          {olderResumes.map((r) => (
                            <div key={r.id} className="cv-saved-item">
                              <div className="cv-saved-info">
                                <FileText size={16} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                                <div>
                                  <strong>{r.originalFileName}</strong>
                                  <small>
                                    {formatFileSize(r.fileSize)} · Uploaded {new Date(r.uploadedAt).toLocaleDateString()}
                                  </small>
                                </div>
                                <span className="badge-unverified">Older CV</span>
                              </div>
                              <div className="cv-saved-actions">
                                <button
                                  type="button"
                                  className="outline-button pdf-action-btn"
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
                                  <Eye size={14} /> Preview
                                </button>
                                <button
                                  type="button"
                                  className="outline-button pdf-action-btn"
                                  onClick={() =>
                                    downloadAuthorizedBlob(
                                      `/api/candidates/me/resumes/${r.id}/download`,
                                      r.originalFileName
                                    )
                                  }
                                >
                                  <Download size={14} /> Download
                                </button>
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* EDIT MODE — Profile fields + Mandatory CV update in ONE single save */
              <form className="form-grid" onSubmit={handleSave}>
                <div className="demo-banner full-field">
                  <Info size={15} />
                  <span>
                    Changing your email or mobile number resets verification until the new value is confirmed. Uploading a new CV preserves all older CVs automatically.
                  </span>
                </div>

                <label className="full-field">
                  Full Name *
                  <input name="fullName" required value={form.fullName} onChange={update} />
                </label>
                <label>
                  Email Address *
                  <input name="email" type="email" required value={form.email} onChange={update} />
                </label>
                <label>
                  Mobile Number *
                  <input name="mobile" type="tel" required value={form.mobile} onChange={update} />
                </label>
                <label className="full-field">
                  Address
                  <input name="address" value={form.address} onChange={update} />
                </label>
                <label>
                  City
                  <input name="currentCity" value={form.currentCity} onChange={update} placeholder="e.g. Vadodara" />
                </label>
                <label>
                  State
                  <input name="state" value={form.state} onChange={update} placeholder="e.g. Gujarat" />
                </label>
                <label>
                  Country
                  <input name="country" value={form.country} onChange={update} />
                </label>
                <label>
                  Current Location
                  <input name="currentLocation" value={form.currentLocation} onChange={update} placeholder="e.g. Vadodara, Gujarat" />
                </label>
                <label>
                  Total Experience (Years)
                  <input name="totalExperienceYears" type="number" min="0" max="60" step="0.5" value={form.totalExperienceYears} onChange={update} />
                </label>
                <label>
                  Employment Status
                  <select name="currentEmploymentStatus" value={form.currentEmploymentStatus} onChange={update}>
                    <option value="">Select status</option>
                    <option value="employed">Employed</option>
                    <option value="notice_period">Serving Notice Period</option>
                    <option value="unemployed">Looking Immediately</option>
                    <option value="student">Student / Fresher</option>
                    <option value="freelance">Freelance / Contract</option>
                  </select>
                </label>
                <label>
                  Highest Qualification
                  <input name="highestQualification" value={form.highestQualification} onChange={update} placeholder="e.g. MBA Finance" />
                </label>
                <label>
                  Preferred Job Role
                  <input name="preferredJobRole" value={form.preferredJobRole} onChange={update} placeholder="e.g. Relationship Manager" />
                </label>
                <label>
                  Preferred Industry
                  <input name="preferredIndustry" value={form.preferredIndustry} onChange={update} placeholder="e.g. Banking / BFSI" />
                </label>
                <label>
                  LinkedIn URL
                  <input name="linkedinUrl" value={form.linkedinUrl} onChange={update} placeholder="https://linkedin.com/in/..." />
                </label>
                <label className="full-field">
                  Short Bio
                  <textarea name="bio" rows="3" value={form.bio} onChange={update} />
                </label>
                <label className="full-field">
                  Additional Information
                  <textarea name="additionalInfo" rows="2" value={form.additionalInfo} onChange={update} />
                </label>

                {/* Mandatory CV Section integrated inside Update Profile */}
                <div className="full-field profile-cv-box">
                  <div className="profile-cv-box-head" style={{ marginBottom: 6 }}>
                    <div>
                      <span className="eyebrow">
                        {resumes.length === 0 ? 'RESUME / CV (MANDATORY) *' : 'RESUME / CV (REQUIRED ON PROFILE)'}
                      </span>
                      <h4 style={{ margin: '4px 0 0', color: 'var(--navy)' }}>
                        {resumes.length === 0
                          ? 'Attach your CV to save your profile'
                          : 'Keep current, switch, swap, or delete saved CVs'}
                      </h4>
                    </div>
                    <div className="cv-slot-meter" aria-label={`CV storage slots: ${resumes.length} of ${maxSavedCvs} used`}>
                      <div className="cv-slot-dots">
                        {Array.from({ length: maxSavedCvs }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`cv-slot-dot ${idx < resumes.length ? (resumes.length >= maxSavedCvs ? 'is-full' : 'is-used') : ''}`}
                          />
                        ))}
                      </div>
                      <small>
                        <b>{resumes.length}/{maxSavedCvs}</b> slots {resumes.length >= maxSavedCvs ? '· Full' : 'used'}
                      </small>
                    </div>
                  </div>

                  {resumes.length > 0 && (
                    <div className="cv-option-list" style={{ marginBottom: 14 }}>
                      {resumes.map((r) => {
                        const isLastCv = resumes.length <= 1;
                        const isConfirming = confirmDeleteId === r.id;
                        const isDeleting = deletingResumeId === r.id;
                        const isSwappingThis = swappingCvId === r.id;
                        return (
                          <label
                            key={r.id}
                            className={`cv-option-card ${selectedResumeId === r.id ? 'cv-option-selected' : ''}`}
                          >
                            <input
                              type="radio"
                              name="selectedResumeId"
                              checked={selectedResumeId === r.id}
                              onChange={() => setSelectedResumeId(r.id)}
                            />
                            <div className="cv-option-body">
                              <div className="cv-option-title">
                                <FileText size={15} />
                                <strong>{r.originalFileName}</strong>
                                <span className={r.isCurrent ? 'badge-verified' : 'badge-unverified'}>
                                  {r.isCurrent ? 'Current' : 'Older CV'}
                                </span>
                              </div>
                              <small>
                                {formatFileSize(r.fileSize)} · Uploaded {new Date(r.uploadedAt).toLocaleDateString()}
                              </small>
                              {isConfirming && (
                                <div
                                  className="cv-delete-confirm"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                >
                                  <span>Remove this CV from your profile?</span>
                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    <button
                                      type="button"
                                      className="cv-btn-danger-solid"
                                      disabled={isDeleting}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        handleDeleteCv(r.id);
                                      }}
                                    >
                                      {isDeleting ? (
                                        <>
                                          <Loader2 size={12} className="spin-icon" /> Deleting...
                                        </>
                                      ) : (
                                        'Yes, Delete'
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      className="outline-button pdf-action-btn"
                                      disabled={isDeleting}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setConfirmDeleteId('');
                                      }}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="cv-saved-actions">
                              <button
                                type="button"
                                className="outline-button pdf-action-btn"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setPreviewTarget({
                                    title: r.originalFileName,
                                    fileName: r.originalFileName,
                                    mimeType: r.mimeType,
                                    fileSize: r.fileSize,
                                    uploadedAt: r.uploadedAt,
                                    downloadPath: `/api/candidates/me/resumes/${r.id}/download`,
                                  });
                                }}
                              >
                                <Eye size={14} /> View
                              </button>
                              <label
                                className="cv-btn-swap pdf-action-btn"
                                title="Swap this CV immediately with a newer file"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {isSwappingThis ? (
                                  <>
                                    <Loader2 size={14} className="spin-icon" /> Swapping...
                                  </>
                                ) : (
                                  <>
                                    <Repeat2 size={15} className="swap-icon" /> Swap
                                  </>
                                )}
                                <input
                                  type="file"
                                  disabled={isSwappingThis || uploadingNewCv}
                                  accept={ALLOWED_RESUME_EXTENSIONS.join(',')}
                                  onChange={(e) => handleCvPick(e, r.id)}
                                  style={{ display: 'none' }}
                                />
                              </label>
                              <button
                                type="button"
                                className="cv-btn-danger pdf-action-btn"
                                disabled={isLastCv || isDeleting}
                                title={
                                  isLastCv
                                    ? 'Upload or swap another CV first — at least one CV is required on your profile.'
                                    : 'Delete this CV'
                                }
                                onClick={(e) => {
                                  e.preventDefault();
                                  setResumeError('');
                                  setDeleteMessage('');
                                  setConfirmDeleteId(r.id);
                                }}
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            </div>
                          </label>
                        );
                      })}
                      {resumes.length === 1 && (
                        <small style={{ color: 'var(--muted)', fontSize: 11.5 }}>
                          At least one CV is mandatory on your profile. Use <strong>Swap</strong> to replace it directly, or upload a new CV first.
                        </small>
                      )}
                      {deleteMessage && (
                        <p className="form-notice" style={{ margin: '4px 0 0' }}>
                          <CheckCircle2 size={15} /> {deleteMessage}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="resume-drop">
                    {resumes.length >= maxSavedCvs && !newResumeFile ? (
                      <div className="cv-full-banner">
                        <Repeat2 size={18} className="swap-icon" />
                        <span>
                          All <strong>{maxSavedCvs} CV slots</strong> are full to save storage. Click <strong>Swap</strong> on any CV above to replace it with a newer one, or <strong>Delete</strong> one first.
                        </span>
                      </div>
                    ) : !newResumeFile ? (
                      <div className="resume-drop-row">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#475569' }}>
                          <Upload size={16} style={{ color: 'var(--orange)' }} />
                          {resumes.length === 0
                            ? `Upload PDF, DOC, or DOCX (max ${Math.round(MAX_RESUME_SIZE_BYTES / (1024 * 1024))} MB) *`
                            : `Add a new CV (${maxSavedCvs - resumes.length} slot${maxSavedCvs - resumes.length === 1 ? '' : 's'} remaining)`}
                        </span>
                        <label className="outline-button" style={{ cursor: uploadingNewCv ? 'wait' : 'pointer', margin: 0 }}>
                          {uploadingNewCv ? (
                            <>
                              <Loader2 size={14} className="spin-icon" /> Uploading...
                            </>
                          ) : (
                            'Choose File'
                          )}
                          <input
                            type="file"
                            disabled={uploadingNewCv || Boolean(swappingCvId)}
                            accept={ALLOWED_RESUME_EXTENSIONS.join(',')}
                            onChange={(e) => handleCvPick(e, '')}
                            style={{ display: 'none' }}
                          />
                        </label>
                      </div>
                    ) : null}

                    {newResumeFile && (
                      <div className="resume-file-meta" style={{ flexWrap: 'wrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          {swapTargetId ? (
                            <>
                              <span className="cv-swap-badge">
                                <Repeat2 size={14} /> Swapping
                              </span>
                              <strong>
                                {resumes.find((x) => x.id === swapTargetId)?.originalFileName || 'Selected CV'}
                              </strong>
                              <span>→</span>
                              <strong>{newResumeFile.name}</strong> ({formatFileSize(newResumeFile.size)})
                            </>
                          ) : (
                            <>
                              <strong>New CV ready:</strong> {newResumeFile.name} ({formatFileSize(newResumeFile.size)})
                            </>
                          )}
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="quick-view-btn"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--navy)' }}
                            onClick={() =>
                              setPreviewTarget({
                                title: `Preview: ${newResumeFile.name}`,
                                file: newResumeFile,
                                fileName: newResumeFile.name,
                                mimeType: newResumeFile.type,
                                fileSize: newResumeFile.size,
                              })
                            }
                          >
                            <Eye size={13} /> Preview PDF
                          </button>
                          <button
                            type="button"
                            className="quick-view-btn"
                            style={{ color: '#b91c1c' }}
                            onClick={() => {
                              setNewResumeFile(null);
                              setSwapTargetId('');
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                    {resumeError && <p className="form-error" role="alert">{resumeError}</p>}
                  </div>
                </div>

                <div className="full-field form-actions-responsive">
                  <button type="submit" className="button button-orange" disabled={saving}>
                    {saving ? <><Loader2 size={16} className="spin-icon" /> Saving Profile &amp; CV...</> : <><ShieldCheck size={16} /> Save Profile &amp; CV</>}
                  </button>
                  <button type="button" className="outline-button" onClick={cancelEditMode} disabled={saving}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      <ResumePreviewModal
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title={previewTarget?.title || 'Resume Preview'}
        file={previewTarget?.file || null}
        downloadPath={previewTarget?.downloadPath || ''}
        fileName={previewTarget?.fileName || ''}
        mimeType={previewTarget?.mimeType || ''}
        fileSize={previewTarget?.fileSize || 0}
        uploadedAt={previewTarget?.uploadedAt || null}
      />
    </>
  );
}
