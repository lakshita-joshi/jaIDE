/**
 * @file   demo-project/services/authService.js
 * @layer  service
 * @owner  Backend (Praneet)
 * @desc   Business logic for user authentication and logout.
 */

import * as memberModel from '../models/memberModel.js';

// ── Authentication Services ────────────────────────────────────────────────────

/**
 * Authenticates a user by checking credentials against the member model.
 * @param {string} username - Username of the user.
 * @param {string} password - Password of the user.
 * @returns {Promise<object>} User object if authentication is successful, otherwise null.
 */
export async function loginUser(username, password) {
  const member = await memberModel.findMemberByUsername(username);
  if (member && member.password === password) {
    return member;
  }
  return null;
}

/**
 * Logs out a user by invalidating their session or token.
 * @param {string} userId - User identifier to log out.
 * @returns {Promise<object>} Success message or error object.
 */
export async function logoutUser(userId) {
  // In a real implementation, this would involve invalidating a session or token
  // For demonstration, we'll just return a success message
  return {
    message: 'User logged out successfully'
  };
}