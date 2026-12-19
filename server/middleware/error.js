const ApiError = require('../utils/ApiError');

const notFound = (req, _res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors;

  if (err.name === 'CastError') { status = 400; message = `Invalid ${err.path}: ${err.value}`; }
  else if (err.name === 'ValidationError') {
    status = 400; message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0];
    message = field === 'email' ? 'An account with this email already exists.'
      : field === 'candidateId' || field === 'jobId' ? 'You have already applied for this job.'
      : 'Duplicate value detected.';
  } else if (err.name === 'JsonWebTokenError') { status = 401; message = 'Invalid token. Please log in again.'; }
  else if (err.name === 'TokenExpiredError') { status = 401; message = 'Session expired. Please log in again.'; }
  else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Resume must be 2 MB or smaller.' : err.message;
  } else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON in request body.'; }
  else if (/^Mongo(Server|Network|ServerSelection)/.test(err.name)) { status = 503; message = 'Database is unavailable. Try again shortly.'; }

  if (status >= 500) {
    console.error(err); // full details stay in server logs only
    message = 'Internal server error';
    errors = undefined;
  }
  res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
};

module.exports = { notFound, errorHandler };
