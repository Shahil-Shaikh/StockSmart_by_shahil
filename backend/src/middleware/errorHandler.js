import { AppError } from '../utils/AppError.js';

export const notFound = (req, res, next) =>
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

// Central error handler: every thrown/forwarded error ends up here.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message;
  let fields = err.fields;

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Your session is invalid or has expired. Please log in again.';
  } else if (err.name === 'ValidationError') {
    status = 400;
    fields = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    message = 'Validation failed.';
  } else if (err.code === 11000) {
    status = 400;
    message = 'That value is already in use.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON.';
  }

  // Unexpected errors are logged and hidden; deliberate AppErrors (e.g. 503) keep their message.
  if (status >= 500 && !(err instanceof AppError)) {
    console.error(err);
    message = 'Something went wrong on our side. Please try again.';
  }
  res.status(status).json({ message, ...(fields && { fields }) });
}
