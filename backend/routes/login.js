// POST /api/auth/login - checks email and password
// GET  /api/auth/me    - tells who is logged in
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const users = require('../users');

const router = express.Router();
const homePages = { Student: '/student.html', Faculty: '/faculty.html', Admin: '/admin.html' };

// Prepares an account for the browser: adds its home page, leaves out the password hash.
function forBrowser(user) {
  const { password_hash, ...safeUser } = user;
  return { ...safeUser, home: homePages[user.user_type] };
}

router.post('/login', async (req, res) => {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const user = users.findByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  if (user.account_status === 'Pending') {
    return res.status(403).json({ error: 'Your account is waiting for admin approval' });
  }
  if (user.account_status !== 'Active') {
    return res.status(403).json({ error: 'Your account is not active' });
  }

  // the token works like an ID card, the browser shows it with every request
  const token = jwt.sign({ userId: user.user_id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: forBrowser(user) });
});

// Reads the token of a request. Returns the active user, or null if the token is not good.
function userFromToken(req) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const { userId } = jwt.verify(token, process.env.JWT_SECRET);
    const user = users.findById(userId);
    return user && user.account_status === 'Active' ? user : null;
  } catch {
    return null;
  }
}

router.get('/me', (req, res) => {
  const user = userFromToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Please log in' });
  }
  res.json(forBrowser(user));
});

module.exports = router;
