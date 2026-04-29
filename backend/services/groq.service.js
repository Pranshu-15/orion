const OpenAI = require('openai');

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

const SYSTEM_PROMPT = `You are Axiom, a helpful AI assistant specializing in JavaScript, Node.js, React, MongoDB, and Express.js development.
Be concise, friendly, and practical. Use markdown formatting — code blocks with language tags for code snippets, bullet points for lists, and bold for key terms.
Keep responses focused and under 300 words unless the question requires more detail.`;

class RateLimitError extends Error {
  constructor() {
    super('rate_limit');
    this.name = 'RateLimitError';
  }
}

const getGroqReply = async (userMessage, conversationHistory = []) => {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...conversationHistory.map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.message,
    })),
    { role: 'user', content: userMessage },
  ];

  try {
    const response = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages,
      max_tokens: 512,
      temperature: 0.7,
    });
    return response.choices[0]?.message?.content?.trim()
      || "I'm not sure about that. Could you rephrase?";
  } catch (err) {
    if (err.status === 429) throw new RateLimitError();
    throw err;
  }
};

const getFollowUpSuggestions = async (userMessage, botReply) => {
  const prompt = `Given this conversation:
User: "${userMessage}"
Bot: "${botReply}"

Generate exactly 3 short follow-up questions the user might ask next.
Return ONLY a JSON array of 3 strings, no explanation. Example: ["Question 1?", "Question 2?", "Question 3?"]`;

  try {
    const response = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 120,
      temperature: 0.8,
    });
    const raw = response.choices[0]?.message?.content?.trim() || '[]';
    const jsonStr = raw.match(/\[[\s\S]*\]/)?.[0] || '[]';
    return JSON.parse(jsonStr).slice(0, 3);
  } catch {
    return [];
  }
};

const generateConversationTitle = async (firstUserMessage, firstBotReply) => {
  const prompt = `Given this chat exchange:
User: "${firstUserMessage}"
Bot: "${firstBotReply}"

Generate a short, descriptive conversation title (max 5 words, no quotes, no punctuation at end). Just the title.`;

  try {
    const response = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 20,
      temperature: 0.5,
    });
    return response.choices[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
};

const streamGroqReply = async (userMessage, conversationHistory = [], onChunk, signal) => {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...conversationHistory.map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.message,
    })),
    { role: 'user', content: userMessage },
  ];

  try {
    const stream = await client.chat.completions.create(
      { model: 'llama-3.3-70b-versatile', messages, max_tokens: 512, temperature: 0.7, stream: true },
      { signal },
    );

    let fullText = '';
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content || '';
      if (text) { fullText += text; onChunk(text); }
    }
    return fullText;
  } catch (err) {
    if (err.status === 429) throw new RateLimitError();
    throw err;
  }
};

module.exports = { getGroqReply, streamGroqReply, getFollowUpSuggestions, generateConversationTitle, RateLimitError };
