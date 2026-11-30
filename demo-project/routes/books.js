/**
 * @file   demo-project/routes/books.js
 * @layer  route
 * @owner  Backend (Praneet)
 * @desc   Routes for querying and registering library books in the catalog.
 */

import { Router } from 'express';
import { getCatalog, createBook } from '../services/bookService.js';

const router = Router();

// ── Book Endpoints ───────────────────────────────────────────────────────────

/**
 * GET /books
 * Returns complete catalog.
 */
router.get('/', async (req, res) => {
  try {
    const books = await getCatalog();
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
    const newBook = createBook(req.body);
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

/**
 * GET /books/:id
 * Fetches a single book by its identifier.
 */
router.get('/:id', async (req, res) => {
  try {
    const catalog = await getCatalog();
    const book = catalog.find((b) => b.id === parseInt(req.params.id, 10));
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
        data: null
      });
    }
    res.json({
      success: true,
      message: 'Book retrieved successfully',
      data: book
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
