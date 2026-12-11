// An error with an HTTP status. Throw it anywhere; the central error handler formats it.
export class AppError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const badRequest = (msg, errors) => new AppError(400, msg, errors);
export const unauthorized = (msg = 'Not authenticated') => new AppError(401, msg);
export const forbidden = (msg = 'You do not have access to this resource') => new AppError(403, msg);
export const notFound = (msg = 'Not found') => new AppError(404, msg);
export const conflict = (msg) => new AppError(409, msg);
