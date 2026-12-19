const router = require('express').Router();
const c = require('../controllers/job.controller');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { jobRules, objectId, validate } = require('../middleware/validators');

router.get('/', c.listJobs);
router.get('/mine', protect, authorize('recruiter'), c.myJobs); // must precede '/:id'
router.post('/', protect, authorize('recruiter'), jobRules(false), validate, c.createJob);
router.get('/:id', objectId(), validate, optionalAuth, c.getJob);
router.put('/:id', protect, authorize('recruiter', 'admin'), objectId(), jobRules(true), validate, c.updateJob);
router.delete('/:id', protect, authorize('recruiter', 'admin'), objectId(), validate, c.deleteJob);
router.get('/:id/applications', protect, authorize('recruiter', 'admin'), objectId(), validate, c.jobApplications);
module.exports = router;
