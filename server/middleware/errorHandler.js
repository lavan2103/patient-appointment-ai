module.exports = function (err, req, res, next) {
  // Log full error server-side only
  console.error(err && err.stack ? err.stack : err);
  if (res.headersSent) return next(err);
  // Don't leak internal errors to clients
  res.status(500).json({ error: 'Internal server error' });
};