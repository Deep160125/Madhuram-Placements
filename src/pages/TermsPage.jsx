import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import { siteConfig } from '../config/siteConfig.ts';

export default function TermsPage() {
  return (
    <>
      <Seo
        title="Terms and Conditions"
        description="Terms and Conditions placeholder outlining acceptable website use, illustrative demo listings, candidate fraud awareness and third-party integration notices."
        canonicalPath="/terms-and-conditions"
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'Terms and Conditions', to: '/terms-and-conditions' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="LEGAL TERMS"
        title="Terms &"
        highlight="Conditions."
        description="Pre-launch terms governing the use of this recruitment agency website and its preview listings."
        breadcrumbs={[{ label: 'Terms and Conditions' }]}
      />

      <section className="section">
        <div className="container legal-container">
          <div className="preview-notice legal-banner">
            <ShieldCheck size={20} />
            <p>
              <strong>Pre-launch notice:</strong> Have these placeholder terms formally reviewed by legal counsel prior to production release for {siteConfig.brandName}.
            </p>
          </div>

          <article className="legal-block">
            <h2>1. Illustrative Demo Content</h2>
            <p>
              Job listings, editorial articles, and sample testimonials shown in preview mode are illustrative placeholders demonstrating site features. Live verified vacancies will replace sample data once connected to the CRM Get Jobs API.
            </p>
          </article>

          <article className="legal-block">
            <h2>2. Candidate Responsibilities &amp; Fraud Awareness</h2>
            <p>
              Candidates are expected to provide accurate profile and resume information. No unauthorised individual is permitted to charge job seekers registration fees, deposits, or job-guarantee payments on behalf of the agency.
            </p>
          </article>

          <article className="legal-block">
            <h2>3. Employer Enquiries</h2>
            <p>
              Submitting an enquiry or opening a WhatsApp click-to-chat link initiates communication but does not automatically form a binding staffing contract until mutually agreed in writing.
            </p>
          </article>

          <article className="legal-block">
            <h2>4. External Services</h2>
            <p>
              Future CRM integrations and notification workflows rely on third-party APIs governed by their respective service terms and privacy commitments.
            </p>
          </article>

          <div className="legal-cta" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/privacy-policy" className="outline-button">
              View Privacy Policy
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
