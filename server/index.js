const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const appointmentsRoutes = require('./routes/appointments');
const errorHandler = require('./middleware/errorHandler');
const db = require('./db');
const rateLimit = require('express-rate-limit');

const app = express();
// Restrict CORS to known frontend origin for security
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
app.use(cors({ origin: CLIENT_ORIGIN }));

// Basic rate limiting for API endpoints
const limiter = rateLimit({ windowMs: 60 * 1000, max: 120 }); // 120 requests per minute
app.use('/api/', limiter);
app.use(express.json());

app.use('/api/appointments', appointmentsRoutes);

app.get('/api/stats', (req, res) => {
  const stats = db.getStats();
  res.json(stats);
});

app.use(errorHandler);

const PORT = process.env.PORT || 4000;

// initialize DB then listen
db.init().then(() => {
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize DB', err);
  process.exit(1);
});