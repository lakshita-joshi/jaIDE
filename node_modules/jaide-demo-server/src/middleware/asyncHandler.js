/**
 * @file   server/src/middleware/asyncHandler.js
 * @layer  middleware
 * @owner  Backend (Praneet)
 * @desc   Wraps async route handlers to forward unhandled promise rejections to Express error middleware.
 */

// ── Async Wrapper ────────────────────────────────────────────────────────────

/**
 * Higher-order function that catches rejections in async Express handlers.
 * @param {Function} fn - Async Express request handler function.
 * @returns {Function} Express middleware function that forwards errors to next().
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
