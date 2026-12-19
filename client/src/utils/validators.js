const EMAIL = /^\S+@\S+\.\S+$/;
const PHONE = /^[0-9+\-\s()]{7,15}$/;

export const validateRegister = ({ name, email, password, role, phone }) => {
  const e = {};
  if (name.trim().length < 2) e.name = 'Enter your full name (at least 2 characters)';
  if (!EMAIL.test(email)) e.email = 'Enter a valid email address';
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    e.password = 'Use at least 8 characters with a letter and a number';
  if (!['candidate', 'recruiter'].includes(role)) e.role = 'Choose a role';
  if (phone && !PHONE.test(phone)) e.phone = 'Enter a valid phone number';
  return e;
};

export const validateLogin = ({ email, password }) => {
  const e = {};
  if (!EMAIL.test(email)) e.email = 'Enter a valid email address';
  if (!password) e.password = 'Enter your password';
  return e;
};

export const validateJob = (f) => {
  const e = {};
  if (f.title.trim().length < 3) e.title = 'Title must be at least 3 characters';
  if (f.company.trim().length < 2) e.company = 'Company name is required';
  if (f.location.trim().length < 2) e.location = 'Location is required';
  if (f.description.trim().length < 30) e.description = 'Describe the role in at least 30 characters';
  if (f.salaryMin !== '' && Number(f.salaryMin) < 0) e.salaryMin = 'Must be positive';
  if (f.salaryMax !== '' && Number(f.salaryMax) < 0) e.salaryMax = 'Must be positive';
  if (f.salaryMin !== '' && f.salaryMax !== '' && Number(f.salaryMax) < Number(f.salaryMin))
    e.salaryMax = 'Maximum must be at least the minimum';
  return e;
};

export const validateProfile = ({ name, phone, experienceYears }) => {
  const e = {};
  if (name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (phone && !PHONE.test(phone)) e.phone = 'Enter a valid phone number';
  if (experienceYears !== '' && (Number(experienceYears) < 0 || Number(experienceYears) > 60))
    e.experienceYears = 'Enter a value between 0 and 60';
  return e;
};
