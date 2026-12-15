import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { salesApi } from '../api/sales.js';
import { useFetch } from '../hooks/useFetch.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import { EmptyState, ErrorBlock, LoadingBlock } from '../components/ui/States.jsx';
import SalesTable from '../components/sales/SalesTable.jsx';
import { addDays, istDate } from '../utils/dates.js';
import { formatINR, formatNumber } from '../utils/money.js';
import { Layers, Receipt, Percent, TrendingUp } from 'lucide-react';

const PRESETS = [
  { key: 'today', label: 'Today', range: (t) => [t, t] },
  { key: '7d', label: 'Last 7 days', range: (t) => [addDays(t, -6), t] },
  { key: '30d', label: 'Last 30 days', range: (t) => [addDays(t, -29), t] },
  { key: 'month', label: 'This month', range: (t) => [`${t.slice(0, 8)}01`, t] },
];

export default function Sales() {
  const today = istDate();
  const [preset, setPreset] = useState('7d');
  const [range, setRange] = useState(() => PRESETS[1].range(today));
  const [from, to] = range;
  const invalid = from && to && from > to;

  const { data, loading, error, reload } = useFetch(() => (invalid ? Promise.resolve(null) : salesApi.list({ from, to })), [from, to]);

  const pick = (p) => { setPreset(p.key); setRange(p.range(istDate())); };
  const setDate = (i, v) => { setPreset('custom'); setRange((r) => r.map((x, j) => (j === i ? v : x))); };

  return (
    <>
      <PageHeader title="Sales Reports" subtitle="Date-wise sales with GST and profit. Dates are in Indian time (IST)." />

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Date presets">
          {PRESETS.map((p) => <button key={p.key} className={`chip ${preset === p.key ? 'on' : ''}`} onClick={() => pick(p)}>{p.label}</button>)}
        </div>
        <div className="date-range">
          <label>From <input type="date" className="input" value={from} max={to || today} onChange={(e) => setDate(0, e.target.value)} /></label>
          <label>To <input type="date" className="input" value={to} min={from} max={today} onChange={(e) => setDate(1, e.target.value)} /></label>
        </div>
      </div>

      {invalid ? <div className="alert error" role="alert">"From" date must not be after "To" date.</div>
        : loading && !data ? <LoadingBlock text="Loading sales…" />
        : error ? <ErrorBlock message={error} onRetry={reload} />
        : !data || data.sales.length === 0 ? <EmptyState icon={BarChart3} title="No sales in this period" text="Record a sale on a product page and it will show up here." />
        : (
          <div className={loading ? 'dim' : ''}>
            <section className="stats four">
              <StatCard icon={Layers} label="Units sold" value={formatNumber(data.totals.quantity)} />
              <StatCard icon={Receipt} label="Taxable value" value={formatINR(data.totals.taxable)} />
              <StatCard icon={Percent} label="GST collected" value={formatINR(data.totals.gst)} />
              <StatCard icon={TrendingUp} label="Profit" value={formatINR(data.totals.profit)} />
            </section>
            <SalesTable sales={data.sales} totals={data.totals} />
          </div>
        )}
    </>
  );
}
