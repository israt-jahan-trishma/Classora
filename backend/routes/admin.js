// GET  /api/admin/pending-faculty   - faculty who wait for approval
// POST /api/admin/users/:id/approve - approves one of them
const express = require('express');
const users = require('../users');
const { requireRole } = require('../auth');

const router = express.Router();

// every route in this file is only for the admin
router.use(requireRole('Admin'));

router.get('/pending-faculty', async (req, res, next) => {
  try {
    res.json(await users.findPendingFaculty());
  } catch (error) {
    next(error);
  }
});

router.post('/users/:id/approve', async (req, res, next) => {
  try {
    const approved = await users.approveFaculty(Number(req.params.id) || 0, req.user.user_id);
    if (!approved) {
      return res.status(404).json({ error: 'This faculty is not waiting for approval' });
    }
    res.json({ message: 'Faculty approved' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
