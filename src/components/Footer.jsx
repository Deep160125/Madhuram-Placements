import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Phone,
  ShieldAlert,
  Youtube,
} from 'lucide-react';
import Brand from './Brand.jsx';
import {
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsappChatUrl,
  formatDisplayPhone,
  siteConfig,
} from '../config/siteConfig.ts';

export default function Footer() {
  const phoneDisplay = formatDisplayPhone();
  const emailDisplay = siteConfig.contact.email || siteConfig.contact.emailPlaceholder;
  const telUrl = buildTelUrl();
  const mailtoUrl = buildMailtoUrl(
    `Enquiry — ${siteConfig.brandName}`,
    `Hello ${siteConfig.brandName},\n\nI would like to connect regarding `
  );
  const whatsappUrl = buildWhatsappChatUrl(
    `Hello ${siteConfig.brandName}, I would like to connect with your team.`
  );

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand light />
            <p>
              Established in {siteConfig.establishedYear}, connecting employers with qualified talent across multiple industries with strong specialisation in BFSI.
            </p>
            <div className="footer-location">{siteConfig.contact.address}</div>
            <div className="footer-contact-links">
              {telUrl ? (
                <a className="footer-contact-link" href={telUrl} aria-label={`Call ${phoneDisplay}`}>
                  <Phone size={13} /> <span>{phoneDisplay}</span>
                </a>
              ) : (
                <span className="footer-contact-link is-muted">
                  <Phone size={13} /> <span>{phoneDisplay}</span>
                </span>
              )}
              {mailtoUrl ? (
                <a className="footer-contact-link" href={mailtoUrl} aria-label={`Email ${emailDisplay}`}>
                  <Mail size={13} /> <span>{emailDisplay}</span>
                </a>
              ) : (
                <span className="footer-contact-link is-muted">
                  <Mail size={13} /> <span>{emailDisplay}</span>
                </span>
              )}
            </div>
            <div className="footer-action-icons" aria-label="Quick contact actions">
              {telUrl && (
                <a className="footer-icon-btn" href={telUrl} title={`Call ${phoneDisplay}`} aria-label="Call us">
                  <Phone size={15} /> <span>Call</span>
                </a>
              )}
              {mailtoUrl && (
                <a className="footer-icon-btn" href={mailtoUrl} title={`Email ${emailDisplay}`} aria-label="Email us">
                  <Mail size={15} /> <span>Email</span>
                </a>
              )}
              {whatsappUrl && (
                <a
                  className="footer-icon-btn is-whatsapp"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Chat on WhatsApp"
                  aria-label="WhatsApp chat"
                >
                  <MessageCircle size={15} /> <span>WhatsApp</span>
                </a>
              )}
            </div>
            <div className="footer-social-icons" aria-label="Social media links">
              {[
                { key: 'linkedin', label: 'LinkedIn', href: siteConfig.social.linkedin, Icon: Linkedin },
                { key: 'instagram', label: 'Instagram', href: siteConfig.social.instagram, Icon: Instagram },
                { key: 'facebook', label: 'Facebook', href: siteConfig.social.facebook, Icon: Facebook },
                { key: 'youtube', label: 'YouTube', href: siteConfig.social.youtube, Icon: Youtube },
              ].map(({ key, label, href, Icon }) =>
                href ? (
                  <a
                    key={key}
                    className={`footer-social-icon is-${key}`}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                  >
                    <Icon size={16} />
                  </a>
                ) : (
                  <span
                    key={key}
                    className="footer-social-icon is-placeholder"
                    title={`${label} (Coming soon)`}
                    aria-label={`${label} (Coming soon)`}
                  >
                    <Icon size={16} />
                  </span>
                )
              )}
              {siteConfig.social.x ? (
                <a
                  className="footer-social-icon is-x"
                  href={siteConfig.social.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  title="X"
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              ) : (
                <span
                  className="footer-social-icon is-placeholder"
                  title="X (Coming soon)"
                  aria-label="X (Coming soon)"
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </span>
              )}
            </div>
          </div>

          <div className="footer-links">
            <b>Quick Links</b>
            <Link to="/">Home</Link>
            <Link to="/about-us">About Us</Link>
            <Link to="/jobs">Find Jobs</Link>
            <Link to="/insights">Insights</Link>
            <Link to="/faqs">FAQs</Link>
            <Link to="/contact-us">Contact Us</Link>
          </div>

          <div className="footer-links">
            <b>Services</b>
            <Link to="/services#permanent-recruitment">Permanent Recruitment</Link>
            <Link to="/services#bulk-hiring">Bulk Hiring</Link>
            <Link to="/services#executive-search">Executive Search</Link>
            <Link to="/services#contract-staffing">Contract Staffing</Link>
            <Link to="/services#recruitment-consulting">Recruitment Consulting</Link>
          </div>

          <div className="footer-links">
            <b>Industries</b>
            <Link to="/industries/bfsi">BFSI Specialisation</Link>
            <Link to="/industries/banking">Banking Recruitment</Link>
            <Link to="/industries/insurance">Insurance Recruitment</Link>
            <Link to="/industries">All 16 Industries</Link>
            <Link to="/hire-talent">Hire Talent</Link>
          </div>

          <div className="footer-cta">
            <span className="eyebrow light-eyebrow">START A CONVERSATION</span>
            <h3>Connecting the right talent with the right opportunities.</h3>
            <Link to="/hire-talent" className="footer-arrow">
              Submit hiring enquiry <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>

        <div className="footer-fraud-notice" role="note">
          <ShieldAlert size={18} />
          <span>
            <strong>Candidate Fraud-Awareness Notice:</strong> {siteConfig.brandName} does not authorise any person or third party to collect registration fees, interview charges, security deposits, or job-guarantee payments from job seekers. Please verify communication carefully before sharing personal or financial information.
          </span>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {siteConfig.brandName}. All rights reserved.
          </span>
          <span style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
          </span>
          <span>Recruitment Agency · Est. {siteConfig.establishedYear}</span>
        </div>
      </div>
    </footer>
  );
}
