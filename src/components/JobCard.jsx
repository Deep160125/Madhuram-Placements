import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Building2, Clock3, MapPin } from 'lucide-react';

export default function JobCard({ job, onQuickView }) {
  return (
    <article className="job-card">
      <div className="job-card-top">
        <span className="company-icon">
          <Building2 size={20} />
        </span>
        <div className="job-badges">
          <span className="job-mode">{job.workMode}</span>
          <span className="job-type">{job.type}</span>
        </div>
      </div>
      <div>
        <h3>
          <Link to={`/jobs/${job.id}`} className="job-title-link">
            {job.title}
          </Link>
        </h3>
        <p className="company-name">
          {job.company} · <span className="job-industry-label">{job.industry}</span>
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
          <small>Indicative salary</small>
          <strong>{job.salary}</strong>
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
          <Link to={`/jobs/${job.id}`} className="text-button">
            View details <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
