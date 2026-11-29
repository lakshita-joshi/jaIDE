/**
 * @file   server/src/middleware/validate.js
 * @layer  middleware
 * @owner  Backend (Praneet)
 * @desc   Request validation middleware enforcing Zod schemas on request body, query, or params.
 */

import { AppError } from './errorHandler.js';

// ── Validation Middleware Factory ────────────────────────────────────────────

/**
 * Validates request data against a Zod schema for a specific location.
 * @param {import('zod').ZodSchema} schema - Zod validation schema.
 * @param {'body'|'query'|'params'} [location='body'] - Target property on the request object.
 * @returns {import('express').RequestHandler} Express middleware validating the specified property.
 */
export function validate(schema, location = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[location]);

    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join('.') || location;
      const message = `Invalid request input: ${field} - ${issue.message}`;
      return next(new AppError(400, 'BAD_REQUEST', message));
    }

    req[location] = result.data;
    next();
  };
}
