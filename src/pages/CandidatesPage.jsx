import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Icon from '../components/Icon.jsx';
import CandidateForm from '../components/CandidateForm.jsx';
import FaqAccordion from '../components/FaqAccordion.jsx';
import {
  candidateFaqs,
  candidateJourney,
  candidateTips,
} from '../data/siteData.js';

export default function CandidatesPage() {
  return (
    <>
      <PageHero
        eyebrow="CANDIDATE HUB"
        title="Build your next chapter with"
        highlight="clarity & support."
        description="Whether you are starting your career or ready for a step up, we connect candidates with verified employers across Gujarat and remote roles."
        breadcrumbs={[{ label: 'Candidates' }]}
        actions={
          <>
            <a href="#register" className="button button-orange">
              Register your profile <ArrowRight size={16} />
            </a>
            <Link to="/jobs" className="button button-ghost">
              Browse open jobs
            </Link>
          </>
        }
      />

      {/* Candidate Journey */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">HOW IT WORKS FOR YOU</span>
              <h2>
                Your path from application to <em>joining day.</em>
              </h2>
            </div>
          </div>
          <div className="mini-process-grid">
            {candidateJourney.map((item) => (
              <div key={item.step} className="mini-process-card">
                <span className="process-num">{item.step}</span>
                <h4>{item.title}</h4>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Embedded Registration Section */}
      <section className="section soft-bg" id="register">
        <div className="container employer-grid candidate-register-grid">
          <div className="candidate-register-copy">
            <span className="eyebrow">CANDIDATE REGISTRATION</span>
            <h2>
              Share your profile with <em>our team.</em>
            </h2>
            <p className="muted-copy">
              Tell us about your background, preferred location and career interests. Even when you don&apos;t see an exact match today, our consultants review registered profiles whenever new roles open.
            </p>
            <div className="candidate-perks">
              <span><CheckCircle2 size={17} /> Free and straightforward registration</span>
              <span><CheckCircle2 size={17} /> Freshers &amp; experienced professionals welcome</span>
              <span><CheckCircle2 size={17} /> Opportunities across 6+ core sectors</span>
              <span><CheckCircle2 size={17} /> Transparent role expectations before interviews</span>
            </div>
            <div className="career-guide-callout">
              <span className="industry-icon">
                <FileText size={20} />
              </span>
              <div>
                <b>Preparing for interviews?</b>
                <p>Explore practical resume checklists and indicative salary bands in our Insights hub.</p>
                <Link to="/insights" className="text-button">
                  Open career resources <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          <div className="employer-form-card">
            <div className="form-card-heading">
              <div>
                <span className="eyebrow">TAKE THE NEXT STEP</span>
                <h3>Create your candidate profile</h3>
              </div>
              <span className="form-card-icon">
                <FileText size={22} />
              </span>
            </div>
            <CandidateForm compact />
          </div>
        </div>
      </section>

      {/* Practical Career Tips */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CAREER ADVICE</span>
              <h2>
                Simple habits that help you <em>stand out.</em>
              </h2>
            </div>
            <Link to="/insights" className="outline-button">
              More career guides
            </Link>
          </div>
          <div className="values-grid">
            {candidateTips.map((tip) => (
              <div key={tip.title} className="value-card">
                <span className="industry-icon">
                  <Icon name={tip.icon} size={20} />
                </span>
                <h3>{tip.title}</h3>
                <p>{tip.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Candidate FAQs */}
      <section className="section soft-bg">
        <div className="container faq-split">
          <div>
            <span className="eyebrow">CANDIDATE FAQ</span>
            <h2>
              Answers to common <em>questions.</em>
            </h2>
            <p className="muted-copy">
              Have a question about an open listing or your application? Reach out through our contact page anytime.
            </p>
            <Link to="/contact" className="text-button">
              Contact our team <ArrowRight size={16} />
            </Link>
          </div>
          <FaqAccordion items={candidateFaqs} />
        </div>
      </section>
    </>
  );
}
