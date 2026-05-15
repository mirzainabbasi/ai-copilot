const Export = require('../models/Export');
const CADModel = require('../models/CADModel');
const exportService = require('../services/exportService');
const AppError = require('../utils/AppError');
const path = require('path');
const fs = require('fs');

const BACKEND_ROOT = path.resolve(__dirname, '../..');

function resolveExportFilePath(stored) {
  if (!stored || typeof stored !== 'string') return null;
  const t = stored.trim();
  if (!t) return null;
  const candidates = [
    path.resolve(path.normalize(t)),
    path.resolve(BACKEND_ROOT, t),
    path.join(BACKEND_ROOT, t),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return path.resolve(c);
  }
  return null;
}

exports.exportFile = async (req, res, next) => {
  try {
    const { cadModelId, format, options } = req.body;

    const cadModel = await CADModel.findOne({ _id: cadModelId, user: req.user._id });
    if (!cadModel) throw new AppError('CAD model not found', 404);

    const result = await exportService.prepareExport(cadModel, format, options);

    const exportRecord = await Export.create({
      project: cadModel.project,
      user: req.user._id,
      cadModel: cadModel._id,
      format,
      status: 'completed',
      filePath: result.filePath,
      fileSize: result.fileSize,
      options: options || {},
    });

    await req.user.apiUsage.exports++;
    await req.user.save();

    res.status(201).json({ export: exportRecord, downloadUrl: `/api/exports/download/${exportRecord._id}` });
  } catch (error) {
    next(error);
  }
};

exports.download = async (req, res, next) => {
  try {
    const exportRecord = await Export.findOne({ _id: req.params.id, user: req.user._id });
    if (!exportRecord) throw new AppError('Export not found', 404);

    exportRecord.downloadCount++;
    await exportRecord.save();

    const abs = resolveExportFilePath(exportRecord.filePath);
    if (!abs) throw new AppError('Export file not found on disk', 404);

    const buf = fs.readFileSync(abs);
    const base = path.basename(abs);
    res.set('Content-Type', 'application/octet-stream');
    res.set('Content-Disposition', `attachment; filename="${base}"`);
    res.send(buf);
  } catch (error) {
    next(error);
  }
};

exports.list = async (req, res, next) => {
  try {
    const exports = await Export.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('cadModel', 'name partType');
    res.json({ exports });
  } catch (error) {
    next(error);
  }
};
