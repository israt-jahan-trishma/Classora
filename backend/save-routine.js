// Saves a routine in the database. It also says which classes could not be saved, and why.
const db = require('./db');
const { findOrAdd } = require('../database/tools');

// Thrown at the end of a check, so that the transaction takes everything back.
class OnlyCheck extends Error {}

// Level 1 term 1 has the newest batch, and every term after that is one batch older.
async function saveBatches(connection, deptId, classes, newestBatch) {
  const batchIds = {};
  for (const { level, term } of classes) {
    const name = `${level}-${term}`;
    if (!batchIds[name]) {
      const batchNo = newestBatch - ((level - 1) * 2 + (term - 1));
      batchIds[name] = await findOrAdd(connection, 'batch', { dept_id: deptId, batch_no: batchNo }, { level, term });
      // in a new semester the same batch is one term higher
      await connection.q('UPDATE batch SET level = ?, term = ? WHERE batch_id = ?', [level, term, batchIds[name]]);
    }
  }
  return batchIds;
}

// Adds the teachers of the Excel list, returns them with their ids.
async function saveTeachers(connection, teachers) {
  const saved = [];
  for (const teacher of teachers) {
    const id = await findOrAdd(connection, 'teacher',
      { initials: teacher.initials, dept_name: teacher.dept }, { full_name: teacher.fullName });
    saved.push({ ...teacher, id });
  }
  return saved;
}

// Finds the teachers of one class from short forms like "FAZ".
async function findTeachers(connection, item, teachers) {
  const ids = [];
  const warnings = [];
  for (const initials of item.teachers) {
    const matches = teachers.filter((teacher) => teacher.initials === initials);
    const sameDept = matches.filter((teacher) => item.course.startsWith(teacher.dept + '-'));

    if (matches.length === 0) {
      const id = await findOrAdd(connection, 'teacher', { initials, dept_name: 'Unknown' });
      teachers.push({ initials, dept: 'Unknown', id });
      ids.push(id);
      warnings.push(`${initials} is not in the teacher list of the file`);
    } else if (matches.length === 1 || sameDept.length === 1) {
      ids.push((sameDept[0] || matches[0]).id);
    } else {
      warnings.push(`${matches.length} teachers have the short form ${initials}, so the class is saved without a teacher`);
    }
  }
  return { ids: [...new Set(ids)], warnings };
}

// Returns the group id, or null if the class is for the whole section.
async function findGroup(connection, sectionId, name) {
  if (!name) {
    return null;
  }
  const [group] = await connection.q(
    'SELECT group_id FROM lab_group WHERE section_id = ? AND group_name = ?', [sectionId, name]);
  if (group) {
    return group.group_id;
  }
  const result = await connection.q('INSERT INTO lab_group (section_id, group_name) VALUES (?, ?)', [sectionId, name]);
  return result.insertId;
}

// Saves one class with its teachers. The triggers of the database stop it if there is a clash.
async function saveClass(connection, item, ids) {
  const sectionId = await findOrAdd(connection, 'section', { batch_id: ids.batch, section_name: item.section });
  const groupId = await findGroup(connection, sectionId, item.group);
  // the course number is even for a lab: CSE-311 is theory, CSE-312 is its lab
  const type = Number(item.course.slice(-1)) % 2 === 0 ? 'Lab' : 'Theory';
  const courseId = await findOrAdd(connection, 'course', { course_code: item.course }, { course_type: type, dept_id: ids.dept });
  const offeringId = await findOrAdd(connection, 'offering',
    { course_id: courseId, section_id: sectionId, semester_id: ids.semester });
  const roomId = await findOrAdd(connection, 'room', { building_id: ids.building, room_no: item.room }, { room_type: item.roomType });
  const [period] = await connection.q('SELECT period_id FROM period WHERE period_no = ?', [item.period]);

  const slot = await connection.q(
    `INSERT INTO class_slot (offering_id, room_id, group_id, period_id, day_of_week, period_count)
     VALUES (?, ?, ?, ?, ?, ?)`, [offeringId, roomId, groupId, period.period_id, item.day, item.periods]);
  try {
    for (const teacherId of ids.teachers) {
      await connection.q('INSERT INTO slot_teacher (slot_id, teacher_id) VALUES (?, ?)', [slot.insertId, teacherId]);
    }
  } catch (error) {
    await connection.q('DELETE FROM class_slot WHERE slot_id = ?', [slot.insertId]);
    throw error;
  }
}

