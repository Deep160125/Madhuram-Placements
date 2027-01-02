import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  HeartHandshake,
  Landmark,
  MapPin,
  Search,
  Sparkles,
  Target,
  UserCheck,
  Building2,
} from 'lucide-react';
import Seo, {
  buildOrganizationSchema,
  buildWebSiteSchema,
} from '../components/common/Seo.jsx';
import Icon from '../components/Icon.jsx';
import JobCard from '../components/JobCard.jsx';
import { useModals } from '../context/ModalContext.jsx';
import { jobFilterOptions, mockJobs } from '../data/mockJobs.ts';
import {
  allIndustries,
  associatedPartners,
  bfsiSpecialisations,
  coreServices,
  insightArticles,
  recruitmentProcess,
  sampleTestimonials,
  trustPillars,
} from '../data/siteContent.ts';
import { siteConfig } from '../config/siteConfig.ts';

export default function HomePage() {
  const navigate = useNavigate();
  const { openJobModal } = useModals();

  const [keyword, setKeyword] = useState('');
  const [industry, setIndustry] = useState('All industries');
  const [location, setLocation] = useState('All locations');

  const latestJobs = mockJobs.slice(0, 8);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (industry !== 'All industries') params.set('industry', industry);
    if (location !== 'All locations') params.set('location', location);
    const qs = params.toString();
    navigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  return (
    <>
      <Seo
        description="Established in 2015, Madhuram Jobs connects the right talent with the right opportunities across 16 industries with deep specialisation in BFSI recruitment."
        canonicalPath="/"
        jsonLd={[buildOrganizationSchema(), buildWebSiteSchema()]}
      />

      {/* A. Hero Section */}
      <section className="hero" id="home">
        <div className="hero-glow glow-one" />
        <div className="hero-glow glow-two" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow">
              <Sparkles size={14} /> EST. {siteConfig.establishedYear} · BFSI &amp; MULTI-INDUSTRY RECRUITMENT
            </span>
            <h1>
              Connecting the Right Talent with the <em>Right Opportunities.</em>
            </h1>
            <p>
              Established in {siteConfig.establishedYear}, we deliver recruitment solutions across multiple industries with deep specialisation in BFSI — helping employers hire qualified talent and job seekers find meaningful careers.
            </p>
            <div className="hero-actions">
              <Link className="button button-orange" to="/jobs">
                Find Jobs <ArrowRight size={17} />
              </Link>
              <Link className="button button-ghost" to="/hire-talent">
                Hire Talent <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="hero-proof">
              <div className="proof-avatars" aria-hidden="true">
                <span>B</span>
                <span>F</span>
                <span>S</span>
              </div>
              <div>
                <b>BFSI Specialists · Multi-Industry Reach</b>
                <small>Human-led screening since {siteConfig.establishedYear}.</small>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-photo">
              <img
                src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1100&q=85"
                alt="Recruitment consultants and business professionals collaborating in a corporate office"
                width="1100"
                height="733"
                fetchPriority="high"
              />
              <div className="photo-shade" />
            </div>
            <div className="floating-card float-top">
              <span className="float-icon orange">
                <Landmark size={18} />
              </span>
              <div>
                <b>Strong BFSI Focus</b>
                <small>Banking, Insurance &amp; Fintech</small>
              </div>
            </div>
            <div className="floating-card float-bottom">
              <span className="float-icon navy">
                <HeartHandshake size={19} />
              </span>
              <div>
                <b>Trusted Since {siteConfig.establishedYear}</b>
                <small>Candidates &amp; Employers</small>
              </div>
            </div>
            <div className="hero-stamp" aria-hidden="true">
              <span>EST.</span>
              <b>{siteConfig.establishedYear}</b>
              <span>INDIA</span>
            </div>
          </div>
        </div>

        {/* Job Search Bar: Keyword + Industry + Location */}
        <div className="container hero-search-wrap">
          <form className="hero-search hero-search-3" onSubmit={handleSearch} role="search" aria-label="Search open jobs">
            <label className="hero-search-field">
              <Search size={17} />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Job title, skill or keyword"
                aria-label="Keyword"
              />
            </label>
            <label className="hero-search-field">
              <BriefcaseBusiness size={17} />
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                aria-label="Industry"
              >
                {jobFilterOptions.industries.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </label>
            <label className="hero-search-field">
              <MapPin size={17} />
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                aria-label="Location"
              >
                {jobFilterOptions.locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="button button-orange">
              Search Jobs <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </section>

      {/* Dual Audience Gateway (preserving candidate hub CTA preference) */}
      <section className="section gateway-section">
        <div className="container">
          <div className="gateway-grid">
            <article className="gateway-card gateway-candidate">
              <span className="gateway-icon">
                <UserCheck size={24} />
              </span>
              <span className="eyebrow">FOR CANDIDATES &amp; JOB SEEKERS</span>
              <h3>Looking for your next career move?</h3>
              <p>
                Explore roles across BFSI and 12+ other sectors, prepare with practical career insights, or apply directly without creating an account.
              </p>
              <div className="gateway-actions">
                <Link to="/jobs" className="button button-orange">
                  Browse Open Jobs <ArrowUpRight size={16} />
                </Link>
                <Link to="/insights" className="text-button">
                  Explore career guides <ArrowRight size={15} />
                </Link>
              </div>
            </article>

            <article className="gateway-card gateway-employer">
              <span className="gateway-icon gateway-icon-navy">
                <Building2 size={24} />
              </span>
              <span className="eyebrow light-eyebrow">FOR EMPLOYERS &amp; HIRERS</span>
              <h3>Need qualified talent for your organisation?</h3>
              <p>
                Partner with an established recruitment team experienced in permanent hiring, bulk drives, executive search, contract staffing and BFSI talent.
              </p>
              <div className="gateway-actions">
                <Link to="/hire-talent" className="button button-orange">
                  Hire Talent <ArrowUpRight size={16} />
                </Link>
                <Link to="/services" className="gateway-link-light">
                  Explore services <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* B. Trust & Experience Section (Qualitative, Zero Fabricated Metrics) */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">TRUST &amp; EXPERIENCE</span>
              <h2>
                Built on credibility, <em>clarity &amp; care.</em>
              </h2>
              <p>Qualitative strengths grounded in practical recruitment experience since {siteConfig.establishedYear}.</p>
            </div>
          </div>
          <div className="trust-pillars-grid">
            {trustPillars.map((pillar) => (
              <div key={pillar.title} className="trust-pillar-card">
                <span className="industry-icon">
                  <Icon name={pillar.icon} size={22} />
                </span>
                <h3>{pillar.title}</h3>
                <p>{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* C. About Section */}
      <section className="section intro-section">
        <div className="container intro-grid">
          <div>
            <span className="eyebrow">ABOUT OUR AGENCY</span>
            <h2>
              People are at the heart of <em>every great organisation.</em>
            </h2>
          </div>
          <div className="intro-copy">
            <p>
              Established in {siteConfig.establishedYear}, {siteConfig.brandName} focuses on thoughtful recruitment rather than forwarding unvetted resumes. We take time to understand business context, team expectations and candidate aspirations.
            </p>
            <p>
              While we recruit across diverse industries, our strong expertise in Banking, Financial Services, Insurance and Fintech equips us to support both customer-facing and compliance-critical functions effectively.
            </p>
            <Link to="/about-us" className="text-button">
              Learn more about us <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* D. Services Section */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">RECRUITMENT SERVICES</span>
              <h2>
                Hiring solutions for <em>every growth stage.</em>
              </h2>
              <p>Flexible services tailored to your workforce needs and hiring timelines.</p>
            </div>
            <Link to="/services" className="outline-button">
              Explore all services <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="services-home-grid">
            {coreServices.map((service) => (
              <Link
                key={service.id}
                to={`/services#${service.id}`}
                className="service-home-card"
              >
                <span className="industry-icon">
                  <Icon name={service.icon} size={20} />
                </span>
                <h3>{service.title}</h3>
                <p>{service.tagline}</p>
                <span className="industry-mini-link">
                  Details <ArrowRight size={13} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* E. Industries Section (All 16 Industries, BFSI Prominent) */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MULTI-INDUSTRY EXPERTISE</span>
              <h2>
                Serving 16 industries, <em>specialising in BFSI.</em>
              </h2>
              <p>Broad sector coverage led by our core Banking, Financial Services, Insurance &amp; Fintech practice.</p>
            </div>
            <Link to="/industries" className="outline-button">
              Explore Industries <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="industry-grid-16">
            {allIndustries.map((sector) => {
              const target =
                sector.route || `/jobs?industry=${encodeURIComponent(sector.name)}`;
              return (
                <Link
                  key={sector.id}
                  to={target}
                  className={`industry-mini-card ${sector.isBfsiCore ? 'bfsi-featured-card' : ''}`}
                >
                  <div className="industry-mini-top">
                    <span className="industry-icon">
                      <Icon name={sector.icon} size={18} />
                    </span>
                    {sector.isBfsiCore && (
                      <span className="industry-mini-badge">BFSI Focus</span>
                    )}
                  </div>
                  <h3>{sector.name}</h3>
                  <p>{sector.summary}</p>
                  <span className="industry-mini-link">
                    Explore <ArrowRight size={12} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* F. BFSI Specialisation Band */}
      <section className="section bfsi-band">
        <div className="container bfsi-grid">
          <div className="bfsi-copy">
            <span className="eyebrow light-eyebrow">OUR CORE SPECIALISATION</span>
            <h2>
              Deep domain focus in <em>BFSI recruitment.</em>
            </h2>
            <p>
              Banking, Financial Services and Insurance roles demand regulatory awareness, relationship maturity and ethical customer advisory. Our specialised BFSI practice covers frontline, analytical, operations and compliance talent.
            </p>
            <div className="bfsi-actions">
              <Link to="/industries/bfsi" className="button button-orange">
                Explore BFSI Recruitment <ArrowRight size={16} />
              </Link>
              <Link to="/industries/banking" className="button button-ghost">
                Banking
              </Link>
              <Link to="/industries/insurance" className="button button-ghost">
                Insurance
              </Link>
            </div>
          </div>
          <div className="bfsi-chip-grid">
            {bfsiSpecialisations.map((area) => (
              <div key={area} className="bfsi-chip">
                <CheckCircle2 size={15} />
                <span>{area}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* G. 5-Step Recruitment Process */}
      <section className="section soft-bg">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">RECRUITMENT PROCESS</span>
              <h2>
                A structured five-step <em>hiring approach.</em>
              </h2>
              <p>Clear alignment, human-led screening and smooth coordination from brief to onboarding.</p>
            </div>
          </div>
          <div className="timeline-grid timeline-grid-light">
            {recruitmentProcess.map((step) => (
              <div key={step.step} className="timeline-card timeline-card-light">
                <span className="timeline-num">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* H. Latest Job Opportunities (8 Demo Jobs) */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">LATEST OPPORTUNITIES · DEMO DATA</span>
              <h2>
                Recent open <em>vacancies.</em>
              </h2>
              <p>Illustrative roles previewing the upcoming live CRM jobs feed.</p>
            </div>
            <Link to="/jobs" className="outline-button">
              View All Jobs <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="featured-jobs-grid">
            {latestJobs.map((job) => (
              <JobCard key={job.id} job={job} onQuickView={openJobModal} />
            ))}
          </div>
        </div>
      </section>

      {/* I. Employer CTA */}
      <section className="candidate-cta">
        <div className="container candidate-cta-inner">
          <div>
            <span className="eyebrow">FOR EMPLOYERS &amp; HIRING MANAGERS</span>
            <h2>
              Looking for the Right Talent for <em>Your Organisation?</em>
            </h2>
            <p>
              Share your hiring requirements with our team and explore a structured, transparent recruitment partnership.
            </p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/hire-talent" className="button button-orange">
              Hire Talent <ArrowRight size={17} />
            </Link>
            <Link to="/contact-us" className="outline-button cta-outline-btn">
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* Insights Preview */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">INSIGHTS &amp; RESOURCES · SAMPLE ARTICLES</span>
              <h2>
                Career advice &amp; <em>BFSI perspectives.</em>
              </h2>
            </div>
            <Link to="/insights" className="outline-button">
              View all insights <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="insights-grid insights-grid-3">
            {insightArticles.slice(0, 3).map((article) => (
              <Link
                key={article.id}
                to={`/insights?article=${article.slug}`}
                className="insight-card"
              >
                <div className="insight-img">
                  <img
                    src={article.image}
                    alt={article.imageAlt}
                    loading="lazy"
                    width="900"
                    height="540"
                  />
                  <span className="insight-tag">{article.category}</span>
                </div>
                <div className="insight-body">
                  <div className="insight-meta">
                    <BookOpen size={13} /> {article.readTime} · Sample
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

      {/* Our Associated Partners — Rotating BFSI Logos Marquee */}
      <section className="section partners-section" aria-label="Our Associated Partners">
        <div className="container">
          <div className="section-heading centered-heading" style={{ marginBottom: 28 }}>
            <span className="eyebrow">BFSI NETWORK</span>
            <h2>
              Our Associated <em>Partners.</em>
            </h2>
            <p className="muted-sub">
              Leading Indian Banking, Financial Services and Insurance organisations representing our core hiring domain.
            </p>
          </div>
        </div>
        <div className="partners-marquee" role="region" aria-label="Scrolling BFSI partner logos">
          <div className="partners-track">
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                className="partners-group"
                aria-hidden={dupIdx === 1 ? 'true' : undefined}
              >
                {associatedPartners.map((partner) => (
                  <div
                    key={`${dupIdx}-${partner.id}`}
                    className="partner-logo-card"
                    title={`${partner.name} · ${partner.category}`}
                  >
                    {partner.logo ? (
                      <img
                        src={partner.logo}
                        alt={partner.name}
                        className="partner-logo-img"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const fallback = e.currentTarget.nextElementSibling;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className="partner-fallback-wrap"
                      style={{ display: partner.logo ? 'none' : 'flex' }}
                    >
                      <span
                        className="partner-monogram"
                        style={{ background: partner.accent }}
                      >
                        {partner.short}
                      </span>
                      <div className="partner-meta">
                        <strong>{partner.name}</strong>
                        <small>{partner.category}</small>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="container" style={{ textAlign: 'center', marginTop: 14 }}>
        </div>
      </section>

      {/* J. Testimonials (Clearly Labelled Sample Content) */}
      <section className="section testimonials-section">
        <div className="container">
          <div className="section-heading centered-heading">
            <span className="eyebrow">TESTIMONIALS</span>
            <h2>
              Illustrative feedback <em>placeholders.</em>
            </h2>
            <p className="muted-sub">
              Clearly labelled sample content demonstrating layout only. Verified client and candidate testimonials will replace these before launch.
            </p>
          </div>
          <div className="testimonial-grid">
            {sampleTestimonials.map((item) => (
              <blockquote key={item.id || item.role + item.sector} className="testimonial-card">
                <span className="testimonial-type">{item.label}</span>
                <p>&ldquo;{item.quote}&rdquo;</p>
                <footer>
                  <div className="testimonial-avatar-wrap">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.imageAlt || item.role}
                        className="testimonial-avatar"
                        loading="lazy"
                        decoding="async"
                        width="52"
                        height="52"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const fallback = e.currentTarget.nextElementSibling;
                          if (fallback) fallback.style.display = 'grid';
                        }}
                      />
                    ) : null}
                    <span
                      className="testimonial-avatar-fallback"
                      style={{ display: item.image ? 'none' : 'grid' }}
                      aria-hidden="true"
                    >
                      {item.initials || 'MJ'}
                    </span>
                  </div>
                  <div>
                    <b>{item.role}</b>
                    <small>{item.sector}</small>
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
