import { Link } from 'react-router-dom';
import { Package, Layers, IndianRupee, TrendingUp, AlertTriangle, ShoppingCart, Info, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { formatINR, formatNumber } from '../utils/format.js';

// PLACEHOLDER VALUES ONLY. Replace with GET /api/dashboard/stats when that endpoint exists.
// Money is in paise, as the backend will store it.
const SAMPLE = {
  totalProducts: 0,
  totalUnits: 0,
  stockValue: 0,
  totalProfit: 0,
  lowStock: 0,
  unitsSold7d: 0,
};

const cards = [
  { key: 'totalProducts', label: 'Total Products', icon: Package, fmt: formatNumber },
  { key: 'totalUnits', label: 'Units in Stock', icon: Layers, fmt: formatNumber },
  { key: 'stockValue', label: 'Stock Value (at cost)', icon: IndianRupee, fmt: formatINR },
  { key: 'totalProfit', label: 'Total Profit', icon: TrendingUp, fmt: formatINR },
  { key: 'lowStock', label: 'Low Stock Products', icon: AlertTriangle, fmt: formatNumber, tone: 'warn' },
  { key: 'unitsSold7d', label: 'Units Sold, Last 7 Days', icon: ShoppingCart, fmt: formatNumber },
];

const steps = [
  { to: '/products', title: 'Add your products', text: 'Name, SKU, category, price and low-stock level.' },
  { to: '/movements', title: 'Record stock coming in', text: 'Log purchases with their unit cost.' },
  { to: '/sales', title: 'Track every sale', text: 'GST and profit are calculated per sale.' },
];

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <>
      <section className="hero">
        <div>
          <h2>Hello, {user.name.split(' ')[0]} 👋</h2>
          <p>Here is how {user.shopName} is doing.</p>
        </div>
      </section>

      <div className="alert info" role="note">
        <Info size={18} />
        <span><strong>Sample data.</strong> These figures are placeholders. Live numbers will appear once the inventory and dashboard APIs are connected.</span>
      </div>

      <section className="stats">
        {cards.map(({ key, label, icon: Icon, fmt, tone }) => (
          <article className="stat" key={key}>
            <span className={`icon-tile ${tone || ''}`}><Icon size={22} /></span>
            <div>
              <p className="stat-label">{label}</p>
              <p className="stat-value">{fmt(SAMPLE[key])}</p>
            </div>
            <span className="badge">Sample</span>
          </article>
        ))}
      </section>

      <section className="panel">
        <h3>Getting started</h3>
        <div className="steps">
          {steps.map((s, i) => (
            <Link to={s.to} className="step" key={s.to}>
              <span className="step-n">{i + 1}</span>
              <div><strong>{s.title}</strong><p>{s.text}</p></div>
              <ArrowRight size={18} className="step-arrow" />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
