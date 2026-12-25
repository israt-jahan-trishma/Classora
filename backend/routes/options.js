// GET /api/auth/options - the departments and groups shown in the registration forms
const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/options', async (req, res, next) => {
  try {
    const departments = await db.query('SELECT dept_id, dept_code, dept_name FROM department ORDER BY dept_id');
    const groups = await db.query(`
      SELECT g.group_id, g.group_name, s.section_name, b.batch_no, b.level, b.term, d.dept_code
        FROM lab_group g
        JOIN section s ON s.section_id = g.section_id
        JOIN batch b ON b.batch_id = s.batch_id
        JOIN department d ON d.dept_id = b.dept_id
       ORDER BY d.dept_id, b.batch_no, s.section_name, g.group_name`);
    res.json({ departments, groups });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
