import api from './api.js';

const data = (p) => p.then((r) => r.data.data);

export const authService = {
  register: (body) => data(api.post('/auth/register', body)),
  login: (body) => data(api.post('/auth/login', body)),
  me: () => data(api.get('/auth/me')),
};

export const jobService = {
  list: (params) => data(api.get('/jobs', { params })),
  mine: () => data(api.get('/jobs/mine')),
  get: (id) => data(api.get(`/jobs/${id}`)),
  create: (body) => data(api.post('/jobs', body)),
  update: (id, body) => data(api.put(`/jobs/${id}`, body)),
  remove: (id) => data(api.delete(`/jobs/${id}`)),
  applicants: (id, params) => data(api.get(`/jobs/${id}/applications`, { params })),
};

export const applicationService = {
  apply: (formData) => data(api.post('/applications', formData)),
  mine: () => data(api.get('/applications/my')),
  setStatus: (id, status) => data(api.patch(`/applications/${id}/status`, { status })),
  // Resume is protected, so fetch as a blob with the auth header and save it
  downloadResume: async (id, fileName) => {
    const res = await api.get(`/applications/${id}/resume`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'resume';
    a.click();
    URL.revokeObjectURL(url);
  },
};

export const userService = {
  profile: () => data(api.get('/users/profile')),
  updateProfile: (body) => data(api.put('/users/profile', body)),
  dashboard: () => data(api.get('/users/dashboard')),
};

export const adminService = {
  stats: () => data(api.get('/admin/stats')),
  users: (params) => data(api.get('/admin/users', { params })),
  setUserActive: (id, isActive) => data(api.patch(`/admin/users/${id}/active`, { isActive })),
  jobs: (params) => data(api.get('/admin/jobs', { params })),
  setJobStatus: (id, status) => data(api.patch(`/admin/jobs/${id}/status`, { status })),
};
