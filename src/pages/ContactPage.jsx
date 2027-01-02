import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock3,
  Handshake,
  Info,
  Mail,
  MapPin,
  MapPinned,
  MessageCircle,
  Phone,
} from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import {
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsappChatUrl,
  formatDisplayPhone,
  siteConfig,
} from '../config/siteConfig.ts';
import { useToast } from '../context/ToastContext.jsx';

export default function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    enquiryType: 'Employer / Business enquiry',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const [franchiseForm, setFranchiseForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    city: '',
    background: '',
    notes: '',
  });
  const [franchiseSubmitted, setFranchiseSubmitted] = useState(false);
  const [franchiseError, setFranchiseError] = useState('');

  const updateFranchise = (e) =>
    setFranchiseForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submitFranchise = (e) => {
    e.preventDefault();
    if (
      !franchiseForm.fullName.trim() ||
      !franchiseForm.phone.trim() ||
      !franchiseForm.email.trim() ||
      !franchiseForm.city.trim()
    ) {
      setFranchiseError('Please fill in your Name, Phone, Email, and Preferred City.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(franchiseForm.email.trim())) {
      setFranchiseError('Please enter a valid email address.');
      return;
    }
    if (!/^[+\d\s-]{10,15}$/.test(franchiseForm.phone.trim())) {
      setFranchiseError('Please enter a valid 10–15 digit phone number.');
      return;
    }
    setFranchiseError('');
    setFranchiseSubmitted(true);
    showToast('Franchise enquiry validated in demo preview.', 'info');
  };

  const telUrl = buildTelUrl();
  const phoneDisplay = formatDisplayPhone();
  const mailtoUrl = buildMailtoUrl(
    `Enquiry `
  );
  const whatsappUrl = buildWhatsappChatUrl(
    `Hello , I would like to get in touch.`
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
              {telUrl ? (
                <a href={telUrl} className="contact-item-link">
                  <span><Phone size={18} /></span>
                  <div>
                    <small>Phone (Tap to call)</small>
                    <b>{phoneDisplay}</b>
                  </div>
                </a>
              ) : (
                <div>
                  <span><Phone size={18} /></span>
                  <div>
                    <small>Phone</small>
                    <b>{phoneDisplay}</b>
                  </div>
                </div>
              )}
              {mailtoUrl ? (
                <a href={mailtoUrl} className="contact-item-link">
                  <span><Mail size={18} /></span>
                  <div>
                    <small>Email (Tap to write)</small>
                    <b>{siteConfig.contact.email}</b>
                  </div>
                </a>
              ) : (
                <div>
                  <span><Mail size={18} /></span>
                  <div>
                    <small>Email</small>
                    <b>{siteConfig.contact.emailPlaceholder}</b>
                  </div>
                </div>
              )}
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

            <div className="direct-contact-grid" style={{ marginTop: 18 }}>
              {telUrl ? (
                <a className="direct-contact-card is-light" href={telUrl}>
                  <Phone size={17} />
                  <b>Call Now</b>
                  <small>{phoneDisplay}</small>
                </a>
              ) : (
                <div className="direct-contact-card is-light">
                  <Phone size={17} />
                  <b>Call Now</b>
                  <small>{siteConfig.contact.phonePlaceholder}</small>
                </div>
              )}
              {mailtoUrl ? (
                <a className="direct-contact-card is-light" href={mailtoUrl}>
                  <Mail size={17} />
                  <b>Email Us</b>
                  <small>{siteConfig.contact.email}</small>
                </a>
              ) : (
                <div className="direct-contact-card is-light">
                  <Mail size={17} />
                  <b>Email Us</b>
                  <small>{siteConfig.contact.emailPlaceholder}</small>
                </div>
              )}
              {whatsappUrl ? (
                <a
                  className="direct-contact-card is-light"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={17} />
                  <b>WhatsApp Chat</b>
                  <small>Start instant chat</small>
                </a>
              ) : (
                <div className="direct-contact-card is-light">
                  <MessageCircle size={17} />
                  <b>WhatsApp Chat</b>
                  <small>Configure VITE_OWNER_WHATSAPP</small>
                </div>
              )}
            </div>

            <div className="contact-quick-actions" style={{ marginTop: 18 }}>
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

      {/* Google Maps Location */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading" style={{ marginBottom: 18 }}>
            <div>
              <span className="eyebrow">FIND US</span>
              <h2 style={{ fontSize: 'clamp(24px, 3vw, 32px)', margin: '6px 0 0' }}>
                Visit <em>Madhuram Jobs.</em>
              </h2>
            </div>
          </div>
          <div className="map-embed-wrap">
            <iframe
              title="Madhuram Jobs Office Location on Google Maps"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3691.3972640972197!2d73.2186674758972!3d22.300810642875717!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x395fc587053fc6d3%3A0x6d1229d54bdf236!2sMadhuram%20Jobs!5e0!3m2!1sen!2sin!4v1798883296650!5m2!1sen!2sin"
              width="600"
              height="450"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      </section>

      {/* Franchise Enquiry Section (above Footer) */}
      <section id="franchise-enquiry" className="section franchise-section">
        <div className="container franchise-grid">
          <div className="franchise-copy">
            <span className="eyebrow light-eyebrow">FRANCHISE PARTNERSHIP</span>
            <h2>
              Start a <em>{siteConfig.brandName}</em> branch in your city.
            </h2>
            <p>
              Expand recruitment services across your local market with an agency established in {siteConfig.establishedYear}, backed by multi-industry and BFSI hiring expertise.
            </p>
            <div className="franchise-highlights">
              <div className="franchise-highlight-item">
                <span className="franchise-highlight-icon">
                  <Building2 size={18} />
                </span>
                <div>
                  <strong>Established Recruitment Brand</strong>
                  <small>Structured hiring workflows, brand identity and sector focus.</small>
                </div>
              </div>
              <div className="franchise-highlight-item">
                <span className="franchise-highlight-icon">
                  <Handshake size={18} />
                </span>
                <div>
                  <strong>Onboarding &amp; Process Guidance</strong>
                  <small>Support covering client acquisition, sourcing and coordination.</small>
                </div>
              </div>
              <div className="franchise-highlight-item">
                <span className="franchise-highlight-icon">
                  <MapPin size={18} />
                </span>
                <div>
                  <strong>City &amp; Regional Opportunities</strong>
                  <small>Open for discussion across Gujarat and major Indian cities.</small>
                </div>
              </div>
            </div>
          </div>

          <div className="employer-form-card franchise-form-card">
            {franchiseSubmitted ? (
              <div className="success-state">
                <span className="success-icon">
                  <CheckCircle2 size={30} />
                </span>
                <h3>Franchise enquiry validated</h3>
                <p>
                  Thank you, <strong>{franchiseForm.fullName}</strong>. Your interest for{' '}
                  <strong>{franchiseForm.city}</strong> passed local preview validation.
                </p>
                <div className="demo-banner" style={{ textAlign: 'left', marginBottom: 18 }}>
                  <Info size={16} />
                  <span>
                    <strong>Demo Mode:</strong> Enquiry notifications are awaiting backend / email service configuration and have not been transmitted yet.
                  </span>
                </div>
                <button
                  type="button"
                  className="button button-orange"
                  onClick={() => {
                    setFranchiseSubmitted(false);
                    setFranchiseForm({
                      fullName: '',
                      phone: '',
                      email: '',
                      city: '',
                      background: '',
                      notes: '',
                    });
                  }}
                >
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <>
                <div className="form-card-heading">
                  <div>
                    <span className="eyebrow">FRANCHISE ENQUIRY</span>
                    <h3>Request partnership details</h3>
                  </div>
                </div>
                <div className="demo-banner" style={{ marginBottom: 14 }}>
                  <Info size={15} />
                  <span>
                    <strong>Demo Preview:</strong> Validates inputs locally until notification delivery is configured.
                  </span>
                </div>
                <form className="form-grid" onSubmit={submitFranchise} noValidate>
                  <label>
                    Full Name *
                    <input
                      name="fullName"
                      value={franchiseForm.fullName}
                      onChange={updateFranchise}
                      placeholder="Your full name"
                    />
                  </label>
                  <label>
                    Phone Number *
                    <input
                      name="phone"
                      type="tel"
                      value={franchiseForm.phone}
                      onChange={updateFranchise}
                      placeholder="10-digit mobile number"
                    />
                  </label>
                  <label>
                    Email Address *
                    <input
                      name="email"
                      type="email"
                      value={franchiseForm.email}
                      onChange={updateFranchise}
                      placeholder="you@example.com"
                    />
                  </label>
                  <label>
                    Preferred City / Region *
                    <input
                      name="city"
                      value={franchiseForm.city}
                      onChange={updateFranchise}
                      placeholder="e.g. Surat, Rajkot, Pune"
                    />
                  </label>
                  <label className="full-field">
                    Current Background
                    <select
                      name="background"
                      value={franchiseForm.background}
                      onChange={updateFranchise}
                    >
                      <option value="">Select background (optional)</option>
                      <option value="Recruitment / HR Consultancy">Recruitment / HR Consultancy</option>
                      <option value="Banking / Financial Services">Banking / Financial Services</option>
                      <option value="Corporate Sales / Business Owner">Corporate Sales / Business Owner</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                  <label className="full-field">
                    Brief Message (Optional)
                    <textarea
                      name="notes"
                      rows="3"
                      value={franchiseForm.notes}
                      onChange={updateFranchise}
                      placeholder="Tell us about your city, experience or questions..."
                    />
                  </label>
                  {franchiseError && (
                    <p className="form-error full-field" role="alert">
                      {franchiseError}
                    </p>
                  )}
                  <button type="submit" className="button button-orange full-field">
                    Submit Franchise Enquiry <ArrowRight size={17} />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
