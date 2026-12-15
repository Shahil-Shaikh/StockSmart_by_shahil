import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package, Search, SearchX } from 'lucide-react';
import { productsApi } from '../api/products.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useDebounce.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import { EmptyState, ErrorBlock, LoadingBlock } from '../components/ui/States.jsx';
import StockBadge from '../components/products/StockBadge.jsx';
import { formatNumber } from '../utils/money.js';

// Movements are recorded per product, so this page is a quick way to pick the product.
export default function Movements() {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim());
  const { data, loading, error, reload } = useFetch(() => productsApi.list({ search: debounced }), [debounced]);

  return (
    <>
      <PageHeader title="Stock Movements" subtitle="Pick a product to record stock in, a sale or an adjustment, and see its history." />
      <div className="toolbar">
        <div className="search">
          <Search size={18} />
          <input type="search" placeholder="Search by name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        </div>
      </div>

      {loading && !data ? <LoadingBlock text="Loading products…" />
        : error ? <ErrorBlock message={error} onRetry={reload} />
        : data.length === 0 ? (
          debounced
            ? <EmptyState icon={SearchX} title="No products match" text="Try a different name or SKU." />
            : <EmptyState icon={Package} title="No products yet" text="Add a product first, then record its stock here." action={<Link className="btn primary" to="/products">Go to Products</Link>} />
        ) : (
          <ul className="pick-list">
            {data.map((p) => (
              <li key={p._id}>
                <Link to={`/products/${p._id}#movement`}>
                  <div className="pick-main"><strong>{p.name}</strong><span className="sku">{p.sku} · {p.category}</span></div>
                  <div className="pick-qty"><span className="qty">{formatNumber(p.quantity)}</span> in stock <StockBadge product={p} /></div>
                  <span className="pick-cta">Record movement <ArrowRight size={16} /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
