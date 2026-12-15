import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Boxes, IndianRupee, Tag, BellRing } from 'lucide-react';
import { productsApi } from '../api/products.js';
import { movementsApi } from '../api/movements.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../components/ui/Toast.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import { ErrorBlock, LoadingBlock } from '../components/ui/States.jsx';
import StockBadge from '../components/products/StockBadge.jsx';
import ProductFormModal from '../components/products/ProductFormModal.jsx';
import MovementForm from '../components/products/MovementForm.jsx';
import MovementHistory from '../components/products/MovementHistory.jsx';
import { averageCost, categoryOf } from '../utils/business.js';
import { formatINR, formatNumber } from '../utils/money.js';

const FILTERS = [{ value: '', label: 'All' }, { value: 'in', label: 'Stock in' }, { value: 'sale', label: 'Sales' }, { value: 'adjustment', label: 'Adjustments' }];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [type, setType] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const product = useFetch(() => productsApi.get(id), [id]);
  const moves = useFetch(() => movementsApi.list(id, { type }), [id, type]);

  const refresh = () => { product.reload(); moves.reload(); };

  async function remove() {
    setDeleting(true);
    try {
      await productsApi.remove(id);
      toast.success('Product and its movements deleted.');
      navigate('/products', { replace: true });
    } catch (e) {
      toast.error(e.message);
      setDeleting(false);
    }
  }

  if (product.loading && !product.data) return <LoadingBlock text="Loading product…" />;
  if (product.error) return <ErrorBlock message={product.error} onRetry={product.reload} />;
  const p = product.data;
  const cat = categoryOf(p.category);

  return (
    <>
      <Link to="/products" className="back"><ArrowLeft size={16} /> All products</Link>
      <div className="page-header">
        <div>
          <h2>{p.name} <StockBadge product={p} /></h2>
          <p><span className="sku">{p.sku}</span> · {p.category} · {cat.gst}% GST</p>
        </div>
        <div className="page-actions">
          <button className="btn" onClick={() => setEditing(true)}><Pencil size={17} /> Edit</button>
          <button className="btn danger-outline" onClick={() => setConfirmDel(true)}><Trash2 size={17} /> Delete</button>
        </div>
      </div>

      <section className="stats four">
        <StatCard icon={Boxes} label="In stock" value={formatNumber(p.quantity)} tone={p.quantity < p.lowStockThreshold ? 'warn' : ''} />
        <StatCard icon={IndianRupee} label="Stock value (at cost)" value={formatINR(p.stockValue)} />
        <StatCard icon={Tag} label="Average cost / unit" value={p.quantity ? formatINR(averageCost(p)) : '—'} />
        <StatCard icon={BellRing} label={`Selling price · alert below ${p.lowStockThreshold}`} value={formatINR(p.sellingPrice)} />
      </section>

      <div className="detail-grid">
        <MovementForm product={p} onRecorded={refresh} />
        <section>
          <div className="history-head">
            <h3>Movement history</h3>
            <div className="chips" role="group" aria-label="Filter by type">
              {FILTERS.map((f) => (
                <button key={f.value} className={`chip ${type === f.value ? 'on' : ''}`} onClick={() => setType(f.value)}>{f.label}</button>
              ))}
            </div>
          </div>
          {moves.loading && !moves.data ? <LoadingBlock text="Loading history…" />
            : moves.error ? <ErrorBlock message={moves.error} onRetry={moves.reload} />
            : <div className={moves.loading ? 'dim' : ''}><MovementHistory movements={moves.data} filtered={Boolean(type)} /></div>}
        </section>
      </div>

      {editing && <ProductFormModal product={p} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); refresh(); }} />}
      {confirmDel && (
        <ConfirmDialog title="Delete product?" message={`"${p.name}" and all of its stock movements will be permanently deleted. This can't be undone.`} busy={deleting} onConfirm={remove} onClose={() => setConfirmDel(false)} />
      )}
    </>
  );
}
