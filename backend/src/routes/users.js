const router = require('express').Router();
const { protect } = require('../middleware/auth');

router.get('/dashboard', protect, async (req, res) => {
  const Project = require('../models/Project');
  const CADModel = require('../models/CADModel');
  const Export = require('../models/Export');
  const AIChatHistory = require('../models/AIChatHistory');

  const [recentProjects, recentModels, recentExports, recentChats] = await Promise.all([
    Project.find({ user: req.user._id }).sort({ updatedAt: -1 }).limit(5).select('name status engineeringParams.partType updatedAt'),
    CADModel.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5).select('name partType validationStatus createdAt'),
    Export.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5).select('format status createdAt'),
    AIChatHistory.find({ user: req.user._id, isActive: true }).sort({ updatedAt: -1 }).limit(5).select('title messageCount context.currentStep updatedAt'),
  ]);

  res.json({
    stats: req.user.apiUsage,
    recentProjects,
    recentModels,
    recentExports,
    recentChats,
  });
});

module.exports = router;
