import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Icon from '../components/Icon.jsx';
import FaqAccordion from '../components/FaqAccordion.jsx';
import CtaBanner from '../components/CtaBanner.jsx';
import {
  employerFaqs,
  engagementModels,
  processSteps,
  serviceOfferings,
} from '../data/siteData.js';

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="RECRUITMENT SOLUTIONS"
        title="Consultancy services built for"
        highlight="real hiring needs."
        description="From single critical placements to multi-role expansions, our services adapt to your industry, timeline and workforce goals."
        breadcrumbs={[{ label: 'Our services' }]}
        actions={
          <>
            <Link to="/employers" className="button button-orange">
              Submit a job order <ArrowUpRight size={16} />
            </Link>
            <Link to="/industries" className="button button-ghost">
              Industries we serve <ArrowRight size={16} />
            </Link>
          </>
        }
      />

      {/* Core Services Grid */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">OUR CAPABILITIES</span>
              <h2>
                Tailored talent solutions across <em>every stage.</em>
              </h2>
              <p>Flexible recruitment support designed for both growing businesses and established enterprises.</p>
            </div>
          </div>

          <div className="services-grid">
            {serviceOfferings.map((service) => (
              <article key={service.id} className="service-card">
                <div className="service-card-top">
                  <span className="industry-icon">
                    <Icon name={service.icon} size={22} />
                  </span>
                  <span className="service-number">{service.number}</span>
                </div>
                <h3>{service.title}</h3>
                <span className="service-tagline">{service.tagline}</span>
                <p>{service.description}</p>
                <ul className="service-list">
                  {service.highlights.map((point) => (
                    <li key={point}>
                      <CheckCircle2 size={15} />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Engagement Models */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ENGAGEMENT MODELS</span>
              <h2>
                Choose how you want to <em>partner with us.</em>
              </h2>
              <p>Simple, transparent ways to engage our team depending on urgency and role complexity.</p>
            </div>
          </div>

          <div className="models-grid">
            {engagementModels.map((model, idx) => (
              <div
                key={model.title}
                className={`model-card ${idx === 1 ? 'model-card-featured' : ''}`}
              >
                {idx === 1 && <span className="model-badge">Popular for growing teams</span>}
                <h3>{model.title}</h3>
                <p className="model-best">
                  <b>Best for:</b> {model.bestFor}
                </p>
                <p>{model.description}</p>
                <ul className="service-list">
                  {model.points.map((pt) => (
                    <li key={pt}>
                      <CheckCircle2 size={15} />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/employers" className="button button-orange model-cta">
                  Discuss this model <ArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process Breakdown */}
      <section className="section navy-band">
        <div className="container">
          <div className="section-heading light-heading">
            <div>
              <span className="eyebrow light-eyebrow">OUR METHODOLOGY</span>
              <h2>
                From brief to joining day — <em>in five steps.</em>
              </h2>
            </div>
          </div>
          <div className="timeline-grid">
            {processSteps.map((step) => (
              <div key={step.step} className="timeline-card">
                <span className="timeline-num">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Employer FAQs */}
      <section className="section">
        <div className="container faq-split">
          <div>
            <span className="eyebrow">COMMON QUESTIONS</span>
            <h2>
              Good to know before <em>we kick off.</em>
            </h2>
            <p className="muted-copy">
              Need something specific for your team or hiring schedule? Reach out directly via our contact page or WhatsApp job order form.
            </p>
            <Link to="/contact" className="text-button">
              Ask our team directly <ArrowRight size={16} />
            </Link>
          </div>
          <FaqAccordion items={employerFaqs} />
        </div>
      </section>

      <CtaBanner
        eyebrow="READY TO HIRE?"
        title="Tell us who you need."
        highlight="We'll help find the fit."
        description="Submit your vacancy details directly through our structured employer job order form."
        primaryLabel="Submit a job order"
        primaryTo="/employers"
        secondaryLabel="View open jobs"
        secondaryTo="/jobs"
      />
    </>
  );
}
