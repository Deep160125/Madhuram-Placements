import type {
  FaqCategoryKey,
  FaqEntry,
  IndustryVerticalDetail,
  InsightArticle,
  ServiceDetail,
} from '../types/index.ts';

export const bfsiSpecialisations = [
  'Retail Banking',
  'Corporate Banking',
  'Relationship Management',
  'Branch Banking',
  'Credit and Risk',
  'Loans',
  'Insurance Sales',
  'Bancassurance',
  'Wealth Management',
  'Investment Banking',
  'Financial Operations',
  'Collections',
  'Compliance and KYC',
  'Fintech Operations',
] as const;

export const allIndustries: IndustryVerticalDetail[] = [
  {
    id: 'banking',
    slug: 'banking',
    route: '/industries/banking',
    name: 'Banking',
    shortName: 'Banking',
    icon: 'Landmark',
    isBfsiCore: true,
    summary: 'Retail, corporate, branch banking, credit, lending, operations and compliance.',
    description:
      'We connect private, retail and commercial banks with relationship managers, branch operations specialists, credit officers and compliance professionals who combine regulatory awareness with dependable service.',
    focusAreas: ['Retail Banking', 'Corporate Banking', 'Branch Banking', 'Credit & Lending', 'Operations & Compliance'],
    roles: ['Relationship Manager', 'Branch Manager', 'Credit Officer', 'Loan Processing Executive', 'Branch Operations Officer', 'Compliance Analyst'],
    challenges: ['Balancing target-driven relationship growth with regulatory compliance', 'Sourcing branch-ready talent in tier-1 and tier-2 cities', 'Reducing early attrition in customer-facing roles'],
  },
  {
    id: 'financial-services',
    slug: 'financial-services',
    route: '/industries/bfsi',
    name: 'Financial Services',
    shortName: 'Financial Services',
    icon: 'TrendingUp',
    isBfsiCore: true,
    summary: 'NBFCs, wealth advisory, lending, collections, investment and financial operations.',
    description:
      'From fast-growing NBFCs to advisory practices, we source credit-savvy, client-focused talent across underwriting, wealth management, collections and financial operations.',
    focusAreas: ['Wealth Management', 'NBFC Lending', 'Investment Advisory', 'Financial Operations', 'Collections'],
    roles: ['Wealth Management Advisor', 'Credit Analyst', 'Portfolio Manager', 'Collections Executive', 'Financial Operations Associate'],
    challenges: ['Identifying analytical profiles with real-world lending exposure', 'Matching advisor ethics to HNI client expectations'],
  },
  {
    id: 'insurance',
    slug: 'insurance',
    route: '/industries/insurance',
    name: 'Insurance',
    shortName: 'Insurance',
    icon: 'ShieldCheck',
    isBfsiCore: true,
    summary: 'Life, health & general insurance sales, bancassurance, claims and underwriting.',
    description:
      'We partner with insurers and distribution teams to place consultative sales managers, bancassurance leaders, agency developers, claims specialists and underwriting professionals.',
    focusAreas: ['Insurance Sales', 'Bancassurance', 'Claims', 'Underwriting', 'Agency Management'],
    roles: ['Bancassurance Sales Manager', 'Agency Development Manager', 'Claims Officer', 'Underwriting Associate', 'Policy Operations Executive'],
    challenges: ['Improving persistency and ethical advisory standards', 'Coordinating multi-location branch and agency hiring'],
  },
  {
    id: 'fintech',
    slug: 'fintech',
    route: '/industries/bfsi',
    name: 'Fintech',
    shortName: 'Fintech',
    icon: 'Cpu',
    isBfsiCore: true,
    summary: 'Digital payments, compliance & KYC, product operations, lending tech and support.',
    description:
      'Fintech organisations need agile talent bridging financial compliance and modern digital execution. We support hiring across KYC/AML operations, customer success, risk and engineering.',
    focusAreas: ['Fintech Operations', 'Compliance & KYC', 'Merchant Onboarding', 'Risk & Fraud Review'],
    roles: ['KYC & Compliance Analyst', 'Risk Operations Specialist', 'Product Support Executive', 'Partner Onboarding Manager'],
    challenges: ['Hiring compliance-literate professionals who adapt to rapid product cycles'],
  },
  {
    id: 'it-technology',
    slug: 'it-technology',
    name: 'IT and Technology',
    shortName: 'IT & Tech',
    icon: 'Laptop',
    summary: 'Software engineering, web, QA, IT support, cloud and digital delivery.',
    description: 'Practical screening for engineering, application support and digital teams across on-site, hybrid and remote arrangements.',
    focusAreas: ['Software Development', 'Quality Assurance', 'IT Support'],
    roles: ['Frontend Developer', 'Backend Engineer', 'QA Analyst', 'IT Support Engineer'],
    challenges: ['Assessing real-world problem solving beyond resumes'],
  },
  {
    id: 'manufacturing',
    slug: 'manufacturing',
    name: 'Manufacturing',
    shortName: 'Manufacturing',
    icon: 'Factory',
    summary: 'Plant HR, production supervision, quality, procurement and operations.',
    description: 'Supporting industrial corridors with dependable coordinators, plant HR executives and operations specialists.',
    focusAreas: ['Plant Operations', 'Quality Control', 'Production Coordination'],
    roles: ['HR Executive – Plant', 'Production Supervisor', 'Quality Engineer', 'Stores Officer'],
    challenges: ['Finding reliable shift-ready and documentation-disciplined staff'],
  },
  {
    id: 'healthcare',
    slug: 'healthcare',
    name: 'Healthcare',
    shortName: 'Healthcare',
    icon: 'Stethoscope',
    summary: 'Hospital administration, patient coordination, pharma sales and support roles.',
    description: 'Connecting healthcare providers and life-sciences firms with empathetic administrative and commercial professionals.',
    focusAreas: ['Hospital Ops', 'Patient Services', 'Commercial Coordination'],
    roles: ['Hospital Admin Executive', 'Billing Coordinator', 'Field Sales Representative'],
    challenges: ['Ensuring service empathy alongside accurate operational compliance'],
  },
  {
    id: 'fmcg-retail',
    slug: 'fmcg-retail',
    name: 'FMCG and Retail',
    shortName: 'FMCG & Retail',
    icon: 'ShoppingBag',
    summary: 'Territory sales, store management, channel distribution and merchandising.',
    description: 'Helping consumer brands build disciplined retail and distributor coverage across urban and regional markets.',
    focusAreas: ['Channel Sales', 'Store Operations', 'Distribution'],
    roles: ['Area Sales Officer', 'Store Manager', 'Retail Executive'],
    challenges: ['Managing rapid multi-store and territory expansion hiring'],
  },
  {
    id: 'telecom',
    slug: 'telecom',
    name: 'Telecom',
    shortName: 'Telecom',
    icon: 'Radio',
    summary: 'Enterprise sales, customer operations, field engineering and network support.',
    description: 'Sourcing responsive sales, service and coordination talent for fast-moving telecom ecosystems.',
    focusAreas: ['Enterprise Sales', 'Service Desk', 'Field Coordination'],
    roles: ['Enterprise Account Executive', 'NOC Support Engineer', 'Channel Coordinator'],
    challenges: ['Maintaining strong hiring pipelines for high-volume regional roles'],
  },
  {
    id: 'real-estate',
    slug: 'real-estate',
    name: 'Real Estate',
    shortName: 'Real Estate',
    icon: 'Building2',
    summary: 'Property advisory, CRM, site coordination, leasing and project sales.',
    description: 'Matching residential and commercial developers with consultative sales and client-relations professionals.',
    focusAreas: ['Project Sales', 'Leasing', 'CRM & Pre-Sales'],
    roles: ['Sales Manager', 'Pre-Sales Executive', 'CRM Coordinator'],
    challenges: ['Identifying resilient advisors with strong local market familiarity'],
  },
  {
    id: 'education',
    slug: 'education',
    name: 'Education',
    shortName: 'Education',
    icon: 'GraduationCap',
    summary: 'Academic counselling, admissions, administration and faculty support.',
    description: 'Helping institutions and edtech organisations place trustworthy counsellors and administrative staff.',
    focusAreas: ['Admissions', 'Counselling', 'Academic Admin'],
    roles: ['Academic Counsellor', 'Admissions Executive', 'Centre Coordinator'],
    challenges: ['Balancing consultative communication with transparent enrolment practices'],
  },
  {
    id: 'bpo-kpo',
    slug: 'bpo-kpo',
    name: 'BPO and KPO',
    shortName: 'BPO & KPO',
    icon: 'Headphones',
    summary: 'Voice/non-voice operations, financial back-office, QA and team leadership.',
    description: 'Reliable screening for communication clarity, process accuracy and shift flexibility across service centres.',
    focusAreas: ['Process Operations', 'Customer Support', 'Quality & Training'],
    roles: ['Process Associate', 'Customer Support Specialist', 'Quality Analyst', 'Team Lead'],
    challenges: ['Screening communication readiness and retention fit efficiently'],
  },
  {
    id: 'sales-marketing',
    slug: 'sales-marketing',
    name: 'Sales and Marketing',
    shortName: 'Sales & Marketing',
    icon: 'Megaphone',
    summary: 'B2B business development, field sales, digital marketing and client success.',
    description: 'Revenue teams need disciplined communicators who nurture relationships rather than chasing quick wins.',
    focusAreas: ['B2B Sales', 'Channel Development', 'Marketing'],
    roles: ['Business Development Executive', 'Key Account Manager', 'Marketing Coordinator'],
    challenges: ['Verifying sustained pipeline discipline over one-off pitches'],
  },
  {
    id: 'finance-accounting',
    slug: 'finance-accounting',
    name: 'Finance and Accounting',
    shortName: 'Finance & Accounting',
    icon: 'Calculator',
    summary: 'GST, TDS, auditing, reconciliations, payroll, MIS and accounts management.',
    description: 'Accurate, compliance-focused accounting professionals keeping books audit-ready for growing enterprises.',
    focusAreas: ['Accounting', 'Taxation & GST', 'MIS & Reporting'],
    roles: ['Accounts & GST Executive', 'Senior Accountant', 'Audit Assistant', 'MIS Analyst'],
    challenges: ['Ensuring practical ERP/Tally accuracy and filing deadline reliability'],
  },
  {
    id: 'hospitality',
    slug: 'hospitality',
    name: 'Hospitality',
    shortName: 'Hospitality',
    icon: 'Hotel',
    summary: 'Front office, guest relations, food & beverage coordination and operations.',
    description: 'Sourcing courteous, composed professionals dedicated to memorable guest experiences.',
    focusAreas: ['Front Office', 'Guest Relations', 'Operations'],
    roles: ['Front Office Executive', 'Guest Relations Officer', 'Hospitality Coordinator'],
    challenges: ['Aligning service attitude with flexible hospitality schedules'],
  },
  {
    id: 'logistics',
    slug: 'logistics',
    name: 'Logistics',
    shortName: 'Logistics',
    icon: 'Truck',
    summary: 'Dispatch coordination, warehousing, fleet tracking and supply chain operations.',
    description: 'Dependable coordinators and supervisors who keep inventory, vendors and dispatches moving on schedule.',
    focusAreas: ['Dispatch', 'Warehousing', 'Supply Chain'],
    roles: ['Operations Coordinator', 'Warehouse Supervisor', 'Logistics Executive'],
    challenges: ['Balancing fast turnaround with thorough documentation tracking'],
  },
];

