import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { industries } from '../data/siteData.js';

export default function HirerForm() {
  const [form, setForm] = useState({
    company: '',
    contact: '',
    phone: '',
    email: '',
    designation: '',
    industry: '',
    vacancies: '',
    location: '',
    experience: '',
    salary: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const required = [
      'company',
      'contact',
      'phone',
      'designation',
      'industry',
      'vacancies',
      'location',
      'description',
    ];
    if (required.some((k) => !String(form[k]).trim())) {
      setError('Please complete all required fields before continuing.');
      return;
    }

    const owner = import.meta.env.VITE_OWNER_WHATSAPP || '91XXXXXXXXXX';
    if (owner.includes('X')) {
      setError('WhatsApp owner number is not configured yet. Add VITE_OWNER_WHATSAPP to your .env file.');
      return;
    }

    const message = `Hello,\n\nI would like to submit a job requirement through your website.\n\nCOMPANY DETAILS\nCompany: ${form.company}\nContact Person: ${form.contact}\nPhone: ${form.phone}\nEmail: ${form.email || 'Not provided'}\n\nJOB ORDER DETAILS\nDesignation: ${form.designation}\nIndustry: ${form.industry}\nVacancies: ${form.vacancies}\nLocation: ${form.location}\nExperience: ${form.experience || 'Not specified'}\nSalary: ${form.salary || 'Not specified'}\n\nJob Description / Requirements:\n${form.description}\n\nPlease contact me to discuss this requirement. Thank you.`;

    setError('');
    setNotice('WhatsApp will open with your job order prefilled. Please review and press Send in WhatsApp.');
    window.open(
      `https://wa.me/${owner}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <form className="hirer-form" onSubmit={submit}>
      <div className="form-section-title">
        <span>01</span>
        <div>
          <b>Company information</b>
          <small>Who should our team contact?</small>
        </div>
      </div>
      <div className="form-grid">
        <label>
          Company name *
          <input name="company" value={form.company} onChange={update} placeholder="Registered company name" />
        </label>
        <label>
          Contact person *
          <input name="contact" value={form.contact} onChange={update} placeholder="Full name" />
        </label>
        <label>
          Phone number *
          <input name="phone" value={form.phone} onChange={update} placeholder="Contact number" />
        </label>
        <label>
          Email address
          <input name="email" type="email" value={form.email} onChange={update} placeholder="Business email" />
        </label>
      </div>

      <div className="form-section-title second">
        <span>02</span>
        <div>
          <b>Job order details</b>
          <small>Tell us about the talent you need.</small>
        </div>
      </div>
      <div className="form-grid">
        <label>
          Job designation *
          <input name="designation" value={form.designation} onChange={update} placeholder="e.g. Sales Manager" />
        </label>
        <label>
          Industry *
          <select name="industry" value={form.industry} onChange={update}>
            <option value="">Select industry</option>
            {industries.slice(1).map((x) => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Number of vacancies *
          <input name="vacancies" type="number" min="1" value={form.vacancies} onChange={update} placeholder="e.g. 5" />
        </label>
        <label>
          Work location *
          <input name="location" value={form.location} onChange={update} placeholder="City, state or remote" />
        </label>
        <label>
          Experience required
          <input name="experience" value={form.experience} onChange={update} placeholder="e.g. 2–5 years" />
        </label>
        <label>
          Salary range
          <input name="salary" value={form.salary} onChange={update} placeholder="e.g. ₹3–5 LPA" />
        </label>
        <label className="full-field">
          Job description / key requirements *
          <textarea
            name="description"
            value={form.description}
            onChange={update}
            rows="4"
            placeholder="Responsibilities, qualifications, skills and any other details..."
          />
        </label>
      </div>
      {error && <p className="form-error">{error}</p>}
      {notice && (
        <p className="form-notice">
          <CheckCircle2 size={16} />
          {notice}
        </p>
      )}
      <button className="button button-green" type="submit">
        <span className="whatsapp-glyph">◉</span> Submit job order via WhatsApp <ArrowUpRight size={17} />
      </button>
      <p className="form-footnote">
        Your WhatsApp app opens with a pre-filled message. You will need to press Send to submit it to the firm.
      </p>
    </form>
  );
}
