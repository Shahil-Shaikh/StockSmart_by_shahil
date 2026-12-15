import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Package, SearchX } from 'lucide-react';
import { productsApi } from '../api/products.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../components/ui/Toast.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { Select } from '../components/ui/Field.jsx';
import { EmptyState, ErrorBlock, LoadingBlock } from '../components/ui/States.jsx';
import ProductsTable from '../components/products/ProductsTable.jsx';
import ProductFormModal from '../components/products/ProductFormModal.jsx';
import { CATEGORIES } from '../utils/business.js';
import { USE_MOCK } from '../api/client.js';

export default function Products() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [health, setHealth] = useState(USE_MOCK ? '' : params.get('health') || '');
  const [lowOnly, setLowOnly] = useState(params.get('low') === '1');
  const [form, setForm] = useState(null); // null | {} (new) | product (edit)
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const debounced = useDebounce(search.trim());

  const { data: products, loading, error, reload } = useFetch(
    () => productsApi.list({ search: debounced, category, lowStock: lowOnly, health }),
    [debounced, category, lowOnly, health]
  );
  const filtering = Boolean(debounced || category || lowOnly || health);

  async function confirmDelete() {
    setDeleting(true);
    try {
      await productsApi.remove(toDelete._id);
      toast.success(`Deleted "${toDelete.name}" and its movements.`);
      setToDelete(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Everything you sell, with live stock levels."
        actions={<button className="btn primary" onClick={() => setForm({})}><Plus size={18} /> Add product</button>}
      />

      <div className="toolbar">
        <div className="search">
          <Search size={18} />
          <input type="search" placeholder="Search by name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        </div>
        <Select id="f-cat" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.value}</option>)}
        </Select>
        <Select id="f-health" value={health} onChange={(e) => setHealth(e.target.value)} aria-label="Filter by inventory health" disabled={USE_MOCK}>
          <option value="">All inventory health</option>
          <option value="very-low">Very low stock</option>
          <option value="healthy">Healthy stock</option>
          <option value="excess">Excess stock</option>
          <option value="insufficient-data">Insufficient sales data</option>
        </Select>
        {USE_MOCK && <span className="field-hint">Inventory health filters require MongoDB-backed mode.</span>}
        <label className={`toggle ${lowOnly ? 'on' : ''}`}>
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} /> Low stock only
        </label>
      </div>

      {loading && !products ? <LoadingBlock text="Loading products…" />
        : error ? <ErrorBlock message={error} onRetry={reload} />
        : products.length === 0 ? (
          filtering
            ? <EmptyState icon={SearchX} title="No products match" text="Try a different search or clear the filters." action={<button className="btn" onClick={() => { setSearch(''); setCategory(''); setLowOnly(false); setHealth(''); }}>Clear filters</button>} />
            : <EmptyState icon={Package} title="No products yet" text="Add your first product to start tracking stock." action={<button className="btn primary" onClick={() => setForm({})}><Plus size={18} /> Add product</button>} />
        ) : (
          <div className={loading ? 'dim' : ''}>
            <ProductsTable products={products} onEdit={setForm} onDelete={setToDelete} />
          </div>
        )}

      {form && <ProductFormModal product={form._id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      {toDelete && (
        <ConfirmDialog
          title="Delete product?"
          message={`"${toDelete.name}" and all of its stock movements will be permanently deleted. This can't be undone.`}
          busy={deleting}
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        />
      )}
    </>
  );
}
