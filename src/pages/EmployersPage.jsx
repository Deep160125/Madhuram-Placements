import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText, Phone, ShieldCheck, Target, Users } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import HirerForm from '../components/HirerForm.jsx';
import FaqAccordion from '../components/FaqAccordion.jsx';
import { employerFaqs, processSteps } from '../data/siteData.js';

export default function EmployersPage() {
  return (
    <>
      <PageHero
        eyebrow="FOR EMPLOYERS & HIRING TEAMS"
        title="Hire dependable talent with"
        highlight="less friction."
        description="Submit your job order directly to our recruitment team. We screen carefully for skills, expectations and regional fit — across Banking, Insurance, IT, Sales, HR and Operations."
        breadcrumbs={[{ label: 'For employers' }]}
      />

      {/* Signature Dark Navy Employer Job Order Section (preserved from original) */}
      <section className="employer-section employers-page-band" id="job-order">
        <div className="container employer-grid">
          <div className="employer-copy">
            <span className="eyebrow light-eyebrow">FOR EMPLOYERS &amp; HIRING TEAMS</span>
            <h2>
              Tell us who you need. <em>We&apos;ll help find the fit.</em>
            </h2>
            <p>
              Share your job order and hiring requirements. Your details will be prepared in a structured message and opened directly in WhatsApp for the firm manager.
            </p>
            <div className="employer-points">
              <span><CheckCircle2 size={17} /> Simple job order submission</span>
              <span><CheckCircle2 size={17} /> Direct conversation with the firm</span>
              <span><CheckCircle2 size={17} /> Requirements across industries</span>
              <span><CheckCircle2 size={17} /> Confidential search support available</span>
            </div>
            <div className="owner-contact">
              <span><Phone size={16} /></span>
              <div>
                <small>Prefer to speak to us?</small>
                <b>Connect with our recruitment team</b>
              </div>
            </div>

            <div className="employer-mini-cards">
              <div className="employer-mini-card">
                <Target size={18} />
                <div>
                  <b>Role-aligned shortlists</b>
                  <small>Screened for skills, salary band and notice period.</small>
                </div>
              </div>
              <div className="employer-mini-card">
                <ShieldCheck size={18} />
                <div>
                  <b>Discreet &amp; transparent</b>
                  <small>Confidential employer representation whenever required.</small>
                </div>
              </div>
              <div className="employer-mini-card">
                <Users size={18} />
                <div>
                  <b>Freshers to managers</b>
                  <small>Flexible support for single hires or multi-role teams.</small>
                </div>
              </div>
            </div>
          </div>

          <div className="employer-form-card">
            <div className="form-card-heading">
              <div>
                <span className="eyebrow">START A CONVERSATION</span>
                <h3>Submit a hiring requirement</h3>
              </div>
              <span className="form-card-icon">
                <FileText size={22} />
              </span>
            </div>
            <HirerForm />
          </div>
        </div>
      </section>

      {/* What Happens After Submitting */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WHAT HAPPENS NEXT</span>
              <h2>
                A structured journey from <em>brief to joining.</em>
              </h2>
            </div>
            <Link to="/services" className="outline-button">
              View all services
            </Link>
          </div>
          <div className="timeline-grid timeline-grid-light">
            {processSteps.map((step) => (
              <div key={step.step} className="timeline-card timeline-card-light">
                <span className="timeline-num">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Employer FAQs */}
      <section className="section soft-bg">
        <div className="container faq-split">
          <div>
            <span className="eyebrow">EMPLOYER FAQ</span>
            <h2>
              Hiring questions, <em>answered clearly.</em>
            </h2>
            <p className="muted-copy">
              Need help refining a job description or estimating indicative compensation bands in Gujarat? Check our Insights page or reach out directly.
            </p>
            <div className="faq-links">
              <Link to="/insights" className="text-button">
                View indicative salary guide <ArrowRight size={15} />
              </Link>
              <Link to="/contact" className="text-button">
                Contact our office <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <FaqAccordion items={employerFaqs} />
        </div>
      </section>
    </>
  );
}
