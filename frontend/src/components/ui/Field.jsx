import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function Field({ label, id, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="field-error" id={`${id}-err`} role="alert">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function Input({ id, error, ...props }) {
  return <input id={id} className={`input ${error ? 'has-error' : ''}`} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-err` : undefined} {...props} />;
}

export function PasswordInput({ id, error, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="password-wrap">
      <Input id={id} error={error} type={show ? 'text' : 'password'} {...props} />
      <button type="button" className="eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function Select({ id, error, children, ...props }) {
  return (
    <select id={id} className={`input ${error ? 'has-error' : ''}`} aria-invalid={Boolean(error)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ id, error, ...props }) {
  return <textarea id={id} rows={2} className={`input ${error ? 'has-error' : ''}`} aria-invalid={Boolean(error)} {...props} />;
}
