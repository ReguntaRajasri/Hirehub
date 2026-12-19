const { body, param, validationResult } = require('express-validator');
const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { removeFile } = require('../services/file.service');
const C = require('../utils/constants');

const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  if (req.file) removeFile(req.file.filename); // don't keep uploads from rejected requests
  next(new ApiError(400, 'Validation failed', result.array().map((e) => ({ field: e.path, message: e.msg }))));
};

const objectId = (name = 'id') =>
  param(name).custom((v) => mongoose.isValidObjectId(v)).withMessage(`Invalid ${name}`);

const phone = body('phone').optional({ values: 'falsy' }).trim()
  .matches(/^[0-9+\-\s()]{7,15}$/).withMessage('Enter a valid phone number');

const registerRules = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number'),
  body('role').isIn(['candidate', 'recruiter']).withMessage('Role must be candidate or recruiter'),
  phone,
];
const loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const jobRules = (partial = false) => {
  const o = (c) => (partial ? c.optional() : c);
  return [
    o(body('title')).trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
    o(body('company')).trim().isLength({ min: 2, max: 100 }).withMessage('Company is required'),
    o(body('description')).trim().isLength({ min: 30, max: 8000 }).withMessage('Description must be at least 30 characters'),
    o(body('location')).trim().isLength({ min: 2, max: 100 }).withMessage('Location is required'),
    o(body('employmentType')).isIn(C.EMPLOYMENT_TYPES).withMessage(`Employment type must be one of: ${C.EMPLOYMENT_TYPES.join(', ')}`),
    body('experienceLevel').optional().isIn(C.EXPERIENCE_LEVELS).withMessage('Invalid experience level'),
    body('salary.min').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Minimum salary must be a positive number'),
    body('salary.max').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Maximum salary must be a positive number')
      .custom((max, { req }) => !req.body.salary?.min || Number(max) >= Number(req.body.salary.min))
      .withMessage('Maximum salary must be at least the minimum'),
    body('status').optional().isIn(['open', 'closed']).withMessage('Status must be open or closed'),
  ];
};

const applyRules = [
  body('jobId').custom((v) => mongoose.isValidObjectId(v)).withMessage('Invalid jobId'),
  body('coverLetter').optional().trim().isLength({ max: 3000 }).withMessage('Cover letter is limited to 3000 characters'),
  phone,
];
const statusRules = [
  body('status').isIn(C.APPLICATION_STATUSES).withMessage(`Status must be one of: ${C.APPLICATION_STATUSES.join(', ')}`),
];
const profileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  phone,
  body('profile.experienceYears').optional({ values: 'falsy' }).isFloat({ min: 0, max: 60 }).withMessage('Experience must be 0-60 years'),
  body('profile.headline').optional().isLength({ max: 120 }).withMessage('Headline is limited to 120 characters'),
  body('profile.bio').optional().isLength({ max: 1000 }).withMessage('Bio is limited to 1000 characters'),
];

module.exports = { validate, objectId, registerRules, loginRules, jobRules, applyRules, statusRules, profileRules };
