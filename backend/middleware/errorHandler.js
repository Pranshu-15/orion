const errorHandler = (err, req, res, next) => {
  // Never leak third-party API status codes (e.g. OpenAI 401) as our own HTTP status.
  // Only trust status codes we explicitly set on the error object via our own code.
  const isTrusted = err._trusted === true;
  const status = isTrusted ? (err.status || 500) : 500;
  console.error('[error]', err.message);
  res.status(status).json({ message: isTrusted ? err.message : 'Internal Server Error' });
};

module.exports = errorHandler;
