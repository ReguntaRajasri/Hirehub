import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { userService } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { EmptyState, ErrorBanner, Loader, StatCard, StatusBadge } from '../components/ui.jsx';
import { APPLICATION_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';

export default function CandidateDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => userService.dashboard(), []);
  return (
    <>
      <h1>Hi {user.name.split(' ')[0]}, here is your search</h1>
      <ErrorBanner message={error} onRetry={reload} />
      {loading ? <Loader /> : data && (
        <>
          <div className="stats">
            <StatCard label="Total applications" value={data.total} tone="brand" />
            {APPLICATION_STATUSES.map((s) => <StatCard key={s} label={s} value={data.byStatus[s]} />)}
          </div>
          <section className="card">
            <div className="row between"><h2>Recent applications</h2><Link to="/applications">See all</Link></div>
            {data.recent.length === 0
              ? <EmptyState title="No applications yet" hint="Find a role and apply in a few clicks." action={<Link className="btn btn-primary" to="/jobs">Browse jobs</Link>} />
              : <ul className="list">{data.recent.map((a) => (
                  <li key={a._id}>
                    <div><strong>{a.jobId ? <Link to={`/jobs/${a.jobId._id}`}>{a.jobId.title}</Link> : 'Job removed'}</strong>
                      <p className="muted small">{a.jobId?.company} · Applied {formatDate(a.appliedAt)}</p></div>
                    <StatusBadge status={a.status} />
                  </li>))}</ul>}
          </section>
        </>
      )}
    </>
  );
}
