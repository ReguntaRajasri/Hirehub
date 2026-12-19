import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { applicationService } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, ErrorBanner, Loader, StatusBadge, StatusTracker } from '../components/ui.jsx';
import { APPLICATION_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { getErrorMessage } from '../services/api.js';

export default function MyApplications() {
  const { data, loading, error, reload } = useFetch(() => applicationService.mine(), []);
  const [filter, setFilter] = useState('All');
  const toast = useToast();
  const list = (data?.applications || []).filter((a) => filter === 'All' || a.status === filter);

  const download = async (a) => {
    try { await applicationService.downloadResume(a._id, a.resume.originalName); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <>
      <h1>My applications</h1>
      <div className="tabs" role="tablist">
        {['All', ...APPLICATION_STATUSES].map((s) => (
          <button key={s} role="tab" aria-selected={filter === s} className={filter === s ? 'active' : ''} onClick={() => setFilter(s)}>{s}</button>
        ))}
      </div>
      <ErrorBanner message={error} onRetry={reload} />
      {loading && <Loader />}
      {!loading && !error && list.length === 0 && (
        <EmptyState title={filter === 'All' ? 'You have not applied to any jobs' : `No applications in "${filter}"`} action={<Link className="btn btn-primary" to="/jobs">Browse jobs</Link>} />
      )}
      <div className="stack">
        {list.map((a) => (
          <article key={a._id} className="card">
            <div className="row between">
              <div>
                <h3>{a.jobId ? <Link to={`/jobs/${a.jobId._id}`}>{a.jobId.title}</Link> : 'Job no longer available'}</h3>
                <p className="muted">{a.jobId?.company} · {a.jobId?.location} · Applied {formatDate(a.appliedAt)}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <StatusTracker status={a.status} />
            {a.resume?.fileName && <button className="btn btn-sm btn-ghost" onClick={() => download(a)}>Download resume ({a.resume.originalName})</button>}
          </article>
        ))}
      </div>
    </>
  );
}
