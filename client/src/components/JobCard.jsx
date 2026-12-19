import { Link } from 'react-router-dom';
import { formatSalary, timeAgo } from '../utils/format.js';

export default function JobCard({ job }) {
  return (
    <article className="card job-card">
      <div className="job-card-head">
        <div className="avatar" aria-hidden>{job.company.charAt(0).toUpperCase()}</div>
        <div>
          <h3><Link to={`/jobs/${job._id}`}>{job.title}</Link></h3>
          <p className="muted">{job.company} · {job.location}</p>
        </div>
      </div>
      <div className="chips">
        <span className="chip chip-solid">{job.employmentType}</span>
        <span className="chip">{job.experienceLevel}</span>
        {job.requiredSkills.slice(0, 4).map((s) => <span key={s} className="chip">{s}</span>)}
      </div>
      <div className="job-card-foot">
        <span className="salary">{formatSalary(job.salary)}</span>
        <span className="muted small">{timeAgo(job.createdAt)}</span>
      </div>
    </article>
  );
}
