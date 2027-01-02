import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Building2, Clock3, MapPin } from 'lucide-react';

export default function JobCard({ job, onQuickView }) {
  const detailPath = `/jobs/${job.slug || job.id}`;
  const applyPath = `/apply/${job.id}`;
  const employmentType = job.employmentType || job.type || 'Full-time';

  return (
    <article className="job-card">
      <div className="job-card-top">
        <span className="company-icon">
          <Building2 size={20} />
        </span>
        <div className="job-badges">
          {job.isDemo && <span className="job-mode">Demo</span>}
          {job.workMode && <span className="job-mode">{job.workMode}</span>}
          <span className="job-type">{employmentType}</span>
        </div>
      </div>
      <div>
        <h3>
          <Link to={detailPath} className="job-title-link">
            {job.title}
          </Link>
        </h3>
        <p className="company-name">
          {job.company ? `${job.company} · ` : ''}
          <span className="job-industry-label">{job.industry}</span>
        </p>
      </div>
      <div className="job-meta">
        <span>
          <MapPin size={14} />
          {job.location}
        </span>
        <span>
          <Clock3 size={14} />
          {job.experience}
        </span>
      </div>
      <div className="job-bottom">
        <div>
          <small>{job.salary ? 'Indicative salary' : 'Posted'}</small>
          <strong>{job.salary || job.postedLabel || job.posted || 'Open'}</strong>
        </div>
        <div className="job-card-actions">
          {onQuickView && (
            <button
              type="button"
              className="quick-view-btn"
              onClick={() => onQuickView(job)}
            >
              Quick view
            </button>
          )}
          <Link to={detailPath} className="quick-view-btn" style={{ color: 'var(--navy)' }}>
            View Details <ArrowUpRight size={13} style={{ verticalAlign: 'middle' }} />
          </Link>
          <Link to={applyPath} className="text-button">
            Apply Now <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
