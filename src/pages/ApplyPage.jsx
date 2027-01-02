import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BriefcaseBusiness, Clock3, LogIn, MapPin } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo from '../components/common/Seo.jsx';
import CandidateApplicationForm from '../components/forms/CandidateApplicationForm.jsx';
import IndeedApplyFlow from '../components/forms/IndeedApplyFlow.jsx';
import { useAuth } from '../context/AuthContext.tsx';
import { fetchJobBySlugOrId } from '../services/jobs/jobsService.ts';

export default function ApplyPage() {
  const { jobId } = useParams();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [job, setJob] = useState(null);

  useEffect(() => {
    if (!jobId) return;
    fetchJobBySlugOrId(jobId).then(setJob);
  }, [jobId]);

  const titleLabel = job ? job.title : `Job Reference ${jobId || ''}`;

  return (
    <>
      <Seo
        title={`Apply – ${titleLabel}`}
        description="Choose your saved CV or upload a new CV, preview it in our built-in PDF viewer, and confirm your job application."
        canonicalPath={`/apply/${jobId || ''}`}
        noIndex
      />

      <PageHero
        eyebrow={
          isAuthenticated
            ? 'SMART APPLY · SELECT, PREVIEW & CONFIRM CV'
            : 'CANDIDATE APPLICATION'
        }
        title="Apply for"
        highlight={job ? job.title : 'this role.'}
        description={
          job
            ? `${job.company ? `${job.company} · ` : ''}${job.location}`
            : 'Review your CV and confirm your application below.'
        }
        breadcrumbs={[
          { label: 'Find Jobs', to: '/jobs' },
          ...(job ? [{ label: job.title, to: `/jobs/${job.slug}` }] : []),
          { label: 'Apply' },
        ]}
        actions={
          <Link to={job ? `/jobs/${job.slug}` : '/jobs'} className="button button-ghost">
            <ArrowLeft size={15} /> Back to {job ? 'Job Details' : 'Open Jobs'}
          </Link>
        }
      />

      <section className="section soft-bg">
        <div className="container apply-layout">
          <aside className="summary-card" style={{ position: 'static' }}>
            <span className="eyebrow">APPLICATION SUMMARY</span>
            <h3 style={{ fontSize: 19, color: 'var(--navy)', margin: '10px 0 6px' }}>
              {job ? job.title : 'General Role Application'}
            </h3>
            {job ? (
              <>
                {job.company && (
                  <p style={{ fontSize: 12, color: 'var(--muted)', margin: '0 0 14px' }}>
                    {job.company}
                  </p>
                )}
                <div className="detail-tags" style={{ margin: '14px 0' }}>
                  <span><MapPin size={14} />{job.location}</span>
                  <span><Clock3 size={14} />{job.experience}</span>
                  <span><BriefcaseBusiness size={14} />{job.employmentType} · {job.workMode}</span>
                </div>
                {job.salary && (
                  <div className="detail-salary" style={{ marginBottom: 14 }}>
                    <small>Indicative salary</small>
                    <b>{job.salary}</b>
                  </div>
                )}
              </>
            ) : (
              <p style={{ fontSize: 12.5, lineHeight: 1.7, color: 'var(--muted)', marginTop: 10 }}>
                Job reference ID: <b>{jobId}</b>.
              </p>
            )}

            {!authLoading && !isAuthenticated && (
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
                <p style={{ fontSize: 12, color: 'var(--navy)', fontWeight: 600, margin: '0 0 8px' }}>
                  Already have an account?
                </p>
                <p style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.6, margin: '0 0 10px' }}>
                  Sign in to pick from your current or older saved CVs, preview PDFs inline, and submit with duplicate protection.
                </p>
                <Link
                  to={`/login?next=${encodeURIComponent(`/apply/${jobId || ''}`)}`}
                  className="button button-orange"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <LogIn size={15} /> Sign In to Apply with Saved CV
                </Link>
              </div>
            )}
          </aside>

          <div className="employer-form-card">
            <div className="form-card-heading">
              <div>
                <span className="eyebrow">
                  {isAuthenticated ? 'ACCOUNT APPLICATION' : 'QUICK PREVIEW APPLICATION'}
                </span>
                <h3>
                  {isAuthenticated
                    ? 'Confirm your CV & apply'
                    : 'Submit your application'}
                </h3>
              </div>
            </div>

            {isAuthenticated ? (
              <IndeedApplyFlow
                jobId={job?.id || jobId}
                jobTitle={job?.title || `Job Reference ${jobId || ''}`}
                company={job?.company || ''}
                location={job?.location || ''}
              />
            ) : (
              <CandidateApplicationForm jobId={job?.id || jobId} jobTitle={job?.title || ''} />
            )}
          </div>
        </div>
      </section>
    </>
  );
}
