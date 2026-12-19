const fs = require('fs');
const path = require('path');
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const removeFile = (fileName) => {
  if (!fileName) return;
  fs.unlink(path.join(UPLOAD_DIR, path.basename(fileName)), () => {});
};
const filePath = (fileName) => path.join(UPLOAD_DIR, path.basename(fileName));

module.exports = { UPLOAD_DIR, removeFile, filePath };
