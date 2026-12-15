import { PackageCheck, BellRing, ReceiptIndianRupee } from 'lucide-react';
import Logo from './Logo.jsx';

const points = [
  { icon: PackageCheck, title: 'Know what you have', text: 'Every product, every unit, always up to date.' },
  { icon: BellRing, title: 'Never run out of fast sellers', text: 'Low-stock alerts before the shelf is empty.' },
  { icon: ReceiptIndianRupee, title: 'See what your stock is worth', text: 'Cost, GST and profit worked out for you.' },
];

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth-aside">
        <Logo />
        <div className="auth-pitch">
          <h2>Inventory for small shops, without the notebook.</h2>
          <ul>
            {points.map(({ icon: Icon, title: t, text }) => (
              <li key={t}>
                <span className="icon-tile"><Icon size={20} /></span>
                <div><strong>{t}</strong><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-mobile-logo"><Logo /></div>
          <h1>{title}</h1>
          <p className="subtitle">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </main>
    </div>
  );
}
