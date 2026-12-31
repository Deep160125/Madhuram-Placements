import React, { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Headphones } from 'lucide-react';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import CandidateModal from './CandidateModal.jsx';
import JobDetailsModal from './JobDetailsModal.jsx';
import { useModals } from '../context/ModalContext.jsx';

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

  return (
    <div className="site-shell">
      <ScrollToTop />
      <Header />
      <main className="site-main">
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

      <Link className="floating-contact" to="/contact" aria-label="Contact us">
        <Headphones size={20} />
      </Link>
    </div>
  );
}
