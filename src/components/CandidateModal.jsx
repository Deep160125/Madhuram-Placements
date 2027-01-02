import React from 'react';
import { X } from 'lucide-react';
import CandidateApplicationForm from './forms/CandidateApplicationForm.jsx';

export default function CandidateModal({ initialRole = '', onClose }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="candidate-modal-title">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X />
        </button>
        <span className="eyebrow">CANDIDATE APPLICATION · NO ACCOUNT NEEDED</span>
        <h2 id="candidate-modal-title">
          {initialRole ? `Apply for ${initialRole}` : 'Share your candidate profile'}
        </h2>
        <p className="modal-intro">
          Complete the quick form below to validate your application and resume locally in preview mode.
        </p>
        <CandidateApplicationForm jobTitle={initialRole} onSuccessDone={onClose} />
      </div>
    </div>
  );
}
