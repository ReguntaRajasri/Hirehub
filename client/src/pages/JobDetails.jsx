import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { applicationService, jobService } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorBanner, Field, Loader, StatusBadge } from '../components/ui.jsx';
import { formatBytes, formatDate, formatSalary } from '../utils/format.js';
import { getErrorMessage, getFieldErrors } from '../services/api.js';

function ApplyForm({ job, defaultPhone, onDone }) {
  const toast = useToast();
  const [phone, setPhone] = useState(defaultPhone || '');
  const [coverLetter, setCoverLetter] = useState('');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const pickFile = (e) => {
    const f = e.target.files[0];
    setErrors((x) => ({ ...x, resume: undefined }));
    if (!f) return setFile(null);
    if (!/\.(pdf|docx?)$/i.test(f.name)) return setErrors((x) => ({ ...x, resume: 'Upload a PDF, DOC or DOCX file' }));
    if (f.size > 2 * 1024 * 1024) return setErrors((x) => ({ ...x, resume: 'File must be 2 MB or smaller' }));
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (errors.resume) return;
    if (phone && !/^[0-9+\-\s()]{7,15}$/.test(phone)) return setErrors({ phone: 'Enter a valid phone number' });
    const fd = new FormData();
    fd.append('jobId', job._id);
    if (phone) fd.append('phone', phone);
    fd.append('coverLetter', coverLetter);
    if (file) fd.append('resume', file);
    setBusy(true); setServerError(''); setErrors({});
    try {
      const { application } = await applicationService.apply(fd);
      toast.success('Application submitted');
      onDone(application);
    } catch (err) {
      setServerError(getErrorMessage(err)); setErrors(getFieldErrors(err));
      if (err.response?.status === 409) onDone({ status: 'Applied' });
    } finally { setBusy(false); }
  };

  return (
    <form className="card apply" onSubmit={submit} noValidate>
      <h3>Apply for this job</h3>
      <ErrorBanner message={serverError} />
      <Field label="Phone" error={errors.phone}><input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      <Field label="Cover letter (optional)" error={errors.coverLetter} hint={`${coverLetter.length}/3000`}>
        <textarea rows="5" maxLength="3000" value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} />
      </Field>
      <Field label="Resume (optional)" error={errors.resume} hint={file ? `${file.name} · ${formatBytes(file.size)}` : 'PDF, DOC or DOCX up to 2 MB'}>
        <input type="file" accept=".pdf,.doc,.docx" onChange={pickFile} />
      </Field>
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button>
    </form>
  );
}

export default function JobDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload, setData } = useFetch(() => jobService.get(id), [id, user?._id]);

  if (loading) return <Loader label="Loading job…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;
  const { job, application } = data;
  const isOwner = user && (user.role === 'admin' || user._id === (job.recruiterId?._id || job.recruiterId));

  return (
    <div className="detail-layout">
      <article className="card">
        <Link to="/jobs" className="small">← All jobs</Link>
        <h1>{job.title}</h1>
        <p className="muted">{job.company} · {job.location} · Posted {formatDate(job.createdAt)}</p>
        {job.status !== 'open' && <div className="banner banner-warn">This job is {job.status} and hidden from candidates.</div>}
        <div className="chips">
          <span className="chip chip-solid">{job.employmentType}</span>
          <span className="chip">{job.experienceLevel} level</span>
          <span className="chip">{formatSalary(job.salary)}</span>
        </div>
        <h2>About the role</h2>
        <p className="prewrap">{job.description}</p>
        <h2>Skills</h2>
        <div className="chips">{job.requiredSkills.length ? job.requiredSkills.map((s) => <span key={s} className="chip">{s}</span>) : <span className="muted">None listed</span>}</div>
      </article>

      <aside>
        {!user && <div className="card"><h3>Interested?</h3><p className="muted">Log in as a candidate to apply.</p>
          <Link className="btn btn-primary btn-block" to="/login" state={{ from: `/jobs/${id}` }}>Log in to apply</Link></div>}
        {user?.role === 'candidate' && job.status === 'open' && (application
          ? <div className="card"><h3>You applied</h3><p>Current status: <StatusBadge status={application.status} /></p>
              <Link className="btn btn-ghost btn-block" to="/applications">Track application</Link></div>
          : <ApplyForm job={job} defaultPhone={user.phone} onDone={(a) => setData({ ...data, application: a })} />)}
        {isOwner && (
          <div className="card"><h3>Manage this posting</h3>
            <Link className="btn btn-primary btn-block" to={`/recruiter/jobs/${job._id}/applicants`}>View applicants</Link>
            {user.role === 'recruiter' && <Link className="btn btn-ghost btn-block" to={`/recruiter/jobs/${job._id}/edit`}>Edit job</Link>}
          </div>)}
      </aside>
    </div>
  );
}
