const mongoose = require('mongoose');

const exportSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cadModel: { type: mongoose.Schema.Types.ObjectId, ref: 'CADModel', required: true },
  format: { type: String, enum: ['step', 'stl', 'iges', 'dxf', 'obj'], required: true },
  status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },
  filePath: { type: String },
  fileSize: { type: Number },
  options: {
    units: { type: String, enum: ['mm', 'cm', 'm', 'in'], default: 'mm' },
    tolerance: { type: Number, default: 0.01 },
    includeMesh: { type: Boolean, default: false },
    binaryFormat: { type: Boolean, default: true },
    exportAssembly: { type: Boolean, default: false },
  },
  downloadCount: { type: Number, default: 0 },
  error: { type: String },
}, { timestamps: true });

exportSchema.index({ project: 1 });
exportSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Export', exportSchema);
