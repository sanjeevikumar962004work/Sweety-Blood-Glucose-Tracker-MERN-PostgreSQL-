export function errorHandler(err, req, res, next) {
  // eslint-disable-next-line no-console
  console.error('Unhandled server error:', err);

  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON request body.',
    });
  }

  const status = Number(err.status || err.statusCode) || 500;
  if (status >= 500) {
    return res.status(500).json({
      error: 'An unexpected internal server error occurred.',
    });
  }

  return res.status(status).json({
    error: err.message || 'Request could not be completed.',
  });
}
