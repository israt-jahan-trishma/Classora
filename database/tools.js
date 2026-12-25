// Small helpers used by setup.js, update.js and the routine upload
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const departments = [
  ['CSE', 'Computer Science and Engineering'],
  ['EEE', 'Electrical and Electronic Engineering'],
  ['CE', 'Civil Engineering'],
  ['ME', 'Mechanical Engineering'],
  ['BBA', 'Business Administration'],
  ['ENG', 'English'],
];

// The CSE batches of Fall 2026 with their sections and lab groups.
// The batch number is inside the student ID: 1120080 is batch 20.
const batches = [
  { dept: 'CSE', batchNo: 17, level: 4, term: 2, sections: { A: ['G1', 'G2'] } },
  { dept: 'CSE', batchNo: 18, level: 4, term: 1, sections: { A: ['G1', 'G2'], B: ['G3', 'G4'] } },
  { dept: 'CSE', batchNo: 19, level: 3, term: 2, sections: { A: ['A'], B: ['B'] } },
  { dept: 'CSE', batchNo: 20, level: 3, term: 1, sections: { A: ['G1', 'G2'], B: ['G3', 'G4'], C: ['C'] } },
  { dept: 'CSE', batchNo: 21, level: 2, term: 2, sections: { A: ['A'], B: ['B'] } },
  { dept: 'CSE', batchNo: 22, level: 2, term: 1, sections: { A: ['G1', 'G2'], B: ['G3'] } },
  { dept: 'CSE', batchNo: 23, level: 1, term: 2, sections: { A: ['G1', 'G2'], B: ['G3', 'G4'], C: ['C'] } },
  { dept: 'CSE', batchNo: 24, level: 1, term: 1, sections: { A: ['G1', 'G2'], B: ['B'] } },
  { dept: 'EEE', batchNo: 22, level: 3, term: 1, sections: { A: ['A1', 'A2'] } },
  { dept: 'BBA', batchNo: 24, level: 1, term: 2, sections: { A: ['A1', 'A2'] } },
];

// Opens one connection with the values from .env.
function connect(options = {}) {
  // MySQL 8 sends a public key before the password. We accept it only from our own computer.
  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST);
  return mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    allowPublicKeyRetrieval: isLocal,
    ...options,
  });
}

// Cuts classora.sql into single statements.
// The triggers have ; inside them, so the file changes the delimiter to // for that part.
function readStatements() {
  const text = fs.readFileSync(path.join(__dirname, 'classora.sql'), 'utf8');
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

// Returns the id of a row. If the row is not there yet, it is added first.
// Example: findOrAdd(connection, 'section', { batch_id: 1, section_name: 'A' })
async function findOrAdd(connection, table, key, more = {}) {
  const idColumn = table === 'department' ? 'dept_id' : `${table}_id`;
  const columns = Object.keys(key);
  const where = columns.map((column) => `${column} = ?`).join(' AND ');
  const [rows] = await connection.execute(`SELECT ${idColumn} AS id FROM ${table} WHERE ${where}`, Object.values(key));
  if (rows.length > 0) {
    return rows[0].id;
  }

  const row = { ...key, ...more };
  const marks = Object.keys(row).map(() => '?').join(', ');
  const [result] = await connection.execute(
    `INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${marks})`, Object.values(row));
  return result.insertId;
}

// Adds departments, batches, sections and groups that are not there yet.
async function addAcademicData(connection) {
  const deptIds = {};
  for (const [code, name] of departments) {
    deptIds[code] = await findOrAdd(connection, 'department', { dept_code: code }, { dept_name: name });
  }

  for (const batch of batches) {
    const batchId = await findOrAdd(connection, 'batch',
      { dept_id: deptIds[batch.dept], batch_no: batch.batchNo }, { level: batch.level, term: batch.term });

    for (const [name, groups] of Object.entries(batch.sections)) {
      const sectionId = await findOrAdd(connection, 'section', { batch_id: batchId, section_name: name });
      for (const group of groups) {
        const key = { section_id: sectionId, group_name: group };
        const [found] = await connection.execute(
          'SELECT 1 FROM lab_group WHERE section_id = ? AND group_name = ?', Object.values(key));
        if (found.length === 0) {
          await connection.execute('INSERT INTO lab_group (section_id, group_name) VALUES (?, ?)', Object.values(key));
        }
      }
    }
  }
}

// Adds the 9 periods of a day: 9:00-9:55, 10:00-10:55 ... 17:00-17:55.
async function addPeriods(connection) {
  for (let number = 1; number <= 9; number++) {
    const hour = String(number + 8).padStart(2, '0');
    await findOrAdd(connection, 'period', { period_no: number },
      { start_time: `${hour}:00`, end_time: `${hour}:55` });
  }
}

module.exports = { connect, readStatements, findOrAdd, addAcademicData, addPeriods };
