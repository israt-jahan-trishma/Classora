// Makes the classora database: tables, triggers, view and the first data.
// Run with: npm run setup
// WARNING: it deletes the old classora database and every account in it.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connect, readStatements, addAcademicData, addPeriods } = require('./tools');

// Runs classora.sql: 34 tables, 3 triggers and 1 view.
async function createTables(connection) {
  for (const statement of readStatements()) {
    await connection.query(statement);
  }
}

// Adds the admin account written in .env.
async function addAdmin(connection) {
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
  const [user] = await connection.execute(
    `INSERT INTO app_user (first_name, last_name, email, password_hash, user_type, account_status)
     VALUES ('System', 'Admin', ?, ?, 'Admin', 'Active')`,
    [process.env.ADMIN_EMAIL.toLowerCase(), hash]);
  await connection.execute(
    'INSERT INTO admin (user_id, designation) VALUES (?, ?)', [user.insertId, 'System Administrator']);
}

async function setup() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('Write ADMIN_EMAIL and ADMIN_PASSWORD in .env first');
  }

  const connection = await connect();
  try {
    await createTables(connection);
    await addAcademicData(connection);
    await addPeriods(connection);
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
