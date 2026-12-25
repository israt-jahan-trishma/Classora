// POST /api/auth/login - checks email and password
// GET  /api/auth/me    - tells who is logged in
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const users = require('../users');
const { requireRole } = require('../auth');

const router = express.Router();
const homePages = { Student: '/student.html', Faculty: '/faculty.html', Admin: '/admin.html' };

// Prepares an account for the browser: adds its home page, leaves out the password hash.
function forBrowser(user) {
  const { password_hash, ...safeUser } = user;
  return { ...safeUser, home: homePages[user.user_type] };
}

// Returns why this account may not log in, or null if it may.
function statusProblem(user) {
  if (user.account_status === 'Pending') {
    return 'Your account is waiting for admin approval';
  }
  if (user.account_status !== 'Active') {
    return 'Your account is not active';
  }
  return null;
}

router.post('/login', async (req, res, next) => {
  try {
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    const user = await users.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }

    const passwordIsRight = await bcrypt.compare(password, user.password_hash);
    const problem = passwordIsRight ? statusProblem(user) : null;
    await users.saveLogin(user.user_id, req.ip, passwordIsRight && !problem);

    if (!passwordIsRight) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }
    if (problem) {
      return res.status(403).json({ error: problem });
    }

    // the token works like an ID card, the browser shows it with every request
    const token = jwt.sign({ userId: user.user_id }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, user: forBrowser(user) });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireRole('Student', 'Faculty', 'Admin'), (req, res) => {
  res.json(forBrowser(req.user));
});

module.exports = router;