// Tells with which saved class the new one clashes, for a clear message.
function describeClash(item, teacherIds, savedClasses) {
  const other = savedClasses.find((saved) => saved.day === item.day
    && saved.period < item.period + item.periods && item.period < saved.period + saved.periods
    && (saved.room === item.room || saved.teacherIds.some((id) => teacherIds.includes(id))
      || sectionName(saved) === sectionName(item)));
  if (!other) {
    return 'The room, teacher or section is busy at this time';
  }

  let what = 'The section';
  if (other.room === item.room) {
    what = `Room ${item.room}`;
  } else if (other.teacherIds.some((id) => teacherIds.includes(id))) {
    what = `Teacher ${item.teachers.join(' + ')}`;
  }
  return `${what} already has ${other.course} of ${sectionName(other)} at this time (cell ${other.cell})`;
}

// "3-I-B"
function sectionName(item) {
  return `${item.level}-${'I'.repeat(item.term)}-${item.section}`;
}

// The old classes stay in the database for the history, but nobody sees them any more.
function hideOldRoutine(connection, deptId, semesterId) {
  return connection.q(
    `UPDATE class_slot cs
       JOIN offering o ON o.offering_id = cs.offering_id
       JOIN section s ON s.section_id = o.section_id
       JOIN batch b ON b.batch_id = s.batch_id
        SET cs.is_active = FALSE
      WHERE b.dept_id = ? AND o.semester_id = ? AND cs.is_active`, [deptId, semesterId]);
}

// Remembers who uploaded which file, and every problem in it.
async function saveUpload(connection, upload, result) {
  const row = await connection.q(
    'INSERT INTO routine_upload (uploaded_by, file_name, total_rows, saved_rows) VALUES (?, ?, ?, ?)',
    [upload.userId, upload.fileName.slice(0, 255), result.total, result.saved]);
  for (const problem of result.problems) {
    await connection.q('INSERT INTO upload_error (upload_id, cell_ref, error_message) VALUES (?, ?, ?)',
      [row.insertId, problem.cell, problem.message.slice(0, 255)]);
  }
}

// Saves the whole routine in one transaction, so a half routine can never be saved.
// With upload.onlyCheck everything is tried in the same way, but nothing stays in the database.
async function saveRoutine(routine, semester, upload) {
  const problems = [...routine.problems];
  const savedClasses = [];
  const result = { total: routine.classes.length + routine.problems.length, saved: 0, noTeacher: 0, problems };

  try {
    await db.transaction(async (connection) => {
      const [dept] = await connection.q("SELECT dept_id FROM department WHERE dept_code = 'CSE'");
      const deptId = dept.dept_id;
      const semesterId = await findOrAdd(connection, 'semester', { semester_name: semester.name },
        { start_date: semester.start, end_date: semester.end });
      await connection.q('UPDATE semester SET start_date = ?, end_date = ? WHERE semester_id = ?',
        [semester.start, semester.end, semesterId]);
      const buildingId = await findOrAdd(connection, 'building', { building_name: 'Main Building' });

      const batchIds = await saveBatches(connection, deptId, routine.classes, routine.newestBatch);
      const teachers = await saveTeachers(connection, routine.teachers);
      await hideOldRoutine(connection, deptId, semesterId);

      for (const item of routine.classes) {
        const found = await findTeachers(connection, item, teachers);
        const ids = { dept: deptId, semester: semesterId, building: buildingId,
          batch: batchIds[`${item.level}-${item.term}`], teachers: found.ids };
        const problem = { cell: item.cell, day: item.day, section: sectionName(item), course: item.course };
        try {
          await saveClass(connection, item, ids);
          savedClasses.push({ ...item, teacherIds: found.ids });
          if (found.warnings.length > 0) {
            problems.push({ ...problem, message: found.warnings.join('. '), saved: true });
          }
          result.noTeacher += found.ids.length === 0 ? 1 : 0;
        } catch (error) {
          // 45000 is the clash signal of our triggers, 3819 means longer than 3 periods
          if (error.sqlState !== '45000' && error.errno !== 3819) {
            throw error;
          }
          const message = error.errno === 3819 ? 'A class can take at most 3 periods'
            : describeClash(item, found.ids, savedClasses);
          problems.push({ ...problem, message, saved: false });
        }
      }

      // a section without lab groups gets one group, because every student needs a group
      await connection.q(
        `INSERT INTO lab_group (section_id, group_name)
         SELECT s.section_id, s.section_name FROM section s
          WHERE NOT EXISTS (SELECT 1 FROM lab_group g WHERE g.section_id = s.section_id)`);

      result.saved = savedClasses.length;
      result.sections = new Set(savedClasses.map(sectionName)).size;
      if (upload.onlyCheck) {
        throw new OnlyCheck();
      }
      await saveUpload(connection, upload, result);
    });
  } catch (error) {
    if (!(error instanceof OnlyCheck)) {
      throw error;
    }
  }
  return result;
}

module.exports = { saveRoutine };
