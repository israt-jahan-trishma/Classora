// Makes the classora database: tables, triggers, view and the first data.
// Run with: npm run setup
// WARNING: it deletes the old classora database and every account in it.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

// MySQL 8 sends a public key before the password. We accept it only from our own computer.
const isLocal = ['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST);

const departments = [
  ['CSE', 'Computer Science and Engineering'],
  ['EEE', 'Electrical and Electronic Engineering'],
  ['CE', 'Civil Engineering'],
  ['ME', 'Mechanical Engineering'],
  ['BBA', 'Business Administration'],
  ['ENG', 'English'],
];

const batches = [
  { dept: 'CSE', batchNo: 22, level: 3, term: 1, sections: ['A', 'B'] },
  { dept: 'CSE', batchNo: 23, level: 2, term: 2, sections: ['A'] },
  { dept: 'EEE', batchNo: 22, level: 3, term: 1, sections: ['A'] },
  { dept: 'BBA', batchNo: 24, level: 1, term: 2, sections: ['A'] },
];

// Cuts the SQL file into single statements.
// The triggers have ; inside them, so the file changes the delimiter to // for that part.
function splitSql(text) {
  const statements = [];
  let delimiter = ';';
  let current = '';

  for (const line of text.split(/\r?\n/)) {
    const clean = line.trim();
    if (clean === '' || clean.startsWith('--')) {
      continue;
    }
    if (clean.startsWith('DELIMITER ')) {
      delimiter = clean.replace('DELIMITER ', '');
      continue;
    }
    current += line + '\n';
    if (clean.endsWith(delimiter)) {
      statements.push(current.trim().slice(0, -delimiter.length));
      current = '';
    }
  }
  return statements;
}

// Runs classora.sql: 32 tables, 2 triggers and 1 view.
async function createTables(connection) {
  const sql = fs.readFileSync(path.join(__dirname, 'classora.sql'), 'utf8');
  for (const statement of splitSql(sql)) {
    await connection.query(statement);
  }
}

// Adds one row and returns its new id.
async function insert(connection, sql, values) {
  const [result] = await connection.execute(sql, values);
  return result.insertId;
}

// Adds departments, batches, sections and two lab groups (like A1 and A2) for each section.
async function addAcademicData(connection) {
  const deptIds = {};
  for (const [code, name] of departments) {
    deptIds[code] = await insert(connection,
      'INSERT INTO department (dept_code, dept_name) VALUES (?, ?)', [code, name]);
  }

  for (const batch of batches) {
    const batchId = await insert(connection,
      'INSERT INTO batch (dept_id, batch_no, level, term) VALUES (?, ?, ?, ?)',
      [deptIds[batch.dept], batch.batchNo, batch.level, batch.term]);

    for (const section of batch.sections) {
      const sectionId = await insert(connection,
        'INSERT INTO section (batch_id, section_name) VALUES (?, ?)', [batchId, section]);
      for (const number of [1, 2]) {
        await insert(connection,
          'INSERT INTO lab_group (section_id, group_name) VALUES (?, ?)', [sectionId, section + number]);
      }
    }
  }
}

// Adds the admin account written in .env.
async function addAdmin(connection) {
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
  const userId = await insert(connection,
    `INSERT INTO app_user (first_name, last_name, email, password_hash, user_type, account_status)
     VALUES ('System', 'Admin', ?, ?, 'Admin', 'Active')`,
    [process.env.ADMIN_EMAIL.toLowerCase(), hash]);
  await insert(connection,
    'INSERT INTO admin (user_id, designation) VALUES (?, ?)', [userId, 'System Administrator']);
}

async function setup() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('Write ADMIN_EMAIL and ADMIN_PASSWORD in .env first');
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    allowPublicKeyRetrieval: isLocal,
  });

  try {
    await createTables(connection);
    await addAcademicData(connection);
    await addAdmin(connection);
    console.log('The classora database is ready.');
  } finally {
    await connection.end();
  }
}

setup().catch((error) => {
  console.error('Setup failed:', error.message);
  process.exit(1);
});
