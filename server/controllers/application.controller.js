const Application = require('../models/Application');
const Job = require('../models/Job');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeFile, filePath } = require('../services/file.service');

exports.apply = asyncHandler(async (req, res) => {
  const cleanup = () => req.file && removeFile(req.file.filename);
  try {
    const job = await Job.findById(req.body.jobId);
    if (!job) throw new ApiError(404, 'Job not found.');
    if (job.status !== 'open') throw new ApiError(400, 'This job is no longer accepting applications.');
    if (await Application.exists({ candidateId: req.user._id, jobId: job._id }))
      throw new ApiError(409, 'You have already applied for this job.');

    const application = await Application.create({
      candidateId: req.user._id,
      jobId: job._id,
      phone: req.body.phone || req.user.phone,
      coverLetter: req.body.coverLetter || '',
      resume: req.file && {
        originalName: req.file.originalname, fileName: req.file.filename,
        mimeType: req.file.mimetype, size: req.file.size,
      },
      statusHistory: [{ status: 'Applied' }],
    });
    res.status(201).json({ success: true, message: 'Application submitted', data: { application } });
  } catch (err) {
    cleanup(); // also covers the unique-index race (error code 11000 -> 409 in error handler)
    throw err;
  }
});

exports.myApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ candidateId: req.user._id }).sort({ appliedAt: -1 })
    .populate('jobId', 'title company location employmentType status');
  res.json({ success: true, data: { applications } });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id).populate('jobId', 'recruiterId title');
  if (!application) throw new ApiError(404, 'Application not found.');
  const owns = application.jobId && String(application.jobId.recruiterId) === String(req.user._id);
  if (!owns && req.user.role !== 'admin') throw new ApiError(403, 'You can only update applications for your own jobs.');
  if (application.status !== req.body.status) {
    application.status = req.body.status;
    application.statusHistory.push({ status: req.body.status });
    await application.save();
  }
  res.json({ success: true, message: 'Status updated', data: { application } });
});

exports.downloadResume = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id).populate('jobId', 'recruiterId');
  if (!application || !application.resume?.fileName) throw new ApiError(404, 'Resume not found.');
  const isCandidate = String(application.candidateId) === String(req.user._id);
  const isRecruiter = application.jobId && String(application.jobId.recruiterId) === String(req.user._id);
  if (!isCandidate && !isRecruiter && req.user.role !== 'admin') throw new ApiError(403, 'You cannot access this resume.');
  res.download(filePath(application.resume.fileName), application.resume.originalName);
});
