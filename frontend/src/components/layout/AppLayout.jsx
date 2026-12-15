import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ArrowLeftRight, BarChart3, Settings, LogOut, Menu, X } from 'lucide-react';
import Logo from './Logo.jsx';
import MockBanner from './MockBanner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/movements', label: 'Stock Movements', icon: ArrowLeftRight },
  { to: '/sales', label: 'Sales Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const current = nav.find((n) => pathname.startsWith(n.to))?.label ?? 'StockSmart';

  useEffect(() => setOpen(false), [pathname]); // close drawer after navigating

  return (
    <div className="app">
      <div className={`scrim ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-top">
          <Logo />
          <button className="icon-btn only-mobile" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav>
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={19} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="profile">
          <div className="avatar">{initials(user.name)}</div>
          <div className="profile-text">
            <strong>{user.name}</strong>
            <span>{user.shopName}</span>
          </div>
          <button className="icon-btn" onClick={logout} aria-label="Log out" title="Log out"><LogOut size={18} /></button>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <button className="icon-btn only-mobile" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <h1>{current}</h1>
          <div className="topbar-shop">{user.shopName}</div>
        </header>
        <main className="page"><MockBanner /><Outlet /></main>
      </div>
    </div>
  );
}
