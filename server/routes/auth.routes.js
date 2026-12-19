const router = require('express').Router();
const c = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const { registerRules, loginRules, validate } = require('../middleware/validators');

router.post('/register', registerRules, validate, c.register);
router.post('/login', loginRules, validate, c.login);
router.get('/me', protect, c.me);
module.exports = router;
