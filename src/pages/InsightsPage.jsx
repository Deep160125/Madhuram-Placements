import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Info, X } from 'lucide-react';
import PageHero from '../components/PageHero.jsx';
import CtaBanner from '../components/CtaBanner.jsx';
import { insightsArticles, salaryBenchmarks } from '../data/siteData.js';

const categories = ['All', 'Market Snapshot', 'Career Advice', 'Hiring Guide'];

export default function InsightsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [category, setCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState(null);

  useEffect(() => {
    const articleId = searchParams.get('article');
    if (articleId) {
      const found = insightsArticles.find((a) => a.id === articleId);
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

  const filteredArticles =
    category === 'All'
      ? insightsArticles
      : insightsArticles.filter((a) => a.category === category);

  return (
    <>
      <PageHero
        eyebrow="INSIGHTS & RESOURCES"
        title="Market notes, career guides &"
        highlight="hiring playbooks."
        description="Inspired by leading talent consultancies, our resource hub brings together practical advice for job seekers, hiring guides for managers and indicative regional salary bands."
        breadcrumbs={[{ label: 'Insights' }]}
      />

      {/* Articles Section */}
      <section className="section">
        <div className="container">
          <div className="section-heading insights-heading">
            <div>
              <span className="eyebrow">THOUGHT LEADERSHIP</span>
              <h2>
                Featured articles &amp; <em>guides.</em>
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

          <div className="insights-grid insights-grid-2">
            {filteredArticles.map((article) => (
              <article key={article.id} className="insight-card insight-card-clickable">
                <div className="insight-img">
                  <img src={article.image} alt={article.title} />
                  <span className="insight-tag">{article.category}</span>
                </div>
                <div className="insight-body">
                  <div className="insight-meta">
                    <BookOpen size={13} /> {article.readTime} · {article.date}
                  </div>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setActiveArticle(article)}
                  >
                    Read full article <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Indicative Salary Benchmark Table */}
      <section className="section soft-bg" id="salary-guide">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SALARY SNAPSHOT · GUJARAT &amp; REMOTE</span>
              <h2>
                Indicative compensation <em>ranges.</em>
              </h2>
              <p>A quick benchmark across common roles we recruit for.</p>
            </div>
            <Link to="/employers" className="outline-button">
              Discuss role budgeting
            </Link>
          </div>

          <div className="salary-table-wrap">
            <table className="salary-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Sector</th>
                  <th>Entry (0–2 yrs)</th>
                  <th>Mid (2–5 yrs)</th>
                  <th>Senior (5+ yrs)</th>
                </tr>
              </thead>
              <tbody>
                {salaryBenchmarks.map((row) => (
                  <tr key={row.role}>
                    <td><b>{row.role}</b></td>
                    <td>{row.sector}</td>
                    <td>{row.junior}</td>
                    <td className="salary-highlight">{row.mid}</td>
                    <td>{row.senior}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="table-disclaimer">
            <Info size={14} />
            <span>
              Illustrative preview ranges only. Actual compensation depends on organisation size, exact location, candidate experience, incentives and live market demand.
            </span>
          </p>
        </div>
      </section>

      <CtaBanner
        eyebrow="PUT INSIGHTS INTO ACTION"
        title="Ready to make your"
        highlight="next move?"
        description="Browse open opportunities or submit a hiring requirement to start a conversation."
        secondaryLabel="Hire talent"
        secondaryTo="/employers"
      />

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => e.target === e.currentTarget && closeArticle()}
        >
          <div className="modal article-modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={closeArticle} aria-label="Close article">
              <X />
            </button>
            <div className="article-modal-img">
              <img src={activeArticle.image} alt={activeArticle.title} />
            </div>
            <span className="eyebrow">{activeArticle.category} · {activeArticle.readTime}</span>
            <h2>{activeArticle.title}</h2>
            <p className="article-date">Published {activeArticle.date}</p>
            <div className="article-content">
              {activeArticle.content.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
            <div className="article-modal-footer">
              <Link to="/jobs" className="button button-orange" onClick={closeArticle}>
                Browse open roles <ArrowRight size={15} />
              </Link>
              <Link to="/employers" className="outline-button" onClick={closeArticle}>
                Hiring for your team?
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