export const bfsiPageDetail = {
  eyebrow: 'SPECIALISED PRACTICE · BFSI RECRUITMENT',
  title: 'Banking, Financial Services &',
  highlight: 'Insurance Recruitment.',
  description:
    'With deep domain focus across Banking, NBFCs, Insurance and Fintech, we help financial organisations build compliant, customer-centric and growth-ready teams — established in 2015.',
  overview: [
    'BFSI hiring demands more than generic screening. Every role intersects with customer trust, regulatory accuracy, turnaround expectations and long-term persistency.',
    'We partner closely with hiring leaders across retail banking, corporate lending, insurance distribution, claims, wealth advisory, collections and fintech operations to deliver thoughtfully screened shortlists.',
  ],
  pillars: [
    {
      title: 'Banking Recruitment',
      description: 'Retail banking, corporate banking, branch operations, relationship management, credit officers, loan processing and compliance.',
      to: '/industries/banking',
    },
    {
      title: 'Financial Services Recruitment',
      description: 'NBFC lending, wealth management, investment advisory, financial operations, treasury support and collections.',
      to: '/jobs?industry=Financial+Services',
    },
    {
      title: 'Insurance Recruitment',
      description: 'Life, health & general insurance sales, bancassurance, agency management, claims, underwriting and policy operations.',
      to: '/industries/insurance',
    },
    {
      title: 'Fintech Recruitment',
      description: 'Digital payments operations, KYC/AML compliance, merchant onboarding, risk review and product/customer support.',
      to: '/jobs?industry=Fintech',
    },
  ],
  challenges: [
    'Sourcing KYC/AML-aware and compliance-ready professionals quickly.',
    'Balancing sales energy with ethical, customer-first advisory standards.',
    'Filling regional branch and territory roles across metro and emerging cities.',
    'Improving joining reliability and reducing early-stage attrition.',
  ],
};

