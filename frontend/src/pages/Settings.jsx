import { Hammer } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';

export default function Settings() {
  const { user } = useAuth();
  const rows = [['Name', user.name], ['Shop', user.shopName], ['Email', user.email], ['Role', user.role]];
  return (
    <>
      <PageHeader title="Settings" subtitle="Your account details." />
      <div className="panel narrow">
        <h3>Account</h3>
        <dl className="kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="field-hint"><Hammer size={14} /> Editing your profile and password comes in a later stage.</p>
      </div>
    </>
  );
}
