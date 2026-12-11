import { badRequest } from '../utils/AppError.js';

/**
 * validate({ body, query, params }) runs zod schemas and replaces the request values with
 * the parsed (trimmed, coerced, defaulted) data. Failures become a 400 with field errors.
 */
export const validate = (schemas) => (req, _res, next) => {
  for (const key of ['params', 'query', 'body']) {
    const schema = schemas[key];
    if (!schema) continue;
    const result = schema.safeParse(req[key] ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      throw badRequest(errors[0]?.message || 'Invalid request', errors);
    }
    // Express 5 exposes req.query as a getter, so define an own property to override it
    Object.defineProperty(req, key, { value: result.data, writable: true, enumerable: true, configurable: true });
  }
  next();
};
