'use strict';

function apiNotFound(req, res) {
  res.status(404).json({ message: 'That API endpoint does not exist.' });
}

function pageNotFound(req, res) {
  res.status(404).type('text/plain').send('Page not found.');
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error && error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body is not valid JSON.' });
  }
  if (error && error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'The request is too large.' });
  }

  // details go to the log only, never to the client
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.url} failed:`, error);
  return res.status(500).json({ message: 'Something went wrong on our side. Please try again.' });
}

module.exports = { apiNotFound, pageNotFound, errorHandler };
