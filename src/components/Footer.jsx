import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Brand from './Brand.jsx';
import { brandInfo } from '../data/siteData.js';
import { useModals } from '../context/ModalContext.jsx';

export default function Footer() {
  const { openCandidateModal } = useModals();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand light />
            <p>
              Connecting people with opportunities and businesses with the talent they need to grow across Gujarat and remote India.
            </p>
            <div className="footer-location">{brandInfo.location}</div>
          </div>

          <div className="footer-links">
            <b>Company</b>
            <Link to="/about">About us</Link>
            <Link to="/services">Our services</Link>
            <Link to="/industries">Industries</Link>
            <Link to="/insights">Insights & guides</Link>
            <Link to="/contact">Contact us</Link>
          </div>

          <div className="footer-links">
            <b>For Candidates</b>
            <Link to="/jobs">Browse open jobs</Link>
            <Link to="/candidates">Candidate hub</Link>
            <button type="button" onClick={() => openCandidateModal()}>
              Quick registration
            </button>
            <Link to="/insights">Career resources</Link>
          </div>

          <div className="footer-links">
            <b>For Employers</b>
            <Link to="/employers">Submit a job order</Link>
            <Link to="/services">Hiring solutions</Link>
            <Link to="/industries">Sector specialisations</Link>
            <Link to="/privacy">Privacy & terms</Link>
          </div>

          <div className="footer-cta">
            <span className="eyebrow light-eyebrow">LET&apos;S BUILD WHAT&apos;S NEXT</span>
            <h3>The right connection can change everything.</h3>
            <Link to="/contact" className="footer-arrow">
              Talk to our team <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {brandInfo.name}. All rights reserved.</span>
          <span>
            <Link to="/privacy">Privacy policy · Terms of use</Link>
          </span>
          <span>Designed for people and progress.</span>
        </div>
      </div>
    </footer>
  );
}
