import multer from 'multer';
import { config } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/** Every error ends up here and leaves as { success: false, message, errors? }. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let errors = err.errors;

  if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 5 MB)' : err.message;
    errors = undefined;
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
    errors = undefined;
  } else if (err.name === 'ValidationError') {
    // Mongoose schema validation
    status = 400;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0]?.message || 'Validation failed';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Duplicate value';
    errors = undefined;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  }

  if (status >= 500) {
    console.error(err);
    if (config.isProd) message = 'Something went wrong';
  }

  const body = { success: false, message };
  if (Array.isArray(errors) && errors.length) body.errors = errors;
  res.status(status).json(body);
}
