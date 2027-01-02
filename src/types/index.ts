export type WorkMode = 'On-site' | 'Hybrid' | 'Remote';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship';

export interface JobRecord {
  id: string;
  slug: string;
  title: string;
  company?: string;
  industry: string;
  department: string;
  location: string;
  city: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experience: string;
  experienceYearsMin: number;
  experienceYearsMax: number;
  salary?: string;
  salaryMinLpa?: number;
  salaryMaxLpa?: number;
  datePosted: string; // ISO date string (YYYY-MM-DD) for filtering/sorting
  postedLabel: string;
  featured?: boolean;
  isActive: boolean;
  /** True for preview/demo listings. JobPosting JSON-LD schema is strictly disabled when true. */
  isDemo: boolean;
  description: string;
  responsibilities: string[];
  requirements: string[];
  qualifications: string[];
  skills: string[];
}

export interface JobFilterState {
  keyword: string;
  jobTitle: string;
  location: string;
  industry: string;
  experience: string;
  salary: string;
  employmentType: string;
  workMode: string;
  department: string;
  datePosted: string;
  sortBy: 'latest' | 'salary-high' | 'salary-low';
}

export interface CandidateApplicationInput {
  jobId?: string;
  jobTitle?: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  totalExperience: string;
  currentLocation: string;
  preferredIndustry?: string;
  consentAccepted: boolean;
  resumeFile: File | null;
}

export interface ApiOperationResult<TData = undefined> {
  ok: boolean;
  mode: 'demo' | 'live';
  message: string;
  code?: 'DEMO_MODE' | 'NOT_CONFIGURED' | 'VALIDATION_ERROR' | 'NETWORK_ERROR';
  data?: TData;
}

export interface CrmCandidateData {
  /** Populated only when connected to the real CRM Add Candidate API. */
  candidateRef?: string;
}

export interface ResumeUploadData {
  /** Populated only when connected to the real CRM Resume Upload API. */
  fileName: string;
  fileSizeBytes: number;
}

export interface HirerEnquiryInput {
  companyName: string;
  contactPerson: string;
  mobileNumber: string;
  businessEmail: string;
  hiringRequirements: string;
  sourcePage?: string;
}

export interface IndustryVerticalDetail {
  id: string;
  slug: string;
  route?: string;
  name: string;
  shortName: string;
  icon: string;
  isBfsiCore?: boolean;
  summary: string;
  description: string;
  focusAreas: string[];
  roles: string[];
  challenges: string[];
}

export interface ServiceDetail {
  id: string;
  number: string;
  icon: string;
  title: string;
  tagline: string;
  description: string;
  benefits: string[];
  scenarios: string[];
  approach: string;
}

export interface InsightArticle {
  id: string;
  slug: string;
  category: 'BFSI Insights' | 'Banking Trends' | 'Insurance Careers' | 'Career Advice' | 'Fintech Careers';
  title: string;
  readTime: string;
  datePublished: string; // ISO date
  dateLabel: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  isDemo: boolean;
  content: string[];
}

export type FaqCategoryKey =
  | 'Job Seekers'
  | 'Employers'
  | 'Recruitment Process'
  | 'Application and Resume'
  | 'General Questions';

export interface FaqEntry {
  category: FaqCategoryKey;
  question: string;
  answer: string;
}
