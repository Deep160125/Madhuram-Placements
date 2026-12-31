import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  MapPinned,
  MessageCircle,
  Phone,
} from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import { brandInfo, regionHubs } from '../data/siteData.js';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    enquiryType: 'General enquiry',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const ownerWhatsapp = import.meta.env.VITE_OWNER_WHATSAPP || '';
  const hasWhatsapp = ownerWhatsapp && !ownerWhatsapp.includes('X');

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please enter your name, email address and message.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <>
      <PageHero
        eyebrow="LET'S CONNECT"
        title="Good things start with"
        highlight="a conversation."
        description="Whether you're exploring your next career move, planning your next hire, or simply have a question about how we work, we'd be happy to hear from you."
        breadcrumbs={[{ label: 'Contact' }]}
      />

      <section className="section">
        <div className="container contact-page-grid">
          {/* Contact Details Column */}
          <div className="contact-info-col">
            <span className="eyebrow">GET IN TOUCH</span>
            <h2>
              We&apos;re here to <em>help you move forward.</em>
            </h2>
            <p className="muted-copy">
              Reach out for candidate guidance, hiring partnerships or general consultancy enquiries. Employers can also submit detailed vacancies directly through our WhatsApp job order page.
            </p>

            <div className="contact-items contact-items-stacked">
              <div>
                <span><Phone size={18} /></span>
                <div>
                  <small>Phone</small>
                  <b>{brandInfo.phoneLabel}</b>
                </div>
              </div>
              <div>
                <span><Mail size={18} /></span>
                <div>
                  <small>Email</small>
                  <b>{brandInfo.emailLabel}</b>
                </div>
              </div>
              <div>
                <span><MapPinned size={18} /></span>
                <div>
                  <small>Office location</small>
                  <b>{brandInfo.location}</b>
                </div>
              </div>
              <div>
                <span><Clock3 size={18} /></span>
                <div>
                  <small>Working hours</small>
                  <b>{brandInfo.hours}</b>
                </div>
              </div>
            </div>

            <div className="contact-quick-actions">
              <Link to="/employers" className="button button-orange">
                Submit a job order <ArrowUpRight size={16} />
              </Link>
              {hasWhatsapp && (
                <a
                  className="button button-green contact-wa-btn"
                  href={`https://wa.me/${ownerWhatsapp}?text=${encodeURIComponent('Hello, I would like to connect with Madhuram Placements.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={17} /> Chat on WhatsApp
                </a>
              )}
            </div>
          </div>

          {/* Enquiry Form Card */}
          <div className="employer-form-card contact-form-card">
            {submitted ? (
              <div className="success-state">
                <span className="success-icon">
                  <CheckCircle2 size={30} />
                </span>
                <h2>Message captured!</h2>
                <p>
                  Thank you, {form.name}. This preview form shows the confirmation flow locally; live email/API submission will be wired in the next phase.
                </p>
                <button
                  type="button"
                  className="button button-orange"
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ name: '', email: '', phone: '', enquiryType: 'General enquiry', message: '' });
                  }}
                >
                  Send another message
                </button>
              </div>
            ) : (
              <>
                <div className="form-card-heading">
                  <div>
                    <span className="eyebrow">SEND A MESSAGE</span>
                    <h3>General enquiry form</h3>
                  </div>
                </div>
                <form className="form-grid" onSubmit={submit}>
                  <label>
                    Full name *
                    <input
                      name="name"
                      value={form.name}
                      onChange={update}
                      placeholder="Your full name"
                    />
                  </label>
                  <label>
                    Phone number
                    <input
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={update}
                      placeholder="Optional contact number"
                    />
                  </label>
                  <label className="full-field">
                    Email address *
                    <input
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={update}
                      placeholder="you@example.com"
                    />
                  </label>
                  <label className="full-field">
                    What is this regarding?
                    <select name="enquiryType" value={form.enquiryType} onChange={update}>
                      <option>General enquiry</option>
                      <option>Job seeker / candidate query</option>
                      <option>Employer / hiring requirement</option>
                      <option>Partnership or campus drive</option>
                    </select>
                  </label>
                  <label className="full-field">
                    Message *
                    <textarea
                      name="message"
                      value={form.message}
                      onChange={update}
                      rows="5"
                      placeholder="Tell us how we can assist you..."
                    />
                  </label>
                  {error && <p className="form-error full-field">{error}</p>}
                  <button type="submit" className="button button-orange full-field">
                    Send message <ArrowRight size={17} />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Regional Coverage */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WHERE WE OPERATE</span>
              <h2>
                Supporting teams across <em>Gujarat &amp; beyond.</em>
              </h2>
            </div>
          </div>
          <div className="regions-grid">
            {regionHubs.map((hub) => (
              <div key={hub.city} className="region-card">
                <span className="region-pin"><MapPin size={18} /></span>
                <div>
                  <h3>{hub.city}</h3>
                  <p>{hub.focus}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
