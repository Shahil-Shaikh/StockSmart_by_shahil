import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatNumber } from '../../utils/money.js';

const CATEGORY_LABELS = {
  'very-low': 'Very Low Stock',
  healthy: 'Healthy Stock',
  excess: 'Excess Stock',
  'insufficient-data': 'Insufficient Sales Data',
};

const statusClass = (status) => ({
  'very-low': 'low',
  healthy: 'healthy',
  excess: 'excess',
  'insufficient-data': 'insufficient',
}[status] || '');

function averageSalesText(health) {
  return health.averageDailySales === null
    ? 'Not enough data'
    : `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(health.averageDailySales)} units/day`;
}

function daysRemainingText(health, excessCoverageDays) {
  if (health.estimatedDaysRemaining !== null) return `${formatNumber(health.estimatedDaysRemaining)} days`;
  if (health.status === 'excess' && health.averageDailySales === 0)
    return `>${formatNumber(excessCoverageDays)} days`;
  return 'Not available';
}

export default function InventoryHealth({ analysis }) {
  const [selected, setSelected] = useState('all');
  const rows = useMemo(
    () => selected === 'all'
      ? analysis.products
      : analysis.products.filter((product) => product.inventoryHealth.status === selected),
    [analysis.products, selected]
  );

  return (
    <section className="panel inventory-health">
      <div className="panel-head">
        <div>
          <h3>Inventory Health</h3>
          <p className="health-subtitle">
            Demand is measured from recorded stock-in and sales history over up to 180 days.
            Excess stock is more than {formatNumber(analysis.excessCoverageDays)} days of demand.
          </p>
        </div>
      </div>

      <div className="health-categories" aria-label="Filter inventory health table">
        <button type="button" className={`health-category ${selected === 'all' ? 'selected' : ''}`} onClick={() => setSelected('all')}>
          <span>All products</span><strong>{formatNumber(analysis.products.length)}</strong>
        </button>
        {analysis.categories.map((category) => (
          <button
            type="button"
            key={category.key}
            className={`health-category ${selected === category.key ? 'selected' : ''}`}
            onClick={() => setSelected(category.key)}
            aria-pressed={selected === category.key}
          >
            <span>{category.label}</span><strong>{formatNumber(category.count)}</strong>
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="health-empty">No products in this inventory health category.</p>
      ) : (
        <div className="table-card health-table-wrap">
          <table className="rtable health-table">
            <thead>
              <tr>
                <th>Product</th>
                <th className="num">Available</th>
                <th className="num">Average daily sales</th>
                <th className="num">Estimated days remaining</th>
                <th>Status</th>
                <th>Recommended action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((product) => {
                const health = product.inventoryHealth;
                return (
                  <tr key={product._id}>
                    <td data-label="Product">
                      <div className="cell-title">
                        <Link to={`/products/${product._id}`} className="prod-name">{product.name}</Link>
                        <span className="sku">{product.sku}</span>
                      </div>
                    </td>
                    <td data-label="Available" className="num">{formatNumber(product.quantity)}</td>
                    <td data-label="Average daily sales" className="num">{averageSalesText(health)}</td>
                    <td data-label="Days remaining" className="num">{daysRemainingText(health, analysis.excessCoverageDays)}</td>
                    <td data-label="Status">
                      <span className={`pill ${statusClass(health.status)}`}>{CATEGORY_LABELS[health.status]}</span>
                      {health.status === 'insufficient-data' && <span className="health-explanation">{health.explanation}</span>}
                    </td>
                    <td data-label="Recommended action">{health.recommendedAction}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
