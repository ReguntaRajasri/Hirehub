import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { applicationService, jobService } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, ErrorBanner, Loader, StatusBadge } from '../components/ui.jsx';
import { APPLICATION_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { getErrorMessage } from '../services/api.js';

export default function ManageApplicants() {
  const { id } = useParams();
  const toast = useToast();
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(null);
  const [saving, setSaving] = useState(null);
  const { data, loading, error, reload, setData } = useFetch(() => jobService.applicants(id), [id]);

  const change = async (app, status) => {
    setSaving(app._id);
    try {
      await applicationService.setStatus(app._id, status);
      setData({ ...data, applications: data.applications.map((a) => (a._id === app._id ? { ...a, status } : a)) });
      toast.success(`${app.candidateId?.name || 'Candidate'} moved to ${status}`);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSaving(null); }
  };
  const download = async (a) => {
    try { await applicationService.downloadResume(a._id, a.resume.originalName); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };

  if (loading) return <Loader label="Loading applicants…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;
  const counts = data.applications.reduce((a, x) => ({ ...a, [x.status]: (a[x.status] || 0) + 1 }), {});
  const list = data.applications.filter((a) => filter === 'All' || a.status === filter);

  return (
    <>
      <Link to="/recruiter" className="small">← Dashboard</Link>
      <h1>Applicants for {data.job.title}</h1>
      <p className="muted">{data.job.company} · {data.applications.length} total</p>
      <div className="tabs" role="tablist">
        {['All', ...APPLICATION_STATUSES].map((s) => (
          <button key={s} role="tab" aria-selected={filter === s} className={filter === s ? 'active' : ''} onClick={() => setFilter(s)}>
            {s} {s === 'All' ? data.applications.length : counts[s] || 0}
          </button>
        ))}
      </div>
      {list.length === 0 && <EmptyState title="No applicants here yet" hint={filter === 'All' ? 'Share the job link to attract candidates.' : 'Try another status tab.'} />}
      <div className="stack">
        {list.map((a) => {
          const c = a.candidateId || {};
          return (
            <article key={a._id} className="card">
              <div className="row between wrap">
                <div>
                  <h3>{c.name || 'Deleted user'}</h3>
                  <p className="muted">{c.email}{(a.phone || c.phone) && ` · ${a.phone || c.phone}`} · Applied {formatDate(a.appliedAt)}</p>
                </div>
                <div className="row">
                  <StatusBadge status={a.status} />
                  <select aria-label={`Change status for ${c.name}`} value={a.status} disabled={saving === a._id} onChange={(e) => change(a, e.target.value)}>
                    {APPLICATION_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="row wrap">
                <button className="btn btn-sm btn-ghost" onClick={() => setOpen(open === a._id ? null : a._id)}>{open === a._id ? 'Hide details' : 'View details'}</button>
                {a.resume?.fileName ? <button className="btn btn-sm btn-ghost" onClick={() => download(a)}>Download resume</button> : <span className="muted small">No resume attached</span>}
              </div>
              {open === a._id && (
                <div className="details">
                  {c.profile?.headline && <p><strong>{c.profile.headline}</strong></p>}
                  <p className="muted small">{[c.profile?.location, c.profile?.experienceYears ? `${c.profile.experienceYears} yrs experience` : '', c.profile?.education].filter(Boolean).join(' · ')}</p>
                  {c.profile?.skills?.length > 0 && <div className="chips">{c.profile.skills.map((s) => <span className="chip" key={s}>{s}</span>)}</div>}
                  <h4>Cover letter</h4>
                  <p className="prewrap">{a.coverLetter || 'No cover letter provided.'}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
