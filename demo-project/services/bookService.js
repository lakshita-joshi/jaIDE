/**
 * @file   demo-project/services/bookService.js
 * @layer  service
 * @owner  Backend (Praneet)
 * @desc   Business logic for book catalog management, search indexing, and fine calculations.
 */

import * as bookModel from '../models/bookModel.js';

// ── Book Catalog Services ────────────────────────────────────────────────────

/**
 * Retrieves catalog inventory.
 * @returns {Promise<Array>} List of all books.
 */
export async function getCatalog() {
  return await bookModel.getAllBooks();
}

/**
 * Adds a new book to the library catalog.
 * @param {object} bookData - Attributes of the new book.
 * @returns {Promise<object>} Created book object.
 */
export async function createBook(bookData) {
  return await bookModel.insertBook(bookData);
}

/**
 * Searches the catalog by category filter.
 * @param {string} category - Category string.
 * @returns {Promise<Array>} Filtered results.
 */
export async function searchBooks(category) {
  return await bookModel.searchByCategory(category);
}

// ── Fine Calculations ────────────────────────────────────────────────────────

/**
 * Calculates late submission fee for overdue books.
 * @param {number} overdueDays - Number of days past return deadline.
 * @returns {number} Calculated fine in rupees.
 */
// STYLE: Function name violates team camelCase convention by using snake_case
export function calculate_late_fee(overdueDays) {
  const dailyRate = 5;
  return Math.max(0, overdueDays * dailyRate);
}
