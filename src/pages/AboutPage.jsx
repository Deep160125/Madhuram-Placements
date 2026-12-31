import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, GraduationCap, HeartHandshake, MapPin, Target } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Icon from '../components/Icon.jsx';
import CtaBanner from '../components/CtaBanner.jsx';
import {
  companyValues,
  consultancyHighlights,
  processSteps,
  regionHubs,
} from '../data/siteData.js';

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="ABOUT MADHURAM PLACEMENTS"
        title="Connecting people with purpose and"
        highlight="teams with momentum."
        description="We are a people-first placement consultancy helping organisations across Gujarat and remote India build dependable teams — and helping professionals find roles where they can truly grow."
        breadcrumbs={[{ label: 'About us' }]}
        actions={
          <>
            <Link to="/services" className="button button-orange">
              Explore our services <ArrowRight size={16} />
            </Link>
            <Link to="/contact" className="button button-ghost">
              Talk to our team <ArrowUpRight size={16} />
            </Link>
          </>
        }
      />

      {/* Story & Highlights */}
      <section className="section">
        <div className="container intro-grid">
          <div>
            <span className="eyebrow">OUR STORY &amp; PHILOSOPHY</span>
            <h2>
              More than filling vacancies — <em>building lasting careers.</em>
            </h2>
          </div>
          <div className="intro-copy">
            <p>
              Great hiring rarely happens through keyword matching alone. It starts with listening carefully to what a business genuinely needs and understanding what motivates a candidate beyond a job title.
            </p>
            <p>
              Based in Vadodara and serving hubs including Ahmedabad, Surat, Anand and remote roles, Madhuram Placements bridges ambition and opportunity through structured screening, candid communication and hands-on coordination.
            </p>
          </div>
        </div>
        <div className="container highlight-strip">
          {consultancyHighlights.map((item) => (
            <div key={item.label} className="highlight-item">
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Core Values */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WHAT GUIDES US</span>
              <h2>
                Principles behind every <em>placement.</em>
              </h2>
            </div>
          </div>
          <div className="values-grid">
            {companyValues.map((value) => (
              <div key={value.title} className="value-card">
                <span className="industry-icon">
                  <Icon name={value.icon} size={22} />
                </span>
                <h3>{value.title}</h3>
                <p>{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* People-first Approach */}
      <section className="section">
        <div className="container approach-grid">
          <div className="approach-visual">
            <img
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=85"
              alt="Recruitment consultancy team collaborating"
            />
            <div className="approach-note">
              <span>
                <HeartHandshake size={21} />
              </span>
              <div>
                <b>People first. Always.</b>
                <small>Relationships that go beyond a placement.</small>
              </div>
            </div>
          </div>
          <div className="approach-copy">
            <span className="eyebrow">WHY PARTNER WITH US</span>
            <h2>
              A thoughtful approach to <em>better hiring.</em>
            </h2>
            <p>
              We work closely with both hiring managers and job seekers so interviews stay focused, expectations stay aligned and outcomes last.
            </p>
            <div className="benefit">
              <span><Target size={19} /></span>
              <div>
                <b>Role-focused matching</b>
                <small>We look beyond a job title to understand skills, expectations and culture fit.</small>
              </div>
            </div>
            <div className="benefit">
              <span><GraduationCap size={19} /></span>
              <div>
                <b>Candidate guidance</b>
                <small>Honest feedback, role clarity and clear communication throughout the process.</small>
              </div>
            </div>
            <div className="benefit">
              <span><HeartHandshake size={19} /></span>
              <div>
                <b>Employer partnership</b>
                <small>Responsive coordination tailored to your timeline, team size and sector.</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5-step Methodology */}
      <section className="section navy-band">
        <div className="container">
          <div className="section-heading light-heading">
            <div>
              <span className="eyebrow light-eyebrow">HOW WE WORK</span>
              <h2>
                A clear 5-step <em>recruitment process.</em>
              </h2>
              <p>Structured enough for speed, thoughtful enough for long-term fit.</p>
            </div>
          </div>
          <div className="timeline-grid">
            {processSteps.map((step) => (
              <div key={step.step} className="timeline-card">
                <span className="timeline-num">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Geographic Reach */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">REGIONAL REACH</span>
              <h2>
                Rooted in Gujarat, <em>connected nationwide.</em>
              </h2>
              <p>Local market context across key commercial corridors plus remote hiring support.</p>
            </div>
          </div>
          <div className="regions-grid">
            {regionHubs.map((hub) => (
              <div key={hub.city} className="region-card">
                <span className="region-pin"><MapPin size={18} /></span>
                <div>
                  <h3>{hub.city}</h3>
                  <p>{hub.focus}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner
        eyebrow="LET'S WORK TOGETHER"
        title="Ready to take the"
        highlight="next step?"
        description="Whether you are exploring your next career opportunity or strengthening your team, we are here to help."
        secondaryLabel="Submit a hiring requirement"
        secondaryTo="/employers"
      />
    </>
  );
}
