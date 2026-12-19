const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../services/token.service');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, 'An account with this email already exists.');
  // role is restricted to candidate/recruiter by validators; admins are created via the seed script
  const user = await User.create({ name, email, password, role, phone });
  res.status(201).json({ success: true, message: 'Registration successful', data: { user, token: signToken(user) } });
});

exports.login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  // same message for unknown email / wrong password: avoids leaking which emails exist
  if (!user || !(await user.comparePassword(req.body.password))) throw new ApiError(401, 'Invalid email or password.');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated.');
  res.json({ success: true, message: 'Login successful', data: { user, token: signToken(user) } });
});

exports.me = asyncHandler(async (req, res) => res.json({ success: true, data: { user: req.user } }));
