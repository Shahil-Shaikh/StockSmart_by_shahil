import { Loader2, AlertTriangle } from 'lucide-react';

export const LoadingBlock = ({ text = 'Loading…' }) => (
  <div className="state"><Loader2 className="spin" size={24} /><p>{text}</p></div>
);

export const ErrorBlock = ({ message, onRetry }) => (
  <div className="state error">
    <AlertTriangle size={24} />
    <p>{message}</p>
    {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
  </div>
);

export const EmptyState = ({ icon: Icon, title, text, action }) => (
  <div className="state">
    <span className="icon-tile big"><Icon size={28} /></span>
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {action}
  </div>
);
