import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import StockBadge from './StockBadge.jsx';
import { formatINR, formatNumber } from '../../utils/money.js';

const healthLabels = {
  'very-low': ['Very low', 'low'],
  healthy: ['Healthy', 'healthy'],
  excess: ['Excess', 'excess'],
  'insufficient-data': ['Insufficient data', 'insufficient'],
};

export default function ProductsTable({ products, onEdit, onDelete }) {
  return (
    <div className="table-card">
      <table className="rtable">
        <thead>
          <tr>
            <th>Product</th><th>Category</th><th className="num">Price (incl. GST)</th>
            <th className="num">In stock</th><th>Inventory health</th><th className="num">Stock value</th><th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p._id}>
              <td data-label="Product">
                <div className="cell-title">
                  <Link to={`/products/${p._id}`} className="prod-name">{p.name}</Link>
                  <span className="sku">{p.sku}</span>
                </div>
              </td>
              <td data-label="Category">{p.category}</td>
              <td data-label="Price" className="num">{formatINR(p.sellingPrice)}</td>
              <td data-label="In stock" className="num"><span className="qty">{formatNumber(p.quantity)}</span> <StockBadge product={p} /></td>
              <td data-label="Inventory health">
                {p.inventoryHealth
                  ? <span className={`pill ${healthLabels[p.inventoryHealth.status]?.[1] || ''}`}>{healthLabels[p.inventoryHealth.status]?.[0] || 'Unknown'}</span>
                  : <span className="health-not-available">MongoDB mode</span>}
              </td>
              <td data-label="Stock value" className="num">{formatINR(p.stockValue)}</td>
              <td data-label="" className="actions">
                <button className="icon-btn" onClick={() => onEdit(p)} aria-label={`Edit ${p.name}`}><Pencil size={17} /></button>
                <button className="icon-btn danger" onClick={() => onDelete(p)} aria-label={`Delete ${p.name}`}><Trash2 size={17} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
