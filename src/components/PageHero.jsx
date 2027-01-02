import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function PageHero({
  eyebrow,
  title,
  highlight,
  description,
  breadcrumbs = [],
  actions,
  meta,
}) {
  return (
    <section className="page-hero">
      <div className="hero-glow glow-one" />
      <div className="hero-glow glow-two" />
      <div className="container page-hero-inner">
        <div className="page-hero-content">
          {breadcrumbs.length > 0 && (
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.label}>
                  <ChevronRight size={13} aria-hidden="true" />
                  {crumb.to && idx < breadcrumbs.length - 1 ? (
                    <Link to={crumb.to}>{crumb.label}</Link>
                  ) : (
                    <span aria-current="page">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}
          {eyebrow && (
            <div className="page-hero-eyebrow-row">
              <span className="eyebrow light-eyebrow">{eyebrow}</span>
            </div>
          )}
          <h1>
            {title} {highlight && <em>{highlight}</em>}
          </h1>
          {description && <p className="page-hero-desc">{description}</p>}
          {actions && <div className="page-hero-actions">{actions}</div>}
          {meta && <div className="page-hero-meta">{meta}</div>}
        </div>
      </div>
    </section>
  );
}
