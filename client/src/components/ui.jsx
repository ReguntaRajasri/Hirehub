import { APPLICATION_STATUSES } from '../utils/constants.js';

export const Loader = ({ label = 'Loading…' }) => (
  <div className="state" role="status"><span className="spinner" aria-hidden /> {label}</div>
);

export const ErrorBanner = ({ message, onRetry }) =>
  message ? (
    <div className="banner banner-error" role="alert">
      <span>{message}</span>
      {onRetry && <button className="btn btn-sm btn-ghost" onClick={onRetry}>Try again</button>}
    </div>
  ) : null;

export const EmptyState = ({ title, hint, action }) => (
  <div className="state empty">
    <strong>{title}</strong>
    {hint && <p>{hint}</p>}
    {action}
  </div>
);

export const StatusBadge = ({ status }) => (
  <span className={`badge badge-${String(status).toLowerCase()}`}>{status}</span>
);

export const Field = ({ label, error, children, hint }) => (
  <label className={`field ${error ? 'has-error' : ''}`}>
    <span className="field-label">{label}</span>
    {children}
    {hint && !error && <span className="field-hint">{hint}</span>}
    {error && <span className="field-error">{error}</span>}
  </label>
);

export const StatCard = ({ label, value, tone }) => (
  <div className={`stat ${tone ? `stat-${tone}` : ''}`}>
    <span className="stat-value">{value ?? 0}</span>
    <span className="stat-label">{label}</span>
  </div>
);

// Horizontal tracker showing where an application is in the pipeline
export const StatusTracker = ({ status }) => {
  const rejected = status === 'Rejected';
  const steps = rejected ? ['Applied', 'Screening', 'Interview', 'Rejected'] : APPLICATION_STATUSES.filter((s) => s !== 'Rejected');
  const current = steps.indexOf(status);
  return (
    <ol className="tracker" aria-label={`Application status: ${status}`}>
      {steps.map((s, i) => (
        <li key={s} className={`${i < current ? 'done' : ''} ${i === current ? (rejected ? 'current bad' : 'current') : ''}`}>
          {s}
        </li>
      ))}
    </ol>
  );
};

export const Pagination = ({ pagination, onChange }) => {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages } = pagination;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button className="btn btn-sm btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn btn-sm btn-ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
};

export const ConfirmDialog = ({ open, title, message, confirmLabel = 'Confirm', danger, busy, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="row end">
          <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
