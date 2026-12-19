const router = require('express').Router();
const c = require('../controllers/admin.controller');
const { protect, authorize } = require('../middleware/auth');
const { objectId, validate } = require('../middleware/validators');

router.use(protect, authorize('admin'));
router.get('/stats', c.stats);
router.get('/users', c.listUsers);
router.patch('/users/:id/active', objectId(), validate, c.setUserActive);
router.get('/jobs', c.listJobs);
router.patch('/jobs/:id/status', objectId(), validate, c.setJobStatus);
module.exports = router;
