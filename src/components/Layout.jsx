import React, { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Headphones, MessageCircle } from 'lucide-react';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import CandidateModal from './CandidateModal.jsx';
import JobDetailsModal from './JobDetailsModal.jsx';
import { useModals } from '../context/ModalContext.jsx';
import { initAnalytics } from '../config/analytics.ts';
import { buildWhatsappChatUrl, siteConfig } from '../config/siteConfig.ts';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace('#', ''));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

export default function Layout() {
  const {
    candidateOpen,
    preferredRole,
    openCandidateModal,
    closeCandidateModal,
    selectedJob,
    closeJobModal,
  } = useModals();

  useEffect(() => {
    initAnalytics();
  }, []);

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <ScrollToTop />
      <Header />
      <main id="main-content" className="site-main">
        <Outlet />
      </main>
      <Footer />

      {candidateOpen && (
        <CandidateModal initialRole={preferredRole} onClose={closeCandidateModal} />
      )}
      {selectedJob && (
        <JobDetailsModal
          job={selectedJob}
          onClose={closeJobModal}
          onApply={(roleTitle) => openCandidateModal(roleTitle)}
        />
      )}

      {buildWhatsappChatUrl(`Hello ${siteConfig.brandName}, I would like to connect.`) && (
        <a
          className="floating-whatsapp"
          href={buildWhatsappChatUrl(`Hello ${siteConfig.brandName}, I would like to connect.`)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          title="Chat on WhatsApp"
        >
          <MessageCircle size={20} />
        </a>
      )}
      <Link className="floating-contact" to="/contact-us" aria-label="Contact us" title="Contact us">
        <Headphones size={20} />
      </Link>
    </div>
  );
}
