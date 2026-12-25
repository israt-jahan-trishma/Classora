// GET /api/health - tells if the database is connected
const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ database: 'connected' });
  } catch {
    res.status(500).json({ database: 'not connected' });
  }
});

module.exports = router;
