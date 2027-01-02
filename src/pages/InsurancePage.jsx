import React from 'react';
import IndustryVerticalLayout from '../components/industries/IndustryVerticalLayout.jsx';
import { insurancePageDetail } from '../data/siteContent.ts';

export default function InsurancePage() {
  return (
    <IndustryVerticalLayout
      seoTitle="Insurance Recruitment"
      seoDescription="Insurance recruitment for sales, bancassurance, relationship managers, claims, underwriting, operations and agency management teams."
      canonicalPath="/industries/insurance"
      eyebrow={insurancePageDetail.eyebrow}
      title={insurancePageDetail.title}
      highlight={insurancePageDetail.highlight}
      description={insurancePageDetail.description}
      breadcrumbLabel="Insurance"
      overview={[
        'Life, health and general insurance organisations depend on trustworthy advisors, collaborative bancassurance partners and thorough operational specialists.',
        'We source screened talent across distribution, agency networks, claims, underwriting and policy servicing functions.',
      ]}
      areas={insurancePageDetail.areas}
      roles={insurancePageDetail.roles}
      challenges={[
        'Identifying consultative sales leaders focused on persistency and customer trust',
        'Coordinating multi-branch bancassurance and agency development hires',
        'Sourcing detail-oriented claims and underwriting analysts',
      ]}
      jobsFilterIndustry="Insurance"
    />
  );
}
