const Feedback = require('../models/Feedback');
const Message  = require('../models/Message');

const submitFeedback = async (req, res, next) => {
  try {
    const { messageId, reaction } = req.body;
    if (!messageId || !['up', 'down'].includes(reaction))
      return res.status(400).json({ message: 'messageId and reaction (up|down) required' });

    const message = await Message.findOne({ _id: messageId, userId: req.user.id });
    if (!message) return res.status(404).json({ message: 'Message not found' });

    // Upsert — allow changing reaction
    await Feedback.findOneAndUpdate(
      { userId: req.user.id, messageId },
      { userId: req.user.id, messageId, conversationId: message.conversationId, botMessage: message.message, reaction },
      { upsert: true, new: true }
    );

    res.json({ ok: true, reaction });
  } catch (err) {
    next(err);
  }
};

module.exports = { submitFeedback };
