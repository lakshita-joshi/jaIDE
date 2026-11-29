/**
 * @file   server/src/middleware/errorHandler.js
 * @layer  middleware
 * @owner  Backend (Praneet)
 * @desc   Centralized error handling middleware formatting all responses into standardized JSON envelopes.
 */

// ── Application Error Class ──────────────────────────────────────────────────

export class AppError extends Error {
  /**
   * Constructs a standardized application error.
   * @param {number} status - HTTP status code.
   * @param {"BAD_REQUEST"|"NOT_FOUND"|"CONFLICT"|"MODEL_UNAVAILABLE"|"AI_TIMEOUT"|"INTERNAL"} code - Machine error code.
   * @param {string} message - User-actionable error explanation.
   */
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// ── Error Handler Middleware ─────────────────────────────────────────────────

/**
 * Express error handling middleware ensuring consistent API error payloads.
 * @param {Error|AppError} err - Captured error instance.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next function.
 */
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const code = err.code || 'INTERNAL';
  const message = err.message || 'An unexpected internal error occurred. Please try again.';

  // NOTE: Log server-side stack trace for debugging while keeping response payload safe and concise
  if (status >= 500) {
    console.error(`[INTERNAL_ERROR] ${req.method} ${req.url}:`, err);
  }

  res.status(status).json({
    code,
    message
  });
}
