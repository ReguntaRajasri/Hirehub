const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, str } = require('../utils/helpers');
const { ROLES, JOB_STATUSES } = require('../utils/constants');

const group = async (Model, field) =>
  Object.fromEntries((await Model.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }])).map((r) => [r._id, r.count]));
const paging = (req) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  return { page, limit };
};

exports.stats = asyncHandler(async (_req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const [users, jobs, applications, applicationsThisWeek] = await Promise.all([
    group(User, 'role'), group(Job, 'status'), group(Application, 'status'),
    Application.countDocuments({ appliedAt: { $gte: weekAgo } }),
  ]);
  res.json({ success: true, data: { users, jobs, applications, applicationsThisWeek } });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit } = paging(req);
  const filter = {};
  if (ROLES.includes(req.query.role)) filter.role = req.query.role;
  const q = str(req.query.q);
  if (q) { const rx = new RegExp(escapeRegex(q), 'i'); filter.$or = [{ name: rx }, { email: rx }]; }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: { users, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } } });
});

exports.setUserActive = asyncHandler(async (req, res) => {
  if (typeof req.body.isActive !== 'boolean') throw new ApiError(400, 'isActive must be true or false');
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.role === 'admin') throw new ApiError(403, 'Administrator accounts cannot be deactivated here.');
  user.isActive = req.body.isActive;
  await user.save();
  res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}`, data: { user } });
});

exports.listJobs = asyncHandler(async (req, res) => {
  const { page, limit } = paging(req);
  const filter = {};
  if (JOB_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('recruiterId', 'name email').lean(),
    Job.countDocuments(filter),
  ]);
  const counts = await Application.aggregate([
    { $match: { jobId: { $in: jobs.map((j) => j._id) } } }, { $group: { _id: '$jobId', count: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ success: true, data: {
    jobs: jobs.map((j) => ({ ...j, applicantCount: map[String(j._id)] || 0 })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  } });
});

exports.setJobStatus = asyncHandler(async (req, res) => {
  if (!JOB_STATUSES.includes(req.body.status)) throw new ApiError(400, `Status must be one of: ${JOB_STATUSES.join(', ')}`);
  const job = await Job.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  if (!job) throw new ApiError(404, 'Job not found.');
  res.json({ success: true, message: 'Job status updated', data: { job } });
});
