import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Info,
  Mail,
  MapPin,
  MapPinned,
  MessageCircle,
  Phone,
} from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import { buildWhatsappChatUrl, siteConfig } from '../config/siteConfig.ts';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    enquiryType: 'Employer / Business enquiry',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const whatsappUrl = buildWhatsappChatUrl(
    `Hello ${siteConfig.brandName}, I would like to get in touch.`
  );

  const update = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please enter your name, email address and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <>
      <Seo
        title="Contact Us"
        description="Contact Madhuram Jobs for employer hiring enquiries, candidate questions or multi-industry and BFSI recruitment partnerships."
        canonicalPath="/contact-us"
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'Contact Us', to: '/contact-us' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="CONTACT US"
        title="Good partnerships begin with"
        highlight="a conversation."
        description="Reach out for hiring mandates, candidate guidance, or general enquiries. All contact values below use configurable placeholders until final business details are set."
        breadcrumbs={[{ label: 'Contact Us' }]}
      />

      <section className="section">
        <div className="container contact-page-grid">
          <div className="contact-info-col">
            <span className="eyebrow">COMPANY INFORMATION</span>
            <h2>
              Connect with our <em>recruitment team.</em>
            </h2>

            <div className="contact-items contact-items-stacked">
              <div>
                <span><Phone size={18} /></span>
                <div>
                  <small>Phone</small>
                  <b>{siteConfig.contact.phone || siteConfig.contact.phonePlaceholder}</b>
                </div>
              </div>
              <div>
                <span><Mail size={18} /></span>
                <div>
                  <small>Email</small>
                  <b>{siteConfig.contact.email || siteConfig.contact.emailPlaceholder}</b>
                </div>
              </div>
              <div>
                <span><MapPinned size={18} /></span>
                <div>
                  <small>Office Address</small>
                  <b>{siteConfig.contact.address}</b>
                </div>
              </div>
              <div>
                <span><Clock3 size={18} /></span>
                <div>
                  <small>Office Hours</small>
                  <b>{siteConfig.contact.hours}</b>
                </div>
              </div>
            </div>

            <div className="contact-quick-actions">
              <Link to="/hire-talent" className="button button-orange">
                Business Enquiry <ArrowUpRight size={16} />
              </Link>
              <Link to="/jobs" className="outline-button" style={{ padding: '12px 16px' }}>
                Candidate Enquiry / Jobs
              </Link>
              {whatsappUrl && (
                <a
                  className="button button-green contact-wa-btn"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={17} /> WhatsApp Chat
                </a>
              )}
            </div>
          </div>

          <div className="employer-form-card contact-form-card">
            {submitted ? (
              <div className="success-state">
                <span className="success-icon">
                  <CheckCircle2 size={30} />
                </span>
                <h2>Demo validation complete</h2>
                <p>
                  This preview form validated your message locally inside the browser. No email or backend notification has been sent yet.
                </p>
                <button
                  type="button"
                  className="button button-orange"
                  onClick={() => {
                    setSubmitted(false);
                    setForm({
                      name: '',
                      email: '',
                      phone: '',
                      enquiryType: 'Employer / Business enquiry',
                      message: '',
                    });
                  }}
                >
                  Send another preview message
                </button>
              </div>
            ) : (
              <>
                <div className="form-card-heading">
                  <div>
                    <span className="eyebrow">SEND A MESSAGE</span>
                    <h3>Contact form</h3>
                  </div>
                </div>
                <form className="form-grid" onSubmit={submit} noValidate>
                  <div className="demo-banner full-field">
                    <Info size={16} />
                    <span>
                      <strong>Demo Mode:</strong> Live enquiry delivery will be connected via Cloudflare Worker / email integration.
                    </span>
                  </div>
                  <label>
                    Full Name *
                    <input
                      name="name"
                      value={form.name}
                      onChange={update}
                      placeholder="Your full name"
                    />
                  </label>
                  <label>
                    Phone Number
                    <input
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={update}
                      placeholder="Optional contact number"
                    />
                  </label>
                  <label className="full-field">
                    Email Address *
                    <input
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={update}
                      placeholder="you@example.com"
                    />
                  </label>
                  <label className="full-field">
                    Enquiry Type
                    <select name="enquiryType" value={form.enquiryType} onChange={update}>
                      <option>Employer / Business enquiry</option>
                      <option>Candidate / Job seeker enquiry</option>
                      <option>BFSI hiring partnership</option>
                      <option>General enquiry</option>
                    </select>
                  </label>
                  <label className="full-field">
                    Message *
                    <textarea
                      name="message"
                      value={form.message}
                      onChange={update}
                      rows="5"
                      placeholder="How can our recruitment team assist you?"
                    />
                  </label>
                  {error && <p className="form-error full-field" role="alert">{error}</p>}
                  <button type="submit" className="button button-orange full-field">
                    Submit Message (Demo) <ArrowRight size={17} />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Google Maps Integration Placeholder */}
      <section className="section soft-bg">
        <div className="container">
          <div className="map-placeholder">
            <MapPin size={28} />
            <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: 18 }}>
              Google Maps Embed Placeholder
            </h3>
            <p>
              Replace this container with your verified Google Maps iframe once the exact office address is finalised. Avoid embedding unverified coordinates.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
