import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import { siteConfig } from '../config/siteConfig.ts';

export default function PrivacyPolicyPage() {
  return (
    <>
      <Seo
        title="Privacy Policy"
        description="Privacy Policy placeholder explaining how candidate details, resumes and employer enquiries should be handled prior to live launch."
        canonicalPath="/privacy-policy"
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'Privacy Policy', to: '/privacy-policy' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="COMPLIANCE & DATA CARE"
        title="Privacy"
        highlight="Policy."
        description="A pre-launch privacy policy outline covering candidate applications, resume uploads, employer enquiries and demo preview data."
        breadcrumbs={[{ label: 'Privacy Policy' }]}
      />

      <section className="section">
        <div className="container legal-container">
          <div className="preview-notice legal-banner">
            <ShieldCheck size={20} />
            <p>
              <strong>Pre-launch notice:</strong> Replace this placeholder with legally reviewed privacy terms tailored to {siteConfig.brandName} before launching live CRM and notification integrations.
            </p>
          </div>

          <article className="legal-block">
            <h2>1. Information Collected</h2>
            <p>
              Once live CRM integration is enabled, candidate applications may collect full name, mobile number, email address, experience, current location, consent confirmation and uploaded resume files (PDF/DOC/DOCX). Employer enquiries collect company name, contact person, mobile number, business email and hiring requirements.
            </p>
          </article>

          <article className="legal-block">
            <h2>2. How Information Is Used</h2>
            <p>
              Candidate details are used strictly to evaluate suitability for employment opportunities and coordinate recruitment communication. Employer enquiries are routed solely to respond to staffing mandates via authorised communication channels.
            </p>
          </article>

          <article className="legal-block">
            <h2>3. Storage &amp; Security</h2>
            <p>
              This frontend website does not maintain a custom candidate database or user authentication system. Candidate records and resumes will be managed directly by the existing CRM, while automatic hirer notifications will pass through a dedicated Cloudflare Worker with secret credentials stored outside frontend code.
            </p>
          </article>

          <article className="legal-block">
            <h2>4. Demo Mode Behaviour</h2>
            <p>
              While operating in preview/demo mode, no form submissions or resume files are transmitted to external CRM APIs or notification providers.
            </p>
          </article>

          <article className="legal-block">
            <h2>5. Data Correction &amp; Deletion Requests</h2>
            <p>
              Candidates and employers should be provided with a verified contact channel to request access, updates, or removal of submitted information in compliance with applicable Indian data protection laws.
            </p>
          </article>

          <div className="legal-cta" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/terms-and-conditions" className="outline-button">
              View Terms &amp; Conditions
            </Link>
            <Link to="/contact-us" className="button button-orange">
              Contact Us <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
