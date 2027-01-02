import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Landmark,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Target,
} from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import Icon from '../components/Icon.jsx';
import HirerEnquiryForm from '../components/forms/HirerEnquiryForm.jsx';
import {
  bfsiSpecialisations,
  coreServices,
  recruitmentProcess,
} from '../data/siteContent.ts';
import { buildWhatsappChatUrl, siteConfig } from '../config/siteConfig.ts';

export default function HireTalentPage() {
  const whatsappUrl = buildWhatsappChatUrl(
    `Hello ${siteConfig.brandName}, we would like to discuss a hiring requirement.`
  );

  return (
    <>
      <Seo
        title="Hire Talent"
        description="Find the right talent and build the right team. Partner with Madhuram Jobs for permanent recruitment, bulk hiring, executive search, contract staffing and BFSI hiring."
        canonicalPath="/hire-talent"
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'Hire Talent', to: '/hire-talent' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="FOR EMPLOYERS & HIRING TEAMS"
        title="Find the Right Talent."
        highlight="Build the Right Team."
        description="Submit your hiring requirements directly to our recruitment team. We deliver structured, human-led screening across 16 industries with deep specialisation in BFSI."
        breadcrumbs={[{ label: 'Hire Talent' }]}
      />

      {/* Hirer Enquiry Form Band */}
      <section className="employer-section employers-page-band" id="enquiry-form">
        <div className="container employer-grid">
          <div className="employer-copy">
            <span className="eyebrow light-eyebrow">SUBMIT A HIRING ENQUIRY</span>
            <h2>
              Share your mandate. <em>We&apos;ll help find the right fit.</em>
            </h2>
            <p>
              Tell us about the positions, skills, location and timelines you are hiring for. In production, this enquiry routes through a lightweight Cloudflare Worker to Email and WhatsApp Business Cloud API notifications.
            </p>
            <div className="employer-points">
              <span><CheckCircle2 size={17} /> Established in {siteConfig.establishedYear}</span>
              <span><CheckCircle2 size={17} /> Strong BFSI &amp; multi-industry screening</span>
              <span><CheckCircle2 size={17} /> Confidential executive search support</span>
              <span><CheckCircle2 size={17} /> Single roles to bulk hiring drives</span>
            </div>

            <div className="direct-contact-grid">
              {siteConfig.contact.phone ? (
                <a className="direct-contact-card" href={`tel:${siteConfig.contact.phone}`}>
                  <Phone size={17} />
                  <b>Call Now</b>
                  <small>{siteConfig.contact.phone}</small>
                </a>
              ) : (
                <div className="direct-contact-card">
                  <Phone size={17} />
                  <b>Call Now</b>
                  <small>{siteConfig.contact.phonePlaceholder}</small>
                </div>
              )}

              {siteConfig.contact.email ? (
                <a className="direct-contact-card" href={`mailto:${siteConfig.contact.email}`}>
                  <Mail size={17} />
                  <b>Email Us</b>
                  <small>{siteConfig.contact.email}</small>
                </a>
              ) : (
                <div className="direct-contact-card">
                  <Mail size={17} />
                  <b>Email Us</b>
                  <small>{siteConfig.contact.emailPlaceholder}</small>
                </div>
              )}

              {whatsappUrl ? (
                <a
                  className="direct-contact-card"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={17} />
                  <b>WhatsApp Chat</b>
                  <small>Click-to-chat (manual send)</small>
                </a>
              ) : (
                <div className="direct-contact-card">
                  <MessageCircle size={17} />
                  <b>WhatsApp Chat</b>
                  <small>Configure VITE_OWNER_WHATSAPP</small>
                </div>
              )}
            </div>
            <p style={{ fontSize: 10.5, color: '#9eb4cb', marginTop: 10, lineHeight: 1.55 }}>
              Note: A WhatsApp click-to-chat link requires the sender to press Send manually. Automatic notifications will be handled separately via WhatsApp Business Cloud API through the Cloudflare Worker.
            </p>
          </div>

          <div className="employer-form-card">
            <div className="form-card-heading">
              <div>
                <span className="eyebrow">EMPLOYER ENQUIRY FORM</span>
                <h3>Tell us about your hiring need</h3>
              </div>
            </div>
            <HirerEnquiryForm sourcePage="/hire-talent" />
          </div>
        </div>
      </section>

      {/* Services Overview */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">RECRUITMENT SERVICES</span>
              <h2>
                Flexible ways to <em>partner with us.</em>
              </h2>
            </div>
            <Link to="/services" className="outline-button">Detailed Services</Link>
          </div>
          <div className="services-home-grid">
            {coreServices.map((s) => (
              <Link key={s.id} to={`/services#${s.id}`} className="service-home-card">
                <span className="industry-icon"><Icon name={s.icon} size={20} /></span>
                <h3>{s.title}</h3>
                <p>{s.tagline}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Partner & BFSI Specialisation */}
      <section className="section soft-bg">
        <div className="container gateway-grid">
          <div className="trust-pillar-card" style={{ padding: 28 }}>
            <span className="eyebrow">WHY PARTNER WITH US</span>
            <h3 style={{ fontSize: 21, margin: '8px 0 14px' }}>Practical hiring support</h3>
            <ul className="detail-check-list">
              <li><Target size={16} /><span>Screening aligned to skills, salary expectations and notice periods</span></li>
              <li><ShieldCheck size={16} /><span>Honest representation of both your organisation and candidate profiles</span></li>
              <li><Landmark size={16} /><span>Specialised understanding of BFSI regulatory and compliance roles</span></li>
            </ul>
          </div>
          <div className="trust-pillar-card" style={{ padding: 28 }}>
            <span className="eyebrow">BFSI &amp; INDUSTRY EXPERTISE</span>
            <h3 style={{ fontSize: 21, margin: '8px 0 14px' }}>Dedicated BFSI coverage</h3>
            <div className="role-chips" style={{ margin: '0 0 16px' }}>
              {bfsiSpecialisations.slice(0, 8).map((area) => (
                <span key={area} className="role-chip">{area}</span>
              ))}
            </div>
            <Link to="/industries/bfsi" className="text-button">
              Explore BFSI Recruitment <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* 5-step process */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">RECRUITMENT PROCESS</span>
              <h2>
                How we deliver <em>your mandate.</em>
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
