import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { brandInfo } from '../data/siteData.js';

export default function Brand({ light = false, onClick }) {
  const { pathname } = useLocation();

  const handleClick = (e) => {
    onClick?.(e);
    if (pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <Link
      className={`brand ${light ? 'brand-light' : ''}`}
      to="/"
      onClick={handleClick}
      aria-label={`${brandInfo.name} — Go to Home`}
      title="Go to Home"
    >
      <span className="brand-logo-wrap">
        <img
          className="brand-logo"
          src="/favicon/OIP.jpg"
          alt={brandInfo.name}
          width="168"
          height="52"
        />
      </span>
    </Link>
  );
}
