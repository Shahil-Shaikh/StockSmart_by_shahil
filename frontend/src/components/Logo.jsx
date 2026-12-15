export default function Logo({ size = 34 }) {
  return (
    <div className="logo">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#1f9160" />
        <path d="M9 12l7-4 7 4v8l-7 4-7-4zM9 12l7 4 7-4M16 16v8" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <span>StockSmart</span>
    </div>
  );
}
