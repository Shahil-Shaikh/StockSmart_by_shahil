import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Field, Input, Textarea } from '../ui/Field.jsx';
import { useToast } from '../ui/Toast.jsx';
import { movementsApi } from '../../api/movements.js';
import { computeSale } from '../../utils/business.js';
import { formatINR, formatNumber, parseRupees } from '../../utils/money.js';

const TYPES = [
  { value: 'in', label: 'Stock in' },
  { value: 'sale', label: 'Sale' },
  { value: 'adjustment', label: 'Adjustment' },
];
const EMPTY = { quantity: '', unitCost: '', note: '' };

export default function MovementForm({ product, onRecorded }) {
  const toast = useToast();
  const [type, setType] = useState('in');
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key, value) => { setForm((f) => ({ ...f, [key]: value })); setErrors((e) => ({ ...e, [key]: undefined })); };
  const pickType = (t) => { setType(t); setErrors({}); setServerError(''); };

  const qty = /^-?\d+$/.test(form.quantity.trim()) ? Number(form.quantity.trim()) : null;
  const preview = type === 'sale' && qty > 0 && qty <= product.quantity
    ? computeSale({ quantity: qty, sellingPrice: product.sellingPrice, stockValue: product.stockValue, onHand: product.quantity, category: product.category })
    : null;

  function validate() {
    const e = {};
    if (qty === null || qty === 0) e.quantity = 'Enter a whole number, not zero.';
    else if (type !== 'adjustment' && qty < 0) e.quantity = 'Quantity must be greater than zero.';
    else if (type === 'sale' && qty > product.quantity) e.quantity = `Only ${formatNumber(product.quantity)} in stock.`;
    else if (type === 'adjustment' && product.quantity + qty < 0) e.quantity = `Stock can't go below zero (only ${formatNumber(product.quantity)} in stock).`;
    if (type === 'in' && parseRupees(form.unitCost) === null) e.unitCost = 'Enter the cost per unit, like 100 or 99.50.';
    if (form.note.length > 200) e.note = 'Note must be 200 characters or fewer.';
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    setServerError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    const body = { type, quantity: qty, note: form.note.trim(), ...(type === 'in' && { unitCost: parseRupees(form.unitCost) }) };
    setSaving(true);
    try {
      await movementsApi.create(product._id, body);
      toast.success(type === 'sale' ? 'Sale recorded.' : type === 'in' ? 'Stock added.' : 'Adjustment recorded.');
      setForm(EMPTY);
      onRecorded();
    } catch (err) {
      setErrors(err.fields);
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel movement-form" onSubmit={submit} noValidate id="movement">
      <h3>Record a movement</h3>
      <div className="segmented" role="tablist" aria-label="Movement type">
        {TYPES.map((t) => (
          <button type="button" key={t.value} role="tab" aria-selected={type === t.value} className={type === t.value ? 'on' : ''} onClick={() => pickType(t.value)}>{t.label}</button>
        ))}
      </div>

      {serverError && <div className="alert error" role="alert">{serverError}</div>}

      <Field label="Quantity" id="m-qty" error={errors.quantity} hint={type === 'adjustment' ? 'Use a negative number to remove stock, e.g. -2.' : undefined}>
        <Input id="m-qty" inputMode="numeric" value={form.quantity} onChange={(e) => set('quantity', e.target.value)} placeholder={type === 'adjustment' ? '+5 or -2' : '10'} error={errors.quantity} />
      </Field>

      {type === 'in' && (
        <Field label="Cost per unit (₹)" id="m-cost" error={errors.unitCost}>
          <Input id="m-cost" inputMode="decimal" value={form.unitCost} onChange={(e) => set('unitCost', e.target.value)} placeholder="100.00" error={errors.unitCost} />
        </Field>
      )}

      {type === 'sale' && (
        <div className="preview">
          <p className="preview-title">Selling at {formatINR(product.sellingPrice)} per unit (GST included)</p>
          {preview ? (
            <dl>
              <div><dt>Line total</dt><dd>{formatINR(preview.lineTotal)}</dd></div>
              <div><dt>Taxable value</dt><dd>{formatINR(preview.taxable)}</dd></div>
              <div><dt>GST ({preview.rate}%)</dt><dd>{formatINR(preview.gst)}</dd></div>
              <div><dt>Cost removed</dt><dd>{formatINR(preview.costRemoved)}</dd></div>
              <div className="strong"><dt>Profit</dt><dd>{formatINR(preview.profit)}</dd></div>
            </dl>
          ) : <p className="field-hint">Enter a quantity to see the GST and profit breakdown.</p>}
        </div>
      )}

      <Field label="Note (optional)" id="m-note" error={errors.note}>
        <Textarea id="m-note" value={form.note} onChange={(e) => set('note', e.target.value)} placeholder={type === 'adjustment' ? 'e.g. damaged, stock count correction' : ''} error={errors.note} />
      </Field>

      <button className="btn primary block" disabled={saving}>
        {saving ? <><Loader2 className="spin" size={18} /> Saving…</> : `Record ${TYPES.find((t) => t.value === type).label.toLowerCase()}`}
      </button>
    </form>
  );
}
