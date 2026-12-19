const mongoose = require('mongoose');
const { APPLICATION_STATUSES } = require('../utils/constants');

const applicationSchema = new mongoose.Schema(
  {
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    resume: {
      originalName: String,
      fileName: String,
      mimeType: String,
      size: Number,
    },
    phone: { type: String, trim: true, default: '' },
    coverLetter: { type: String, trim: true, maxlength: 3000, default: '' },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'Applied' },
    statusHistory: [
      { status: String, changedAt: { type: Date, default: Date.now }, _id: false },
    ],
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevents duplicate applications even under concurrent requests.
applicationSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
