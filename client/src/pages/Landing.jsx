import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { jobService } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPath } from '../utils/constants.js';
import { StatusTracker } from '../components/ui.jsx';

const POPULAR = ['react', 'node.js', 'python', 'mongodb', 'java'];

export default function Landing() {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data } = useFetch(() => jobService.list({ limit: 1 }), []);
  const total = data?.pagination.total;

  const go = (term) => navigate(`/jobs${term ? `?q=${encodeURIComponent(term)}` : ''}`);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Find the role. Know where every application stands.</h1>
          <p className="lead">Search open positions, apply with a resume, and follow each application from Applied to Selected. Recruiters post roles and move candidates through the pipeline in one place.</p>
          <form className="hero-search" onSubmit={(e) => { e.preventDefault(); go(q.trim()); }}>
            <input aria-label="Search jobs" placeholder="Job title, company or skill" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn btn-primary">Search jobs</button>
          </form>
          <div className="chips">
            <span className="muted small">Popular:</span>
            {POPULAR.map((s) => <button key={s} className="chip chip-btn" onClick={() => go(s)}>{s}</button>)}
          </div>
          {total !== undefined && <p className="muted small">{total} open {total === 1 ? 'role' : 'roles'} right now</p>}
        </div>
        <aside className="card hero-card" aria-label="Example application tracker">
          <p className="small muted">Frontend Developer · Northwind Labs</p>
          <h3>Your application</h3>
          <StatusTracker status="Interview" />
          <p className="small muted">Updated by the recruiter. You see every change as it happens.</p>
        </aside>
      </section>

      <section className="split">
        <div className="card">
          <h2>If you are looking for work</h2>
          <p>Filter by employment type, experience and skills. Apply once per job, attach your resume, and check progress from your dashboard.</p>
          <Link className="btn btn-primary" to={user ? dashboardPath(user.role) : '/register'}>{user ? 'Open dashboard' : 'Create a candidate account'}</Link>
        </div>
        <div className="card">
          <h2>If you are hiring</h2>
          <p>Post a role in a minute, review applicants with their resumes, and update each candidate's status as you go.</p>
          <Link className="btn btn-ghost" to={user ? dashboardPath(user.role) : '/register'}>{user ? 'Open dashboard' : 'Create a recruiter account'}</Link>
        </div>
      </section>
    </>
  );
}
