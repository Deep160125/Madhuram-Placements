import { isCrmConfigured } from '../../config/siteConfig.ts';
import { mockJobs } from '../../data/mockJobs.ts';
import type { ApiOperationResult, JobFilterState, JobRecord } from '../../types/index.ts';

export const DEFAULT_JOB_FILTERS: JobFilterState = {
  keyword: '',
  jobTitle: '',
  location: 'All locations',
  industry: 'All industries',
  experience: 'Any experience',
  salary: 'Any salary',
  employmentType: 'All types',
  workMode: 'All work modes',
  department: 'All departments',
  datePosted: 'Any time',
  sortBy: 'latest',
};

/**
 * Future CRM Integration: Get Jobs API
 *
 * When the real CRM API documentation is provided:
 * - Replace the fallback with an authenticated fetch/proxy call to the Get Jobs endpoint.
 * - Map returned CRM fields into the `JobRecord` interface with `isDemo: false`.
 */
export async function fetchJobs(): Promise<ApiOperationResult<JobRecord[]>> {
  if (!isCrmConfigured()) {
    return {
      ok: true,
      mode: 'demo',
      code: 'DEMO_MODE',
      message: 'Showing illustrative demo vacancies. Live Get Jobs API integration is pending.',
      data: mockJobs.filter((job) => job.isActive),
    };
  }

  // Safe fallback until the official Get Jobs endpoint contract is wired
  return {
    ok: true,
    mode: 'demo',
    code: 'NOT_CONFIGURED',
    message:
      'CRM API base URL is configured, but the Get Jobs endpoint mapping is pending. Showing demo listings.',
    data: mockJobs.filter((job) => job.isActive),
  };
}

export async function fetchJobBySlugOrId(identifier: string): Promise<JobRecord | null> {
  const result = await fetchJobs();
  const list = result.data ?? [];
  return list.find((j) => j.slug === identifier || j.id === identifier) ?? null;
}

const matchesExperience = (job: JobRecord, selected: string): boolean => {
  if (!selected || selected === 'Any experience') return true;
  if (selected === 'Fresher') return job.experienceYearsMin === 0;
  if (selected === '0–2 years') return job.experienceYearsMin <= 2 && job.experienceYearsMax >= 0;
  if (selected === '1–3 years') return job.experienceYearsMin <= 3 && job.experienceYearsMax >= 1;
  if (selected === '2–5 years') return job.experienceYearsMin <= 5 && job.experienceYearsMax >= 2;
  if (selected === '5+ years') return job.experienceYearsMax >= 5;
  return job.experience === selected;
};

const matchesSalary = (job: JobRecord, selected: string): boolean => {
  if (!selected || selected === 'Any salary') return true;
  if (job.salaryMaxLpa === undefined && job.salaryMinLpa === undefined) return false;
  const max = job.salaryMaxLpa ?? job.salaryMinLpa ?? 0;
  const min = job.salaryMinLpa ?? 0;
  if (selected === 'Up to ₹3 LPA') return min <= 3;
  if (selected === '₹3–5 LPA') return max >= 3 && min <= 5;
  if (selected === '₹5–8 LPA') return max >= 5 && min <= 8;
  if (selected === '₹8+ LPA') return max >= 8;
  return true;
};

const matchesDatePosted = (job: JobRecord, selected: string): boolean => {
  if (!selected || selected === 'Any time') return true;
  const postedMs = Date.parse(job.datePosted);
  if (Number.isNaN(postedMs)) return true;
  const diffDays = (Date.now() - postedMs) / (1000 * 60 * 60 * 24);
  if (selected === 'Last 24 hours') return diffDays <= 1;
  if (selected === 'Last 7 days') return diffDays <= 7;
  if (selected === 'Last 30 days') return diffDays <= 30;
  return true;
};

export function filterAndSortJobs(jobs: JobRecord[], filters: JobFilterState): JobRecord[] {
  const kw = filters.keyword.trim().toLowerCase();
  const titleKw = filters.jobTitle.trim().toLowerCase();

  const filtered = jobs.filter((job) => {
    const haystack = [
      job.title,
      job.company ?? '',
      job.industry,
      job.department,
      job.location,
      job.description,
      ...job.skills,
    ]
      .join(' ')
      .toLowerCase();

    const okKeyword = !kw || haystack.includes(kw);
    const okTitle = !titleKw || job.title.toLowerCase().includes(titleKw);
    const okLocation =
      !filters.location ||
      filters.location === 'All locations' ||
      job.location.toLowerCase().includes(filters.location.toLowerCase()) ||
      job.city.toLowerCase() === filters.location.toLowerCase();
    const okIndustry =
      !filters.industry ||
      filters.industry === 'All industries' ||
      (filters.industry === 'BFSI'
        ? ['Banking', 'Financial Services', 'Insurance', 'Fintech'].includes(job.industry)
        : job.industry === filters.industry);
    const okType =
      !filters.employmentType ||
      filters.employmentType === 'All types' ||
      job.employmentType === filters.employmentType;
    const okMode =
      !filters.workMode ||
      filters.workMode === 'All work modes' ||
      job.workMode === filters.workMode;
    const okDept =
      !filters.department ||
      filters.department === 'All departments' ||
      job.department === filters.department;

    return (
      okKeyword &&
      okTitle &&
      okLocation &&
      okIndustry &&
      okType &&
      okMode &&
      okDept &&
      matchesExperience(job, filters.experience) &&
      matchesSalary(job, filters.salary) &&
      matchesDatePosted(job, filters.datePosted)
    );
  });

  if (filters.sortBy === 'salary-high') {
    return [...filtered].sort((a, b) => (b.salaryMaxLpa ?? 0) - (a.salaryMaxLpa ?? 0));
  }
  if (filters.sortBy === 'salary-low') {
    return [...filtered].sort((a, b) => (a.salaryMinLpa ?? Infinity) - (b.salaryMinLpa ?? Infinity));
  }
  return [...filtered].sort((a, b) => Date.parse(b.datePosted) - Date.parse(a.datePosted));
}
