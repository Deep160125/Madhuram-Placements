import React, { createContext, useContext, useState } from 'react';

const ModalContext = createContext(null);

export function ModalProvider({ children }) {
  const [candidateOpen, setCandidateOpen] = useState(false);
  const [preferredRole, setPreferredRole] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);

  const openCandidateModal = (roleTitle = '') => {
    setSelectedJob(null);
    setPreferredRole(roleTitle);
    setCandidateOpen(true);
  };

  const closeCandidateModal = () => {
    setCandidateOpen(false);
    setPreferredRole('');
  };

  const openJobModal = (job) => setSelectedJob(job);
  const closeJobModal = () => setSelectedJob(null);

  return (
    <ModalContext.Provider
      value={{
        candidateOpen,
        preferredRole,
        openCandidateModal,
        closeCandidateModal,
        selectedJob,
        openJobModal,
        closeJobModal,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModals() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error('useModals must be used inside ModalProvider');
  return ctx;
}
