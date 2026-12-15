import { Hammer } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function ComingSoon({ icon: Icon, title, text }) {
  return (
    <div className="empty">
      <span className="icon-tile big"><Icon size={28} /></span>
      <h2>{title}</h2>
      <p>{text}</p>
      <span className="badge">Coming next</span>
    </div>
  );
}

export const placeholder = (icon, title, text) => () => <ComingSoon icon={icon} title={title} text={text} />;

export function Settings() {
  const { user } = useAuth();
  const rows = [['Name', user.name], ['Shop', user.shopName], ['Email', user.email], ['Role', user.role]];
  return (
    <div className="panel narrow">
      <h3>Account</h3>
      <dl className="kv">
        {rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
      </dl>
      <p className="field-hint"><Hammer size={14} /> Editing your profile and password comes in a later stage.</p>
    </div>
  );
}
