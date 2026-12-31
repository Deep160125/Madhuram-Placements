import React from 'react';
import { X } from 'lucide-react';
import CandidateForm from './CandidateForm.jsx';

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
        <span className="eyebrow">TAKE THE NEXT STEP</span>
        <h2 id="candidate-modal-title">Create your candidate profile</h2>
        <p className="modal-intro">
          Share a few details and our recruitment team can help you explore suitable opportunities.
        </p>
        <CandidateForm initialRole={initialRole} onSuccessDone={onClose} />
      </div>
    </div>
  );
}
