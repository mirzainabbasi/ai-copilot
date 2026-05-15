const mongoose = require('mongoose');

const aiChatHistorySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  sessionId: { type: String, required: true },
  title: { type: String, default: 'New Chat' },
  messages: [{
    role: { type: String, enum: ['user', 'assistant', 'system', 'tool'], required: true },
    content: { type: String, required: true },
    metadata: {
      engineeringIntent: { type: mongoose.Schema.Types.Mixed },
      extractedParams: { type: mongoose.Schema.Types.Mixed },
      suggestedQuestions: [{ type: String }],
      cadScriptGenerated: { type: Boolean, default: false },
      validationResults: { type: mongoose.Schema.Types.Mixed },
    },
    tokens: { type: Number },
    timestamp: { type: Date, default: Date.now },
  }],
  context: {
    currentStep: { type: String, enum: ['prompt', 'clarification', 'parameters', 'generation', 'validation', 'simulation', 'export', 'complete'], default: 'prompt' },
    engineeringParams: { type: mongoose.Schema.Types.Mixed },
    missingInfo: [{ type: String }],
  },
  isActive: { type: Boolean, default: true },
  messageCount: { type: Number, default: 0 },
}, { timestamps: true });

aiChatHistorySchema.index({ user: 1, updatedAt: -1 });
aiChatHistorySchema.index({ sessionId: 1 });

module.exports = mongoose.model('AIChatHistory', aiChatHistorySchema);