export const bankingPageDetail = {
  eyebrow: 'BFSI PRACTICE · BANKING',
  title: 'Dedicated recruitment for',
  highlight: 'Banking teams.',
  description:
    'From frontline branch roles to credit appraisal and compliance functions, we support retail, commercial and corporate banking teams across India.',
  areas: [
    { title: 'Retail Banking', description: 'Customer acquisition, account servicing, deposits and retail product advisory.' },
    { title: 'Corporate Banking', description: 'Commercial relationships, working capital coordination and institutional client servicing.' },
    { title: 'Branch Banking', description: 'Branch managers, teller/cash operations, audit readiness and daily service excellence.' },
    { title: 'Relationship Managers', description: 'Portfolio deepening, cross-selling with integrity, HNI/SME client management.' },
    { title: 'Credit Officers', description: 'Financial statement analysis, credit memos, risk assessment and underwriting.' },
    { title: 'Loan Processing', description: 'File scrutiny, disbursement coordination, legal/valuation tracking and turnaround control.' },
    { title: 'Operations', description: 'Clearing, NEFT/RTGS, reconciliations, documentation verification and back-office support.' },
    { title: 'Compliance', description: 'KYC/AML checks, suspicious transaction monitoring and regulatory audit readiness.' },
  ],
  roles: [
    'Relationship Manager – Retail & SME',
    'Branch Manager / Assistant Branch Manager',
    'Branch Operations Executive',
    'Credit Officer / Credit Analyst',
    'Loan Processing Officer',
    'KYC & AML Compliance Executive',
    'Corporate Banking Associate',
    'Collections & Recovery Officer',
  ],
};

