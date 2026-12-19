import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { jobService } from '../services/index.js';
import JobCard from '../components/JobCard.jsx';
import { EmptyState, ErrorBanner, Loader, Pagination } from '../components/ui.jsx';
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS } from '../utils/constants.js';

const KEYS = ['q', 'location', 'skills', 'employmentType', 'experienceLevel', 'minSalary', 'sort', 'page'];

export default function Jobs() {
  const [params, setParams] = useSearchParams();
  const query = Object.fromEntries(KEYS.filter((k) => params.get(k)).map((k) => [k, params.get(k)]));
  const [draft, setDraft] = useState(query);
  useEffect(() => { setDraft(Object.fromEntries(KEYS.filter((k) => params.get(k)).map((k) => [k, params.get(k)]))); }, [params]);

  const { data, loading, error, reload } = useFetch(() => jobService.list({ ...query, limit: 9 }), [params.toString()]);

  const apply = (next) => {
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v));
    setParams(clean);
  };
  const submit = (e) => { e.preventDefault(); apply({ ...draft, page: '' }); };
  const toggleType = (t) => {
    const cur = (draft.employmentType || '').split(',').filter(Boolean);
    const next = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t];
    const updated = { ...draft, employmentType: next.join(','), page: '' };
    setDraft(updated);
    apply(updated);
  };
  const selectedTypes = (draft.employmentType || '').split(',');

  return (
    <div className="jobs-layout">
      <aside className="card filters">
        <form onSubmit={submit}>
          <h2>Search</h2>
          <label className="field"><span className="field-label">Title, company or keyword</span>
            <input value={draft.q || ''} onChange={(e) => setDraft({ ...draft, q: e.target.value })} /></label>
          <label className="field"><span className="field-label">Location</span>
            <input value={draft.location || ''} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></label>
          <label className="field"><span className="field-label">Skills (comma separated)</span>
            <input value={draft.skills || ''} onChange={(e) => setDraft({ ...draft, skills: e.target.value })} placeholder="react, node.js" /></label>
          <label className="field"><span className="field-label">Minimum yearly salary</span>
            <input type="number" min="0" value={draft.minSalary || ''} onChange={(e) => setDraft({ ...draft, minSalary: e.target.value })} /></label>
          <button className="btn btn-primary btn-block">Apply search</button>
        </form>
        <fieldset>
          <legend className="field-label">Employment type</legend>
          {EMPLOYMENT_TYPES.map((t) => (
            <label key={t} className="check"><input type="checkbox" checked={selectedTypes.includes(t)} onChange={() => toggleType(t)} /> {t}</label>
          ))}
        </fieldset>
        <label className="field"><span className="field-label">Experience</span>
          <select value={draft.experienceLevel || ''} onChange={(e) => { const u = { ...draft, experienceLevel: e.target.value, page: '' }; setDraft(u); apply(u); }}>
            <option value="">Any</option>
            {EXPERIENCE_LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select></label>
        <label className="field"><span className="field-label">Sort by</span>
          <select value={draft.sort || 'newest'} onChange={(e) => { const u = { ...draft, sort: e.target.value, page: '' }; setDraft(u); apply(u); }}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="salary">Highest salary</option>
          </select></label>
        {Object.keys(query).length > 0 && <button className="btn btn-ghost btn-block" onClick={() => setParams({})}>Clear all</button>}
      </aside>

      <section>
        <h1>Open positions {data && <span className="muted count">({data.pagination.total})</span>}</h1>
        <ErrorBanner message={error} onRetry={reload} />
        {loading && <Loader label="Finding jobs…" />}
        {!loading && !error && data.jobs.length === 0 && (
          <EmptyState title="No jobs match your search" hint="Try fewer filters or a different keyword." action={<button className="btn btn-ghost" onClick={() => setParams({})}>Clear filters</button>} />
        )}
        {!loading && data?.jobs.length > 0 && (
          <>
            <div className="grid">{data.jobs.map((j) => <JobCard key={j._id} job={j} />)}</div>
            <Pagination pagination={data.pagination} onChange={(p) => { apply({ ...query, page: String(p) }); window.scrollTo({ top: 0 }); }} />
          </>
        )}
      </section>
    </div>
  );
}
