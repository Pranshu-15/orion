const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const User    = require('../models/User');
const Message = require('../models/Message');
const { detectIntent }             = require('../services/dialogflow.service');
const { getGroqReply, streamGroqReply, getFollowUpSuggestions, generateConversationTitle, RateLimitError } = require('../services/groq.service');

const FALLBACK_PHRASES = ['default fallback', "didn't get that", "didn't understand", 'can you say that again'];
const CONFIDENCE_THRESHOLD = 0.75; // below this, fall back to Groq LLM

const isFallbackReply = (text) =>
  FALLBACK_PHRASES.some(p => text.toLowerCase().includes(p));

const shouldUseGemini = ({ isFallback, fulfillmentText, confidence }) =>
  isFallback ||
  isFallbackReply(fulfillmentText) ||
  !fulfillmentText ||
  confidence < CONFIDENCE_THRESHOLD;

const sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!user.currentConversationId) {
      user.currentConversationId = uuidv4();
      await user.save();
    }

    const conversationId = user.currentConversationId;

    // Dialogflow first
    const dfResult = await detectIntent(user.dialogflowSessionId, message);

    let botReply;
    let usedGemini = false;

    if (shouldUseGemini(dfResult)) {
      const recent = await Message.find({ userId: user._id, conversationId })
        .sort({ timestamp: -1 }).limit(6).lean();
      const history = recent.reverse();

      try {
        botReply = await getGroqReply(message, history);
        usedGemini = true;
      } catch (err) {
        if (err instanceof RateLimitError) {
          botReply = "⚠️ I'm getting too many requests right now. Please wait a moment and try again.";
        } else {
          throw err;
        }
      }
    } else {
      botReply = dfResult.fulfillmentText;
    }

    const timestamp = new Date();
    await Message.create({ userId: user._id, conversationId, role: 'user', message, timestamp });
    const botMsg = await Message.create({ userId: user._id, conversationId, role: 'bot', message: botReply, timestamp: new Date() });

    // Follow-up suggestions (non-blocking)
    const suggestionsPromise = getFollowUpSuggestions(message, botReply).catch(() => []);

    // Auto-title: only generate if this is the first exchange (2 messages total now)
    const msgCount = await Message.countDocuments({ userId: user._id, conversationId });
    let titlePromise = Promise.resolve(null);
    if (msgCount === 2) {
      titlePromise = generateConversationTitle(message, botReply).catch(() => null);
    }

    const [suggestions, title] = await Promise.all([suggestionsPromise, titlePromise]);

    // Persist title on the conversation's messages if generated
    if (title) {
      await Message.updateMany({ userId: user._id, conversationId }, { $set: { conversationTitle: title } });
    }

    res.json({
      userMsg: message,
      botReply,
      timestamp,
      conversationId,
      usedGemini,
      suggestions,
      ...(title && { conversationTitle: title }),
    });
  } catch (err) {
    next(err);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const { conversationId } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);

    let convId = conversationId;
    if (!convId) {
      const user = await User.findById(req.user.id);
      convId = user?.currentConversationId;
    }

    if (!convId) return res.json([]);

    const messages = await Message.find({ userId: req.user.id, conversationId: convId })
      .sort({ timestamp: 1 })
      .limit(limit);

    res.json(messages);
  } catch (err) {
    next(err);
  }
};

const getConversations = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    const conversations = await Message.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.user.id) } },
      { $sort:  { timestamp: 1 } },
      {
        $group: {
          _id:               '$conversationId',
          firstMessage:      { $first: '$message' },
          firstRole:         { $first: '$role' },
          lastMessage:       { $last:  '$message' },
          startedAt:         { $first: '$timestamp' },
          lastActiveAt:      { $last:  '$timestamp' },
          messageCount:      { $sum: 1 },
          conversationTitle: { $first: '$conversationTitle' },
        },
      },
      { $sort: { lastActiveAt: -1 } },
    ]);

    const result = conversations.map(c => ({
      ...c,
      isActive: c._id === user?.currentConversationId,
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
};

const newChat = async (req, res, next) => {
  try {
    const newConversationId    = uuidv4();
    const newDialogflowSession = uuidv4();

    await User.findByIdAndUpdate(req.user.id, {
      currentConversationId: newConversationId,
      dialogflowSessionId:   newDialogflowSession,
    });

    res.json({ conversationId: newConversationId });
  } catch (err) {
    next(err);
  }
};

const streamMessage = async (req, res, next) => {
  let headersFlushed = false;

  const sendSSE = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!user.currentConversationId) { user.currentConversationId = uuidv4(); await user.save(); }

    const conversationId = user.currentConversationId;

    // Check Dialogflow first (before flushing headers so errors can still return JSON)
    const dfResult = await detectIntent(user.dialogflowSessionId, message);

    // SSE headers — only flush after Dialogflow succeeds
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    headersFlushed = true;

    // Save user message
    await Message.create({ userId: user._id, conversationId, role: 'user', message, timestamp: new Date() });

    let botReply;
    let usedGemini = false;

    if (shouldUseGemini(dfResult)) {
      usedGemini = true;
      const recent = await Message.find({ userId: user._id, conversationId })
        .sort({ timestamp: -1 }).limit(6).lean();
      const history = recent.reverse();

      const controller = new AbortController();
      req.on('close', () => controller.abort());

      try {
        botReply = await streamGroqReply(message, history, (chunk) => {
          sendSSE('chunk', { chunk });
        }, controller.signal);
      } catch (err) {
        if (err.name === 'AbortError') { res.end(); return; }
        if (err instanceof RateLimitError) {
          // Send a friendly message over SSE instead of crashing
          botReply = "⚠️ I'm receiving too many requests right now. Please wait a moment and try again.";
          sendSSE('chunk', { chunk: botReply });
        } else {
          throw err;
        }
      }
    } else {
      botReply = dfResult.fulfillmentText;
      sendSSE('chunk', { chunk: botReply });
    }

    // Fallback: if Gemini returned empty, send a safe message
    if (!botReply || !botReply.trim()) {
      botReply = "I'm sorry, I couldn't generate a response. Please try again.";
      sendSSE('chunk', { chunk: botReply });
    }

    const botMsg = await Message.create({ userId: user._id, conversationId, role: 'bot', message: botReply, timestamp: new Date() });

    const [suggestions, title] = await Promise.all([
      getFollowUpSuggestions(message, botReply).catch(() => []),
      (async () => {
        const count = await Message.countDocuments({ userId: user._id, conversationId });
        return count === 2 ? generateConversationTitle(message, botReply).catch(() => null) : null;
      })(),
    ]);

    if (title) await Message.updateMany({ userId: user._id, conversationId }, { $set: { conversationTitle: title } });

    sendSSE('done', { messageId: botMsg._id, suggestions, usedGemini, ...(title && { conversationTitle: title }) });
    res.end();
  } catch (err) {
    // If SSE stream already started, we cannot send HTTP status codes.
    // Send an SSE error event so the client knows what happened, then close.
    if (headersFlushed) {
      console.error('[streamMessage] Error after SSE flush:', err.message);
      try {
        sendSSE('error', { message: err.message || 'Something went wrong' });
      } catch (_) { /* ignore write errors on closed socket */ }
      res.end();
    } else {
      next(err);
    }
  }
};

module.exports = { sendMessage, streamMessage, getHistory, getConversations, newChat };
