import { stockStatus } from '../../utils/business.js';

export default function StockBadge({ product }) {
  const { key, label } = stockStatus(product);
  return <span className={`pill ${key}`}>{label}</span>;
}
