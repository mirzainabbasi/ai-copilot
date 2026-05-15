const mongoose = require('mongoose');

const simulationSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['stress', 'thermal', 'fatigue', 'modal', 'fluid'], required: true },
  status: { type: String, enum: ['pending', 'running', 'completed', 'failed'], default: 'pending' },
  config: {
    meshSize: { type: Number, default: 5 },
    meshType: { type: String, enum: ['tetrahedral', 'hexahedral', 'mixed'], default: 'tetrahedral' },
    loads: [{
      type: { type: String, enum: ['force', 'pressure', 'moment', 'gravity', 'thermal'] },
      magnitude: { type: Number },
      unit: { type: String },
      direction: {
        x: { type: Number }, y: { type: Number }, z: { type: Number },
      },
      applicationRegion: { type: String },
    }],
    constraints: [{
      type: { type: String, enum: ['fixed', 'roller', 'pinned', 'frictionless'] },
      region: { type: String },
      degreesOfFreedom: [{ type: String }],
    }],
    material: {
      name: { type: String },
      yieldStrength: { type: Number },
      thermalConductivity: { type: Number },
      expansionCoefficient: { type: Number },
    },
    solver: { type: String, enum: ['static', 'dynamic', 'nonlinear'], default: 'static' },
  },
  results: {
    maxStress: { type: Number },
    minStress: { type: Number },
    maxDisplacement: { type: Number },
    safetyFactor: { type: Number },
    naturalFrequencies: [{ type: Number }],
    temperatureRange: {
      min: { type: Number }, max: { type: Number },
    },
    heatFlux: { type: Number },
    stressConcentrationRegions: [{
      region: { type: String },
      stressValue: { type: Number },
      recommendation: { type: String },
    }],
    passFail: { type: String, enum: ['pass', 'fail', 'borderline'] },
    reportUrl: { type: String },
  },
  duration: { type: Number },
  error: { type: String },
}, { timestamps: true });

simulationSchema.index({ project: 1 });
simulationSchema.index({ user: 1 });

module.exports = mongoose.model('Simulation', simulationSchema);
