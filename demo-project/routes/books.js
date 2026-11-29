/**
 * @file   demo-project/routes/books.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Routes for querying and registering library books in the catalog.
 */

import { Router } from 'express';
import * as bookService from '../services/bookService.js';

const router = Router();

// ── Book Endpoints ───────────────────────────────────────────────────────────

/**
 * GET /books
 * Returns complete catalog.
 */
router.get('/', async (req, res) => {
  try {
    const books = await bookService.getCatalog();
    res.json({
      success: true,
      message: 'Catalog retrieved successfully',
      data: books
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
 * POST /books
 * Registers a new book into the catalog.
 */
router.post('/', async (req, res) => {
  try {
    // BUG: Missing await on async service method returns an unresolved Promise object in data
    const newBook = bookService.createBook(req.body);
    res.status(201).json({
      success: true,
      message: 'Book created successfully',
      data: newBook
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
