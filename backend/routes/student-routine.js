// GET /api/student/week - the weekly classes of the logged-in student
const express = require('express');
const db = require('../db');
const { requireRole } = require('../auth');

const router = express.Router();

// Returns the semester that is running today, or else the newest one.
function getSemester() {
  return db.one(`
    SELECT semester_id, semester_name, CURDATE() BETWEEN start_date AND end_date AS is_running
      FROM semester
     ORDER BY is_running DESC, start_date DESC
     LIMIT 1`);
}

// Returns all periods with times like "09:00".
function getPeriods() {
  return db.query(`
    SELECT period_no, TIME_FORMAT(start_time, '%H:%i') AS start_time, TIME_FORMAT(end_time, '%H:%i') AS end_time
      FROM period
     ORDER BY period_no`);
}

// Returns the classes of the student's own section.
// A lab of another group is left out: group_id is NULL when the whole section comes.
function getClasses(userId, semesterId) {
  return db.query(`
    SELECT v.day_of_week, v.start_period, v.period_count, v.course_code, v.course_type,
           v.group_name, v.faculty_name, v.room_no
      FROM student s
      JOIN lab_group g ON g.group_id = s.group_id
      JOIN v_slot v ON v.section_id = g.section_id
     WHERE s.user_id = ? AND v.semester_id = ? AND v.is_active
       AND (v.group_id IS NULL OR v.group_id = s.group_id)
     ORDER BY v.day_of_week, v.start_period`, [userId, semesterId]);
}

router.get('/week', requireRole('Student'), async (req, res, next) => {
  try {
    const semester = await getSemester();
    res.json({
      semester: semester ? semester.semester_name : null,
      is_running: Boolean(semester && semester.is_running),
      section: `${req.user.batch}, Section ${req.user.section}, Group ${req.user.group_name}`,
      periods: await getPeriods(),
      slots: semester ? await getClasses(req.user.user_id, semester.semester_id) : [],
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
