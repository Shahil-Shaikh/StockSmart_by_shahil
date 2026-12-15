export default function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <article className="stat">
      <span className={`icon-tile ${tone || ''}`}><Icon size={22} /></span>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
      </div>
    </article>
  );
}
