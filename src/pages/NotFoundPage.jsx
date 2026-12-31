import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <section className="section not-found-section">
      <div className="container not-found-inner">
        <span className="not-found-icon">
          <Compass size={34} />
        </span>
        <span className="eyebrow">PAGE NOT FOUND · 404</span>
        <h1>Looks like this path took a wrong turn.</h1>
        <p>
          The page you&apos;re looking for may have moved or doesn&apos;t exist. Head back home or explore open opportunities.
        </p>
        <div className="not-found-actions">
          <Link to="/" className="button button-orange">
            Back to Home <ArrowRight size={16} />
          </Link>
          <Link to="/jobs" className="outline-button">
            Browse open jobs
          </Link>
        </div>
      </div>
    </section>
  );
}
