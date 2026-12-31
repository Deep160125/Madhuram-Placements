import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Clock3, MapPin, X } from 'lucide-react';

export default function JobDetailsModal({ job, onClose, onApply }) {
  if (!job) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="job-modal-title">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X />
        </button>
        <span className="eyebrow">JOB OPPORTUNITY · {job.industry}</span>
        <h2 id="job-modal-title">{job.title}</h2>
        <p className="company-name">{job.company}</p>
        <div className="detail-tags">
          <span><MapPin size={15} />{job.location}</span>
          <span><Clock3 size={15} />{job.experience}</span>
          <span><BriefcaseBusiness size={15} />{job.type} · {job.workMode}</span>
        </div>
        <h3>About the role</h3>
        <p>{job.description}</p>
        <h3>Role overview</h3>
        <p>
          This is a sample listing for the website preview. The final job description, employer details, eligibility criteria and compensation will be supplied by the recruitment team through the jobs API.
        </p>
        <div className="detail-salary">
          <small>Indicative salary range</small>
          <b>{job.salary}</b>
        </div>
        <div className="detail-modal-actions">
          <button type="button" className="button button-orange" onClick={() => onApply(job.title)}>
            Register your interest <ArrowRight size={17} />
          </button>
          <Link to={`/jobs/${job.id}`} className="outline-button" onClick={onClose}>
            Full job page <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
