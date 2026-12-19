const Job = require('../models/Job');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeFile } = require('../services/file.service');
const { escapeRegex, str, toSkillArray, pick } = require('../utils/helpers');
const { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, APPLICATION_STATUSES } = require('../utils/constants');

const EDITABLE = ['title', 'company', 'description', 'location', 'employmentType', 'experienceLevel', 'status'];
const isOwnerOrAdmin = (job, user) => user.role === 'admin' || String(job.recruiterId._id || job.recruiterId) === String(user._id);

const cleanSalary = (s) => {
  if (!s) return undefined;
  const out = { currency: str(s.currency) || 'INR' };
  if (s.min !== undefined && s.min !== '') out.min = Number(s.min);
  if (s.max !== undefined && s.max !== '') out.max = Number(s.max);
  return out;
};

exports.listJobs = asyncHandler(async (req, res) => {
  const q = str(req.query.q);
  const location = str(req.query.location);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 50);

  const filter = { status: 'open' };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { company: rx }, { location: rx }, { requiredSkills: rx }, { description: rx }];
  }
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');
  const types = str(req.query.employmentType).split(',').filter((t) => EMPLOYMENT_TYPES.includes(t));
  if (types.length) filter.employmentType = { $in: types };
  const levels = str(req.query.experienceLevel).split(',').filter((t) => EXPERIENCE_LEVELS.includes(t));
  if (levels.length) filter.experienceLevel = { $in: levels };
  const skills = toSkillArray(str(req.query.skills));
  if (skills.length) filter.requiredSkills = { $in: skills };
  const minSalary = Number(req.query.minSalary);
  if (minSalary > 0) filter['salary.max'] = { $gte: minSalary };

  const sortMap = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, salary: { 'salary.max': -1, createdAt: -1 } };
  const sort = sortMap[req.query.sort] || sortMap.newest;

  const [jobs, total] = await Promise.all([
    Job.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate('recruiterId', 'name'),
    Job.countDocuments(filter),
  ]);
  res.json({ success: true, data: { jobs, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } } });
});

exports.myJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiterId: req.user._id }).sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([
    { $match: { jobId: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: '$jobId', count: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ success: true, data: { jobs: jobs.map((j) => ({ ...j, applicantCount: map[String(j._id)] || 0 })) } });
});

exports.getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate('recruiterId', 'name profile.company');
  if (!job) throw new ApiError(404, 'Job not found.');
  const privileged = req.user && isOwnerOrAdmin(job, req.user);
  if (job.status !== 'open' && !privileged) throw new ApiError(404, 'Job not found.');
  const data = { job: job.toJSON() };
  if (req.user?.role === 'candidate') {
    const app = await Application.findOne({ candidateId: req.user._id, jobId: job._id }).select('_id status');
    data.application = app || null;
  }
  res.json({ success: true, data });
});

exports.createJob = asyncHandler(async (req, res) => {
  const job = await Job.create({
    ...pick(req.body, EDITABLE.filter((f) => f !== 'status')),
    salary: cleanSalary(req.body.salary),
    requiredSkills: toSkillArray(req.body.requiredSkills),
    recruiterId: req.user._id,
  });
  res.status(201).json({ success: true, message: 'Job posted', data: { job } });
});

exports.updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found.');
  if (!isOwnerOrAdmin(job, req.user)) throw new ApiError(403, 'You can only edit your own job postings.');
  if (job.status === 'removed' && req.user.role !== 'admin') throw new ApiError(403, 'This posting was removed by an administrator.');
  Object.assign(job, pick(req.body, EDITABLE));
  if (req.body.salary !== undefined) job.salary = cleanSalary(req.body.salary);
  if (req.body.requiredSkills !== undefined) job.requiredSkills = toSkillArray(req.body.requiredSkills);
  await job.save();
  res.json({ success: true, message: 'Job updated', data: { job } });
});

exports.deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found.');
  if (!isOwnerOrAdmin(job, req.user)) throw new ApiError(403, 'You can only delete your own job postings.');
  const apps = await Application.find({ jobId: job._id }).select('resume.fileName');
  apps.forEach((a) => removeFile(a.resume?.fileName));
  await Application.deleteMany({ jobId: job._id }); // cascade
  await job.deleteOne();
  res.json({ success: true, message: 'Job and its applications deleted' });
});

exports.jobApplications = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found.');
  if (!isOwnerOrAdmin(job, req.user)) throw new ApiError(403, 'You can only view applicants for your own jobs.');
  const filter = { jobId: job._id };
  if (APPLICATION_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const applications = await Application.find(filter).sort({ appliedAt: -1 })
    .populate('candidateId', 'name email phone profile');
  res.json({ success: true, data: { job, applications } });
});
