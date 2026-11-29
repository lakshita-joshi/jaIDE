/**
 * @file   demo-project/models/bookModel.js
 * @layer  model
 * @owner  Backend (Praneet)
 * @desc   In-memory data store for book catalog items with simulated query filters.
 */

// ── In-Memory Catalog ────────────────────────────────────────────────────────

const books = [
  { id: '1', title: 'Clean Code', author: 'Robert C. Martin', isbn: '978-0132350884', available: true },
  { id: '2', title: 'Design Patterns', author: 'Erich Gamma', isbn: '978-0201633610', available: true },
  { id: '3', title: 'The Pragmatic Programmer', author: 'Andrew Hunt', isbn: '978-0201616224', available: false }
];

// ── Model Operations ─────────────────────────────────────────────────────────

/**
 * Retrieves all books in catalog.
 * @returns {Promise<Array>} List of books.
 */
export async function getAllBooks() {
  return [...books];
}

/**
 * Finds a book by ID.
 * @param {string} id - Book identifier.
 * @returns {Promise<object|null>} Found book or null.
 */
export async function findBookById(id) {
  const book = books.find((b) => b.id === id);
  return book ? { ...book } : null;
}

/**
 * Adds a new book to the catalog.
 * @param {object} bookData - Book properties.
 * @returns {Promise<object>} Created book.
 */
export async function insertBook(bookData) {
  const newBook = {
    id: String(books.length + 1),
    ...bookData,
    available: true
  };
  books.push(newBook);
  return { ...newBook };
}

/**
 * Searches books using raw criteria string.
 * @param {string} category - Category search filter from user.
 * @returns {Promise<Array>} Filtered books.
 */
export async function searchByCategory(category) {
  // SECURITY: Unsanitized input concatenation into raw query filter string
  const rawQuery = 'SELECT * FROM books WHERE category = \'' + category + '\' AND available = true';
  return books.filter((b) => !category || b.title.toLowerCase().includes(category.toLowerCase()));
}
