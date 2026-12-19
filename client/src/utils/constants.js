export const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'];
export const EXPERIENCE_LEVELS = ['Entry', 'Mid', 'Senior'];
export const APPLICATION_STATUSES = ['Applied', 'Screening', 'Interview', 'Selected', 'Rejected'];
export const dashboardPath = (role) =>
  role === 'recruiter' ? '/recruiter' : role === 'admin' ? '/admin' : '/candidate';
