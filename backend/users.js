// Keeps the accounts in backend/data/users.json until we have the MySQL database.
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dataFolder = path.join(__dirname, 'data');
const usersFile = path.join(dataFolder, 'users.json');

// Returns all accounts as a list.
function readUsers() {
  if (!fs.existsSync(usersFile)) {
    return [];
  }
  return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
}

// Gives the new account an id and saves it in the file.
function addUser(user) {
  const users = readUsers();
  const lastId = users.length > 0 ? users[users.length - 1].user_id : 0;
  const newUser = { user_id: lastId + 1, ...user };

  users.push(newUser);
  fs.mkdirSync(dataFolder, { recursive: true });
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  return newUser;
}

function findByEmail(email) {
  return readUsers().find((user) => user.email === email);
}

function findById(id) {
  return readUsers().find((user) => user.user_id === id);
}

function findByStudentNo(studentNo) {
  return readUsers().find((user) => user.student_no === studentNo);
}

// Makes the admin account from .env the first time the server starts.
function createAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || findByEmail(ADMIN_EMAIL.toLowerCase())) {
    return;
  }
  addUser({
    first_name: 'System',
    last_name: 'Admin',
    email: ADMIN_EMAIL.toLowerCase(),
    password_hash: bcrypt.hashSync(ADMIN_PASSWORD, 10),
    user_type: 'Admin',
    account_status: 'Active',
    designation: 'System Administrator',
  });
}

module.exports = { addUser, findByEmail, findById, findByStudentNo, createAdmin };
