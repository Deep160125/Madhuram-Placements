import React from 'react';
import IndustryVerticalLayout from '../components/industries/IndustryVerticalLayout.jsx';
import { bfsiPageDetail } from '../data/siteContent.ts';

export default function BfsiPage() {
  return (
    <IndustryVerticalLayout
      seoTitle="BFSI Recruitment Agency"
      seoDescription="Specialised BFSI recruitment across Banking, Financial Services, Insurance and Fintech — retail banking, credit, bancassurance, claims, KYC and wealth roles."
      canonicalPath="/industries/bfsi"
      eyebrow={bfsiPageDetail.eyebrow}
      title={bfsiPageDetail.title}
      highlight={bfsiPageDetail.highlight}
      description={bfsiPageDetail.description}
      breadcrumbLabel="BFSI"
      overview={bfsiPageDetail.overview}
      pillars={bfsiPageDetail.pillars}
      challenges={bfsiPageDetail.challenges}
      jobsFilterIndustry="BFSI"
      showBfsiChips
    />
  );
}
