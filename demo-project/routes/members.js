/**
 * @file   demo-project/routes/members.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Routes for retrieving library member profiles and loan summaries.
 */

import { Router } from 'express';
import * as memberService from '../services/memberService.js';

const router = Router();

// ── Member Endpoints ─────────────────────────────────────────────────────────

/**
 * GET /members
 * Returns list of registered members.
 */
router.get('/', async (req, res) => {
  try {
    const members = await memberService.listMembers();
    res.json({
      success: true,
      message: 'Members retrieved successfully',
      data: members
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
      data: null
    });
  }
});

/**
 * GET /members/:id/summary
 * Returns member details with active loan count.
 */
router.get('/:id/summary', async (req, res) => {
  try {
    const summary = await memberService.getMemberSummary(req.params.id);
    res.json({
      success: true,
      message: 'Member summary retrieved successfully',
      data: summary
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
      data: null
    });
  }
});

export default router;
