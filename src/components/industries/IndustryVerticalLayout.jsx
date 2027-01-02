import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import PageHero from '../PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../common/Seo.jsx';
import { bfsiSpecialisations } from '../../data/siteContent.ts';

/**
 * Reusable vertical layout for dedicated industry practice pages
 * (currently used by /industries/bfsi, /industries/banking, and /industries/insurance).
 */
export default function IndustryVerticalLayout({
  seoTitle,
  seoDescription,
  canonicalPath,
  eyebrow,
  title,
  highlight,
  description,
  breadcrumbLabel,
  overview = [],
  pillars = [],
  areas = [],
  roles = [],
  challenges = [],
  jobsFilterIndustry,
  showBfsiChips = false,
}) {
  return (
    <>
      <Seo
        title={seoTitle}
        description={seoDescription}
        canonicalPath={canonicalPath}
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'Industries', to: '/industries' },
            { label: breadcrumbLabel, to: canonicalPath },
          ]),
        ]}
      />

      <PageHero
        eyebrow={eyebrow}
        title={title}
        highlight={highlight}
        description={description}
        breadcrumbs={[
          { label: 'Industries', to: '/industries' },
          { label: breadcrumbLabel },
        ]}
        actions={
          <>
            <Link to="/hire-talent" className="button button-orange">
              Hire Talent <ArrowUpRight size={16} />
            </Link>
            <Link
              to={`/jobs?industry=${encodeURIComponent(jobsFilterIndustry)}`}
              className="button button-ghost"
            >
              Browse {breadcrumbLabel} Jobs <ArrowRight size={16} />
            </Link>
          </>
        }
      />

      {overview.length > 0 && (
        <section className="section">
          <div className="container intro-grid">
            <div>
              <span className="eyebrow">PRACTICE OVERVIEW</span>
              <h2>
                Domain-aware hiring for <em>{breadcrumbLabel} teams.</em>
              </h2>
            </div>
            <div className="intro-copy">
              {overview.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {pillars.length > 0 && (
        <section className="section soft-bg">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">CORE BFSI VERTICALS</span>
                <h2>
                  Specialised recruitment <em>across BFSI.</em>
                </h2>
              </div>
            </div>
            <div className="vertical-pillars-grid">
              {pillars.map((pillar) => (
                <div key={pillar.title} className="vertical-pillar-card">
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                  <Link to={pillar.to} className="text-button" style={{ marginTop: 'auto' }}>
                    Explore {pillar.title.split(' ')[0]} <ArrowRight size={14} />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {areas.length > 0 && (
        <section className="section soft-bg">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">KEY FUNCTIONS COVERED</span>
                <h2>
                  {breadcrumbLabel} domains <em>we support.</em>
                </h2>
              </div>
            </div>
            <div className="vertical-areas-grid">
              {areas.map((area) => (
                <div key={area.title} className="vertical-area-card">
                  <h3>{area.title}</h3>
                  <p>{area.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container gateway-grid">
          <div className="trust-pillar-card" style={{ padding: 28 }}>
            <span className="eyebrow">ROLES &amp; POSITIONS COVERED</span>
            <h3 style={{ fontSize: 20, margin: '8px 0 14px' }}>Representative profiles</h3>
            <div className="role-chips" style={{ margin: 0 }}>
              {(showBfsiChips ? bfsiSpecialisations : roles).map((role) => (
                <span key={role} className="role-chip">
                  {role}
                </span>
              ))}
            </div>
          </div>

          {challenges.length > 0 && (
            <div className="trust-pillar-card" style={{ padding: 28 }}>
              <span className="eyebrow">HIRING CHALLENGES ADDRESSED</span>
              <h3 style={{ fontSize: 20, margin: '8px 0 14px' }}>How we add value</h3>
              <ul className="detail-check-list">
                {challenges.map((ch) => (
                  <li key={ch}>
                    <CheckCircle2 size={16} />
                    <span>{ch}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className="candidate-cta">
        <div className="container candidate-cta-inner">
          <div>
            <span className="eyebrow">TAKE THE NEXT STEP</span>
            <h2>
              Hiring or exploring a career in <em>{breadcrumbLabel}?</em>
            </h2>
            <p>Connect with our recruitment team for employer mandates or browse current demo openings.</p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/hire-talent" className="button button-orange">
              Employer Enquiry <ArrowUpRight size={16} />
            </Link>
            <Link
              to={`/jobs?industry=${encodeURIComponent(jobsFilterIndustry)}`}
              className="outline-button cta-outline-btn"
            >
              Candidate Jobs
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
