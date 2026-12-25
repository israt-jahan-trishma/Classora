// GET    /api/admin/students  - every student with all details
// GET    /api/admin/faculty   - every faculty member with all details
// DELETE /api/admin/users/:id - deletes a student or faculty member completely
const express = require('express');
const db = require('../db');
const { requireRole } = require('../auth');

const router = express.Router();
router.use(requireRole('Admin'));

// Tables that keep something about a user. A row can be deleted only when
// no other table points to it, so app_user has to be the last one.
const studentTables = ['student_interest', 'reminder', 'retake_request', 'suggestion',
  'notification', 'login_history', 'user_phone', 'student', 'app_user'];
const facultyTables = ['faculty_course', 'notification', 'login_history', 'user_phone', 'faculty', 'app_user'];

router.get('/students', async (req, res, next) => {
  try {
    res.json(await db.query(`
      SELECT u.user_id, u.first_name, u.last_name, u.email, u.account_status, u.created_at,
             s.student_no, d.dept_code, b.batch_no, b.level, b.term, sec.section_name, g.group_name,
             (SELECT GROUP_CONCAT(p.phone) FROM user_phone p WHERE p.user_id = u.user_id) AS phone
        FROM student s
        JOIN app_user u ON u.user_id = s.user_id
        JOIN lab_group g ON g.group_id = s.group_id
        JOIN section sec ON sec.section_id = g.section_id
        JOIN batch b ON b.batch_id = sec.batch_id
        JOIN department d ON d.dept_id = b.dept_id
       ORDER BY s.student_no`));
  } catch (error) {
    next(error);
  }
});

router.get('/faculty', async (req, res, next) => {
  try {
    res.json(await db.query(`
      SELECT u.user_id, u.first_name, u.last_name, u.email, u.account_status, u.created_at,
             f.designation, f.approved_at, d.dept_code,
             (SELECT GROUP_CONCAT(p.phone) FROM user_phone p WHERE p.user_id = u.user_id) AS phone
        FROM faculty f
        JOIN app_user u ON u.user_id = f.user_id
        JOIN department d ON d.dept_id = f.dept_id
       ORDER BY u.first_name, u.last_name`));
  } catch (error) {
    next(error);
  }
});

// Deletes the user from every table, or from none if something goes wrong.
// Returns false if there is no such student or faculty member.
function deleteUser(userId) {
  return db.transaction(async (connection) => {
    const [user] = await connection.q('SELECT user_type FROM app_user WHERE user_id = ?', [userId]);
    if (!user || user.user_type === 'Admin') {
      return false;
    }

    if (user.user_type === 'Faculty') {
      await connection.q('DELETE FROM announcement WHERE posted_by = ?', [userId]);
      await connection.q('DELETE FROM routine_upload WHERE uploaded_by = ?', [userId]);
    }
    // the table names come from our own lists above, never from the user
    const tables = user.user_type === 'Student' ? studentTables : facultyTables;
    for (const table of tables) {
      await connection.q(`DELETE FROM ${table} WHERE user_id = ?`, [userId]);
    }
    return true;
  });
}

router.delete('/users/:id', async (req, res, next) => {
  try {
    const deleted = await deleteUser(Number(req.params.id) || 0);
    if (!deleted) {
      return res.status(404).json({ error: 'This student or faculty was not found' });
    }
    res.json({ message: 'Deleted' });
  } catch (error) {
    // a teacher who has classes in the routine is still needed there
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'This person is used in the routine and cannot be deleted' });
    }
    next(error);
  }
});

module.exports = router;
