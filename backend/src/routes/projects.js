const router = require('express').Router();
const { list, getById, create, update, remove } = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { projectRules, handleValidation } = require('../middleware/validate');

router.use(protect);

router.get('/', list);
router.get('/:id', getById);
router.post('/', projectRules, handleValidation, create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
