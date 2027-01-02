import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Info, X } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import Seo, {
  buildArticleSchema,
  buildBreadcrumbSchema,
} from '../components/common/Seo.jsx';
import { insightArticles } from '../data/siteContent.ts';

const categories = [
  'All',
  'BFSI Insights',
  'Banking Trends',
  'Insurance Careers',
  'Career Advice',
  'Fintech Careers',
];

export default function InsightsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [category, setCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState(null);

  useEffect(() => {
    const slug = searchParams.get('article');
    if (slug) {
      const found = insightArticles.find((a) => a.slug === slug || a.id === slug);
      if (found) setActiveArticle(found);
    }
  }, [searchParams]);

  const closeArticle = () => {
    setActiveArticle(null);
    if (searchParams.has('article')) {
      searchParams.delete('article');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const filtered =
    category === 'All'
      ? insightArticles
      : insightArticles.filter((a) => a.category === category);

  const schemas = [
    buildBreadcrumbSchema([
      { label: 'Home', to: '/' },
      { label: 'Insights', to: '/insights' },
    ]),
    ...(activeArticle ? [buildArticleSchema(activeArticle)] : []),
  ];

  return (
    <>
      <Seo
        title={activeArticle ? activeArticle.title : 'Insights & Career Guides'}
        description="Sample articles covering BFSI career opportunities, banking recruitment trends, insurance careers, essential banking skills, RM interview prep and fintech careers."
        canonicalPath="/insights"
        ogType={activeArticle ? 'article' : 'website'}
        jsonLd={schemas}
      />

      <PageHero
        eyebrow="INSIGHTS · SAMPLE EDITORIAL CONTENT"
        title="BFSI perspectives &"
        highlight="career guides."
        description="Explore sample articles on banking trends, insurance careers, relationship manager interviews and fintech opportunities."
        breadcrumbs={[{ label: 'Insights' }]}
      />

      <section className="section">
        <div className="container">
          <div className="demo-banner" style={{ marginBottom: 24 }}>
            <Info size={16} />
            <span>
              <strong>Sample Content Notice:</strong> All articles below are clearly labelled demo editorial placeholders demonstrating the blog layout and Article schema structure.
            </span>
          </div>

          <div className="section-heading insights-heading">
            <div>
              <span className="eyebrow">RESOURCE LIBRARY</span>
              <h2>
                Featured sample <em>articles.</em>
              </h2>
            </div>
            <div className="category-pills" role="tablist" aria-label="Filter articles">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  className={`category-pill ${category === cat ? 'pill-active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="insights-grid insights-grid-3">
            {filtered.map((article) => (
              <article key={article.id} className="insight-card">
                <div className="insight-img">
                  <img
                    src={article.image}
                    alt={article.imageAlt}
                    loading="lazy"
                    width="900"
                    height="540"
                  />
                  <span className="insight-tag">{article.category}</span>
                </div>
                <div className="insight-body">
                  <div className="insight-meta">
                    <BookOpen size={13} /> {article.readTime} · {article.dateLabel} · Sample
                  </div>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setActiveArticle(article)}
                  >
                    Read article <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {activeArticle && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => e.target === e.currentTarget && closeArticle()}
        >
          <div className="modal article-modal" role="dialog" aria-modal="true" aria-labelledby="article-modal-title">
            <button type="button" className="modal-close" onClick={closeArticle} aria-label="Close article">
              <X />
            </button>
            <div className="article-modal-img">
              <img src={activeArticle.image} alt={activeArticle.imageAlt} />
            </div>
            <span className="eyebrow">
              {activeArticle.category} · {activeArticle.readTime} · SAMPLE ARTICLE
            </span>
            <h2 id="article-modal-title">{activeArticle.title}</h2>
            <p className="article-date">Published {activeArticle.dateLabel} (Preview placeholder)</p>
            <div className="article-content">
              {activeArticle.content.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
            <div className="article-modal-footer">
              <Link to="/jobs" className="button button-orange" onClick={closeArticle}>
                Browse Open Jobs <ArrowRight size={15} />
              </Link>
              <Link to="/hire-talent" className="outline-button" onClick={closeArticle}>
                Hire Talent
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
