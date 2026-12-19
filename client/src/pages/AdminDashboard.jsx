import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { adminService } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, ErrorBanner, Loader, Pagination, StatCard } from '../components/ui.jsx';
import { APPLICATION_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { getErrorMessage } from '../services/api.js';

function UsersTab() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const { data, loading, error, reload } = useFetch(() => adminService.users({ page, role, q: term }), [page, role, term]);
  const toggle = async (u) => {
    try { await adminService.setUserActive(u._id, !u.isActive); toast.success(u.isActive ? 'User deactivated' : 'User activated'); reload(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <>
      <form className="row wrap" onSubmit={(e) => { e.preventDefault(); setPage(1); setTerm(q); }}>
        <input aria-label="Search users" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Role" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">All roles</option><option value="candidate">Candidates</option><option value="recruiter">Recruiters</option><option value="admin">Admins</option>
        </select>
        <button className="btn btn-ghost">Search</button>
      </form>
      <ErrorBanner message={error} onRetry={reload} />
      {loading && <Loader />}
      {data && data.users.length === 0 && <EmptyState title="No users found" />}
      {data?.users.length > 0 && (<>
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th /></tr></thead>
          <tbody>{data.users.map((u) => (
            <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{formatDate(u.createdAt)}</td>
              <td><span className={`badge ${u.isActive ? 'badge-selected' : 'badge-rejected'}`}>{u.isActive ? 'Active' : 'Deactivated'}</span></td>
              <td>{u.role !== 'admin' && <button className="btn btn-sm btn-ghost" onClick={() => toggle(u)}>{u.isActive ? 'Deactivate' : 'Activate'}</button>}</td></tr>))}</tbody>
        </table></div>
        <Pagination pagination={data.pagination} onChange={setPage} />
      </>)}
    </>
  );
}

function JobsTab() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch(() => adminService.jobs({ page, status }), [page, status]);
  const change = async (j, s) => {
    try { await adminService.setJobStatus(j._id, s); toast.success(`Job set to ${s}`); reload(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <>
      <select aria-label="Job status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
        <option value="">All statuses</option><option value="open">Open</option><option value="closed">Closed</option><option value="removed">Removed</option>
      </select>
      <ErrorBanner message={error} onRetry={reload} />
      {loading && <Loader />}
      {data && data.jobs.length === 0 && <EmptyState title="No jobs found" />}
      {data?.jobs.length > 0 && (<>
        <div className="table-wrap"><table>
          <thead><tr><th>Job</th><th>Recruiter</th><th>Applicants</th><th>Posted</th><th>Status</th></tr></thead>
          <tbody>{data.jobs.map((j) => (
            <tr key={j._id}>
              <td><Link to={`/jobs/${j._id}`}>{j.title}</Link><div className="muted small">{j.company}</div></td>
              <td>{j.recruiterId?.name}<div className="muted small">{j.recruiterId?.email}</div></td>
              <td>{j.applicantCount}</td><td>{formatDate(j.createdAt)}</td>
              <td><select aria-label={`Status for ${j.title}`} value={j.status} onChange={(e) => change(j, e.target.value)}>
                <option value="open">open</option><option value="closed">closed</option><option value="removed">removed</option></select></td>
            </tr>))}</tbody>
        </table></div>
        <Pagination pagination={data.pagination} onChange={setPage} />
      </>)}
    </>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('users');
  const { data, error, reload } = useFetch(() => adminService.stats(), []);
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  return (
    <>
      <h1>Administration</h1>
      <ErrorBanner message={error} onRetry={reload} />
      {data && (
        <div className="stats">
          <StatCard label="Users" value={sum(data.users)} tone="brand" />
          <StatCard label="Candidates" value={data.users.candidate} />
          <StatCard label="Recruiters" value={data.users.recruiter} />
          <StatCard label="Open jobs" value={data.jobs.open} tone="brand" />
          <StatCard label="Closed / removed" value={(data.jobs.closed || 0) + (data.jobs.removed || 0)} />
          <StatCard label="Applications" value={sum(data.applications)} tone="brand" />
          <StatCard label="This week" value={data.applicationsThisWeek} />
          {APPLICATION_STATUSES.map((s) => <StatCard key={s} label={s} value={data.applications[s]} />)}
        </div>
      )}
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'users'} className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Users</button>
        <button role="tab" aria-selected={tab === 'jobs'} className={tab === 'jobs' ? 'active' : ''} onClick={() => setTab('jobs')}>Job postings</button>
      </div>
      <section className="card">{tab === 'users' ? <UsersTab /> : <JobsTab />}</section>
    </>
  );
}
