const AIChatHistory = require('../models/AIChatHistory');
const CADModel = require('../models/CADModel');
const Project = require('../models/Project');
const aiService = require('../services/aiService');
const cadService = require('../services/cadService');
const pythonClient = require('../services/pythonClient');
const AppError = require('../utils/AppError');

exports.chat = async (req, res, next) => {
  try {
    const { message, sessionId, projectId } = req.body;
    let session = await AIChatHistory.findOne({ sessionId, user: req.user._id });

    if (!session) {
      session = await AIChatHistory.create({
        user: req.user._id,
        project: projectId,
        sessionId,
        title: message.substring(0, 50),
        messages: [],
        context: { currentStep: 'prompt' },
      });
    }

    session.messages.push({
      role: 'user',
      content: message,
      metadata: {},
      timestamp: new Date(),
    });

    const aiMessages = session.messages.map(m => ({ role: m.role, content: m.content }));
    const result = await aiService.chat(aiMessages);

    const questions = result.followupQuestions || [];
    const extractedIntent = result.engineeringIntent || {};

    let step = session.context.currentStep;
    if (step === 'prompt') {
      const hasDimensions = extractedIntent?.dimensions && Object.keys(extractedIntent.dimensions).length > 0;
      if (hasDimensions || questions.length === 0) {
        step = 'generation';
      } else {
        step = 'clarification';
      }
    }

    const assistantMsg = {
      role: 'assistant',
      content: result.content,
      metadata: {
        engineeringIntent: extractedIntent,
        suggestedQuestions: questions,
        cadScriptGenerated: false,
      },
      timestamp: new Date(),
    };

    session.messages.push(assistantMsg);
    session.context.currentStep = step;
    session.context.missingInfo = questions;
    if (extractedIntent && Object.keys(extractedIntent).length > 0) {
      session.context.engineeringParams = { ...session.context.engineeringParams, ...extractedIntent };
    }
    session.messageCount = session.messages.length;
    await session.save();

    await req.user.apiUsage.chatRequests++;
    await req.user.save();

    res.json({
      sessionId: session.sessionId,
      message: assistantMsg,
      context: session.context,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

exports.generateCAD = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    const session = await AIChatHistory.findOne({ sessionId, user: req.user._id });
    if (!session) throw new AppError('Session not found', 404);

    const latestUserMessage = [...session.messages].reverse().find(m => m.role === 'user')?.content || '';
    const cadModel = await cadService.generateFromAI(
      {
        engineeringParams: session.context?.engineeringParams,
        partType: session.context?.engineeringParams?.partType || 'custom',
        prompt: latestUserMessage,
        projectId: session.project,
      },
      req.user
    );

    session.messages.push({
      role: 'assistant',
      content: `CAD model generated: ${cadModel.name}. You can view it in the 3D viewer or export to STEP/STL.`,
      metadata: { cadScriptGenerated: true, cadModelId: cadModel._id },
      timestamp: new Date(),
    });

    session.context.currentStep = 'generation';
    await session.save();

    res.json({ cadModel, session });
  } catch (error) {
    console.error('generateCAD error:', error.message);
    console.error('generateCAD full error:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    if (error.name === 'ValidationError') {
      console.error('generateCAD ValidationError details:', JSON.stringify(error.errors));
      return res.status(400).json({ error: 'Validation Error', details: Object.values(error.errors).map(e => e.message) });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ID format', path: error.path, value: error.value });
    }
    next(error);
  }
};

exports.validate = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    const session = await AIChatHistory.findOne({ sessionId, user: req.user._id });
    if (!session) throw new AppError('Session not found', 404);

    const params = session.context.engineeringParams;
    let validation;

    try {
      validation = await pythonClient.validate(params);
    } catch {
      validation = await aiService.validateDesign(params, params?.partType || 'custom');
    }

    const allIssues = [
      ...(validation.errors || []),
      ...(validation.warnings || []),
    ];

    if (session.project) {
      await Project.findByIdAndUpdate(session.project, {
        $set: {
          validationResults: allIssues.map(i => ({
            type: i.type === 'error' ? 'error' : 'warning',
            message: i.message,
            severity: i.severity || 5,
            region: i.region || 'general',
          })),
        },
      });
    }

    const cadModel = await CADModel.findOne({
      project: session.project,
      user: req.user._id,
    }).sort({ createdAt: -1 });

    if (cadModel) {
      cadModel.validationStatus = validation.passed ? 'passed' : 'failed';
      await cadModel.save();
    }

    const passedCount = validation.errors?.length || 0;
    const warningCount = validation.warnings?.length || 0;
    let resultText;
    if (validation.passed && warningCount === 0) {
      resultText = 'All checks passed — design is manufacturable.';
    } else if (validation.passed && warningCount > 0) {
      resultText = `Design passed with ${warningCount} warning(s). Review recommendations.`;
    } else {
      resultText = `Validation found ${passedCount} error(s) and ${warningCount} warning(s) that need addressing.`;
    }

    if (validation.info?.length) {
      resultText += ` ${validation.info.length} info note(s).`;
    }

    session.messages.push({
      role: 'assistant',
      content: `Validation complete: ${resultText}`,
      metadata: { validationResults: validation },
      timestamp: new Date(),
    });

    session.context.currentStep = 'validation';
    await session.save();

    res.json({ validation, session });
  } catch (error) {
    next(error);
  }
};

exports.simulate = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    const session = await AIChatHistory.findOne({ sessionId, user: req.user._id });
    if (!session) throw new AppError('Session not found', 404);

    const projectData = await Project.findById(session.project);
    let suggestions;

    try {
      const params = session.context.engineeringParams || {};
      const result = await pythonClient.simulate(
        params,
        'stress',
        params.constraints || [],
        params.loads || []
      );
      suggestions = [{
        type: 'stress',
        description: `Analytical stress analysis: max stress ${result.results?.maxStress || 'N/A'} MPa, safety factor ${result.results?.safetyFactor || 'N/A'}`,
        priority: 'high',
        results: result.results,
      }];
    } catch {
      suggestions = await aiService.suggestSimulations(projectData?.toObject() || {});
    }

    if (projectData) {
      projectData.simulationRecommendations = suggestions;
      await projectData.save();
    }

    session.messages.push({
      role: 'assistant',
      content: `Simulation recommendations ready. Suggested: ${suggestions.map(s => s.type).join(', ')}`,
      metadata: { simulationSuggestions: suggestions },
      timestamp: new Date(),
    });

    session.context.currentStep = 'simulation';
    await session.save();

    res.json({ suggestions, session });
  } catch (error) {
    next(error);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const sessions = await AIChatHistory.find({ user: req.user._id, isActive: true })
      .sort({ updatedAt: -1 })
      .select('sessionId title messageCount context.currentStep createdAt updatedAt');
    res.json({ sessions });
  } catch (error) {
    next(error);
  }
};

exports.getSession = async (req, res, next) => {
  try {
    const session = await AIChatHistory.findOne({ sessionId: req.params.sessionId, user: req.user._id });
    if (!session) throw new AppError('Session not found', 404);
    res.json({ session });
  } catch (error) {
    next(error);
  }
};

exports.clearSession = async (req, res, next) => {
  try {
    await AIChatHistory.findOneAndUpdate(
      { sessionId: req.params.sessionId, user: req.user._id },
      { isActive: false }
    );
    res.json({ message: 'Session cleared' });
  } catch (error) {
    next(error);
  }
};
