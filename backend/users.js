// All SQL about accounts is in this file.
const db = require('./db');

// One row with everything we show about a user.
// LEFT JOIN is used because a student has no row in faculty or admin, and so on.
const selectUser = `
  SELECT u.user_id, u.first_name, u.last_name, u.email, u.password_hash,
         u.user_type, u.account_status,
         s.student_no, g.group_name, sec.section_name AS section,
         CONCAT(sd.dept_code, '-', b.batch_no, ' (L', b.level, 'T', b.term, ')') AS batch,
         COALESCE(sd.dept_code, fd.dept_code) AS dept_code,
         COALESCE(f.designation, a.designation) AS designation
    FROM app_user u
    LEFT JOIN student s ON s.user_id = u.user_id
    LEFT JOIN lab_group g ON g.group_id = s.group_id
    LEFT JOIN section sec ON sec.section_id = g.section_id
    LEFT JOIN batch b ON b.batch_id = sec.batch_id
    LEFT JOIN department sd ON sd.dept_id = b.dept_id
    LEFT JOIN faculty f ON f.user_id = u.user_id
    LEFT JOIN department fd ON fd.dept_id = f.dept_id
    LEFT JOIN admin a ON a.user_id = u.user_id`;

function findByEmail(email) {
  return db.one(`${selectUser} WHERE u.email = ?`, [email]);
}

function findById(id) {
  return db.one(`${selectUser} WHERE u.user_id = ?`, [id]);
}

// Saves a new account in app_user, and also in student or faculty.
// It is a transaction, so half an account can never be saved.
function addUser(user) {
  return db.transaction(async (connection) => {
    const result = await connection.q(
      `INSERT INTO app_user (first_name, last_name, email, password_hash, user_type, account_status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user.first_name, user.last_name, user.email, user.password_hash, user.user_type, user.account_status],
    );
    const userId = result.insertId;

    if (user.user_type === 'Student') {
      await connection.q('INSERT INTO student (user_id, student_no, group_id) VALUES (?, ?, ?)',
        [userId, user.student_no, user.group_id]);
    } else {
      await connection.q('INSERT INTO faculty (user_id, designation, dept_id) VALUES (?, ?, ?)',
        [userId, user.designation, user.dept_id]);
    }
    if (user.phone) {
      await connection.q('INSERT INTO user_phone (user_id, phone) VALUES (?, ?)', [userId, user.phone]);
    }
    return userId;
  });
}

// Remembers every login try, right or wrong.
function saveLogin(userId, ipAddress, success) {
  return db.query('INSERT INTO login_history (user_id, ip_address, success) VALUES (?, ?, ?)',
    [userId, ipAddress, success]);
}

// Returns the faculty who wait for approval, the oldest first. The password hash is not taken.
function findPendingFaculty() {
  return db.query(`
    SELECT u.user_id, u.first_name, u.last_name, u.email, u.created_at, f.designation, d.dept_code
      FROM app_user u
      JOIN faculty f ON f.user_id = u.user_id
      JOIN department d ON d.dept_id = f.dept_id
     WHERE u.account_status = 'Pending'
     ORDER BY u.created_at`);
}

// Makes a waiting faculty account active and remembers which admin did it.
// Returns false if this user is not a waiting faculty.
function approveFaculty(userId, adminId) {
  return db.transaction(async (connection) => {
    const result = await connection.q(
      `UPDATE app_user SET account_status = 'Active'
        WHERE user_id = ? AND user_type = 'Faculty' AND account_status = 'Pending'`, [userId]);
    if (result.affectedRows === 0) {
      return false;
    }
    await connection.q('UPDATE faculty SET approved_by = ?, approved_at = NOW() WHERE user_id = ?',
      [adminId, userId]);
    return true;
  });
}

module.exports = { findByEmail, findById, addUser, saveLogin, findPendingFaculty, approveFaculty };
