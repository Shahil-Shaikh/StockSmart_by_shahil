import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import { Field, Input, Select } from '../ui/Field.jsx';
import { useToast } from '../ui/Toast.jsx';
import { productsApi } from '../../api/products.js';
import { CATEGORIES, categoryOf } from '../../utils/business.js';
import { parseRupees, toRupeesInput } from '../../utils/money.js';
import { suggestSku, validateSku } from '../../utils/sku.js';

export default function ProductFormModal({ product, onClose, onSaved }) {
  const editing = Boolean(product);
  const toast = useToast();
  const [form, setForm] = useState({
    name: product?.name ?? '',
    category: product?.category ?? '',
    sku: product?.sku ?? '',
    price: product ? toRupeesInput(product.sellingPrice) : '',
    threshold: product ? String(product.lowStockThreshold) : '5',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const onCategory = (value) => {
    setForm((f) => ({ ...f, category: value, sku: !f.sku || /^[A-Z]{3}-?$/.test(f.sku) ? `${categoryOf(value).code}-` : f.sku }));
    setErrors((e) => ({ ...e, category: undefined, sku: undefined }));
  };

  const cat = categoryOf(form.category);
  const sku = form.sku.trim().toUpperCase();
  const suggestion = suggestSku(sku, form.category);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required.';
    if (!cat) e.category = 'Choose a category.';
    else {
      const skuErr = validateSku(sku, form.category);
      if (skuErr) e.sku = skuErr;
    }
    if (parseRupees(form.price) === null) e.price = 'Enter a valid price, like 799 or 799.50.';
    if (!/^\d+$/.test(form.threshold.trim())) e.threshold = 'Enter a whole number, 0 or more.';
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    setServerError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    const body = { name: form.name.trim(), category: form.category, sku, sellingPrice: parseRupees(form.price), lowStockThreshold: Number(form.threshold) };
    setSaving(true);
    try {
      const saved = editing ? await productsApi.update(product._id, body) : await productsApi.create(body);
      toast.success(editing ? 'Product updated.' : 'Product added.');
      onSaved(saved);
    } catch (err) {
      setErrors({ ...err.fields, price: err.fields.sellingPrice, threshold: err.fields.lowStockThreshold });
      setServerError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit product' : 'Add product'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {serverError && <div className="alert error" role="alert">{serverError}</div>}
        <Field label="Product name" id="p-name" error={errors.name}>
          <Input id="p-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Wireless Mouse" error={errors.name} autoFocus />
        </Field>
        <div className="grid-2">
          <Field label="Category" id="p-cat" error={errors.category}>
            <Select id="p-cat" value={form.category} onChange={(e) => onCategory(e.target.value)} error={errors.category}>
              <option value="">Select…</option>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.value} ({c.gst}% GST)</option>)}
            </Select>
          </Field>
          <Field label="SKU" id="p-sku" error={errors.sku} hint={cat ? `Format: ${cat.code}-0042-? (4 digits + check character)` : 'Pick a category first.'}>
            <Input id="p-sku" value={form.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} placeholder="ELE-0042-3" error={errors.sku} />
          </Field>
        </div>
        {suggestion && (
          <button type="button" className="suggest" onClick={() => set('sku', suggestion)}>
            Use <strong>{suggestion}</strong> (adds the correct check character)
          </button>
        )}
        <div className="grid-2">
          <Field label="Selling price (₹, incl. GST)" id="p-price" error={errors.price}>
            <Input id="p-price" inputMode="decimal" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="799.00" error={errors.price} />
          </Field>
          <Field label="Low-stock threshold" id="p-thr" error={errors.threshold} hint="Low when quantity is below this.">
            <Input id="p-thr" inputMode="numeric" value={form.threshold} onChange={(e) => set('threshold', e.target.value)} error={errors.threshold} />
          </Field>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn primary" disabled={saving}>
            {saving ? <><Loader2 className="spin" size={18} /> Saving…</> : editing ? 'Save changes' : 'Add product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
