import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { isHirerWorkerConfigured } from '../../config/siteConfig.ts';
import { submitHirerEnquiry } from '../../services/notifications/hirerNotificationService.ts';

export default function HirerEnquiryForm({ sourcePage = '/hire-talent' }) {
  const [form, setForm] = useState({
    companyName: '',
    contactPerson: '',
    mobileNumber: '',
    businessEmail: '',
    hiringRequirements: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const update = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const resetForm = () => {
    setResult(null);
    setError('');
    setForm({
      companyName: '',
      contactPerson: '',
      mobileNumber: '',
      businessEmail: '',
      hiringRequirements: '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await submitHirerEnquiry({ ...form, sourcePage });
      if (!response.ok) {
        setError(response.message);
        return;
      }
      setResult(response);
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="success-state">
        <span className="success-icon">
          <CheckCircle2 size={30} />
        </span>
        <h2>
          {result.mode === 'demo'
            ? 'Demo validation complete'
            : 'Enquiry sent'}
        </h2>
        <p>{result.message}</p>
        {result.mode === 'demo' && (
          <div className="demo-banner" style={{ textAlign: 'left', marginBottom: 18 }}>
            <Info size={16} />
            <span>
              <strong>No Notifications Sent:</strong> Connect your Cloudflare Worker URL (`VITE_HIRER_WORKER_URL`) with Email and WhatsApp Business Cloud API credentials stored securely as Worker secrets.
            </span>
          </div>
        )}
        <button type="button" className="button button-orange" onClick={resetForm}>
          Submit another preview enquiry
        </button>
      </div>
    );
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      {!isHirerWorkerConfigured() && (
        <div className="demo-banner full-field">
          <Info size={16} />
          <span>
            <strong>Demo Mode:</strong> Automatic email and WhatsApp Business API notifications will be handled by a separate Cloudflare Worker once deployed. No live notification is sent from this preview.
          </span>
        </div>
      )}

      <label>
        Company Name *
        <input
          name="companyName"
          value={form.companyName}
          onChange={update}
          placeholder="Registered organisation name"
        />
      </label>
      <label>
        Contact Person *
        <input
          name="contactPerson"
          value={form.contactPerson}
          onChange={update}
          placeholder="Full name"
        />
      </label>
      <label>
        Mobile Number *
        <input
          name="mobileNumber"
          type="tel"
          value={form.mobileNumber}
          onChange={update}
          placeholder="10-digit contact number"
        />
      </label>
      <label>
        Business Email *
        <input
          name="businessEmail"
          type="email"
          value={form.businessEmail}
          onChange={update}
          placeholder="name@company.com"
        />
      </label>
      <label className="full-field">
        Hiring Requirements *
        <textarea
          name="hiringRequirements"
          value={form.hiringRequirements}
          onChange={update}
          rows="5"
          placeholder="Roles needed, number of vacancies, industry/BFSI function, location, experience level, indicative salary band..."
        />
      </label>

      {error && <p className="form-error full-field" role="alert">{error}</p>}

      <button type="submit" className="button button-orange full-field" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 size={16} className="spin-icon" /> Validating enquiry...
          </>
        ) : (
          <>
            Submit Hiring Enquiry <ArrowRight size={17} />
          </>
        )}
      </button>
    </form>
  );
}
