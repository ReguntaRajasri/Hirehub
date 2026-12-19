const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const readToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.split(' ')[1] : null;
};

// AUTHENTICATION: who are you?
const protect = asyncHandler(async (req, _res, next) => {
  const token = readToken(req);
  if (!token) throw new ApiError(401, 'Authentication required. Please log in.');
  const decoded = jwt.verify(token, process.env.JWT_SECRET); // errors -> central handler (401)
  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'The account for this token no longer exists.');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated.');
  req.user = user;
  next();
});

// Attaches req.user when a valid token is present, but never blocks.
const optionalAuth = async (req, _res, next) => {
  try {
    const token = readToken(req);
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && user.isActive) req.user = user;
    }
  } catch (_) {
    /* ignore invalid token for public routes */
  }
  next();
};

// AUTHORIZATION: what are you allowed to do?
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  next();
};

module.exports = { protect, optionalAuth, authorize };
