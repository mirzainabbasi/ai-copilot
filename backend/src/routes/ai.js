const router = require('express').Router();
const { chat, generateCAD, validate, simulate, getHistory, getSession, clearSession } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/chat', chat);
router.post('/generate-cad', generateCAD);
router.post('/validate', validate);
router.post('/simulate', simulate);
router.get('/history', getHistory);
router.get('/session/:sessionId', getSession);
router.delete('/session/:sessionId', clearSession);

module.exports = router;
