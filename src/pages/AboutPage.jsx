import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2, HeartHandshake, Landmark, Target } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import Icon from '../components/Icon.jsx';
import {
  bfsiSpecialisations,
  recruitmentProcess,
  trustPillars,
} from '../data/siteContent.ts';
import { siteConfig } from '../config/siteConfig.ts';

export default function AboutPage() {
  return (
    <>
      <Seo
        title="About Us"
        description="Learn about Madhuram Jobs, established in 2015 — our mission, vision, recruitment philosophy, BFSI specialisation, and five-step hiring process."
        canonicalPath="/about-us"
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'About Us', to: '/about-us' },
          ]),
        ]}
      />

      <PageHero
        eyebrow={`ABOUT US · ESTABLISHED IN ${siteConfig.establishedYear}`}
        title="Connecting people with purpose and"
        highlight="teams with momentum."
        description={`Founded in ${siteConfig.establishedYear}, ${siteConfig.brandName} is an Indian recruitment agency delivering multi-industry hiring with deep domain specialisation in Banking, Financial Services and Insurance (BFSI).`}
        breadcrumbs={[{ label: 'About Us' }]}
        actions={
          <>
            <Link to="/hire-talent" className="button button-orange">
              Hire Talent <ArrowUpRight size={16} />
            </Link>
            <Link to="/jobs" className="button button-ghost">
              Find Jobs <ArrowRight size={16} />
            </Link>
          </>
        }
      />

      {/* Overview */}
      <section className="section">
        <div className="container intro-grid">
          <div>
            <span className="eyebrow">COMPANY OVERVIEW</span>
            <h2>
              More than filling vacancies — <em>building dependable careers.</em>
            </h2>
          </div>
          <div className="intro-copy">
            <p>
              Recruitment should never feel transactional. Since {siteConfig.establishedYear}, we have focused on listening carefully to both hiring managers and job seekers so that every shortlist reflects genuine role fit, realistic expectations and long-term alignment.
            </p>
            <p>
              We work across 16 industry verticals — with specialised expertise across Banking, Financial Services, Insurance and Fintech — supporting entry-level professionals through experienced managers and leadership hires.
            </p>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="section soft-bg">
        <div className="container gateway-grid">
          <div className="gateway-card" style={{ background: '#fff', border: '1px solid var(--line)' }}>
            <span className="gateway-icon">
              <Target size={22} />
            </span>
            <span className="eyebrow">OUR VISION</span>
            <h3>Trusted talent partner for growing organisations.</h3>
            <p>
              To be recognised for integrity, domain depth in BFSI, and thoughtful human-led recruitment that creates lasting value for employers and professionals across India.
            </p>
          </div>
          <div className="gateway-card" style={{ background: 'var(--navy)', color: '#fff' }}>
            <span className="gateway-icon gateway-icon-navy">
              <HeartHandshake size={22} />
            </span>
            <span className="eyebrow light-eyebrow">OUR MISSION</span>
            <h3>Connecting the right talent with the right opportunities.</h3>
            <p>
              To simplify hiring through structured screening, transparent communication and responsive coordination — helping businesses build strong teams and candidates advance their careers confidently.
            </p>
          </div>
        </div>
      </section>

      {/* Qualitative Trust Pillars */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">RECRUITMENT PHILOSOPHY</span>
              <h2>
                What shapes every <em>search we lead.</em>
              </h2>
            </div>
          </div>
          <div className="trust-pillars-grid">
            {trustPillars.map((item) => (
              <div key={item.title} className="trust-pillar-card">
                <span className="industry-icon">
                  <Icon name={item.icon} size={22} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BFSI Specialisation */}
      <section className="section bfsi-band">
        <div className="container bfsi-grid">
          <div className="bfsi-copy">
            <span className="eyebrow light-eyebrow">BFSI SPECIALISATION</span>
            <h2>
              Purpose-built focus for <em>financial sector hiring.</em>
            </h2>
            <p>
              From branch banking and credit appraisal to bancassurance, claims, underwriting and fintech KYC operations, we understand the nuances of hiring in regulated financial environments.
            </p>
            <div className="bfsi-actions">
              <Link to="/industries/bfsi" className="button button-orange">
                Explore BFSI Practice <ArrowRight size={16} />
              </Link>
              <Link to="/industries" className="button button-ghost">
                All 16 Industries
              </Link>
            </div>
          </div>
          <div className="bfsi-chip-grid">
            {bfsiSpecialisations.slice(0, 10).map((item) => (
              <div key={item} className="bfsi-chip">
                <Landmark size={14} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Employers vs Why Candidates */}
      <section className="section">
        <div className="container gateway-grid">
          <div className="trust-pillar-card" style={{ padding: 30 }}>
            <span className="eyebrow">FOR EMPLOYERS</span>
            <h3 style={{ fontSize: 22, margin: '8px 0 14px' }}>Why organisations work with us</h3>
            <ul className="detail-check-list">
              <li><CheckCircle2 size={16} /><span>Focused shortlists screened against actual role and compliance needs</span></li>
              <li><CheckCircle2 size={16} /><span>Multi-industry adaptability backed by strong BFSI domain knowledge</span></li>
              <li><CheckCircle2 size={16} /><span>Responsive coordination from requirement intake through joining</span></li>
              <li><CheckCircle2 size={16} /><span>Support for permanent, bulk, executive, contract and advisory mandates</span></li>
            </ul>
            <Link to="/hire-talent" className="button button-orange" style={{ marginTop: 22 }}>
              Hire Talent <ArrowRight size={15} />
            </Link>
          </div>
          <div className="trust-pillar-card" style={{ padding: 30 }}>
            <span className="eyebrow">FOR CANDIDATES</span>
            <h3 style={{ fontSize: 22, margin: '8px 0 14px' }}>Why job seekers connect with us</h3>
            <ul className="detail-check-list">
              <li><CheckCircle2 size={16} /><span>Direct job browsing and applications without creating an account</span></li>
              <li><CheckCircle2 size={16} /><span>Honest clarity on role scope, location and expectations</span></li>
              <li><CheckCircle2 size={16} /><span>Opportunities across Banking, Insurance, Fintech and 12+ sectors</span></li>
              <li><CheckCircle2 size={16} /><span>Commitment to transparent, fee-free candidate awareness practices</span></li>
            </ul>
            <Link to="/jobs" className="button button-orange" style={{ marginTop: 22 }}>
              Explore Open Jobs <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* Recruitment Process */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">RECRUITMENT PROCESS</span>
              <h2>
                Five steps from <em>brief to onboarding.</em>
              </h2>
            </div>
          </div>
          <div className="timeline-grid timeline-grid-light">
            {recruitmentProcess.map((step) => (
              <div key={step.step} className="timeline-card timeline-card-light">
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
