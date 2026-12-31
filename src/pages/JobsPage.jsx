import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronDown, Filter, Search, ShieldCheck } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import JobCard from '../components/JobCard.jsx';
import CtaBanner from '../components/CtaBanner.jsx';
import {
  experienceOptions,
  industries,
  jobs,
  locations,
  workModes,
} from '../data/siteData.js';
import { useModals } from '../context/ModalContext.jsx';

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { openJobModal, openCandidateModal } = useModals();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [industry, setIndustry] = useState(searchParams.get('industry') || 'All industries');
  const [location, setLocation] = useState(searchParams.get('location') || 'All locations');
  const [experience, setExperience] = useState('Any experience');
  const [workMode, setWorkMode] = useState('All work modes');
  const [sortBy, setSortBy] = useState('latest');
  const [showFilters, setShowFilters] = useState(false);

  // Sync URL params when navigating directly from industry cards or header search
  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    const paramIndustry = searchParams.get('industry');
    setIndustry(paramIndustry && industries.includes(paramIndustry) ? paramIndustry : 'All industries');
    const paramLocation = searchParams.get('location');
    setLocation(paramLocation && locations.includes(paramLocation) ? paramLocation : 'All locations');
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = jobs.filter((j) => {
      const matchesQuery =
        !q ||
        `${j.title} ${j.company} ${j.industry} ${j.location} ${j.skills.join(' ')}`
          .toLowerCase()
          .includes(q);
      const matchesIndustry = industry === 'All industries' || j.industry === industry;
      const matchesLocation =
        location === 'All locations' ||
        j.location.toLowerCase().includes(location.toLowerCase());
      const matchesExperience =
        experience === 'Any experience' ||
        j.experience === experience ||
        (experience === 'Fresher' && j.experience.startsWith('0'));
      const matchesWorkMode = workMode === 'All work modes' || j.workMode === workMode;
      return (
        matchesQuery &&
        matchesIndustry &&
        matchesLocation &&
        matchesExperience &&
        matchesWorkMode
      );
    });

    if (sortBy === 'salary-high') {
      return [...list].sort((a, b) => b.salaryMin - a.salaryMin);
    }
    return [...list].sort((a, b) => a.postedOrder - b.postedOrder);
  }, [query, industry, location, experience, workMode, sortBy]);

  const clear = () => {
    setQuery('');
    setIndustry('All industries');
    setLocation('All locations');
    setExperience('Any experience');
    setWorkMode('All work modes');
    setSearchParams({});
  };

  return (
    <>
      <PageHero
        eyebrow="JOB BOARD · SAMPLE PREVIEW LISTINGS"
        title="Explore open"
        highlight="opportunities."
        description="Search and filter roles across Banking & Finance, Insurance, IT, Sales, HR and Operations across Gujarat and remote locations."
        breadcrumbs={[{ label: 'Find jobs' }]}
      />

      <section className="section jobs-section jobs-page-section">
        <div className="container">
          <div className="search-panel">
            <div className="search-input">
              <Search size={19} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Job title, skill, company or keyword"
                aria-label="Search jobs"
              />
            </div>
            <div className="search-divider" />
            <label className="select-wrap">
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                aria-label="Location"
              >
                {locations.map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="button button-orange search-button"
              onClick={() =>
                document.getElementById('job-results')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              Search jobs <ArrowRight size={17} />
            </button>
          </div>

          <div className="filter-mobile-row">
            <button
              type="button"
              className="filter-toggle"
              onClick={() => setShowFilters((s) => !s)}
            >
              <Filter size={16} /> Filters <ChevronDown size={15} />
            </button>
            <span>{filtered.length} opportunities found</span>
          </div>

          <div className={`job-layout ${showFilters ? 'filters-open' : ''}`}>
            <aside className="filters">
              <div className="filter-title">
                <b>Filter jobs</b>
                <button type="button" onClick={clear}>
                  Clear all
                </button>
              </div>
              <label>
                Industry
                <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
                  {industries.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Location
                <select value={location} onChange={(e) => setLocation(e.target.value)}>
                  {locations.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Experience
                <select value={experience} onChange={(e) => setExperience(e.target.value)}>
                  {experienceOptions.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Work mode
                <select value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                  {workModes.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>
              <div className="filter-note">
                <ShieldCheck size={17} />
                <span>
                  Only verified, currently open opportunities should be published here. Current entries are illustrative preview data.
                </span>
              </div>
            </aside>

            <div className="job-results" id="job-results">
              <div className="results-heading">
                <span>
                  <b>{filtered.length}</b> matching {filtered.length === 1 ? 'opportunity' : 'opportunities'}
                </span>
                <label className="sort-select">
                  Sort by:
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                    <option value="latest">Latest</option>
                    <option value="salary-high">Indicative salary (High → Low)</option>
                  </select>
                </label>
              </div>

              {filtered.length > 0 ? (
                filtered.map((job) => (
                  <JobCard key={job.id} job={job} onQuickView={openJobModal} />
                ))
              ) : (
                <div className="empty-state">
                  <Search size={28} />
                  <h3>No matching jobs found</h3>
                  <p>Try broadening your keywords or resetting filters — or register your profile for future openings.</p>
                  <div className="empty-state-actions">
                    <button type="button" className="outline-button" onClick={clear}>
                      Clear filters
                    </button>
                    <button
                      type="button"
                      className="button button-orange"
                      onClick={() => openCandidateModal(query)}
                    >
                      Register interest <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <CtaBanner
        eyebrow="DIDN'T SPOT THE RIGHT ROLE?"
        title="Join our candidate"
        highlight="talent network."
        description="Many positions are filled through proactive introductions before being publicly listed. Share your resume so we can reach out when a match opens."
        secondaryLabel="Visit candidate hub"
        secondaryTo="/candidates"
      />
    </>
  );
}
