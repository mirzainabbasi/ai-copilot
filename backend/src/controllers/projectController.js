const Project = require('../models/Project');
const AppError = require('../utils/AppError');

exports.list = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { user: req.user._id };
    if (status) query.status = status;

    const projects = await Project.find(query)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('name description status engineeringParams.partType createdAt updatedAt thumbnail');

    const total = await Project.countDocuments(query);

    res.json({ projects, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, user: req.user._id })
      .populate('user', 'name email');

    if (!project) throw new AppError('Project not found', 404);
    res.json({ project });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const project = await Project.create({
      user: req.user._id,
      name: req.body.name,
      description: req.body.description || '',
      engineeringParams: req.body.engineeringParams || {},
      tags: req.body.tags || [],
    });

    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const allowed = ['name', 'description', 'status', 'engineeringParams', 'tags', 'aiConversation', 'validationResults', 'simulationRecommendations'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: updates, $inc: { version: 1 } },
      { new: true, runValidators: true }
    );

    if (!project) throw new AppError('Project not found', 404);
    res.json({ project });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!project) throw new AppError('Project not found', 404);
    res.json({ message: 'Project deleted' });
  } catch (error) {
    next(error);
  }
};
