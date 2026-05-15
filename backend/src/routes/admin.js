const router = require('express').Router();
const { getStats, getUsers, getUsageAnalytics, getSystemHealth } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.get('/analytics', getUsageAnalytics);
router.get('/health', getSystemHealth);

module.exports = router;
