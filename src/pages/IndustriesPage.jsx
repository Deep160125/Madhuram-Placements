import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Icon from '../components/Icon.jsx';
import CtaBanner from '../components/CtaBanner.jsx';
import { industryDetails, jobs } from '../data/siteData.js';

export default function IndustriesPage() {
  return (
    <>
      <PageHero
        eyebrow="SECTOR SPECIALISATIONS"
        title="Focused expertise across"
        highlight="diverse industries."
        description="Every sector has its own hiring pace, regulatory expectations and culture cues. Explore the industries where we actively place candidates and partner with employers."
        breadcrumbs={[{ label: 'Industries' }]}
        actions={
          <>
            <Link to="/jobs" className="button button-orange">
              Browse all open jobs <ArrowRight size={16} />
            </Link>
            <Link to="/employers" className="button button-ghost">
              Hire in your sector <ArrowUpRight size={16} />
            </Link>
          </>
        }
      />

      <section className="section">
        <div className="container">
          <div className="sector-detail-list">
            {industryDetails.map((sector) => {
              const roleCount = jobs.filter((j) => j.industry === sector.name).length;
              return (
                <article key={sector.id} id={sector.id} className="sector-detail-card">
                  <div className="sector-detail-left">
                    <div className="sector-header-row">
                      <span className="industry-icon">
                        <Icon name={sector.icon} size={23} />
                      </span>
                      <span className="sector-count">
                        {roleCount} open {roleCount === 1 ? 'role' : 'roles'}
                      </span>
                    </div>
                    <span className="sector-num">SECTOR {sector.number}</span>
                    <h2>{sector.name}</h2>
                    <p>{sector.description}</p>
                    <div className="sector-focus">
                      <Sparkles size={15} />
                      <span>
                        <b>What we screen for:</b> {sector.focus}
                      </span>
                    </div>
                  </div>
                  <div className="sector-detail-right">
                    <span className="eyebrow">ROLES WE COMMONLY PLACE</span>
                    <div className="role-chips">
                      {sector.roles.map((role) => (
                        <span key={role} className="role-chip">{role}</span>
                      ))}
                    </div>
                    <div className="sector-actions">
                      <Link
                        to={`/jobs?industry=${encodeURIComponent(sector.name)}`}
                        className="button button-orange"
                      >
                        View {sector.name} jobs <ArrowRight size={15} />
                      </Link>
                      <Link to="/employers" className="outline-button">
                        Hire for this sector <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBanner
        eyebrow="DON'T SEE YOUR SPECIFIC NICHE?"
        title="We adapt to your"
        highlight="unique requirement."
        description="Many specialist roles cross industry boundaries. Share your brief and our team will let you know how we can help."
        primaryLabel="Discuss your requirement"
        primaryTo="/employers"
        secondaryLabel="Contact us"
        secondaryTo="/contact"
      />
    </>
  );
}
