/**
 * @file   demo-project/index.js
 * @layer  config
 * @owner  Backend (Praneet)
 * @desc   Entrypoint initializing the college library demo Express API.
 */

import express from 'express';
import bookRoutes from './routes/books.js';
import memberRoutes from './routes/members.js';

const app = express();
const PORT = 3001;

app.use(express.json());

app.use('/books', bookRoutes);
app.use('/members', memberRoutes);

app.listen(PORT, () => {
  console.log(`Library API listening on port ${PORT}`);
});

export default app;
