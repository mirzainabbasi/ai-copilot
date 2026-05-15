const router = require('express').Router();
const { generate, listByProject, getById, update, regenerateScript, serveStl } = require('../controllers/cadController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/generate', generate);
router.get('/project/:projectId', listByProject);
router.get('/:id/stl', serveStl);
router.get('/:id', getById);
router.put('/:id', update);
router.post('/:id/regenerate', regenerateScript);

module.exports = router;
