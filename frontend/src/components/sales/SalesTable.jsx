import { Link } from 'react-router-dom';
import { formatDateTimeIST } from '../../utils/dates.js';
import { formatINR, formatNumber } from '../../utils/money.js';

export default function SalesTable({ sales, totals }) {
  return (
    <div className="table-card">
      <table className="rtable">
        <thead><tr><th>Date (IST)</th><th>Product</th><th className="num">Qty</th><th className="num">Taxable value</th><th className="num">GST</th><th className="num">Profit</th></tr></thead>
        <tbody>
          {sales.map((s) => (
            <tr key={s._id}>
              <td data-label="Date">{formatDateTimeIST(s.createdAt)}</td>
              <td data-label="Product">
                <div className="cell-title">
                  <Link to={`/products/${s.product._id}`} className="prod-name">{s.product.name}</Link>
                  <span className="sku">{s.product.sku}</span>
                </div>
              </td>
              <td data-label="Qty" className="num">{formatNumber(s.quantity)}</td>
              <td data-label="Taxable" className="num">{formatINR(s.taxable)}</td>
              <td data-label="GST" className="num">{formatINR(s.gst)}</td>
              <td data-label="Profit" className="num profit">{formatINR(s.profit)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td data-label="" colSpan={2}>Totals ({totals.count} {totals.count === 1 ? 'sale' : 'sales'})</td>
            <td data-label="Qty" className="num">{formatNumber(totals.quantity)}</td>
            <td data-label="Taxable" className="num">{formatINR(totals.taxable)}</td>
            <td data-label="GST" className="num">{formatINR(totals.gst)}</td>
            <td data-label="Profit" className="num profit">{formatINR(totals.profit)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
