import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldAlert } from 'lucide-react';
import Brand from './Brand.jsx';
import { siteConfig } from '../config/siteConfig.ts';

export default function Footer() {
  const phoneDisplay = siteConfig.contact.phone || siteConfig.contact.phonePlaceholder;
  const emailDisplay = siteConfig.contact.email || siteConfig.contact.emailPlaceholder;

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
            <div className="footer-location" style={{ marginTop: 6, color: '#cbd5e1', fontWeight: 400 }}>
              {phoneDisplay} · {emailDisplay}
            </div>
            <div className="footer-socials" aria-label="Social media placeholders">
              {siteConfig.social.linkedin ? (
                <a className="footer-social-pill" href={siteConfig.social.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
              ) : (
                <span className="footer-social-pill">LinkedIn (Coming soon)</span>
              )}
              {siteConfig.social.instagram ? (
                <a className="footer-social-pill" href={siteConfig.social.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
              ) : (
                <span className="footer-social-pill">Instagram (Coming soon)</span>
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
