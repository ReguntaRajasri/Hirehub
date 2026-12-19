const mongoose = require('mongoose');
const Job = require('../models/Job');
const Application = require('../models/Application');
const asyncHandler = require('../utils/asyncHandler');
const { toSkillArray } = require('../utils/helpers');

exports.getProfile = asyncHandler(async (req, res) => res.json({ success: true, data: { user: req.user } }));

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  const { name, phone, profile = {} } = req.body;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  const fields = ['headline', 'bio', 'location', 'education', 'company', 'website'];
  fields.forEach((f) => { if (typeof profile[f] === 'string') user.profile[f] = profile[f]; });
  if (profile.experienceYears !== undefined && profile.experienceYears !== '') user.profile.experienceYears = Number(profile.experienceYears);
  if (profile.skills !== undefined) user.profile.skills = toSkillArray(profile.skills);
  // email, role, password and isActive are intentionally NOT editable here
  await user.save();
  res.json({ success: true, message: 'Profile updated', data: { user } });
});

const countBy = (rows) => rows.reduce((a, r) => ({ ...a, [r._id]: r.count }), {});

// Role-specific numbers for dashboard summary cards
exports.dashboard = asyncHandler(async (req, res) => {
  const { _id, role } = req.user;
  if (role === 'candidate') {
    const byStatus = countBy(await Application.aggregate([
      { $match: { candidateId: _id } }, { $group: { _id: '$status', count: { $sum: 1 } } },
    ]));
    const recent = await Application.find({ candidateId: _id }).sort({ appliedAt: -1 }).limit(5)
      .populate('jobId', 'title company location status');
    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    return res.json({ success: true, data: { total, byStatus, recent } });
  }
  if (role === 'recruiter') {
    const jobs = await Job.find({ recruiterId: _id }).select('_id status');
    const jobIds = jobs.map((j) => j._id);
    const jobsByStatus = jobs.reduce((a, j) => ({ ...a, [j.status]: (a[j.status] || 0) + 1 }), {});
    const byStatus = countBy(await Application.aggregate([
      { $match: { jobId: { $in: jobIds } } }, { $group: { _id: '$status', count: { $sum: 1 } } },
    ]));
    const recent = await Application.find({ jobId: { $in: jobIds } }).sort({ appliedAt: -1 }).limit(5)
      .populate('candidateId', 'name email').populate('jobId', 'title');
    const totalApplicants = Object.values(byStatus).reduce((a, b) => a + b, 0);
    return res.json({ success: true, data: { totalJobs: jobs.length, jobsByStatus, totalApplicants, byStatus, recent } });
  }
  res.json({ success: true, data: {} });
});
