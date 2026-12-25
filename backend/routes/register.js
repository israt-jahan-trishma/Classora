// POST /api/auth/register - makes a new student or faculty account
const express = require('express');
const bcrypt = require('bcryptjs');
const users = require('../users');
const { departments, groups, designations } = require('../lists');

const router = express.Router();

// Reads one field of the form as clean text.
function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Returns the first problem in the common fields, or null if they are fine.
function checkCommon(body) {
  if (!text(body.first_name) || !text(body.last_name)) {
    return 'First name and last name are required';
  }
  if (!/^\S+@\S+\.\S+$/.test(text(body.email))) {
    return 'Enter a correct email';
  }
  if (typeof body.password !== 'string' || body.password.length < 6) {
    return 'Password must have at least 6 characters';
  }
  return null;
}

// Returns the fields only a student has, or an error message.
function studentFields(body) {
  const studentNo = text(body.student_no);
  const group = groups.find((g) => g.group_id === Number(body.group_id));
  if (!studentNo || !group) {
    return { error: 'Student ID and group are required' };
  }
  return { fields: { student_no: studentNo, ...group } };
}

// Returns the fields only a faculty member has, or an error message.
function facultyFields(body) {
  const department = departments.find((d) => d.dept_id === Number(body.dept_id));
  if (!department || !designations.includes(body.designation)) {
    return { error: 'Designation and department are required' };
  }
  return { fields: { designation: body.designation, ...department } };
}

router.post('/register', async (req, res) => {
  const body = req.body || {};
  const isStudent = body.user_type === 'Student';

  // nobody can register as an admin
  if (!isStudent && body.user_type !== 'Faculty') {
    return res.status(400).json({ error: 'Choose student or faculty' });
  }

  const special = isStudent ? studentFields(body) : facultyFields(body);
  const problem = checkCommon(body) || special.error;
  if (problem) {
    return res.status(400).json({ error: problem });
  }

  const email = text(body.email).toLowerCase();
  const passwordHash = await bcrypt.hash(body.password, 10);

  if (users.findByEmail(email)) {
    return res.status(409).json({ error: 'This email is already registered' });
  }
  if (isStudent && users.findByStudentNo(special.fields.student_no)) {
    return res.status(409).json({ error: 'This student ID is already registered' });
  }

  const user = users.addUser({
    first_name: text(body.first_name),
    last_name: text(body.last_name),
    email,
    phone: text(body.phone),
    password_hash: passwordHash,
    user_type: body.user_type,
    account_status: isStudent ? 'Active' : 'Pending',
    ...special.fields,
  });

  const message = isStudent
    ? 'Registration complete. You can log in now.'
    : 'Registration received. You can log in after an admin approves your account.';
  res.status(201).json({ userId: user.user_id, status: user.account_status, message });
});

module.exports = router;
