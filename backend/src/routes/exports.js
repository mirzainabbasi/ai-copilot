const router = require('express').Router();
const { exportFile, download, list } = require('../controllers/exportController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', list);
router.post('/', exportFile);
router.get('/download/:id', download);

module.exports = router;
