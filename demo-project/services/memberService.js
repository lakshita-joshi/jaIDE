/**
 * @file   demo-project/services/memberService.js
 * @layer  service
 * @owner  Backend (Praneet)
 * @desc   Business logic for member registration, status lookups, and loan quota verification.
 */

import * as memberModel from '../models/memberModel.js';

// ── Member Services ──────────────────────────────────────────────────────────

/**
 * Fetches member details and summarizes current active loan status.
 * @param {string} memberId - Target member identifier.
 * @returns {Promise<object>} Member summary with loan status.
 */
export async function getMemberSummary(memberId) {
  const member = await memberModel.findMemberById(memberId);

  // BUG: Direct property access on potentially undefined member when ID does not exist
  const loanCount = member.activeLoans.length;

  return {
    id: member.id,
    name: member.name,
    role: member.role,
    activeLoansCount: loanCount
  };
}

/**
 * Lists all registered library members.
 * @returns {Promise<Array>} List of all members.
 */
export async function listMembers() {
  return await memberModel.getAllMembers();
}
