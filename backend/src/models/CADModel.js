const mongoose = require('mongoose');

const cadModelSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: false },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  partType: { type: String, enum: ['bracket', 'plate', 'shaft', 'hole_pattern', 'rim', 'custom', 'assembly'], required: true },
  parameters: {
    dimensions: {
      length: { type: Number },
      width: { type: Number },
      height: { type: Number },
      thickness: { type: Number },
      diameter: { type: Number },
      innerDiameter: { type: Number },
      holeDiameter: { type: Number },
      holeCount: { type: Number },
      filletRadius: { type: Number },
      chamferSize: { type: Number },
    },
    material: {
      name: { type: String, default: 'Steel' },
      density: { type: Number },
      yieldStrength: { type: Number },
      tensileStrength: { type: Number },
      modulusOfElasticity: { type: Number },
      poissonsRatio: { type: Number },
    },
    features: [{
      type: { type: String, enum: ['hole', 'pocket', 'slot', 'fillet', 'chamfer', 'thread', 'pattern'] },
      parameters: { type: mongoose.Schema.Types.Mixed },
      position: {
        x: { type: Number },
        y: { type: Number },
        z: { type: Number },
      },
    }],
    generationOptions: {
      stylePreset: { type: String },
      detailLevel: { type: String },
      visualClarity: { type: String },
      finish: { type: String },
    },
  },
  geometryData: {
    vertices: { type: Number },
    faces: { type: Number },
    volume: { type: Number },
    surfaceArea: { type: Number },
    boundingBox: {
      minX: { type: Number },
      minY: { type: Number },
      minZ: { type: Number },
      maxX: { type: Number },
      maxY: { type: Number },
      maxZ: { type: Number },
    },
    centerOfMass: {
      x: { type: Number },
      y: { type: Number },
      z: { type: Number },
    },
  },
  scripts: {
    pythonScript: { type: String },
    stepFile: { type: String },
    stlFile: { type: String },
  },
  validationStatus: { type: String, enum: ['pending', 'passed', 'failed', 'warning'], default: 'pending' },
  version: { type: Number, default: 1 },
  previousVersions: [{
    version: { type: Number },
    parameters: { type: mongoose.Schema.Types.Mixed },
    createdAt: { type: Date },
  }],
}, { timestamps: true });

cadModelSchema.index({ project: 1 });
cadModelSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('CADModel', cadModelSchema);
