import React, { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, User, X } from 'lucide-react';
import Brand from './Brand.jsx';
import { useAuth } from '../context/AuthContext.tsx';

const navLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/about-us', label: 'About Us' },
  { to: '/services', label: 'Services' },
  { to: '/industries', label: 'Industries' },
  { to: '/jobs', label: 'Find Jobs' },
  { to: '/insights', label: 'Insights' },
  { to: '/contact-us', label: 'Contact Us' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { isAuthenticated, isAdmin } = useAuth();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const close = () => setOpen(false);
  const accountTarget = isAdmin ? '/admin' : isAuthenticated ? '/profile' : '/login';

  return (
    <header className="header">
      <div className="container nav-wrap">
        <Brand onClick={close} />
        <button
          type="button"
          className="mobile-menu"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          aria-controls="primary-navigation"
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="primary-navigation"
          className={open ? 'nav nav-open' : 'nav'}
          aria-label="Primary navigation"
        >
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
          <Link className="account-nav-pill" to={accountTarget} onClick={close}>
            <User size={14} /> {isAuthenticated ? 'Account' : 'Login'}
          </Link>
          <Link className="nav-cta" to="/hire-talent" onClick={close}>
            Hire Talent <ArrowUpRight size={15} />
          </Link>
        </nav>
      </div>
    </header>
  );
}
