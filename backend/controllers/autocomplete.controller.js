const { getCompletion } = require('../services/autocomplete.service');

const autocomplete = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length < 4) return res.json({ completion: '' });
    const completion = await getCompletion(text.trim());
    res.json({ completion });
  } catch {
    // Never let autocomplete failures propagate — return empty silently
    res.json({ completion: '' });
  }
};

module.exports = { autocomplete };