export const insurancePageDetail = {
  eyebrow: 'BFSI PRACTICE · INSURANCE',
  title: 'Consultative hiring for',
  highlight: 'Insurance organisations.',
  description:
    'Supporting life, health and general insurers across distribution, bancassurance, agency networks, claims, underwriting and policy operations.',
  areas: [
    { title: 'Insurance Sales', description: 'Direct and consultative life, health and general insurance advisory teams.' },
    { title: 'Bancassurance', description: 'Branch-partnered managers who train bank teams and drive ethical protection sales.' },
    { title: 'Relationship Managers', description: 'Long-term policyholder servicing, renewals and portfolio persistency management.' },
    { title: 'Claims', description: 'Claim scrutiny, documentation verification, TPA coordination and fair settlement support.' },
    { title: 'Underwriting', description: 'Risk evaluation, proposal review, pricing guidelines and policy issuance accuracy.' },
    { title: 'Operations', description: 'Endorsements, policy servicing, renewal notices, compliance logs and back-office teams.' },
    { title: 'Agency Management', description: 'Recruiting, licensing, mentoring and activating high-trust advisor networks.' },
  ],
  roles: [
    'Bancassurance Sales Manager',
    'Agency Development Manager',
    'Insurance Sales Executive',
    'Key Account / Relationship Manager',
    'Claims Processing Officer',
    'Underwriting Associate',
    'Policy Operations Executive',
    'Renewal & Persistency Specialist',
  ],
};

