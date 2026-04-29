const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  userId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  messageId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Message', required: true },
  conversationId: { type: String, required: true },
  botMessage:     { type: String },
  reaction:       { type: String, enum: ['up', 'down'], required: true },
  createdAt:      { type: Date, default: Date.now },
});

feedbackSchema.index({ userId: 1, messageId: 1 }, { unique: true });

module.exports = mongoose.model('Feedback', feedbackSchema);
