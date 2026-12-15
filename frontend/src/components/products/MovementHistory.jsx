import { ArrowLeftRight } from 'lucide-react';
import { EmptyState } from '../ui/States.jsx';
import { formatDateTimeIST } from '../../utils/dates.js';
import { formatINR, formatNumber } from '../../utils/money.js';

const LABEL = { in: 'Stock in', sale: 'Sale', adjustment: 'Adjustment' };

function details(m) {
  if (m.type === 'in') return `Cost ${formatINR(m.unitCost)} / unit`;
  if (m.type === 'sale') return `${formatINR(m.unitPrice)} / unit · GST ${formatINR(m.gst)} · Profit ${formatINR(m.profit)}`;
  return '—';
}
const signed = (m) => (m.type === 'sale' ? `−${formatNumber(m.quantity)}` : m.quantity > 0 ? `+${formatNumber(m.quantity)}` : `−${formatNumber(-m.quantity)}`);

export default function MovementHistory({ movements, filtered }) {
  if (!movements.length)
    return <EmptyState icon={ArrowLeftRight} title={filtered ? 'No movements of this type' : 'No movements yet'} text={filtered ? 'Try a different filter.' : 'Record your first stock in to get started.'} />;
  return (
    <div className="table-card">
      <table className="rtable">
        <thead><tr><th>Date (IST)</th><th>Type</th><th className="num">Qty</th><th>Details</th><th>Note</th></tr></thead>
        <tbody>
          {movements.map((m) => (
            <tr key={m._id}>
              <td data-label="Date">{formatDateTimeIST(m.createdAt)}</td>
              <td data-label="Type"><span className={`pill t-${m.type}`}>{LABEL[m.type]}</span></td>
              <td data-label="Qty" className={`num qty-${m.type === 'sale' || m.quantity < 0 ? 'neg' : 'pos'}`}>{signed(m)}</td>
              <td data-label="Details">{details(m)}</td>
              <td data-label="Note">{m.note || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
