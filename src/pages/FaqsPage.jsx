import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, { buildBreadcrumbSchema } from '../components/common/Seo.jsx';
import FaqAccordion from '../components/FaqAccordion.jsx';
import { allFaqs, faqCategories } from '../data/siteContent.ts';

export default function FaqsPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const visibleCategories =
    selectedCategory === 'All'
      ? faqCategories
      : faqCategories.filter((cat) => cat === selectedCategory);

  return (
    <>
      <Seo
        title="Frequently Asked Questions"
        description="Answers for job seekers and employers covering our recruitment process, applications, resumes, BFSI hiring and general questions."
        canonicalPath="/faqs"
        jsonLd={[
          buildBreadcrumbSchema([
            { label: 'Home', to: '/' },
            { label: 'FAQs', to: '/faqs' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="HELP & FAQS"
        title="Frequently asked"
        highlight="questions."
        description="Find straightforward answers for job seekers, employers, recruitment steps, applications and resume submissions."
        breadcrumbs={[{ label: 'FAQs' }]}
      />

      <section className="section">
        <div className="container">
          <div className="category-pills" style={{ marginBottom: 34 }} role="tablist" aria-label="FAQ categories">
            {['All', ...faqCategories].map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                className={`category-pill ${selectedCategory === cat ? 'pill-active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {visibleCategories.map((cat) => (
            <div key={cat} className="faq-section-block">
              <h2>{cat}</h2>
              <FaqAccordion items={allFaqs.filter((item) => item.category === cat)} />
            </div>
          ))}
        </div>
      </section>

      <section className="candidate-cta">
        <div className="container candidate-cta-inner">
          <div>
            <span className="eyebrow">STILL HAVE A QUESTION?</span>
            <h2>
              We&apos;re happy to <em>help you directly.</em>
            </h2>
            <p>Reach out with your candidate or employer enquiry anytime.</p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/contact-us" className="button button-orange">
              Contact Us <ArrowRight size={16} />
            </Link>
            <Link to="/hire-talent" className="outline-button cta-outline-btn">
              Hire Talent
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
