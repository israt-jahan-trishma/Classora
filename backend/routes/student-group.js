// GET /api/student/groups - the sections and groups of the student's own batch
// PUT /api/student/group  - moves the student to another section or group
const express = require('express');
const db = require('../db');
const { requireRole } = require('../auth');

const router = express.Router();

// Returns every group of the batch this student is in.
function getGroups(userId) {
  return db.query(`
    SELECT g.group_id, g.group_name, sec.section_name
      FROM student s
      JOIN lab_group mine ON mine.group_id = s.group_id
      JOIN section my_section ON my_section.section_id = mine.section_id
      JOIN section sec ON sec.batch_id = my_section.batch_id
      JOIN lab_group g ON g.section_id = sec.section_id
     WHERE s.user_id = ?
     ORDER BY sec.section_name, g.group_name`, [userId]);
}

router.get('/groups', requireRole('Student'), async (req, res, next) => {
  try {
    res.json({ groups: await getGroups(req.user.user_id) });
  } catch (error) {
    next(error);
  }
});

router.put('/group', requireRole('Student'), async (req, res, next) => {
  try {
    const groupId = Number(req.body.group_id);
    const groups = await getGroups(req.user.user_id);
    // a group of another batch is not in this list
    if (!groups.some((group) => group.group_id === groupId)) {
      return res.status(400).json({ error: 'Choose a section and group of your own batch' });
    }

    await db.query('UPDATE student SET group_id = ? WHERE user_id = ?', [groupId, req.user.user_id]);
    res.json({ message: 'Your section and group are saved' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
