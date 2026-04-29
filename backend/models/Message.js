const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  userId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  conversationId: { type: String, required: true },
  role:           { type: String, enum: ['user', 'bot'], required: true },
  message:        { type: String, required: true },
  timestamp:         { type: Date, default: Date.now },
  conversationTitle: { type: String, default: null },
});

messageSchema.index({ userId: 1, conversationId: 1, timestamp: 1 });

module.exports = mongoose.model('Message', messageSchema);
