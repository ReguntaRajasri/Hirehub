import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { jobService, userService } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog, EmptyState, ErrorBanner, Loader, StatCard, StatusBadge } from '../components/ui.jsx';
import { APPLICATION_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { getErrorMessage } from '../services/api.js';

export default function RecruiterDashboard() {
  const toast = useToast();
  const stats = useFetch(() => userService.dashboard(), []);
  const jobs = useFetch(() => jobService.mine(), []);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => { stats.reload(); jobs.reload(); };

  const toggle = async (job) => {
    const status = job.status === 'open' ? 'closed' : 'open';
    try { await jobService.update(job._id, { status }); toast.success(status === 'open' ? 'Job reopened' : 'Job closed'); refresh(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };
  const remove = async () => {
    setBusy(true);
    try { await jobService.remove(toDelete._id); toast.success('Job deleted'); setToDelete(null); refresh(); }
    catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const s = stats.data;
  return (
    <>
      <div className="row between wrap">
        <h1>Recruiter dashboard</h1>
        <Link className="btn btn-primary" to="/recruiter/jobs/new">Post a job</Link>
      </div>
      <ErrorBanner message={stats.error} onRetry={stats.reload} />
      {s && (
        <div className="stats">
          <StatCard label="Open jobs" value={s.jobsByStatus.open} tone="brand" />
          <StatCard label="Closed jobs" value={s.jobsByStatus.closed} />
          <StatCard label="Total applicants" value={s.totalApplicants} tone="brand" />
          {APPLICATION_STATUSES.map((st) => <StatCard key={st} label={st} value={s.byStatus[st]} />)}
        </div>
      )}

      <section className="card">
        <h2>Your job postings</h2>
        <ErrorBanner message={jobs.error} onRetry={jobs.reload} />
        {jobs.loading && <Loader />}
        {jobs.data && jobs.data.jobs.length === 0 && <EmptyState title="You have not posted any jobs" action={<Link className="btn btn-primary" to="/recruiter/jobs/new">Post your first job</Link>} />}
        {jobs.data?.jobs.length > 0 && (
          <div className="table-wrap"><table>
            <thead><tr><th>Title</th><th>Status</th><th>Applicants</th><th>Posted</th><th>Actions</th></tr></thead>
            <tbody>{jobs.data.jobs.map((j) => (
              <tr key={j._id}>
                <td><Link to={`/jobs/${j._id}`}>{j.title}</Link><div className="muted small">{j.location}</div></td>
                <td><span className={`badge badge-job-${j.status}`}>{j.status}</span></td>
                <td>{j.applicantCount}</td>
                <td>{formatDate(j.createdAt)}</td>
                <td className="actions">
                  <Link className="btn btn-sm btn-ghost" to={`/recruiter/jobs/${j._id}/applicants`}>Applicants</Link>
                  <Link className="btn btn-sm btn-ghost" to={`/recruiter/jobs/${j._id}/edit`}>Edit</Link>
                  {j.status !== 'removed' && <button className="btn btn-sm btn-ghost" onClick={() => toggle(j)}>{j.status === 'open' ? 'Close' : 'Reopen'}</button>}
                  <button className="btn btn-sm btn-danger-ghost" onClick={() => setToDelete(j)}>Delete</button>
                </td>
              </tr>))}</tbody>
          </table></div>
        )}
      </section>

      <section className="card">
        <h2>Recent applicants</h2>
        {s && s.recent.length === 0 ? <p className="muted">New applications will appear here.</p> : (
          <ul className="list">{s?.recent.map((a) => (
            <li key={a._id}>
              <div><strong>{a.candidateId?.name || 'Candidate'}</strong><p className="muted small">applied for {a.jobId?.title} · {formatDate(a.appliedAt)}</p></div>
              <StatusBadge status={a.status} />
            </li>))}</ul>
        )}
      </section>

      <ConfirmDialog open={!!toDelete} danger busy={busy} title="Delete this job?" confirmLabel="Delete job"
        message={`"${toDelete?.title}" and all of its applications (including uploaded resumes) will be permanently removed. Close the job instead if you only want to stop new applications.`}
        onConfirm={remove} onCancel={() => setToDelete(null)} />
    </>
  );
}
