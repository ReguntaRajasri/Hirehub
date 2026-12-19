import { useState } from 'react';
import { userService } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorBanner, Field } from '../components/ui.jsx';
import { validateProfile } from '../utils/validators.js';
import { getErrorMessage, getFieldErrors } from '../services/api.js';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const p = user.profile || {};
  const [form, setForm] = useState({
    name: user.name, phone: user.phone || '', headline: p.headline || '', bio: p.bio || '', location: p.location || '',
    skills: (p.skills || []).join(', '), experienceYears: p.experienceYears ?? '', education: p.education || '',
    company: p.company || '', website: p.website || '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const candidate = user.role === 'candidate';
  const recruiter = user.role === 'recruiter';

  const submit = async (e) => {
    e.preventDefault();
    const found = validateProfile(form);
    setErrors(found); setServerError('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const { name, phone, ...profile } = form;
      const data = await userService.updateProfile({ name, phone, profile });
      setUser(data.user);
      toast.success('Profile saved');
    } catch (err) { setServerError(getErrorMessage(err)); setErrors(getFieldErrors(err)); }
    finally { setBusy(false); }
  };

  return (
    <section className="card narrow">
      <h1>Your profile</h1>
      <p className="muted">{user.email} · {user.role}</p>
      <ErrorBanner message={serverError} />
      <form onSubmit={submit} noValidate>
        <div className="two">
          <Field label="Full name" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
          <Field label="Phone" error={errors.phone}><input value={form.phone} onChange={set('phone')} /></Field>
        </div>
        <Field label="Headline" error={errors['profile.headline']}><input value={form.headline} onChange={set('headline')} placeholder="e.g. Final-year CS student" /></Field>
        <Field label="Location"><input value={form.location} onChange={set('location')} /></Field>
        {candidate && (<>
          <Field label="Skills" hint="Separate with commas"><input value={form.skills} onChange={set('skills')} /></Field>
          <div className="two">
            <Field label="Years of experience" error={errors.experienceYears || errors['profile.experienceYears']}><input type="number" min="0" max="60" step="0.5" value={form.experienceYears} onChange={set('experienceYears')} /></Field>
            <Field label="Education"><input value={form.education} onChange={set('education')} /></Field>
          </div>
        </>)}
        {recruiter && (
          <div className="two">
            <Field label="Company"><input value={form.company} onChange={set('company')} /></Field>
            <Field label="Website"><input value={form.website} onChange={set('website')} /></Field>
          </div>
        )}
        <Field label="About" error={errors['profile.bio']} hint={`${form.bio.length}/1000`}><textarea rows="4" maxLength="1000" value={form.bio} onChange={set('bio')} /></Field>
        <div className="row end"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></div>
      </form>
    </section>
  );
}
