const router = require('express').Router();
const { suggest, create, list, getById, updateResults } = require('../controllers/simulationController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', list);
router.post('/suggest/:projectId', suggest);
router.post('/', create);
router.get('/:id', getById);
router.put('/:id/results', updateResults);

module.exports = router;
