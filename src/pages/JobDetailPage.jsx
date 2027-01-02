import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Clock3,
  Info,
  Loader2,
  MapPin,
} from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, {
  buildBreadcrumbSchema,
  buildJobPostingSchema,
} from '../components/common/Seo.jsx';
import JobCard from '../components/JobCard.jsx';
import { fetchJobBySlugOrId, fetchJobs } from '../services/jobs/jobsService.ts';
import { useModals } from '../context/ModalContext.jsx';

export default function JobDetailPage() {
  const { slug } = useParams();
  const { openJobModal } = useModals();
  const [job, setJob] = useState(null);
  const [similarJobs, setSimilarJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([fetchJobBySlugOrId(slug || ''), fetchJobs()])
      .then(([found, allRes]) => {
        if (cancelled) return;
        setJob(found);
        const list = allRes.data || [];
        if (found) {
          setSimilarJobs(
            list
              .filter(
                (j) =>
                  j.id !== found.id &&
                  (j.industry === found.industry || j.city === found.city)
              )
              .slice(0, 2)
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="section">
        <div className="container" style={{ textAlign: 'center', padding: '60px 0' }}>
          <Loader2 size={28} className="spin-icon" style={{ color: 'var(--orange)' }} />
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>Loading job details...</p>
        </div>
      </section>
    );
  }

  if (!job) {
    return (
      <>
        <Seo title="Job Not Found" canonicalPath={`/jobs/${slug || ''}`} noIndex />
        <section className="section not-found-section">
          <div className="container not-found-inner">
            <span className="eyebrow">LISTING NOT FOUND</span>
            <h1>We couldn&apos;t find that job opening.</h1>
            <p>This opportunity may have closed or the link may have changed.</p>
            <Link to="/jobs" className="button button-orange">
              Browse All Open Jobs <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </>
    );
  }

  // JobPosting schema is strictly null for demo jobs
  const jobSchema = buildJobPostingSchema(job);
  const schemas = [
    buildBreadcrumbSchema([
      { label: 'Home', to: '/' },
      { label: 'Find Jobs', to: '/jobs' },
      { label: job.title, to: `/jobs/${job.slug}` },
    ]),
    ...(jobSchema ? [jobSchema] : []),
  ];

  return (
    <>
      <Seo
        title={`${job.title} – ${job.location}`}
        description={job.description}
        canonicalPath={`/jobs/${job.slug}`}
        noIndex={job.isDemo}
        jsonLd={schemas}
      />

      <PageHero
        eyebrow={`${job.isDemo ? 'DEMO LISTING · ' : ''}${job.industry} · ${job.department}`}
        title={job.title}
        description={job.company || `${job.industry} Opportunity`}
        breadcrumbs={[
          { label: 'Find Jobs', to: '/jobs' },
          { label: job.title },
        ]}
        meta={
          <div className="job-hero-tags">
            <span><MapPin size={15} /> {job.location}</span>
            <span><Clock3 size={15} /> {job.experience}</span>
            <span><BriefcaseBusiness size={15} /> {job.employmentType} · {job.workMode}</span>
          </div>
        }
        actions={
          <>
            <Link to={`/apply/${job.id}`} className="button button-orange">
              Apply Now <ArrowRight size={16} />
            </Link>
            <Link to="/jobs" className="button button-ghost">
              <ArrowLeft size={15} /> Back to Jobs
            </Link>
          </>
        }
      />

      <section className="section">
        <div className="container job-detail-layout">
          <article className="job-detail-main">
            {job.isDemo && (
              <div className="demo-banner" style={{ marginBottom: 24 }}>
                <Info size={16} />
                <span>
                  <strong>Demo Vacancy:</strong> This listing is illustrative preview data. `JobPosting` structured data is intentionally disabled until live CRM listings are connected.
                </span>
              </div>
            )}

            <div className="job-detail-block">
              <h2>Job Description</h2>
              <p>{job.description}</p>
            </div>

            {job.responsibilities.length > 0 && (
              <div className="job-detail-block">
                <h3>Responsibilities</h3>
                <ul className="detail-check-list">
                  {job.responsibilities.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={17} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {job.requirements.length > 0 && (
              <div className="job-detail-block">
                <h3>Requirements</h3>
                <ul className="detail-check-list">
                  {job.requirements.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={17} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {job.qualifications.length > 0 && (
              <div className="job-detail-block">
                <h3>Qualifications</h3>
                <ul className="detail-check-list">
                  {job.qualifications.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={17} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {job.skills.length > 0 && (
              <div className="job-detail-block">
                <h3>Required Skills</h3>
                <div className="role-chips">
                  {job.skills.map((skill) => (
                    <span key={skill} className="role-chip">{skill}</span>
                  ))}
                </div>
              </div>
            )}
          </article>

          <aside className="job-detail-sidebar">
            <div className="summary-card">
              <span className="eyebrow">JOB SNAPSHOT</span>
              {job.salary && (
                <div className="detail-salary sidebar-salary">
                  <small>Indicative salary</small>
                  <b>{job.salary}</b>
                </div>
              )}
              <dl className="summary-dl">
                {job.company && (
                  <div>
                    <dt>Company</dt>
                    <dd><Building2 size={14} /> {job.company}</dd>
                  </div>
                )}
                <div>
                  <dt>Industry</dt>
                  <dd>{job.industry}</dd>
                </div>
                <div>
                  <dt>Department</dt>
                  <dd>{job.department}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{job.location}</dd>
                </div>
                <div>
                  <dt>Work Mode</dt>
                  <dd>{job.workMode}</dd>
                </div>
                <div>
                  <dt>Experience</dt>
                  <dd>{job.experience}</dd>
                </div>
                <div>
                  <dt>Employment Type</dt>
                  <dd>{job.employmentType}</dd>
                </div>
                <div>
                  <dt>Posted</dt>
                  <dd>{job.postedLabel}</dd>
                </div>
              </dl>
              <Link to={`/apply/${job.id}`} className="button button-orange full-width-btn">
                Apply Now <ArrowRight size={16} />
              </Link>
              <Link to="/hire-talent" className="outline-button full-width-btn">
                Hiring a similar role?
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {similarJobs.length > 0 && (
        <section className="section soft-bg">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">SIMILAR OPPORTUNITIES</span>
                <h2>
                  Related <em>vacancies.</em>
                </h2>
              </div>
              <Link to="/jobs" className="outline-button">View All Jobs</Link>
            </div>
            <div className="featured-jobs-grid">
              {similarJobs.map((item) => (
                <JobCard key={item.id} job={item} onQuickView={openJobModal} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
