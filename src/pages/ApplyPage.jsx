import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BriefcaseBusiness, Clock3, MapPin } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo from '../components/common/Seo.jsx';
import CandidateApplicationForm from '../components/forms/CandidateApplicationForm.jsx';
import { fetchJobBySlugOrId } from '../services/jobs/jobsService.ts';

export default function ApplyPage() {
  const { jobId } = useParams();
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
        description="Submit your job application directly without creating an account. Resume upload validation preview wired for future CRM integration."
        canonicalPath={`/apply/${jobId || ''}`}
        noIndex
      />

      <PageHero
        eyebrow="CANDIDATE APPLICATION · NO ACCOUNT REQUIRED"
        title="Apply for"
        highlight={job ? job.title : 'this role.'}
        description={
          job
            ? `${job.company ? `${job.company} · ` : ''}${job.location}`
            : 'Complete the application form below to share your details and resume.'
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
                No matching job record was found for ID <b>{jobId}</b>, or you are submitting a general application. You can still test the validation flow here.
              </p>
            )}
            <p style={{ fontSize: 11, lineHeight: 1.65, color: 'var(--muted)', margin: 0 }}>
              Future CRM APIs: <code>createCandidate()</code> and <code>uploadResume()</code> are prepared inside <code>src/services/crm/crmClient.ts</code>.
            </p>
          </aside>

          <div className="employer-form-card">
            <div className="form-card-heading">
              <div>
                <span className="eyebrow">CANDIDATE DETAILS</span>
                <h3>Submit your application</h3>
              </div>
            </div>
            <CandidateApplicationForm jobId={job?.id || jobId} jobTitle={job?.title || ''} />
          </div>
        </div>
      </section>
    </>
  );
}