export const coreServices: ServiceDetail[] = [
  {
    id: 'permanent-recruitment',
    number: '01',
    icon: 'UserCheck',
    title: 'Permanent Recruitment',
    tagline: 'Long-term full-time hiring across levels',
    description:
      'Structured sourcing, role-focused screening, interview coordination and offer follow-through to help you build stable, capable permanent teams.',
    benefits: [
      'Targeted shortlists matched to role requirements and culture',
      'Reduced hiring manager time spent screening unsuitable profiles',
      'Transparent communication through offer acceptance and joining',
    ],
    scenarios: [
      'Replacing a critical team member without disrupting operations',
      'Adding experienced relationship managers, accountants, or engineers',
      'Building core department capacity across growing locations',
    ],
    approach: 'We align closely on must-have skills, domain background, salary bands and notice periods before sourcing, screening every shortlisted candidate individually.',
  },
  {
    id: 'bulk-hiring',
    number: '02',
    icon: 'Users',
    title: 'Bulk Hiring',
    tagline: 'Scalable drives for multi-vacancy growth',
    description:
      'Coordinated batch sourcing and structured screening for branch launches, sales expansions, operations centres and multi-location hiring drives.',
    benefits: [
      'Consistent screening standards even at higher hiring volumes',
      'Coordinated interview scheduling to accelerate offer turnaround',
      'Broad outreach across entry-level, fresher and experienced pools',
    ],
    scenarios: [
      'Opening new bank branches, insurance units or retail stores',
      'Scaling field sales, collections, or customer support teams',
      'Recruiting fresher cohorts across regional hubs',
    ],
    approach: 'We establish a fast intake checklist, run structured multi-channel sourcing, batch-screen for communication and readiness, and share consolidated trackers.',
  },
  {
    id: 'executive-search',
    number: '03',
    icon: 'Award',
    title: 'Executive Search',
    tagline: 'Discreet outreach for senior leadership',
    description:
      'Research-driven, confidential headhunting for branch heads, regional managers, functional leads and experienced domain specialists.',
    benefits: [
      'Discreet employer representation during sensitive replacements',
      'Access to passive professionals not actively browsing job boards',
      'Deeper competency and leadership alignment checks',
    ],
    scenarios: [
      'Confidential leadership transitions and senior replacements',
      'Launching a new business vertical or regional territory',
      'Hiring niche BFSI credit, compliance, or wealth advisory leaders',
    ],
    approach: 'We map the relevant market segment, approach qualified professionals confidentially, evaluate track record and stakeholder fit, and guide offer alignment carefully.',
  },
  {
    id: 'contract-staffing',
    number: '04',
    icon: 'BriefcaseBusiness',
    title: 'Contract Staffing',
    tagline: 'Agile workforce capacity when priorities shift',
    description:
      'Flexible recruitment for fixed-term assignments, seasonal peaks, project rollouts and interim operational coverage across industries.',
    benefits: [
      'Faster deployment for time-sensitive business requirements',
      'Scalable capacity aligned to project duration and budgets',
      'Practical option to evaluate suitability for long-term needs',
    ],
    scenarios: [
      'Short-term audit, KYC remediation or documentation drives',
      'Temporary coverage during extended employee leave',
      'Pilot territory sales launches or software migration projects',
    ],
    approach: 'We clarify assignment scope, duration, compliance expectations and onboarding timelines upfront so both employers and contract professionals start aligned.',
  },
  {
    id: 'recruitment-consulting',
    number: '05',
    icon: 'Compass',
    title: 'Recruitment Consulting',
    tagline: 'Clarity on roles, processes and talent markets',
    description:
      'Practical advisory on job descriptions, indicative role benchmarking, interview design and hiring funnel bottlenecks to improve selection outcomes.',
    benefits: [
      'Clearer job briefs that attract stronger, more relevant applicants',
      'Actionable input on local talent availability and expectations',
      'Tighter interview loops that reduce candidate drop-offs',
    ],
    scenarios: [
      'Recurring vacancies that struggle to attract suitable profiles',
      'Organisations structuring hiring processes for new departments',
      'Refining BFSI role definitions and candidate evaluation criteria',
    ],
    approach: 'Drawing on our recruitment experience since 2015, we review your current role brief, selection stages and market feedback to recommend practical improvements.',
  },
];

export const recruitmentProcess = [
  {
    step: '01',
    title: 'Understand Hiring Requirements',
    description: 'We align with hiring managers on role scope, skills, domain experience, location, compensation range and timelines.',
  },
  {
    step: '02',
    title: 'Source Suitable Candidates',
    description: 'We reach relevant active and passive talent through curated networks, referrals and sector-aligned channels.',
  },
  {
    step: '03',
    title: 'Screen and Shortlist',
    description: 'Candidates are evaluated for role clarity, communication, relevant experience, expectations and availability.',
  },
  {
    step: '04',
    title: 'Coordinate Interviews',
    description: 'We share concise shortlists, streamline scheduling and keep feedback transparent for both parties.',
  },
  {
    step: '05',
    title: 'Selection and Onboarding',
    description: 'We support offer communication, notice-period engagement and joining coordination for a smooth start.',
  },
];

export const trustPillars = [
  {
    icon: 'CalendarCheck',
    title: 'Established in 2015',
    description: 'Over a decade of recruitment experience serving employers and professionals across industries.',
  },
  {
    icon: 'Landmark',
    title: 'BFSI Specialisation',
    description: 'Focused understanding of Banking, Financial Services, Insurance and Fintech roles and compliance expectations.',
  },
  {
    icon: 'Layers',
    title: 'Multi-Industry Capability',
    description: 'Flexible hiring support spanning 16 sectors — from corporate offices to industrial and remote teams.',
  },
  {
    icon: 'HeartHandshake',
    title: 'Human-Led Screening',
    description: 'Careful evaluation for real fit, transparent role details and honest communication on both sides.',
  },
];

/**
 * Top 15 Private BFSI & Insurance Partner Brands displayed in the slow horizontal marquee.
 *
 * All local logo files live inside `public/images/partners/` — replace any file or update
 * the `logo` path below anytime. Ensure you only display marks you are authorised to use.
 */
