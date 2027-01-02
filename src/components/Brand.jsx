import React from 'react';
import { Link } from 'react-router-dom';
import { brandInfo } from '../data/siteData.js';

export default function Brand({ light = false, onClick }) {
  return (
    <Link
      className={`brand ${light ? 'brand-light' : ''}`}
      to="/"
      onClick={onClick}
      aria-label={`${brandInfo.name} home`}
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
