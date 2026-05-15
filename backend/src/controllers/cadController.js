const path = require('path');
const CADModel = require('../models/CADModel');
const Project = require('../models/Project');
const cadService = require('../services/cadService');
const AppError = require('../utils/AppError');
const fs = require('fs');

const BACKEND_ROOT = path.resolve(__dirname, '../..');

/**
 * Resolve a stored STL path for reading. Tries absolute, then relative to backend root.
 * Uses realpath when possible so Windows drive letters match what fs expects.
 */
function resolveStlPathForRead(p) {
  if (!p || typeof p !== 'string') return null;
  const t = p.trim().replace(/^file:\/\//i, '');
  if (!t) return null;

  const candidates = [
    path.normalize(t),
    path.normalize(path.join(BACKEND_ROOT, t)),
    path.normalize(path.resolve(BACKEND_ROOT, t)),
  ];

  for (const c of candidates) {
    if (fs.existsSync(c)) {
      try {
        return fs.realpathSync.native(c);
      } catch {
        try {
          return fs.realpathSync(c);
        } catch {
          return c;
        }
      }
    }
  }
  return null;
}

function sendStlResponse(res, absolutePath, filenameBase) {
  let buf;
  try {
    buf = fs.readFileSync(absolutePath);
  } catch (e) {
    console.error('STL read failed:', absolutePath, e.message);
    return res.status(500).json({ error: 'Could not read STL file from disk.' });
  }
  const safeName = String(filenameBase || 'model').replace(/[^\w.-]+/g, '_').slice(0, 120);
  res.set('Content-Type', 'model/stl');
  res.set('Content-Disposition', `inline; filename="${safeName}.stl"`);
  res.send(buf);
}

exports.generate = async (req, res, next) => {
  try {
    const { projectId, partType, engineeringParams } = req.body;
    const project = await Project.findOne({ _id: projectId, user: req.user._id });
    if (!project) throw new AppError('Project not found', 404);

    const cadModel = await cadService.generateFromAI(
      { projectId, partType, engineeringParams },
      req.user
    );

    project.status = 'active';
    project.engineeringParams = { ...project.engineeringParams, ...engineeringParams };
    await project.save();

    await req.user.apiUsage.cadGenerations++;
    await req.user.save();

    res.status(201).json({ cadModel });
  } catch (error) {
    next(error);
  }
};

exports.listByProject = async (req, res, next) => {
  try {
    const models = await CADModel.find({ project: req.params.projectId, user: req.user._id })
      .sort({ createdAt: -1 })
      .select('name partType validationStatus version createdAt');
    res.json({ models });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const model = await CADModel.findOne({ _id: req.params.id, user: req.user._id });
    if (!model) throw new AppError('CAD model not found', 404);
    res.json({ model });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const oldModel = await CADModel.findOne({ _id: req.params.id, user: req.user._id });
    if (!oldModel) throw new AppError('CAD model not found', 404);

    const updated = await CADModel.findByIdAndUpdate(
      req.params.id,
      {
        $set: { parameters: req.body.parameters || oldModel.parameters, validationStatus: 'pending' },
        $inc: { version: 1 },
        $push: {
          previousVersions: {
            version: oldModel.version,
            parameters: oldModel.parameters,
            createdAt: oldModel.updatedAt,
          },
        },
      },
      { new: true }
    );

    const localResult = cadService.generateLocalStl(
      {
        ...(updated.parameters?.toObject ? updated.parameters.toObject() : updated.parameters || {}),
        partType: updated.partType,
      },
      updated._id.toString()
    );

    updated.scripts = {
      ...(updated.scripts?.toObject ? updated.scripts.toObject() : updated.scripts || {}),
      stlFile: localResult.stlPath,
    };
    updated.geometryData = localResult.geometry || updated.geometryData;
    await updated.save();

    res.json({ model: updated });
  } catch (error) {
    next(error);
  }
};

exports.regenerateScript = async (req, res, next) => {
  try {
    const model = await CADModel.findOne({ _id: req.params.id, user: req.user._id });
    if (!model) throw new AppError('CAD model not found', 404);

    const script = await cadService.callPythonGenerator(model.parameters, model.scripts.pythonScript, model.partType, model._id.toString());

    model.scripts.pythonScript = script.script || model.scripts.pythonScript;
    model.geometryData = script.geometry || model.geometryData;
    model.scripts.stepFile = script.stepPath || model.scripts.stepFile;
    model.scripts.stlFile = script.stlPath || model.scripts.stlFile;
    await model.save();

    res.json({ model });
  } catch (error) {
    next(error);
  }
};

/**
 * Guaranteed absolute path where this app's STL writer always stores files.
 * Using this avoids Express sendFile / DB path quirks on Windows.
 */
function canonicalStlPath(modelId) {
  return path.resolve(BACKEND_ROOT, 'uploads', 'cad-outputs', `${modelId}.stl`);
}

exports.serveStl = async (req, res, next) => {
  try {
    const model = await CADModel.findOne({ _id: req.params.id, user: req.user._id });
    if (!model) throw new AppError('CAD model not found', 404);

    const idStr = model._id.toString();
    let absolute = canonicalStlPath(idStr);

    if (!fs.existsSync(absolute)) {
      const alt = resolveStlPathForRead(model.scripts?.stlFile);
      if (alt) absolute = alt;
    }

    if (!fs.existsSync(absolute)) {
      const localResult = cadService.generateLocalStl(
        {
          ...(model.parameters?.toObject ? model.parameters.toObject() : model.parameters || {}),
          partType: model.partType,
        },
        idStr
      );
      const written = path.resolve(path.normalize(localResult.stlPath));
      model.scripts = {
        ...(model.scripts?.toObject ? model.scripts.toObject() : model.scripts || {}),
        stlFile: written,
      };
      model.geometryData = localResult.geometry || model.geometryData;
      await model.save().catch(error => {
        console.warn('Could not persist regenerated STL path:', error.message);
      });
      absolute = fs.existsSync(written) ? written : canonicalStlPath(idStr);
    }

    if (!absolute || !fs.existsSync(absolute)) {
      return res.status(404).json({ error: 'STL file not found on disk.' });
    }

    const finalPath = path.resolve(path.normalize(absolute));
    sendStlResponse(res, finalPath, model.name);
  } catch (error) {
    next(error);
  }
};
