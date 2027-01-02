import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronDown,
  Filter,
  Info,
  Loader2,
  Search,
} from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import JobCard from '../components/JobCard.jsx';
import { jobFilterOptions } from '../data/mockJobs.ts';
import {
  DEFAULT_JOB_FILTERS,
  fetchJobs,
  filterAndSortJobs,
} from '../services/jobs/jobsService.ts';
import { useModals } from '../context/ModalContext.jsx';

const PAGE_SIZE = 6;

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { openJobModal } = useModals();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [dataNotice, setDataNotice] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_JOB_FILTERS,
    keyword: searchParams.get('keyword') || searchParams.get('q') || '',
    industry: searchParams.get('industry') || 'All industries',
    location: searchParams.get('location') || 'All locations',
  }));

  // Sync URL query params if user arrives from Homepage search / industry links
  useEffect(() => {
    const paramKw = searchParams.get('keyword') || searchParams.get('q');
    const paramInd = searchParams.get('industry');
    const paramLoc = searchParams.get('location');
    if (paramKw !== null || paramInd !== null || paramLoc !== null) {
      setFilters((prev) => ({
        ...prev,
        keyword: paramKw ?? prev.keyword,
        industry:
          paramInd && jobFilterOptions.industries.includes(paramInd)
            ? paramInd
            : prev.industry,
        location:
          paramLoc && jobFilterOptions.locations.includes(paramLoc)
            ? paramLoc
            : prev.location,
      }));
      setVisibleCount(PAGE_SIZE);
    }
  }, [searchParams]);

  // Load vacancies through the CRM-ready jobs service abstraction
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError('');
    fetchJobs()
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
          setFetchError(res.message || 'Unable to load job vacancies.');
          return;
        }
        setJobs(res.data || []);
        setDataNotice(res.mode === 'demo' ? res.message : '');
      })
      .catch(() => {
        if (!cancelled) setFetchError('An error occurred while loading jobs.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setVisibleCount(PAGE_SIZE);
  };

  const clearFilters = () => {
    setFilters(DEFAULT_JOB_FILTERS);
    setVisibleCount(PAGE_SIZE);
    setSearchParams({});
  };

  const filteredJobs = useMemo(() => filterAndSortJobs(jobs, filters), [jobs, filters]);
  const visibleJobs = filteredJobs.slice(0, visibleCount);
  const hasActiveFilters =
    Boolean(filters.keyword) ||
    Boolean(filters.jobTitle) ||
    filters.location !== 'All locations' ||
    filters.industry !== 'All industries' ||
    filters.experience !== 'Any experience' ||
    filters.salary !== 'Any salary' ||
    filters.employmentType !== 'All types' ||
    filters.workMode !== 'All work modes' ||
    filters.department !== 'All departments' ||
    filters.datePosted !== 'Any time';

  return (
    <>
      <Seo
        title="Find Jobs"
        description="Search and filter open opportunities across BFSI, Banking, Insurance, Fintech, IT, Sales, Manufacturing and more. Demo job listings previewing live CRM integration."
        canonicalPath="/jobs"
        // Avoid indexing filtered combinations or empty search states
        noIndex={hasActiveFilters || filteredJobs.length === 0}
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'Find Jobs', to: '/jobs' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="JOB BOARD · DEMO PREVIEW LISTINGS"
        title="Find your next"
        highlight="opportunity."
        description="Search by keyword, job title, industry, location, experience, salary, work mode, department or date posted. Apply directly without creating an account."
        breadcrumbs={[{ label: 'Find Jobs' }]}
      />

      <section className="section jobs-section">
        <div className="container">
          {dataNotice && (
            <div className="demo-banner" style={{ marginBottom: 20 }}>
              <Info size={16} />
              <span>
                <strong>Demo Data Notice:</strong> {dataNotice}
              </span>
            </div>
          )}

          {/* Primary Search Row */}
          <div className="search-panel">
            <div className="search-input">
              <Search size={19} />
              <input
                value={filters.keyword}
                onChange={(e) => updateFilter('keyword', e.target.value)}
                placeholder="Keyword, skill, company or role..."
                aria-label="Search by keyword"
              />
            </div>
            <div className="search-divider" />
            <label className="select-wrap">
              <select
                value={filters.industry}
                onChange={(e) => updateFilter('industry', e.target.value)}
                aria-label="Filter by industry"
              >
                {jobFilterOptions.industries.map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </select>
            </label>
            <div className="search-divider" />
            <label className="select-wrap">
              <select
                value={filters.location}
                onChange={(e) => updateFilter('location', e.target.value)}
                aria-label="Filter by location"
              >
                {jobFilterOptions.locations.map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </select>
            </label>
            {hasActiveFilters && (
              <button type="button" className="outline-button" onClick={clearFilters}>
                Clear
              </button>
            )}
          </div>

          <div className="filter-mobile-row">
            <button
              type="button"
              className="filter-toggle"
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
            >
              <Filter size={16} /> All Filters <ChevronDown size={15} />
            </button>
            <span>{filteredJobs.length} opportunities found</span>
          </div>

          <div className={`job-layout-wide ${showFilters ? 'filters-open' : ''}`}>
            <aside className="filters" aria-label="Job filters">
              <div className="filter-title">
                <b>Refine Results</b>
                <button type="button" onClick={clearFilters}>Clear all</button>
              </div>

              <label>
                Job Title
                <input
                  value={filters.jobTitle}
                  onChange={(e) => updateFilter('jobTitle', e.target.value)}
                  placeholder="e.g. Relationship Manager"
                  style={{ display: 'block', width: '100%', border: '1px solid #e0e6ed', borderRadius: 6, padding: '10px', marginTop: 6, fontSize: 11 }}
                />
              </label>

              <label>
                Industry
                <select value={filters.industry} onChange={(e) => updateFilter('industry', e.target.value)}>
                  {jobFilterOptions.industries.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>

              <label>
                Location
                <select value={filters.location} onChange={(e) => updateFilter('location', e.target.value)}>
                  {jobFilterOptions.locations.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>

              <label>
                Department
                <select value={filters.department} onChange={(e) => updateFilter('department', e.target.value)}>
                  {jobFilterOptions.departments.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>

              <label>
                Experience
                <select value={filters.experience} onChange={(e) => updateFilter('experience', e.target.value)}>
                  {jobFilterOptions.experiences.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>

              <label>
                Salary Range
                <select value={filters.salary} onChange={(e) => updateFilter('salary', e.target.value)}>
                  {jobFilterOptions.salaries.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>

              <label>
                Employment Type
                <select value={filters.employmentType} onChange={(e) => updateFilter('employmentType', e.target.value)}>
                  {jobFilterOptions.employmentTypes.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>

              <label>
                Work Mode
                <select value={filters.workMode} onChange={(e) => updateFilter('workMode', e.target.value)}>
                  {jobFilterOptions.workModes.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>

              <label>
                Date Posted
                <select value={filters.datePosted} onChange={(e) => updateFilter('datePosted', e.target.value)}>
                  {jobFilterOptions.datePostedOptions.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>
            </aside>

            <div className="job-results" id="job-results">
              <div className="results-heading">
                <span>
                  <b>{filteredJobs.length}</b> matching {filteredJobs.length === 1 ? 'vacancy' : 'vacancies'}
                </span>
                <label className="sort-select">
                  Sort by:
                  <select
                    value={filters.sortBy}
                    onChange={(e) => updateFilter('sortBy', e.target.value)}
                  >
                    <option value="latest">Latest posted</option>
                    <option value="salary-high">Salary (High → Low)</option>
                    <option value="salary-low">Salary (Low → High)</option>
                  </select>
                </label>
              </div>

              {loading && (
                <div className="empty-state">
                  <Loader2 size={28} className="spin-icon" />
                  <h3>Loading job opportunities...</h3>
                  <p>Fetching latest available listings.</p>
                </div>
              )}

              {!loading && fetchError && (
                <div className="empty-state" role="alert">
                  <AlertTriangle size={28} />
                  <h3>Unable to load vacancies</h3>
                  <p>{fetchError}</p>
                </div>
              )}

              {!loading && !fetchError && visibleJobs.length > 0 && (
                <>
                  {visibleJobs.map((job) => (
                    <JobCard key={job.id} job={job} onQuickView={openJobModal} />
                  ))}

                  {visibleCount < filteredJobs.length && (
                    <div className="load-more-wrap">
                      <button
                        type="button"
                        className="outline-button"
                        style={{ padding: '12px 24px', fontSize: 12 }}
                        onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                      >
                        Load More Jobs ({filteredJobs.length - visibleCount} remaining)
                      </button>
                      <small>
                        Showing {visibleJobs.length} of {filteredJobs.length} matching jobs
                      </small>
                    </div>
                  )}
                </>
              )}

              {!loading && !fetchError && filteredJobs.length === 0 && (
                <div className="empty-state">
                  <Search size={28} />
                  <h3>No matching jobs found</h3>
                  <p>Try adjusting your keywords or clearing one or more active filters.</p>
                  <button type="button" className="outline-button" onClick={clearFilters}>
                    Clear all filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
