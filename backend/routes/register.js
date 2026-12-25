// POST /api/auth/register - makes a new student or faculty account
const express = require('express');
const bcrypt = require('bcryptjs');
const users = require('../users');

const router = express.Router();
const designations = ['Lecturer', 'Senior Lecturer', 'Assistant Professor', 'Associate Professor', 'Professor'];

// Reads one field of the form as clean text.
function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Takes only the fields we need from the form, so nobody can send extra ones.
function readForm(body) {
  return {
    user_type: body.user_type,
    first_name: text(body.first_name),
    last_name: text(body.last_name),
    email: text(body.email).toLowerCase(),
    phone: text(body.phone),
    password: typeof body.password === 'string' ? body.password : '',
    student_no: text(body.student_no),
    group_id: Number(body.group_id) || 0,
    designation: text(body.designation),
    dept_id: Number(body.dept_id) || 0,
  };
}

// Returns the first problem in the form, or null if everything is fine.
function findProblem(form) {
  // nobody can register as an admin
  if (form.user_type !== 'Student' && form.user_type !== 'Faculty') {
    return 'Choose student or faculty';
  }
  if (!form.first_name || !form.last_name) {
    return 'First name and last name are required';
  }
  if (!/^\S+@\S+\.\S+$/.test(form.email)) {
    return 'Enter a correct email';
  }
  if (form.password.length < 6) {
    return 'Password must have at least 6 characters';
  }
  if (form.user_type === 'Student' && (!form.student_no || !form.group_id)) {
    return 'Student ID and group are required';
  }
  if (form.user_type === 'Faculty' && (!designations.includes(form.designation) || !form.dept_id)) {
    return 'Designation and department are required';
  }
  return null;
}

// Changes an error from MySQL into a message for the user, or null if we do not know it.
function databaseProblem(error) {
  if (error.code === 'ER_DUP_ENTRY') {
    const what = error.sqlMessage.includes('student_no') ? 'student ID' : 'email';
    return { status: 409, message: `This ${what} is already registered` };
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return { status: 400, message: 'This group or department does not exist' };
  }
  if (error.code === 'ER_DATA_TOO_LONG') {
    return { status: 400, message: 'One of the fields is too long' };
  }
  return null;
}

router.post('/register', async (req, res, next) => {
  const form = readForm(req.body || {});
  const problem = findProblem(form);
  if (problem) {
    return res.status(400).json({ error: problem });
  }

  try {
    const isStudent = form.user_type === 'Student';
    const status = isStudent ? 'Active' : 'Pending';
    const passwordHash = await bcrypt.hash(form.password, 10);
    const userId = await users.addUser({ ...form, password_hash: passwordHash, account_status: status });

    const message = isStudent
      ? 'Registration complete. You can log in now.'
      : 'Registration received. You can log in after an admin approves your account.';
    res.status(201).json({ userId, status, message });
  } catch (error) {
    const known = databaseProblem(error);
    if (!known) {
      return next(error);
    }
    res.status(known.status).json({ error: known.message });
  }
});

module.exports = router;
