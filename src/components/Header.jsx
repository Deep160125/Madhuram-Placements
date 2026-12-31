import React, { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import Brand from './Brand.jsx';

const navLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/industries', label: 'Industries' },
  { to: '/jobs', label: 'Find jobs' },
  { to: '/candidates', label: 'Candidates' },
  { to: '/insights', label: 'Insights' },
  { to: '/contact', label: 'Contact' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const close = () => setOpen(false);

  return (
    <header className="header">
      <div className="container nav-wrap">
        <Brand onClick={close} />
        <button
          type="button"
          className="mobile-menu"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? 'nav nav-open' : 'nav'} aria-label="Primary navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={close}
              className={({ isActive }) => (isActive ? 'nav-active' : undefined)}
            >
              {item.label}
            </NavLink>
          ))}
          <Link className="nav-cta" to="/employers" onClick={close}>
            Hire talent <ArrowUpRight size={15} />
          </Link>
        </nav>
      </div>
    </header>
  );
}
