const OpenAI = require('openai');

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

const SYSTEM_PROMPT = `You are a chat autocomplete engine for a developer assistant chatbot about JavaScript, Node.js, React, MongoDB, and Express.
Complete the user's partial message naturally. Return ONLY the missing portion (what comes after what they typed) — no quotes, no explanation, no leading space if not needed.
Keep it under 8 words. If the text is already complete or you're unsure, return an empty string.`;

const getCompletion = async (partialText) => {
  const response = await client.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Partial message to complete: "${partialText}"` },
    ],
    max_tokens: 20,
    temperature: 0.6,
  });
  const text = response.choices[0]?.message?.content?.trim() || '';
  return text.replace(/^["']|["']$/g, '');
};

module.exports = { getCompletion };