export const associatedPartners = [
  { id: 'hdfc-bank', name: 'HDFC Bank', short: 'HDFC', category: 'Private Banking', accent: '#004C8F', logo: '/images/partners/hdfc-bank.svg' },
  { id: 'lic-india', name: 'LIC of India', short: 'LIC', category: 'Life Insurance', accent: '#003A8F', logo: '/images/partners/lic-india.svg' },
  { id: 'icici-bank', name: 'ICICI Bank', short: 'ICICI', category: 'Private Banking', accent: '#F37021', logo: '/images/partners/icici-bank.svg' },
  { id: 'hdfc-life', name: 'HDFC Life', short: 'HDFC', category: 'Life Insurance', accent: '#004C8F', logo: '/images/partners/hdfc-life.svg' },
  { id: 'sbi-life', name: 'SBI Life Insurance', short: 'SBI', category: 'Life Insurance', accent: '#0072BC', logo: '/images/partners/sbi-life.svg' },
  { id: 'axis-bank', name: 'Axis Bank', short: 'AXIS', category: 'Private Banking', accent: '#97144D', logo: '/images/partners/axis-bank.svg' },
  { id: 'icici-lombard', name: 'ICICI Lombard', short: 'IL', category: 'General Insurance', accent: '#B02A30', logo: '/images/partners/icici-lombard.svg' },
  { id: 'kotak-bank', name: 'Kotak Mahindra Bank', short: 'KOTAK', category: 'Private Banking', accent: '#ED1C24', logo: '/images/partners/kotak-bank.svg' },
  { id: 'tata-aia', name: 'Tata AIA Life', short: 'AIA', category: 'Life Insurance', accent: '#004F9F', logo: '/images/partners/tata-aia.png' },
  { id: 'bajaj-finserv', name: 'Bajaj Finserv', short: 'BAJAJ', category: 'Financial Services', accent: '#0056A6', logo: '/images/partners/bajaj-finserv.svg' },
  { id: 'bajaj-allianz', name: 'Bajaj Allianz', short: 'BA', category: 'Insurance', accent: '#0056A6', logo: '/images/partners/bajaj-allianz.svg' },
  { id: 'indusind-bank', name: 'IndusInd Bank', short: 'IB', category: 'Private Banking', accent: '#8B1E2B', logo: '/images/partners/indusind-bank.svg' },
  { id: 'max-life', name: 'Max Life Insurance', short: 'MAX', category: 'Life Insurance', accent: '#1D428A', logo: '/images/partners/max-life.svg' },
  { id: 'star-health', name: 'Star Health Insurance', short: 'STAR', category: 'Health Insurance', accent: '#0A5EA8', logo: '/images/partners/star-health.svg' },
  { id: 'hdfc-ergo', name: 'HDFC ERGO', short: 'ERGO', category: 'General Insurance', accent: '#D71920', logo: '/images/partners/hdfc-ergo.png' },
];

/**
 * Testimonials displayed on the Home page.
 *
 * HOW TO CHANGE IMAGES:
 * - Option A: Replace the files inside `public/images/testimonials/` keeping the same filenames.
 * - Option B: Change the `image` path below to any new file in `public/images/testimonials/`
 *   (or an external image URL). Update `role`, `sector`, and `quote` anytime.
 */
export const sampleTestimonials = [
  {
    id: 'testimonial-1',
    label: 'Sample Placeholder · Employer Perspective',
    quote:
      'Sample feedback: Clear role intake, well-aligned shortlists and responsive coordination throughout our regional hiring cycle.',
    role: 'Hiring Manager (Illustrative)',
    sector: 'BFSI Sector',
    image: '/images/testimonials/testimonial-1.jpg',
    imageAlt: 'Portrait placeholder for hiring manager testimonial',
    initials: 'HM',
  },
  {
    id: 'testimonial-2',
    label: 'Sample Placeholder · Candidate Perspective',
    quote:
      'Sample feedback: Honest communication about the role expectations, salary band and interview timeline helped me prepare with confidence.',
    role: 'Banking Professional (Illustrative)',
    sector: 'Retail Banking',
    image: '/images/testimonials/testimonial-2.jpg',
    imageAlt: 'Portrait placeholder for banking professional testimonial',
    initials: 'BP',
  },
  {
    id: 'testimonial-3',
    label: 'Sample Placeholder · Employer Perspective',
    quote:
      'Sample feedback: A practical recruitment partner who understands how to screen both technical accuracy and customer-service readiness.',
    role: 'HR Team Member (Illustrative)',
    sector: 'Multi-Industry Client',
    image: '/images/testimonials/testimonial-3.jpg',
    imageAlt: 'Portrait placeholder for HR team member testimonial',
    initials: 'HR',
  },
];

