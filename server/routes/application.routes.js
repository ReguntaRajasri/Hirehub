const router = require('express').Router();
const c = require('../controllers/application.controller');
const { protect, authorize } = require('../middleware/auth');
const { resumeUpload } = require('../middleware/upload');
const { applyRules, statusRules, objectId, validate } = require('../middleware/validators');

router.post('/', protect, authorize('candidate'), resumeUpload, applyRules, validate, c.apply);
router.get('/my', protect, authorize('candidate'), c.myApplications);
router.patch('/:id/status', protect, authorize('recruiter', 'admin'), objectId(), statusRules, validate, c.updateStatus);
router.get('/:id/resume', protect, objectId(), validate, c.downloadResume);
module.exports = router;
