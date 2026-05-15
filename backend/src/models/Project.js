const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['draft', 'active', 'completed', 'archived'], default: 'draft' },
  engineeringParams: {
    partType: { type: String, enum: ['bracket', 'plate', 'shaft', 'custom', 'hole_pattern'], default: 'custom' },
    material: { type: String, default: 'Steel' },
    safetyFactor: { type: Number, default: 2.0 },
    dimensions: {
      length: { type: Number },
      width: { type: Number },
      height: { type: Number },
      thickness: { type: Number },
      diameter: { type: Number },
    },
    constraints: [{
      type: { type: String, enum: ['load', 'fixed', 'pressure', 'torque', 'thermal'] },
      value: { type: Number },
      unit: { type: String },
      direction: { type: String },
      location: { type: String },
    }],
    mountingType: { type: String },
    tolerances: {
      linear: { type: Number },
      angular: { type: Number },
    },
  },
  aiPrompt: { type: String },
  aiConversation: [{
    role: { type: String, enum: ['user', 'assistant', 'system'] },
    content: { type: String },
    timestamp: { type: Date, default: Date.now },
  }],
  validationResults: [{
    type: { type: String, enum: ['warning', 'error', 'info'] },
    message: { type: String },
    region: { type: String },
    severity: { type: Number, min: 1, max: 10 },
  }],
  simulationRecommendations: [{
    type: { type: String, enum: ['stress', 'thermal', 'fatigue', 'modal'] },
    description: { type: String },
    priority: { type: String, enum: ['high', 'medium', 'low'] },
    config: { type: mongoose.Schema.Types.Mixed },
  }],
  thumbnail: { type: String },
  tags: [{ type: String }],
  version: { type: Number, default: 1 },
}, { timestamps: true });

projectSchema.index({ user: 1, createdAt: -1 });
projectSchema.index({ status: 1 });

module.exports = mongoose.model('Project', projectSchema);
