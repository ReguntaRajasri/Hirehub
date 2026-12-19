const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const ApiError = require('../utils/ApiError');
const { UPLOAD_DIR } = require('../services/file.service');

const ALLOWED = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  // random server-side name: never trust the client-provided filename for storage
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ALLOWED[file.mimetype]}`),
});

const resumeUpload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED[file.mimetype] && ['.pdf', '.doc', '.docx'].includes(path.extname(file.originalname).toLowerCase())
      ? cb(null, true)
      : cb(new ApiError(400, 'Resume must be a PDF, DOC or DOCX file.')),
}).single('resume');

module.exports = { resumeUpload };
