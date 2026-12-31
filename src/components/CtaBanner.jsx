import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useModals } from '../context/ModalContext.jsx';

export default function CtaBanner({
  eyebrow = 'YOUR NEXT OPPORTUNITY IS OUT THERE',
  title = 'Ready for a new',
  highlight = 'direction?',
  description = "Share your profile and let us know what you're looking for.",
  primaryLabel = 'Register as a candidate',
  primaryTo = null,
  secondaryLabel = null,
  secondaryTo = null,
}) {
  const { openCandidateModal } = useModals();

  return (
    <section className="candidate-cta">
      <div className="container candidate-cta-inner">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2>
            {title} <em>{highlight}</em>
          </h2>
          <p>{description}</p>
        </div>
        <div className="cta-banner-actions">
          {primaryTo ? (
            <Link to={primaryTo} className="button button-orange">
              {primaryLabel} <ArrowRight size={17} />
            </Link>
          ) : (
            <button
              type="button"
              className="button button-orange"
              onClick={() => openCandidateModal()}
            >
              {primaryLabel} <ArrowRight size={17} />
            </button>
          )}
          {secondaryLabel && secondaryTo && (
            <Link to={secondaryTo} className="outline-button cta-outline-btn">
              {secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
