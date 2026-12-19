import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { jobService } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorBanner, Field, Loader } from '../components/ui.jsx';
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS } from '../utils/constants.js';
import { validateJob } from '../utils/validators.js';
import { getErrorMessage, getFieldErrors } from '../services/api.js';

export default function PostJob() {
  const { id } = useParams();
  const editing = !!id;
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({
    title: '', company: user.profile?.company || '', location: '', employmentType: 'Full-time', experienceLevel: 'Entry',
    salaryMin: '', salaryMax: '', skills: '', description: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    jobService.get(id).then(({ job }) => setForm({
      title: job.title, company: job.company, location: job.location, employmentType: job.employmentType,
      experienceLevel: job.experienceLevel, salaryMin: job.salary?.min ?? '', salaryMax: job.salary?.max ?? '',
      skills: job.requiredSkills.join(', '), description: job.description,
    })).catch((e) => setServerError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const found = validateJob(form);
    setErrors(found); setServerError('');
    if (Object.keys(found).length) return;
    const body = {
      title: form.title.trim(), company: form.company.trim(), location: form.location.trim(),
      employmentType: form.employmentType, experienceLevel: form.experienceLevel, description: form.description.trim(),
      requiredSkills: form.skills, salary: { min: form.salaryMin, max: form.salaryMax, currency: 'INR' },
    };
    setBusy(true);
    try {
      editing ? await jobService.update(id, body) : await jobService.create(body);
      toast.success(editing ? 'Job updated' : 'Job posted');
      navigate('/recruiter');
    } catch (err) { setServerError(getErrorMessage(err)); setErrors(getFieldErrors(err)); }
    finally { setBusy(false); }
  };

  if (loading) return <Loader />;
  return (
    <section className="card narrow">
      <h1>{editing ? 'Edit job' : 'Post a job'}</h1>
      <ErrorBanner message={serverError} />
      <form onSubmit={submit} noValidate>
        <Field label="Job title" error={errors.title}><input value={form.title} onChange={set('title')} /></Field>
        <div className="two">
          <Field label="Company" error={errors.company}><input value={form.company} onChange={set('company')} /></Field>
          <Field label="Location" error={errors.location}><input value={form.location} onChange={set('location')} placeholder="City or Remote" /></Field>
        </div>
        <div className="two">
          <Field label="Employment type"><select value={form.employmentType} onChange={set('employmentType')}>{EMPLOYMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Experience level"><select value={form.experienceLevel} onChange={set('experienceLevel')}>{EXPERIENCE_LEVELS.map((t) => <option key={t}>{t}</option>)}</select></Field>
        </div>
        <div className="two">
          <Field label="Minimum salary (₹ per year)" error={errors['salary.min'] || errors.salaryMin}><input type="number" min="0" value={form.salaryMin} onChange={set('salaryMin')} /></Field>
          <Field label="Maximum salary (₹ per year)" error={errors['salary.max'] || errors.salaryMax}><input type="number" min="0" value={form.salaryMax} onChange={set('salaryMax')} /></Field>
        </div>
        <Field label="Required skills" hint="Separate with commas, e.g. react, node.js, mongodb"><input value={form.skills} onChange={set('skills')} /></Field>
        <Field label="Description" error={errors.description} hint={`${form.description.trim().length} characters (minimum 30)`}>
          <textarea rows="8" value={form.description} onChange={set('description')} />
        </Field>
        <div className="row end">
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/recruiter')}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Publish job'}</button>
        </div>
      </form>
    </section>
  );
}
