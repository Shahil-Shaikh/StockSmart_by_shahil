import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AuthShell from '../components/layout/AuthShell.jsx';
import { Field, Input, PasswordInput } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateRegister } from '../utils/validate.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', shopName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    setServerError('');
    const errs = validateRegister(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      await register(form); // registers and logs the owner in
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(err.fields);
      setServerError(err.message);
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your shop account"
      subtitle="Set up StockSmart in a minute. Your data stays separate from every other shop."
      footer={<>Already registered? <Link to="/login">Log in</Link></>}
    >
      <form onSubmit={onSubmit} noValidate>
        {serverError && <div className="alert error" role="alert">{serverError}</div>}
        <div className="grid-2">
          <Field label="Full name" id="name" error={errors.name}>
            <Input id="name" autoComplete="name" placeholder="Asha Mondal" value={form.name} onChange={set('name')} error={errors.name} />
          </Field>
          <Field label="Shop name" id="shopName" error={errors.shopName}>
            <Input id="shopName" autoComplete="organization" placeholder="Mondal Electronics" value={form.shopName} onChange={set('shopName')} error={errors.shopName} />
          </Field>
        </div>
        <Field label="Email address" id="email" error={errors.email}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@yourshop.in" value={form.email} onChange={set('email')} error={errors.email} />
        </Field>
        <Field label="Password" id="password" error={errors.password} hint="At least 8 characters, with a letter and a number.">
          <PasswordInput id="password" autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={set('password')} error={errors.password} />
        </Field>
        <Field label="Confirm password" id="confirmPassword" error={errors.confirmPassword}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" placeholder="Repeat your password" value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
        </Field>
        <button className="btn primary block" disabled={loading}>
          {loading ? <><Loader2 className="spin" size={18} /> Creating account…</> : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