export const insightArticles: InsightArticle[] = [
  {
    id: 'bfsi-career-opportunities',
    slug: 'bfsi-career-opportunities-india',
    category: 'BFSI Insights',
    title: 'BFSI Career Opportunities: Where Growth Roles Are Opening Up',
    readTime: '4 min read',
    datePublished: '2026-12-20',
    dateLabel: 'December 2026',
    excerpt:
      'An overview of demand across retail banking, SME credit, wealth advisory, insurance distribution and compliance operations.',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Modern financial district office buildings representing BFSI career growth',
    isDemo: true,
    content: [
      'Sample editorial article for website preview. India’s Banking, Financial Services and Insurance (BFSI) sector continues to create career pathways across both traditional branch networks and digital-first financial institutions.',
      'Professionals with customer empathy, digital fluency and comfort with compliance documentation stand out across relationship management, SME credit evaluation, bancassurance and operations roles.',
      'Whether entering the sector as a graduate or transitioning from adjacent sales and service industries, demonstrating structured follow-through and clear financial curiosity builds strong hiring momentum.',
    ],
  },
  {
    id: 'banking-recruitment-trends',
    slug: 'banking-recruitment-trends',
    category: 'Banking Trends',
    title: 'Banking Recruitment Trends: Compliance Readiness Meets Digital Fluency',
    readTime: '4 min read',
    datePublished: '2026-12-10',
    dateLabel: 'December 2026',
    excerpt:
      'Why hiring managers across retail, corporate and branch banking now weigh CRM discipline and KYC clarity alongside sales goals.',
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Clean modern banking corporate workplace interior',
    isDemo: true,
    content: [
      'Sample editorial article for website preview. Banking recruitment has evolved far beyond filling teller desks or pure cold-calling profiles.',
      'Hiring teams increasingly look for relationship managers and branch officers who combine consultative conversations with spotless KYC/AML documentation and digital CRM habits.',
      'Employers that share realistic compensation bands, structured onboarding expectations and focused interview loops consistently attract stronger long-term talent.',
    ],
  },
  {
    id: 'insurance-careers-guide',
    slug: 'building-a-career-in-insurance',
    category: 'Insurance Careers',
    title: 'Insurance Careers: Exploring Sales, Bancassurance, Claims & Underwriting',
    readTime: '3 min read',
    datePublished: '2026-11-28',
    dateLabel: 'November 2026',
    excerpt:
      'A closer look at the diverse career tracks inside life, health and general insurance beyond frontline policy sales.',
    image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Financial advisor reviewing insurance documents and planning notes',
    isDemo: true,
    content: [
      'Sample editorial article for website preview. Many job seekers associate insurance solely with field sales, overlooking stable analytical and operational roles across the industry.',
      'Bancassurance managers partner with bank branches on consultative protection planning, while claims officers and underwriters anchor risk accuracy, fair settlements and customer trust.',
      'Building domain credentials alongside strong communication opens steady progression into team leadership and specialist advisory positions.',
    ],
  },
  {
    id: 'skills-for-banking-jobs',
    slug: 'skills-required-for-banking-jobs',
    category: 'Career Advice',
    title: 'Essential Skills Required for Banking & Financial Services Jobs',
    readTime: '4 min read',
    datePublished: '2026-11-15',
    dateLabel: 'November 2026',
    excerpt:
      'Practical technical, regulatory and communication capabilities recruiters consistently screen for in BFSI candidates.',
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Professionals discussing banking skills during a workshop meeting',
    isDemo: true,
    content: [
      'Sample editorial article for website preview. Succeeding in banking requires a balanced mix of interpersonal clarity and operational precision.',
      'Core strengths include customer needs discovery, financial literacy, KYC/AML awareness, comfort with MS Excel and CRM platforms, ethical cross-selling and calm handling of documentation queries.',
      'Candidates can strengthen their resumes by highlighting specific workflows they managed, portfolio quality habits and measurable service outcomes.',
    ],
  },
  {
    id: 'rm-interview-preparation',
    slug: 'relationship-manager-interview-preparation',
    category: 'Career Advice',
    title: 'Relationship Manager Interview Preparation: Practical Tips & Questions',
    readTime: '5 min read',
    datePublished: '2026-10-30',
    dateLabel: 'October 2026',
    excerpt:
      'How to articulate portfolio building, customer retention, compliance habits and realistic business goals in your next interview.',
    image: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Candidate preparing confidently for a relationship manager interview',
    isDemo: true,
    content: [
      'Sample editorial article for website preview. Relationship Manager interviews focus on how you earn trust, sustain client portfolios and balance targets with compliant advisory.',
      'Prepare real examples using a clear Situation → Action → Outcome structure: how you retained a hesitant client, resolved a documentation bottleneck, or built referrals ethically.',
      'Ask thoughtful questions about branch geography, product mix, onboarding training and 90-day performance expectations to show mature role ownership.',
    ],
  },
  {
    id: 'fintech-career-opportunities',
    slug: 'fintech-career-opportunities',
    category: 'Fintech Careers',
    title: 'Fintech Career Opportunities: Operations, KYC Compliance & Growth Roles',
    readTime: '4 min read',
    datePublished: '2026-10-12',
    dateLabel: 'October 2026',
    excerpt:
      'How digital payments, lending platforms and wealth-tech firms blend traditional financial rigour with agile tech operations.',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Analytics dashboard reflecting digital fintech operations and risk monitoring',
    isDemo: true,
    content: [
      'Sample editorial article for website preview. Fintech organisations offer compelling opportunities for professionals who enjoy structured compliance paired with fast-moving digital products.',
      'In-demand functions span merchant onboarding, KYC/EDD review, fraud and risk monitoring, customer success, product operations and full-stack software engineering.',
      'Traditional BFSI professionals bringing strong audit trails and documentation discipline transition especially well into fintech compliance and operations teams.',
    ],
  },
];

