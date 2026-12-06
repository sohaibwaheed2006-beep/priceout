// Error handling for the whole API.
// Every error is sent back in the same shape: { error: { message } }
import { ApiError } from '../utils/validate.js';

// No route matched the request
export function notFound(req, res) {
  res.status(404).json({ error: { message: `Route ${req.method} ${req.originalUrl} not found` } });
}

// Express knows this is an error handler because it has 4 parameters (err, req, res, next)
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = 500;
  let message = 'Something went wrong on our side. Please try again.';

  if (err instanceof ApiError) {
    // Errors we threw on purpose (bad input, not found...)
    status = err.status;
    message = err.message;
  } else if (err.type === 'entity.parse.failed') {
    // The request body was not valid JSON
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (err.name === 'ValidationError' || err.name === 'CastError') {
    // Mongoose rejected the data
    status = 400;
    message = err.message;
  } else if (err.code === 11000) {
    // MongoDB duplicate key (a unique field already has this value)
    status = 409;
    message = 'This item already exists';
  } else {
    // Unexpected error: log it on the server, but never send the details to the browser
    console.error('[error]', err);
  }

  res.status(status).json({ error: { message } });
}
