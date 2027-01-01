const DEFAULT_KEYWORDS = [
  'Madhuram Jobs',
  'placement consultancy',
  'recruitment agency',
  'jobs in Vadodara',
  'jobs in Ahmedabad',
  'jobs in Surat',
  'jobs in Anand',
  'Gujarat jobs',
  'remote jobs India',
  'career partners',
  'hiring partner',
  'permanent recruitment',
  'contract staffing',
  'fresher jobs',
  'experienced jobs',
  'banking and finance jobs',
  'insurance jobs',
  'IT jobs',
  'sales and marketing jobs',
  'HR jobs',
  'manufacturing operations jobs',
  'talent acquisition Gujarat',
];

export const defaultSeoMeta = {
  title: 'Madhuram Jobs | Placement Consultancy & Jobs in Gujarat',
  description:
    'Madhuram Jobs is a recruitment and placement consultancy in Vadodara, Gujarat connecting job seekers and employers across Ahmedabad, Surat, Anand and remote India in Banking, Insurance, IT, Sales, HR and Manufacturing.',
  keywords: DEFAULT_KEYWORDS.join(', '),
  robots: 'index, follow',
};

export const routeSeoMeta = {
  '/': defaultSeoMeta,
  '/about': {
    title: 'About Madhuram Jobs | Recruitment Consultancy in Vadodara, Gujarat',
    description:
      'Learn about Madhuram Jobs, our people-first recruitment philosophy, core values and 5-step hiring process serving Vadodara, Ahmedabad, Surat, Anand and remote India.',
    keywords:
      'about Madhuram Jobs, placement consultancy Vadodara, recruitment firm Gujarat, people-first hiring, recruitment process, talent partners Ahmedabad Surat Anand',
    robots: 'index, follow',
  },
  '/services': {
    title: 'Recruitment & Staffing Services | Madhuram Jobs',
    description:
      'Permanent recruitment, mid and senior search, volume and fresher hiring, contract staffing, role advisory and onboarding support tailored for growing businesses in Gujarat.',
    keywords:
      'recruitment services Gujarat, permanent recruitment, executive search Vadodara, mid senior hiring, bulk hiring, campus fresher hiring, contract staffing India, contingency hiring, talent mapping',
    robots: 'index, follow',
  },
  '/industries': {
    title: 'Industries We Serve | BFSI, IT, Sales, HR & Manufacturing Jobs',
    description:
      'Explore sector-focused recruitment across Banking & Finance, Insurance, IT & Technology, Sales & Marketing, HR & Administration, and Manufacturing & Operations.',
    keywords:
      'banking and finance recruitment, insurance jobs Gujarat, IT recruitment Vadodara, sales and marketing jobs, HR recruitment agency, manufacturing operations jobs, supply chain staffing Gujarat',
    robots: 'index, follow',
  },
  '/jobs': {
    title: 'Open Jobs in Gujarat & Remote India | Madhuram Jobs',
    description:
      'Browse and filter open job opportunities in Vadodara, Ahmedabad, Surat, Anand and remote India across Banking, Insurance, IT, Sales, HR and Manufacturing.',
    keywords:
      'open jobs Gujarat, job vacancies Vadodara, jobs in Ahmedabad, jobs in Surat, jobs in Anand, remote jobs India, fresher vacancies Gujarat, full-time jobs, contract jobs, latest job openings',
    robots: 'index, follow',
  },
  '/candidates': {
    title: 'Candidate Hub & Registration | Madhuram Jobs',
    description:
      'Register your resume, explore career tips and apply for verified opportunities across Gujarat and remote India with transparent guidance from Madhuram Jobs.',
    keywords:
      'candidate registration, submit resume Gujarat, job seeker hub, fresher job registration, career guidance, interview preparation, job placement Vadodara, find a job Gujarat',
    robots: 'index, follow',
  },
  '/employers': {
    title: 'Hire Talent & Submit a Job Order | Madhuram Jobs',
    description:
      'Employers and hiring teams can submit job orders directly to Madhuram Jobs for pre-screened candidates across Banking, Insurance, IT, Sales, HR and Manufacturing.',
    keywords:
      'hire talent Gujarat, submit job order, employer hiring services, recruitment agency for employers, staffing partner Vadodara, confidential search Gujarat, hire staff Ahmedabad Surat',
    robots: 'index, follow',
  },
  '/insights': {
    title: 'Career Advice, Hiring Guides & Gujarat Salary Guide | Madhuram Jobs',
    description:
      'Read practical hiring guides, resume checklists, interview preparation tips, Gujarat hiring trends and indicative salary benchmarks across core sectors.',
    keywords:
      'Gujarat hiring trends, salary guide Gujarat, resume checklist, interview tips, career advice India, hiring guide employers, salary benchmark Vadodara Ahmedabad Surat, BFSI IT salaries',
    robots: 'index, follow',
  },
  '/contact': {
    title: 'Contact Madhuram Jobs | Vadodara, Gujarat Placement Consultancy',
    description:
      'Get in touch with Madhuram Jobs in Vadodara, Gujarat for candidate enquiries, hiring partnerships, campus drives or general recruitment support.',
    keywords:
      'contact Madhuram Jobs, placement consultancy contact Vadodara, recruitment office Gujarat, hiring enquiry, candidate support, career consultant Vadodara',
    robots: 'index, follow',
  },
  '/privacy': {
    title: 'Privacy Policy & Terms of Use | Madhuram Jobs',
    description:
      'Review the privacy policy, candidate data handling notes and terms of use for Madhuram Jobs.',
    keywords:
      'Madhuram Jobs privacy policy, terms of use, candidate data privacy, recruitment data protection',
    robots: 'index, follow',
  },
};

export const notFoundSeoMeta = {
  title: 'Page Not Found | Madhuram Jobs',
  description: 'The requested page could not be found on Madhuram Jobs.',
  keywords: 'Madhuram Jobs, page not found',
  robots: 'noindex, follow',
};

export function buildJobSeoMeta(job) {
  if (!job) return notFoundSeoMeta;
  const skillList = Array.isArray(job.skills) ? job.skills.slice(0, 6) : [];
  const keywords = [
    job.title,
    `${job.title} ${job.city}`,
    `${job.industry} jobs`,
    `jobs in ${job.city}`,
    job.workMode,
    job.type,
    ...skillList,
    'Madhuram Jobs',
  ].join(', ');

  return {
    title: `${job.title} in ${job.city} | Madhuram Jobs`,
    description: `${job.title} (${job.experience}, ${job.workMode}, ${job.salary}) in ${job.location} for ${job.industry}. ${job.description}`,
    keywords,
    robots: 'index, follow',
  };
}