export const faqCategories: FaqCategoryKey[] = [
  'Job Seekers',
  'Employers',
  'Recruitment Process',
  'Application and Resume',
  'General Questions',
];

export const allFaqs: FaqEntry[] = [
  // Job Seekers
  {
    category: 'Job Seekers',
    question: 'Do I need to create an account or log in to apply for jobs?',
    answer: 'No. Candidates can browse open vacancies and apply directly through the application form without creating an account or remembering a password.',
  },
  {
    category: 'Job Seekers',
    question: 'Do candidates pay any fee to apply through your agency?',
    answer: 'No legitimate placement process should ask candidates for upfront registration fees or job-guarantee payments. Please review our candidate fraud-awareness notice in the footer.',
  },
  {
    category: 'Job Seekers',
    question: 'Which industries and levels do you support for job seekers?',
    answer: 'We support roles across 16 industries with specialised depth in Banking, Financial Services, Insurance and Fintech — covering freshers through experienced managers.',
  },
  // Employers
  {
    category: 'Employers',
    question: 'How can our organisation submit a hiring requirement?',
    answer: 'Visit the Hire Talent page and complete the Hirer Enquiry Form with your company details, contact info and hiring requirements. You can also use direct call, email, or WhatsApp click-to-chat options once configured.',
  },
  {
    category: 'Employers',
    question: 'Will the website automatically send WhatsApp and email alerts right now?',
    answer: 'In this preview build, automatic notifications await deployment of the lightweight Cloudflare Worker connected to your Email Provider and WhatsApp Business Cloud API. No fake notifications are claimed in demo mode.',
  },
  {
    category: 'Employers',
    question: 'Can you handle both single specialist roles and bulk hiring drives?',
    answer: 'Yes. We support permanent recruitment, bulk hiring, executive search, contract staffing and recruitment consulting across industries and BFSI functions.',
  },
  // Recruitment Process
  {
    category: 'Recruitment Process',
    question: 'What are the steps in your recruitment process?',
    answer: 'Our five-step process covers: (1) Understand Hiring Requirements, (2) Source Suitable Candidates, (3) Screen and Shortlist, (4) Coordinate Interviews, and (5) Selection and Onboarding.',
  },
  {
    category: 'Recruitment Process',
    question: 'How are candidates screened before shortlisting?',
    answer: 'Each profile is reviewed against the actual role brief for relevant domain skills, communication clarity, experience alignment, location readiness and expectations.',
  },
  // Application and Resume
  {
    category: 'Application and Resume',
    question: 'What resume file formats and sizes are accepted?',
    answer: 'The application form accepts PDF, DOC and DOCX files up to 5 MB. Clear filenames such as FirstName_LastName_Role.pdf are recommended.',
  },
  {
    category: 'Application and Resume',
    question: 'Does the current preview form send my resume to the CRM?',
    answer: 'No. In demo mode, your form inputs and resume file are validated locally inside your browser only. Live submission will be enabled after the official CRM Add Candidate and Resume Upload APIs are connected.',
  },
  // General Questions
  {
    category: 'General Questions',
    question: 'When was the agency established?',
    answer: 'The agency was established in 2015 and provides multi-industry recruitment services with strong specialisation in BFSI.',
  },
  {
    category: 'General Questions',
    question: 'Are the job listings and testimonials on this site live?',
    answer: 'No. Current job cards, insight articles and testimonial blocks are clearly marked demo/sample preview content until the live CRM Get Jobs API and verified company content are connected.',
  },
];
