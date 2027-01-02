import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import Icon from '../components/Icon.jsx';
import { coreServices, recruitmentProcess } from '../data/siteContent.ts';

export default function ServicesPage() {
  return (
    <>
      <Seo
        title="Recruitment Services"
        description="Permanent Recruitment, Bulk Hiring, Executive Search, Contract Staffing, and Recruitment Consulting across BFSI and multi-industry sectors."
        canonicalPath="/services"
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'Services', to: '/services' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="RECRUITMENT SERVICES"
        title="Structured hiring solutions tailored to"
        highlight="your business."
        description="Whether you are filling a single critical vacancy, scaling regional BFSI branches, or refining your hiring funnel, our services adapt to your requirement."
        breadcrumbs={[{ label: 'Services' }]}
        actions={
          <>
            <Link to="/hire-talent" className="button button-orange">
              Submit Hiring Enquiry <ArrowUpRight size={16} />
            </Link>
            <Link to="/industries/bfsi" className="button button-ghost">
              BFSI Specialisation <ArrowRight size={16} />
            </Link>
          </>
        }
      />

      <section className="section">
        <div className="container service-detail-stack">
          {coreServices.map((service) => (
            <article key={service.id} id={service.id} className="service-detail-row" style={{ scrollMarginTop: 100 }}>
              <div>
                <div className="service-card-top" style={{ marginBottom: 14 }}>
                  <span className="industry-icon">
                    <Icon name={service.icon} size={22} />
                  </span>
                  <span className="service-number">{service.number}</span>
                </div>
                <h2 style={{ fontSize: 28, margin: '0 0 6px', letterSpacing: '-0.8px' }}>
                  {service.title}
                </h2>
                <span className="service-tagline" style={{ display: 'block', marginBottom: 12 }}>
                  {service.tagline}
                </span>
                <p style={{ fontSize: 13.5, lineHeight: 1.78, color: '#53657b', margin: '0 0 18px' }}>
                  {service.description}
                </p>
                <div className="service-approach-note">
                  <strong>Recruitment Approach: </strong>
                  {service.approach}
                </div>
                <Link to="/hire-talent" className="button button-orange" style={{ marginTop: 20 }}>
                  Enquire About {service.title} <ArrowRight size={15} />
                </Link>
              </div>

              <div className="service-detail-meta">
                <div>
                  <h4>Business Benefits</h4>
                  <ul className="service-list">
                    {service.benefits.map((b) => (
                      <li key={b}>
                        <CheckCircle2 size={15} />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Suitable Hiring Scenarios</h4>
                  <ul className="service-list">
                    {service.scenarios.map((s) => (
                      <li key={s}>
                        <CheckCircle2 size={15} />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section navy-band">
        <div className="container">
          <div className="section-heading light-heading">
            <div>
              <span className="eyebrow light-eyebrow">HOW WE DELIVER</span>
              <h2>
                Our five-step <em>recruitment process.</em>
              </h2>
            </div>
          </div>
          <div className="timeline-grid">
            {recruitmentProcess.map((step) => (
              <div key={step.step} className="timeline-card">
                <span className="timeline-num">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
