const User = require('../models/User');
const Project = require('../models/Project');
const CADModel = require('../models/CADModel');
const Export = require('../models/Export');
const Simulation = require('../models/Simulation');
const AIChatHistory = require('../models/AIChatHistory');

exports.getStats = async (req, res, next) => {
  try {
    const [totalUsers, totalProjects, totalCADModels, totalExports, totalSimulations, totalChats] = await Promise.all([
      User.countDocuments(),
      Project.countDocuments(),
      CADModel.countDocuments(),
      Export.countDocuments(),
      Simulation.countDocuments(),
      AIChatHistory.countDocuments(),
    ]);

    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(10).select('name email role createdAt');
    const recentProjects = await Project.find().sort({ updatedAt: -1 }).limit(10).populate('user', 'name email');

    const usageStats = await User.aggregate([
      { $group: {
        _id: null,
        totalChatRequests: { $sum: '$apiUsage.chatRequests' },
        totalCADGenerations: { $sum: '$apiUsage.cadGenerations' },
        totalExports: { $sum: '$apiUsage.exports' },
      }},
    ]);

    const projectsByStatus = await Project.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    res.json({
      stats: {
        totalUsers,
        totalProjects,
        totalCADModels,
        totalExports,
        totalSimulations,
        totalChats,
        usageStats: usageStats[0] || {},
        projectsByStatus,
      },
      recentUsers,
      recentProjects,
    });
  } catch (error) {
    next(error);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const users = await User.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('-password');

    const total = await User.countDocuments();
    res.json({ users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.getUsageAnalytics = async (req, res, next) => {
  try {
    const dailyStats = await AIChatHistory.aggregate([
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        chats: { $sum: 1 },
        messages: { $sum: '$messageCount' },
      }},
      { $sort: { _id: -1 } },
      { $limit: 30 },
    ]);

    const exportStats = await Export.aggregate([
      { $group: { _id: '$format', count: { $sum: 1 } } },
    ]);

    res.json({ dailyStats, exportStats });
  } catch (error) {
    next(error);
  }
};

exports.getSystemHealth = async (req, res) => {
  const memoryUsage = process.memoryUsage();
  res.json({
    uptime: process.uptime(),
    memory: {
      rss: Math.round(memoryUsage.rss / 1024 / 1024) + 'MB',
      heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + 'MB',
      heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + 'MB',
    },
    nodeVersion: process.version,
    platform: process.platform,
    timestamp: new Date().toISOString(),
  });
};
