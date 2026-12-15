import { Link } from 'react-router-dom';
import { Package, Layers, IndianRupee, TrendingUp, AlertTriangle, ShoppingCart, ArrowRight, PartyPopper } from 'lucide-react';
import { dashboardApi } from '../api/dashboard.js';
import { productsApi } from '../api/products.js';
import { useFetch } from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import StockBadge from '../components/products/StockBadge.jsx';
import { ErrorBlock, LoadingBlock } from '../components/ui/States.jsx';
import { formatINR, formatNumber } from '../utils/money.js';
import InventoryHealth from '../components/dashboard/InventoryHealth.jsx';
import { USE_MOCK } from '../api/client.js';

const steps = [
  { to: '/products', title: 'Add your products', text: 'Name, SKU, category, price and low-stock level.' },
  { to: '/products', title: 'Record stock coming in', text: 'Open a product and log a stock in with its unit cost.' },
  { to: '/sales', title: 'Track every sale', text: 'GST and profit are calculated for each sale.' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const stats = useFetch(() => dashboardApi.stats(), []);
  const low = useFetch(() => productsApi.list({ lowStock: true }), []);

  if (stats.loading && !stats.data) return <LoadingBlock text="Loading your dashboard…" />;
  if (stats.error) return <ErrorBlock message={stats.error} onRetry={stats.reload} />;

  const s = stats.data;
  const cards = [
    { label: 'Total Products', icon: Package, value: formatNumber(s.totalProducts) },
    { label: 'Units in Stock', icon: Layers, value: formatNumber(s.totalUnits) },
    { label: 'Stock Value (at cost)', icon: IndianRupee, value: formatINR(s.stockValue) },
    { label: 'Total Profit', icon: TrendingUp, value: formatINR(s.totalProfit) },
    { label: 'Low Stock Products', icon: AlertTriangle, value: formatNumber(s.lowStock), tone: s.lowStock ? 'warn' : '' },
    { label: 'Units Sold, Last 7 Days', icon: ShoppingCart, value: formatNumber(s.unitsSold7d) },
  ];
  const lowList = [...(low.data || [])].sort((a, b) => a.quantity - b.quantity).slice(0, 6);

  return (
    <>
      <section className="hero">
        <h2>Hello, {user.name.split(' ')[0]} 👋</h2>
        <p>Here is how {user.shopName} is doing.</p>
      </section>

      <section className="stats">{cards.map((c) => <StatCard key={c.label} {...c} />)}</section>

      {s.totalProducts === 0 ? (
        <section className="panel">
          <h3>Getting started</h3>
          <div className="steps">
            {steps.map((st, i) => (
              <Link to={st.to} className="step" key={st.title}>
                <span className="step-n">{i + 1}</span>
                <div><strong>{st.title}</strong><p>{st.text}</p></div>
                <ArrowRight size={18} className="step-arrow" />
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <>
          {s.inventoryHealth
            ? <InventoryHealth analysis={s.inventoryHealth} />
            : USE_MOCK && (
              <section className="panel inventory-health">
                <h3>Inventory Health</h3>
                <p className="health-subtitle">This analysis requires MongoDB-backed stock and sales history. Turn off browser demo mode to view inventory health.</p>
              </section>
            )}
          <section className="panel">
            <div className="panel-head">
              <h3>Running low</h3>
              <Link to="/products?low=1">View all</Link>
            </div>
            {lowList.length === 0 ? (
              <p className="all-good"><PartyPopper size={18} /> Nothing is running low. Nice.</p>
            ) : (
              <ul className="low-list">
                {lowList.map((p) => (
                  <li key={p._id}>
                    <Link to={`/products/${p._id}`}>
                      <div><strong>{p.name}</strong><span className="sku">{p.sku}</span></div>
                      <div className="low-meta"><span>{formatNumber(p.quantity)} left · alert below {formatNumber(p.lowStockThreshold)}</span><StockBadge product={p} /></div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {s.recommendations?.length > 0 && (
            <section className="panel recommendations">
              <div className="panel-head">
                <h3>Replenishment recommendations</h3>
                <Link to="/movements">Record stock</Link>
              </div>
              <div className="recommendation-list">
                {s.recommendations.slice(0, 5).map((item) => (
                  <Link key={item.product._id} to={`/products/${item.product._id}`} className="recommendation">
                    <div><strong>{item.product.name}</strong><span>{item.reason}</span></div>
                    <div className="recommendation-meta">
                      <span>{formatNumber(item.quantity)} left</span>
                      {item.reorderQuantity > 0 && <b>Order {formatNumber(item.reorderQuantity)}</b>}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
