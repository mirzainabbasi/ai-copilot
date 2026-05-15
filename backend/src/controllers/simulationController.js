const Simulation = require('../models/Simulation');
const Project = require('../models/Project');
const CADModel = require('../models/CADModel');
const aiService = require('../services/aiService');
const pythonClient = require('../services/pythonClient');
const AppError = require('../utils/AppError');

exports.suggest = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, user: req.user._id });
    if (!project) throw new AppError('Project not found', 404);

    const suggestions = await aiService.suggestSimulations(project.toObject());
    project.simulationRecommendations = suggestions;
    await project.save();

    res.json({ suggestions });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.body.projectId, user: req.user._id });
    if (!project) throw new AppError('Project not found', 404);

    const simulation = await Simulation.create({
      project: project._id,
      user: req.user._id,
      type: req.body.type,
      config: req.body.config || {},
      status: 'running',
    });

    const cadModel = await CADModel.findOne({ project: project._id }).sort({ createdAt: -1 });

    let simResult;
    try {
      simResult = await pythonClient.simulate(
        cadModel?.parameters || project.engineeringParams || {},
        req.body.type || 'stress',
        req.body.config?.loads || [],
        req.body.config?.constraints || []
      );
    } catch {
      simResult = null;
    }

    if (simResult?.results) {
      const r = simResult.results;
      simulation.results = {
        maxStress: r.maxStress,
        minStress: r.minStress,
        maxDisplacement: r.maxDisplacement,
        safetyFactor: r.safetyFactor,
        stressConcentrationRegions: r.stressConcentrationRegions || [],
        passFail: r.passFail || 'pass',
      };
      simulation.status = 'completed';
      simulation.duration = Date.now() - simulation.createdAt;
    } else {
      simulation.status = 'failed';
      simulation.error = 'Simulation engine unavailable';
    }

    await simulation.save();
    res.status(201).json({ simulation });
  } catch (error) {
    next(error);
  }
};

exports.list = async (req, res, next) => {
  try {
    const simulations = await Simulation.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('project', 'name');
    res.json({ simulations });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const simulation = await Simulation.findOne({ _id: req.params.id, user: req.user._id });
    if (!simulation) throw new AppError('Simulation not found', 404);
    res.json({ simulation });
  } catch (error) {
    next(error);
  }
};

exports.updateResults = async (req, res, next) => {
  try {
    const simulation = await Simulation.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { results: req.body.results, status: 'completed', duration: req.body.duration } },
      { new: true }
    );
    if (!simulation) throw new AppError('Simulation not found', 404);
    res.json({ simulation });
  } catch (error) {
    next(error);
  }
};
