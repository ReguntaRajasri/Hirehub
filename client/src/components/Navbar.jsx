import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPath } from '../utils/constants.js';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const links = !user ? [] : user.role === 'candidate'
    ? [['/candidate', 'Dashboard'], ['/jobs', 'Browse jobs'], ['/applications', 'My applications']]
    : user.role === 'recruiter'
    ? [['/recruiter', 'Dashboard'], ['/recruiter/jobs/new', 'Post a job'], ['/jobs', 'All jobs']]
    : [['/admin', 'Admin'], ['/jobs', 'All jobs']];

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to={user ? dashboardPath(user.role) : '/'} className="brand" onClick={close}>HireHub</Link>
        <button className="nav-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
        <nav className={`nav-links ${open ? 'open' : ''}`}>
          {!user && <NavLink to="/jobs" onClick={close}>Browse jobs</NavLink>}
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end onClick={close}>{label}</NavLink>
          ))}
          <span className="nav-spacer" />
          {user ? (
            <>
              <NavLink to="/profile" onClick={close}>{user.name.split(' ')[0]}</NavLink>
              <button className="btn btn-sm btn-ghost" onClick={() => { close(); logout(); navigate('/'); }}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Log in</NavLink>
              <Link to="/register" className="btn btn-sm btn-primary" onClick={close}>Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
