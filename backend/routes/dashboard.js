// GET /api/admin/dashboard - the numbers and latest lists of the admin dashboard
const express = require('express');
const db = require('../db');
const { requireRole } = require('../auth');

const router = express.Router();

// Counts everything shown in the number boxes.
function getCounts() {
  return db.one(`
    SELECT (SELECT COUNT(*) FROM student) AS students,
           (SELECT COUNT(*) FROM faculty) AS faculty,
           (SELECT COUNT(*) FROM app_user WHERE user_type = 'Faculty' AND account_status = 'Pending') AS pending,
           (SELECT COUNT(*) FROM department) AS departments,
           (SELECT COUNT(*) FROM section) AS sections,
           (SELECT COUNT(*) FROM class_slot WHERE is_active) AS classes`);
}

// The five newest student and faculty accounts.
function getRegistrations() {
  return db.query(`
    SELECT first_name, last_name, user_type, account_status, created_at
      FROM app_user
     WHERE user_type <> 'Admin'
     ORDER BY created_at DESC, user_id DESC
     LIMIT 5`);
}

// The eight newest login tries, right or wrong.
function getLogins() {
  return db.query(`
    SELECT u.first_name, u.last_name, u.user_type, h.login_at, h.success
      FROM login_history h
      JOIN app_user u ON u.user_id = h.user_id
     ORDER BY h.login_id DESC
     LIMIT 8`);
}

router.get('/dashboard', requireRole('Admin'), async (req, res, next) => {
  try {
    res.json({
      admin: { name: `${req.user.first_name} ${req.user.last_name}`, email: req.user.email },
      counts: await getCounts(),
      registrations: await getRegistrations(),
      logins: await getLogins(),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
