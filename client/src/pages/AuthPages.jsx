import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Field, ErrorBanner } from '../components/ui.jsx';
import { validateLogin, validateRegister } from '../utils/validators.js';
import { getErrorMessage, getFieldErrors } from '../services/api.js';
import { dashboardPath } from '../utils/constants.js';

function useAuthForm(initial, validate, submit) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try { await submit(form); }
    catch (err) { setServerError(getErrorMessage(err)); setErrors(getFieldErrors(err)); }
    finally { setBusy(false); }
  };
  return { form, set, errors, serverError, busy, onSubmit, setForm };
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const f = useAuthForm({ email: '', password: '' }, validateLogin, async (form) => {
    const user = await login(form);
    toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
    navigate(location.state?.from || dashboardPath(user.role), { replace: true });
  });
  return (
    <section className="auth card">
      <h1>Log in</h1>
      <p className="muted">Pick up where you left off.</p>
      <ErrorBanner message={f.serverError} />
      <form onSubmit={f.onSubmit} noValidate>
        <Field label="Email" error={f.errors.email}>
          <input type="email" autoComplete="email" value={f.form.email} onChange={f.set('email')} />
        </Field>
        <Field label="Password" error={f.errors.password}>
          <input type="password" autoComplete="current-password" value={f.form.password} onChange={f.set('password')} />
        </Field>
        <button className="btn btn-primary btn-block" disabled={f.busy}>{f.busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="muted center">New to HireHub? <Link to="/register">Create an account</Link></p>
    </section>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const f = useAuthForm({ name: '', email: '', password: '', phone: '', role: 'candidate' }, validateRegister, async (form) => {
    const user = await register(form);
    toast.success('Account created. Welcome to HireHub!');
    navigate(dashboardPath(user.role), { replace: true });
  });
  return (
    <section className="auth card">
      <h1>Create your account</h1>
      <div className="segmented" role="radiogroup" aria-label="I am a">
        {[['candidate', 'Looking for a job'], ['recruiter', 'Hiring']].map(([value, label]) => (
          <button type="button" key={value} role="radio" aria-checked={f.form.role === value}
            className={f.form.role === value ? 'active' : ''} onClick={() => f.setForm({ ...f.form, role: value })}>{label}</button>
        ))}
      </div>
      <ErrorBanner message={f.serverError} />
      <form onSubmit={f.onSubmit} noValidate>
        <Field label="Full name" error={f.errors.name}><input value={f.form.name} onChange={f.set('name')} autoComplete="name" /></Field>
        <Field label="Email" error={f.errors.email}><input type="email" value={f.form.email} onChange={f.set('email')} autoComplete="email" /></Field>
        <Field label="Password" error={f.errors.password} hint="At least 8 characters, with a letter and a number">
          <input type="password" value={f.form.password} onChange={f.set('password')} autoComplete="new-password" />
        </Field>
        <Field label="Phone (optional)" error={f.errors.phone}><input value={f.form.phone} onChange={f.set('phone')} autoComplete="tel" /></Field>
        <button className="btn btn-primary btn-block" disabled={f.busy}>{f.busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="muted center">Already registered? <Link to="/login">Log in</Link></p>
    </section>
  );
}
