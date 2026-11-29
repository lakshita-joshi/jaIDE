/**
 * @file   demo-project/models/memberModel.js
 * @layer  model
 * @owner  Backend (Praneet)
 * @desc   In-memory data store for registered library students and faculty members.
 */

// ── In-Memory Members ────────────────────────────────────────────────────────

const members = [
  { id: 'm1', name: 'Aarav Sharma', role: 'student', activeLoans: ['1'] },
  { id: 'm2', name: 'Dr. Neha Patel', role: 'faculty', activeLoans: [] },
  { id: 'm3', name: 'Pooja Verma', role: 'student', activeLoans: null }
];

// ── Model Operations ─────────────────────────────────────────────────────────

/**
 * Returns all registered library members.
 * @returns {Promise<Array>} List of members.
 */
export async function getAllMembers() {
  return [...members];
}

/**
 * Finds a member by unique member ID.
 * @param {string} id - Member ID.
 * @returns {Promise<object|null>} Member record or null.
 */
export async function findMemberById(id) {
  const member = members.find((m) => m.id === id);
  return member ? { ...member } : null;
}
