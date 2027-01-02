import React from 'react';
import IndustryVerticalLayout from '../components/industries/IndustryVerticalLayout.jsx';
import { bankingPageDetail } from '../data/siteContent.ts';

export default function BankingPage() {
  return (
    <IndustryVerticalLayout
      seoTitle="Banking Recruitment"
      seoDescription="Recruitment across retail banking, corporate banking, branch banking, relationship managers, credit officers, loan processing, operations and compliance."
      canonicalPath="/industries/banking"
      eyebrow={bankingPageDetail.eyebrow}
      title={bankingPageDetail.title}
      highlight={bankingPageDetail.highlight}
      description={bankingPageDetail.description}
      breadcrumbLabel="Banking"
      overview={[
        'Banking hiring requires dependable professionals who understand customer relationships, credit discipline and regulatory compliance equally well.',
        'We support private, retail and commercial banking institutions with screened shortlists across frontline branch, lending, operations and compliance teams.',
      ]}
      areas={bankingPageDetail.areas}
      roles={bankingPageDetail.roles}
      challenges={[
        'Matching compliance-aware candidates to customer-facing branch targets',
        'Sourcing analytical credit and SME underwriting specialists',
        'Supporting regional hiring across emerging Indian cities',
      ]}
      jobsFilterIndustry="Banking"
    />
  );
}
