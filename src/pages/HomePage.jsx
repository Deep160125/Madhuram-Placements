import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  GraduationCap,
  HeartHandshake,
  MapPin,
  Search,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import {
  consultancyHighlights,
  industryDetails,
  insightsArticles,
  jobs,
  locations,
  processSteps,
  testimonials,
} from '../data/siteData.js';
import Icon from '../components/Icon.jsx';
import JobCard from '../components/JobCard.jsx';
import CtaBanner from '../components/CtaBanner.jsx';
import { useModals } from '../context/ModalContext.jsx';

export default function HomePage() {
  const navigate = useNavigate();
  const { openJobModal } = useModals();
  const [quickQuery, setQuickQuery] = useState('');
  const [quickLocation, setQuickLocation] = useState('All locations');

  const featuredJobs = jobs.filter((j) => j.featured).slice(0, 4);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickQuery.trim()) params.set('q', quickQuery.trim());
    if (quickLocation !== 'All locations') params.set('location', quickLocation);
    const qs = params.toString();
    navigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  return (
    <>
      {/* Hero */}
      <section className="hero" id="home">
        <div className="hero-glow glow-one" />
        <div className="hero-glow glow-two" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow">
              <Sparkles size={14} /> PEOPLE. POTENTIAL. PROGRESS.
            </span>
            <h1>
              Great careers begin with <em>the right connection.</em>
            </h1>
            <p>
              We connect ambitious people with meaningful opportunities and help businesses find the talent that moves them forward.
            </p>
            <div className="hero-actions">
              <Link className="button button-orange" to="/jobs">
                Explore opportunities <ArrowRight size={17} />
              </Link>
              <Link className="button button-ghost" to="/employers">
                Hire talent <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="hero-proof">
              <div className="proof-avatars">
                <span>R</span>
                <span>A</span>
                <span>M</span>
              </div>
              <div>
                <b>People-first recruitment</b>
                <small>Thoughtful connections. Better outcomes.</small>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-photo">
              <img
                src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1100&q=85"
                alt="Professionals collaborating in a modern workplace"
              />
              <div className="photo-shade" />
            </div>
            <div className="floating-card float-top">
              <span className="float-icon orange">
                <Target size={18} />
              </span>
              <div>
                <b>Right fit, not just a role</b>
                <small>People-led matching</small>
              </div>
            </div>
            <div className="floating-card float-bottom">
              <span className="float-icon navy">
                <HeartHandshake size={19} />
              </span>
              <div>
                <b>Built on relationships</b>
                <small>For candidates &amp; employers</small>
              </div>
            </div>
            <div className="hero-stamp">
              <span>YOUR NEXT</span>
              <b>MOVE</b>
              <span>STARTS HERE</span>
            </div>
          </div>
        </div>

        {/* Interactive Quick Search Bar */}
        <div className="container hero-search-wrap">
          <form className="hero-search hero-search-form" onSubmit={handleQuickSearch}>
            <div className="hero-search-input">
              <Search size={18} />
              <input
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search job title, skill or keyword..."
                aria-label="Search job title or keyword"
              />
            </div>
            <div className="search-divider" />
            <label className="select-wrap hero-location-wrap">
              <MapPin size={17} />
              <select
                value={quickLocation}
                onChange={(e) => setQuickLocation(e.target.value)}
                aria-label="Select preferred location"
              >
                {locations.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="button button-orange">
              Find a job <ArrowRight size={17} />
            </button>
          </form>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="trust-strip">
        <div className="container trust-inner">
          <span>RECRUITMENT ACROSS</span>
          <b>Banking &amp; Finance</b>
          <i />
          <b>Technology</b>
          <i />
          <b>Insurance</b>
          <i />
          <b>Sales &amp; Business</b>
          <i />
          <b>Operations</b>
        </div>
      </section>

      {/* Dual Audience Gateway (Inspired by Michael Page / ABC Consultants) */}
      <section className="section gateway-section">
        <div className="container">
          <div className="gateway-grid">
            <article className="gateway-card gateway-candidate">
              <span className="gateway-icon">
                <UserCheck size={24} />
              </span>
              <span className="eyebrow">FOR JOB SEEKERS</span>
              <h3>Looking for your next career move?</h3>
              <p>
                Browse verified roles across Gujarat and remote India, get practical interview guidance, or submit your CV to stay ahead of new openings.
              </p>
              <div className="gateway-actions">
                <Link to="/jobs" className="button button-orange">
                  Browse open roles <ArrowRight size={16} />
                </Link>
                <Link to="/candidates" className="text-button">
                  Visit candidate hub <ArrowUpRight size={15} />
                </Link>
              </div>
            </article>

            <article className="gateway-card gateway-employer">
              <span className="gateway-icon gateway-icon-navy">
                <Building2 size={24} />
              </span>
              <span className="eyebrow light-eyebrow">FOR EMPLOYERS &amp; HIRING TEAMS</span>
              <h3>Need reliable talent for your team?</h3>
              <p>
                Share your hiring requirement in minutes via our structured WhatsApp job order form and collaborate with a partner who screens for real fit.
              </p>
              <div className="gateway-actions">
                <Link to="/employers" className="button button-orange">
                  Submit job order <ArrowUpRight size={16} />
                </Link>
                <Link to="/services" className="gateway-link-light">
                  Explore hiring services <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* About Snapshot */}
      <section className="section intro-section">
        <div className="container intro-grid">
          <div>
            <span className="eyebrow">A PARTNER IN YOUR PROGRESS</span>
            <h2>
              People are at the heart of <em>every great business.</em>
            </h2>
          </div>
          <div className="intro-copy">
            <p>
              Recruitment should be more than filling a vacancy. It should create a connection that helps people grow and organisations thrive.
            </p>
            <p>
              We bring a practical, people-first approach to placements across industries and functions — from entry-level opportunities to experienced professionals.
            </p>
            <Link to="/about" className="text-button">
              Learn more about us <ArrowRight size={16} />
            </Link>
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

      {/* Industries Preview */}
      <section className="section industries-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">DIVERSE INDUSTRIES. ONE COMMITMENT.</span>
              <h2>
                Talent for every <em>kind of ambition.</em>
              </h2>
              <p>Flexible recruitment support across a broad range of sectors and roles.</p>
            </div>
            <Link to="/industries" className="outline-button">
              Explore all sectors <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="industry-grid">
            {industryDetails.map((sector) => (
              <Link
                key={sector.id}
                to={`/jobs?industry=${encodeURIComponent(sector.name)}`}
                className="industry-card industry-card-link"
              >
                <span className="industry-icon">
                  <Icon name={sector.icon} size={22} />
                </span>
                <h3>{sector.name}</h3>
                <p>{sector.summary}</p>
                <span className="industry-card-cta">
                  View roles <ArrowRight size={13} />
                </span>
                <span className="industry-number">{sector.number}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Opportunities */}
      <section className="section jobs-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
              <h2>
                Featured open <em>opportunities.</em>
              </h2>
              <p>Handpicked roles across industries, experience levels and locations.</p>
            </div>
            <Link to="/jobs" className="outline-button">
              Browse all {jobs.length} jobs <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="featured-jobs-grid">
            {featuredJobs.map((job) => (
              <JobCard key={job.id} job={job} onQuickView={openJobModal} />
            ))}
          </div>
        </div>
      </section>

      {/* Approach + Process Snapshot */}
      <section className="section approach-section soft-bg">
        <div className="container approach-grid">
          <div className="approach-visual">
            <img
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=85"
              alt="Recruitment and business team working together"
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
            <span className="eyebrow">WHY WORK WITH US</span>
            <h2>
              A thoughtful approach to <em>better hiring.</em>
            </h2>
            <p>
              We listen, understand the requirement and focus on creating the right match — for the candidate and the organisation.
            </p>
            <div className="benefit">
              <span>
                <Target size={19} />
              </span>
              <div>
                <b>Role-focused matching</b>
                <small>We look beyond a job title to understand skills, expectations and fit.</small>
              </div>
            </div>
            <div className="benefit">
              <span>
                <GraduationCap size={19} />
              </span>
              <div>
                <b>Candidate guidance</b>
                <small>Clear communication and support throughout the recruitment journey.</small>
              </div>
            </div>
            <div className="benefit">
              <span>
                <HeartHandshake size={19} />
              </span>
              <div>
                <b>Employer partnership</b>
                <small>Responsive support aligned with your hiring needs.</small>
              </div>
            </div>
            <Link to="/services" className="text-button">
              See our full recruitment process <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <div className="container mini-process">
          <div className="mini-process-grid">
            {processSteps.slice(0, 4).map((step) => (
              <div key={step.step} className="mini-process-card">
                <span className="process-num">{step.step}</span>
                <h4>{step.title}</h4>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Insights & Perspectives Preview */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">INSIGHTS &amp; RESOURCES</span>
              <h2>
                Practical perspectives on <em>hiring &amp; careers.</em>
              </h2>
              <p>Market notes, resume tips and hiring guidance inspired by real consultancy work.</p>
            </div>
            <Link to="/insights" className="outline-button">
              All insights &amp; salary guide <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="insights-grid insights-grid-3">
            {insightsArticles.slice(0, 3).map((article) => (
              <Link
                key={article.id}
                to={`/insights?article=${article.id}`}
                className="insight-card"
              >
                <div className="insight-img">
                  <img src={article.image} alt={article.title} />
                  <span className="insight-tag">{article.category}</span>
                </div>
                <div className="insight-body">
                  <div className="insight-meta">
                    <BookOpen size={13} /> {article.readTime} · {article.date}
                  </div>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <span className="text-button">
                    Read article <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section testimonials-section">
        <div className="container">
          <div className="section-heading centered-heading">
            <span className="eyebrow">PERSPECTIVES</span>
            <h2>
              Built on <em>trust &amp; clarity.</em>
            </h2>
            <p className="muted-sub">Illustrative feedback reflecting the experience we strive to deliver to every partner and candidate.</p>
          </div>
          <div className="testimonial-grid">
            {testimonials.map((item) => (
              <blockquote key={item.author + item.context} className="testimonial-card">
                <span className="testimonial-type">{item.type}</span>
                <p>&ldquo;{item.quote}&rdquo;</p>
                <footer>
                  <b>{item.author}</b>
                  <small>{item.context}</small>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner
        secondaryLabel="Hiring? Submit a job order"
        secondaryTo="/employers"
      />
    </>
  );
}
