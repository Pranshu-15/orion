const OpenAI = require('openai');
const Message = require('../models/Message');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const { getFollowUpSuggestions, generateConversationTitle } = require('../services/groq.service');

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

const analyzeFile = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const { prompt = 'Describe this image in detail and explain what you see.' } = req.body;
    const { buffer, mimetype, originalname } = req.file;

    if (!mimetype.startsWith('image/')) {
      return res.status(400).json({ message: 'Only image files are supported' });
    }

    const base64 = buffer.toString('base64');
    const dataUrl = `data:${mimetype};base64,${base64}`;

    const response = await groq.chat.completions.create({
      model: 'llama-3.2-11b-vision-preview',
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      }],
      max_tokens: 512,
      temperature: 0.5,
    });

    const botReply = response.choices[0]?.message?.content?.trim()
      || 'I could not analyze that image.';

    const user = await User.findById(req.user.id);
    if (!user.currentConversationId) { user.currentConversationId = uuidv4(); await user.save(); }
    const conversationId = user.currentConversationId;
    const userMsgText = `[Image: ${originalname}] ${prompt}`;

    await Message.create({ userId: user._id, conversationId, role: 'user', message: userMsgText, timestamp: new Date() });
    const botMsg = await Message.create({ userId: user._id, conversationId, role: 'bot', message: botReply, timestamp: new Date() });

    const suggestions = await getFollowUpSuggestions(prompt, botReply).catch(() => []);

    const count = await Message.countDocuments({ userId: user._id, conversationId });
    if (count === 2) {
      const title = await generateConversationTitle(userMsgText, botReply).catch(() => null);
      if (title) await Message.updateMany({ userId: user._id, conversationId }, { $set: { conversationTitle: title } });
    }

    res.json({ botReply, messageId: botMsg._id, usedGemini: true, suggestions });
  } catch (err) {
    next(err);
  }
};

module.exports = { analyzeFile };
