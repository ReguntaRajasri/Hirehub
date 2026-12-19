const mongoose = require('mongoose');
const { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, JOB_STATUSES } = require('../utils/constants');

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 3, maxlength: 120 },
    company: { type: String, required: [true, 'Company is required'], trim: true, maxlength: 100 },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: 30, maxlength: 8000 },
    location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: 100 },
    salary: {
      min: { type: Number, min: 0 },
      max: { type: Number, min: 0 },
      currency: { type: String, default: 'INR', maxlength: 5 },
    },
    requiredSkills: { type: [String], default: [] },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, required: true },
    experienceLevel: { type: String, enum: EXPERIENCE_LEVELS, default: 'Entry' },
    recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: JOB_STATUSES, default: 'open' },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ employmentType: 1 });

module.exports = mongoose.model('Job', jobSchema);
