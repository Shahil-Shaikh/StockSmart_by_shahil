import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AuthShell from '../components/layout/AuthShell.jsx';
import { Field, Input, PasswordInput } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateLogin } from '../utils/validate.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/dashboard';
  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    setServerError('');
    const errs = validateLogin(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      await login(form);
      navigate(from, { replace: true });
    } catch (err) {
      setErrors(err.fields);
      setServerError(err.message);
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to manage your shop's stock and sales."
      footer={<>New to StockSmart? <Link to="/register">Create an account</Link></>}
    >
      <form onSubmit={onSubmit} noValidate>
        {serverError && <div className="alert error" role="alert">{serverError}</div>}
        <Field label="Email address" id="email" error={errors.email}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@yourshop.in" value={form.email} onChange={set('email')} error={errors.email} />
        </Field>
        <Field label="Password" id="password" error={errors.password}>
          <PasswordInput id="password" autoComplete="current-password" placeholder="Your password" value={form.password} onChange={set('password')} error={errors.password} />
        </Field>
        <div className="row-between">
          <label className="check">
            <input type="checkbox" checked={form.remember} onChange={set('remember')} /> Keep me signed in for 30 days
          </label>
          <a href="#forgot" className="link-sm" onClick={(e) => e.preventDefault()}>Forgot password?</a>
        </div>
        <button className="btn primary block" disabled={loading}>
          {loading ? <><Loader2 className="spin" size={18} /> Logging in…</> : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}
