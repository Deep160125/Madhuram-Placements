import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import JobCard from '../components/JobCard.jsx';
import CtaBanner from '../components/CtaBanner.jsx';
import { jobs } from '../data/siteData.js';
import { useModals } from '../context/ModalContext.jsx';
import { buildJobSeoMeta } from '../data/seoMeta.js';
import { applyPageMeta } from '../utils/seo.js';

export default function JobDetailPage() {
  const { id } = useParams();
  const { openCandidateModal, openJobModal } = useModals();
  const job = jobs.find((j) => String(j.id) === id || j.slug === id);

  useEffect(() => {
    applyPageMeta(buildJobSeoMeta(job));
  }, [job]);

  if (!job) {
    return (
      <section className="section not-found-section">
        <div className="container not-found-inner">
          <span className="eyebrow">LISTING NOT FOUND</span>
          <h1>We couldn&apos;t find that job opening.</h1>
          <p>This opportunity may have been filled or the link may have changed.</p>
          <Link to="/jobs" className="button button-orange">
            Browse all open jobs <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    );
  }

  const related = jobs
    .filter((j) => j.id !== job.id && (j.industry === job.industry || j.city === job.city))
    .slice(0, 2);

  return (
    <>
      <PageHero
        eyebrow={`${job.industry} · ${job.posted.toUpperCase()}`}
        title={job.title}
        description={job.company}
        breadcrumbs={[
          { label: 'Find jobs', to: '/jobs' },
          { label: job.title },
        ]}
        meta={
          <div className="job-hero-tags">
            <span><MapPin size={15} /> {job.location}</span>
            <span><Clock3 size={15} /> {job.experience}</span>
            <span><BriefcaseBusiness size={15} /> {job.type} · {job.workMode}</span>
          </div>
        }
        actions={
          <>
            <button
              type="button"
              className="button button-orange"
              onClick={() => openCandidateModal(job.title)}
            >
              Register your interest <ArrowRight size={16} />
            </button>
            <Link to="/jobs" className="button button-ghost">
              <ArrowLeft size={15} /> Back to all jobs
            </Link>
          </>
        }
      />

      <section className="section">
        <div className="container job-detail-layout">
          <article className="job-detail-main">
            <div className="job-detail-block">
              <h2>About the role</h2>
              <p>{job.description}</p>
            </div>

            <div className="job-detail-block">
              <h3>Key responsibilities</h3>
              <ul className="detail-check-list">
                {job.responsibilities.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="job-detail-block">
              <h3>What we are looking for</h3>
              <ul className="detail-check-list">
                {job.requirements.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="job-detail-block">
              <h3>Key skills</h3>
              <div className="role-chips">
                {job.skills.map((skill) => (
                  <span key={skill} className="role-chip">{skill}</span>
                ))}
              </div>
            </div>

            <div className="preview-notice">
              <ShieldCheck size={18} />
              <p>
                This is an illustrative listing for the website preview. Final employer details, eligibility criteria and compensation bands will be confirmed by the recruitment team once connected to the live jobs API.
              </p>
            </div>
          </article>

          <aside className="job-detail-sidebar">
            <div className="summary-card">
              <span className="eyebrow">ROLE SNAPSHOT</span>
              <div className="detail-salary sidebar-salary">
                <small>Indicative salary range</small>
                <b>{job.salary}</b>
              </div>
              <dl className="summary-dl">
                <div>
                  <dt>Organisation</dt>
                  <dd><Building2 size={14} /> {job.company}</dd>
                </div>
                <div>
                  <dt>Industry</dt>
                  <dd>{job.industry}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{job.location}</dd>
                </div>
                <div>
                  <dt>Work mode</dt>
                  <dd>{job.workMode}</dd>
                </div>
                <div>
                  <dt>Experience</dt>
                  <dd>{job.experience}</dd>
                </div>
                <div>
                  <dt>Employment type</dt>
                  <dd>{job.type}</dd>
                </div>
                <div>
                  <dt>Posted</dt>
                  <dd>{job.posted}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="button button-orange full-width-btn"
                onClick={() => openCandidateModal(job.title)}
              >
                Apply / register interest <ArrowRight size={16} />
              </button>
              <Link to="/employers" className="outline-button full-width-btn">
                Hiring a similar role?
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section soft-bg">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">SIMILAR OPPORTUNITIES</span>
                <h2>
                  You might also <em>explore.</em>
                </h2>
              </div>
              <Link to="/jobs" className="outline-button">
                View all jobs
              </Link>
            </div>
            <div className="featured-jobs-grid">
              {related.map((item) => (
                <JobCard key={item.id} job={item} onQuickView={openJobModal} />
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBanner />
    </>
  );
}
