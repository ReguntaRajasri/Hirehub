const router = require('express').Router();
const c = require('../controllers/user.controller');
const { protect } = require('../middleware/auth');
const { profileRules, validate } = require('../middleware/validators');

router.use(protect);
router.get('/profile', c.getProfile);
router.put('/profile', profileRules, validate, c.updateProfile);
router.get('/dashboard', c.dashboard);
module.exports = router;
