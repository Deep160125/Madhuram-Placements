import React from 'react';
import { Link } from 'react-router-dom';
import { BriefcaseBusiness } from 'lucide-react';
import { brandInfo } from '../data/siteData.js';

export default function Brand({ light = false, onClick }) {
  return (
    <Link
      className={`brand ${light ? 'brand-light' : ''}`}
      to="/"
      onClick={onClick}
      aria-label={`${brandInfo.name} home`}
    >
      <span className="brand-mark">
        <BriefcaseBusiness size={21} />
      </span>
      <span>
        <b>{brandInfo.name}</b>
        <small>{brandInfo.tagline}</small>
      </span>
    </Link>
  );
}
