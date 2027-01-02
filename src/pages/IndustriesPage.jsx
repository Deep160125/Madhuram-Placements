import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Landmark } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import Icon from '../components/Icon.jsx';
import { allIndustries, bfsiSpecialisations } from '../data/siteContent.ts';

export default function IndustriesPage() {
  const bfsiCore = allIndustries.filter((i) => i.isBfsiCore);
  const otherSectors = allIndustries.filter((i) => !i.isBfsiCore);

  return (
    <>
      <Seo
        title="Industries We Serve"
        description="Explore recruitment expertise across 16 industries with dedicated specialisation in BFSI — Banking, Financial Services, Insurance and Fintech."
        canonicalPath="/industries"
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'Industries', to: '/industries' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="INDUSTRY EXPERTISE"
        title="16 industries covered."
        highlight="Specialised in BFSI."
        description="Our dedicated BFSI practice anchors our multi-industry recruitment capabilities — connecting qualified talent across banking, financial services, insurance, fintech and broader corporate and industrial sectors."
        breadcrumbs={[{ label: 'Industries' }]}
        actions={
          <>
            <Link to="/industries/bfsi" className="button button-orange">
              Explore BFSI Practice <ArrowRight size={16} />
            </Link>
            <Link to="/hire-talent" className="button button-ghost">
              Hire in Your Sector <ArrowUpRight size={16} />
            </Link>
          </>
        }
      />

      {/* Core BFSI Highlight */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CORE SPECIALISATION</span>
              <h2>
                BFSI: Banking, Financial Services, <em>Insurance &amp; Fintech.</em>
              </h2>
              <p>Dedicated vertical pages with roles, hiring focus and recruitment insights.</p>
            </div>
            <Link to="/industries/bfsi" className="button button-orange">
              Full BFSI Overview <ArrowRight size={15} />
            </Link>
          </div>
          <div className="vertical-pillars-grid">
            {bfsiCore.map((sector) => (
              <article key={sector.id} className="vertical-pillar-card" style={{ borderColor: '#f5c69c', background: '#fff' }}>
                <div className="industry-mini-top">
                  <span className="industry-icon">
                    <Icon name={sector.icon} size={22} />
                  </span>
                  <span className="industry-mini-badge">BFSI Practice</span>
                </div>
                <h3>{sector.name}</h3>
                <p>{sector.description}</p>
                <div className="role-chips" style={{ margin: '8px 0 12px' }}>
                  {sector.roles.slice(0, 4).map((role) => (
                    <span key={role} className="role-chip">{role}</span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 'auto' }}>
                  <Link
                    to={sector.route || `/jobs?industry=${encodeURIComponent(sector.name)}`}
                    className="button button-orange"
                    style={{ padding: '10px 15px', fontSize: 12 }}
                  >
                    Explore {sector.shortName} <ArrowRight size={14} />
                  </Link>
                  <Link
                    to={`/jobs?industry=${encodeURIComponent(sector.name)}`}
                    className="outline-button"
                  >
                    View Jobs
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="bfsi-chip-grid" style={{ marginTop: 26, gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))' }}>
            {bfsiSpecialisations.map((area) => (
              <div key={area} className="bfsi-chip" style={{ background: '#fff', color: 'var(--navy)', borderColor: '#f3d1b0' }}>
                <Landmark size={14} style={{ color: 'var(--orange)' }} />
                <span>{area}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Remaining 12 Industries */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MULTI-INDUSTRY COVERAGE</span>
              <h2>
                Broader sectors <em>we recruit across.</em>
              </h2>
            </div>
          </div>
          <div className="industry-grid-16" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))' }}>
            {otherSectors.map((sector) => (
              <Link
                key={sector.id}
                to={`/jobs?industry=${encodeURIComponent(sector.name)}`}
                className="industry-mini-card"
              >
                <span className="industry-icon">
                  <Icon name={sector.icon} size={20} />
                </span>
                <h3>{sector.name}</h3>
                <p>{sector.description}</p>
                <span className="industry-mini-link">
                  View {sector.shortName} jobs <ArrowRight size={13} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
