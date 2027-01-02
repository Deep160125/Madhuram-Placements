import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Clock3, MapPin, X } from 'lucide-react';

export default function JobDetailsModal({ job, onClose }) {
  if (!job) return null;
  const detailPath = `/jobs/${job.slug || job.id}`;
  const applyPath = `/apply/${job.id}`;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="job-modal-title">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X />
        </button>
        <span className="eyebrow">
          {job.isDemo ? 'DEMO LISTING · ' : ''}{job.industry}
        </span>
        <h2 id="job-modal-title">{job.title}</h2>
        {job.company && <p className="company-name">{job.company}</p>}
        <div className="detail-tags">
          <span><MapPin size={15} />{job.location}</span>
          <span><Clock3 size={15} />{job.experience}</span>
          <span><BriefcaseBusiness size={15} />{job.employmentType || job.type} · {job.workMode}</span>
        </div>
        <h3>About the role</h3>
        <p>{job.description}</p>
        {job.salary && (
          <div className="detail-salary">
            <small>Indicative salary range</small>
            <b>{job.salary}</b>
          </div>
        )}
        <div className="detail-modal-actions">
          <Link to={applyPath} className="button button-orange" onClick={onClose}>
            Apply Now <ArrowRight size={17} />
          </Link>
          <Link to={detailPath} className="outline-button" onClick={onClose}>
            View Full Details <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
