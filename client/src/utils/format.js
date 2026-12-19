export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const timeAgo = (d) => {
  const days = Math.floor((Date.now() - new Date(d)) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return formatDate(d);
};

const compact = (n) =>
  new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const formatSalary = (s) => {
  if (!s || (s.min == null && s.max == null)) return 'Salary not disclosed';
  const cur = s.currency === 'INR' ? '₹' : `${s.currency || ''} `;
  if (s.min != null && s.max != null) return `${cur}${compact(s.min)} – ${compact(s.max)} / year`;
  return `${cur}${compact(s.min ?? s.max)} / year`;
};

export const formatBytes = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);
