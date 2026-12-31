import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { experienceOptions, industries } from '../data/siteData.js';

export default function CandidateForm({
  initialRole = '',
  onSuccessDone = null,
  compact = false,
}) {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    city: '',
    qualification: '',
    experience: '',
    industry: '',
    preferredRole: initialRole || '',
    resume: null,
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialRole) {
      setForm((prev) => ({ ...prev, preferredRole: initialRole }));
    }
  }, [initialRole]);

  const update = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.type === 'file' ? e.target.files[0] : e.target.value,
    }));
  };

  const reset = () => {
    setSubmitted(false);
    setError('');
    setForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      city: '',
      qualification: '',
      experience: '',
      industry: '',
      preferredRole: '',
      resume: null,
    });
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.email.trim() || !form.phone.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="success-state">
        <span className="success-icon">
          <CheckCircle2 size={30} />
        </span>
        <h2>Thanks for registering!</h2>
        <p>
          Your demo registration has been captured in this browser session. The live Add Candidate API will be connected in the next phase.
        </p>
        <button
          type="button"
          className="button button-orange"
          onClick={onSuccessDone || reset}
        >
          {onSuccessDone ? 'Done' : 'Submit another profile'}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={`form-grid ${compact ? 'form-grid-compact' : ''}`}>
      <label>
        First name *
        <input
          name="firstName"
          value={form.firstName}
          onChange={update}
          required
          placeholder="Your first name"
        />
      </label>
      <label>
        Last name
        <input
          name="lastName"
          value={form.lastName}
          onChange={update}
          placeholder="Your last name"
        />
      </label>
      <label>
        Email address *
        <input
          name="email"
          type="email"
          value={form.email}
          onChange={update}
          required
          placeholder="you@example.com"
        />
      </label>
      <label>
        Mobile number *
        <input
          name="phone"
          type="tel"
          value={form.phone}
          onChange={update}
          required
          placeholder="10-digit mobile number"
        />
      </label>
      <label>
        Current city
        <input
          name="city"
          value={form.city}
          onChange={update}
          placeholder="e.g. Vadodara"
        />
      </label>
      <label>
        Qualification
        <input
          name="qualification"
          value={form.qualification}
          onChange={update}
          placeholder="e.g. B.Com"
        />
      </label>
      <label>
        Experience
        <select name="experience" value={form.experience} onChange={update}>
          <option value="">Select experience</option>
          {experienceOptions.slice(1).map((x) => (
            <option key={x} value={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Preferred industry
        <select name="industry" value={form.industry} onChange={update}>
          <option value="">Select industry</option>
          {industries.slice(1).map((x) => (
            <option key={x} value={x}>{x}</option>
          ))}
        </select>
      </label>
      <label className="full-field">
        Preferred role / position
        <input
          name="preferredRole"
          value={form.preferredRole}
          onChange={update}
          placeholder="e.g. Relationship Manager, Frontend Developer"
        />
      </label>
      <label className="full-field">
        Resume (PDF or DOC/DOCX)
        <input
          name="resume"
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={update}
        />
      </label>
      {error && <p className="form-error full-field">{error}</p>}
      <p className="privacy-note full-field">
        By submitting, you agree that the firm may use these details to contact you about relevant career opportunities. A privacy policy should be published before launch.
      </p>
      <button className="button button-orange full-field" type="submit">
        Register interest <ArrowRight size={17} />
      </button>
    </form>
  );
}
