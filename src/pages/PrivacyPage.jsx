import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { brandInfo } from '../data/siteData.js';

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="COMPLIANCE & TRUST"
        title="Privacy policy &"
        highlight="terms of use."
        description="A structured preview outline of how recruitment information and candidate submissions should be handled prior to live launch."
        breadcrumbs={[{ label: 'Privacy & terms' }]}
      />

      <section className="section">
        <div className="container legal-container">
          <div className="preview-notice legal-banner">
            <ShieldCheck size={20} />
            <p>
              <strong>Pre-launch note:</strong> This page is a placeholder template. Before going live, replace with legally reviewed privacy, consent, cookie and data-retention policies appropriate for {brandInfo.name}.
            </p>
          </div>

          <article className="legal-block">
            <h2>1. Candidate &amp; Resume Data</h2>
            <p>
              When the live backend API is connected, details submitted through candidate registration—such as contact details, qualification, work history and uploaded resumes—should be stored securely in encrypted object storage and used solely for matching candidates with relevant job opportunities.
            </p>
          </article>

          <article className="legal-block">
            <h2>2. Employer Enquiries &amp; Job Orders</h2>
            <p>
              Employer job-order forms on this website prepare a structured message for WhatsApp. Opening WhatsApp does not automatically store data on a server or guarantee transmission until the sender presses Send. Confidential hiring briefs should be clearly marked before sharing.
            </p>
          </article>

          <article className="legal-block">
            <h2>3. Consent &amp; Data Retention</h2>
            <p>
              Candidates and employers should be able to request updates, correction or deletion of their submitted profiles at any time by contacting the firm directly. A defined retention period for inactive resumes should be published prior to production launch.
            </p>
          </article>

          <article className="legal-block">
            <h2>4. Illustrative Listings &amp; Benchmarks</h2>
            <p>
              Job opportunities, salary benchmarks, insights articles and feedback quotes displayed in this frontend prototype are illustrative examples demonstrating layout and user flows. Verified, currently open vacancies will replace sample records upon API integration.
            </p>
          </article>

          <div className="legal-cta">
            <Link to="/contact" className="button button-orange">
              Questions? Contact our team <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
