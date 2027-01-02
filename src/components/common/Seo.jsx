import { useEffect } from 'react';
import { siteConfig } from '../../config/siteConfig.ts';

const setMetaTag = (attr, key, content) => {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const setCanonical = (href) => {
  if (!href) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

/**
 * Lightweight SEO head manager for client-rendered React Router routes.
 * Injects title, meta description, canonical URL, Open Graph tags, robots directives,
 * and clean JSON-LD structured data blocks.
 *
 * NOTE: Never pass `JobPosting` schema for demo/mock jobs!
 */
export default function Seo({
  title,
  description,
  canonicalPath = '/',
  noIndex = false,
  ogType = 'website',
  ogImage = '',
  jsonLd = [],
}) {
  const fullTitle = title
    ? `${title} | ${siteConfig.brandName}`
    : `${siteConfig.brandName} | Connecting the Right Talent with the Right Opportunities`;
  const canonicalUrl = `${siteConfig.siteUrl.replace(/\/$/, '')}${canonicalPath}`;

  useEffect(() => {
    document.title = fullTitle;
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', noIndex ? 'noindex, follow' : 'index, follow');
    setCanonical(canonicalUrl);

    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:url', canonicalUrl);
    if (ogImage) {
      setMetaTag('property', 'og:image', ogImage);
    }

    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', description);

    if (siteConfig.analytics.gscVerification) {
      setMetaTag('name', 'google-site-verification', siteConfig.analytics.gscVerification);
    }

    // Remove previously injected route-specific structured data
    document.head
      .querySelectorAll('script[data-seo-jsonld="true"]')
      .forEach((node) => node.remove());

    const schemas = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : [jsonLd].filter(Boolean);
    schemas.forEach((schema) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.seoJsonld = 'true';
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    });

    return () => {
      document.head
        .querySelectorAll('script[data-seo-jsonld="true"]')
        .forEach((node) => node.remove());
    };
  }, [fullTitle, description, canonicalUrl, noIndex, ogType, ogImage, JSON.stringify(jsonLd)]);

  return null;
}

export const buildOrganizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: siteConfig.brandName,
  url: siteConfig.siteUrl,
  foundingDate: String(siteConfig.establishedYear),
  description:
    'Indian recruitment agency established in 2015 providing multi-industry hiring with strong specialisation in BFSI (Banking, Financial Services and Insurance).',
});

export const buildWebSiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: siteConfig.brandName,
  url: siteConfig.siteUrl,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${siteConfig.siteUrl.replace(/\/$/, '')}/jobs?keyword={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
});

export const buildBreadcrumbSchema = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: item.label,
    item: `${siteConfig.siteUrl.replace(/\/$/, '')}${item.to || ''}`,
  })),
});

export const buildArticleSchema = (article) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: article.title,
  description: article.excerpt,
  image: article.image,
  datePublished: article.datePublished,
  author: { '@type': 'Organization', name: siteConfig.brandName },
  publisher: { '@type': 'Organization', name: siteConfig.brandName },
});

/**
 * Generates JobPosting JSON-LD strictly for genuine, active, non-demo vacancies.
 * Returns null for demo listings so search engines never index sample data.
 */
export const buildJobPostingSchema = (job) => {
  if (!job || job.isDemo || !job.isActive) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    datePosted: job.datePosted,
    employmentType: job.employmentType.toUpperCase().replace('-', '_'),
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company || siteConfig.brandName,
    },
    jobLocation:
      job.workMode === 'Remote'
        ? { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'IN' } }
        : {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              addressLocality: job.city,
              addressCountry: 'IN',
            },
          },
    jobLocationType: job.workMode === 'Remote' ? 'TELECOMMUTE' : undefined,
  };
};
