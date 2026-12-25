// Changes an old classora database so that it can keep the real routine.
// Run once with: npm run update
// The accounts are not touched. It stops if the old database already has a routine.
require('dotenv').config();
const { connect, readStatements, addAcademicData, addPeriods } = require('./tools');

// These tables were empty in the old database, so they can be made again in the new form.
// A table has to go before the table it points to.
const oldTables = ['upload_error', 'routine_upload', 'routine_log', 'reminder', 'class_change', 'class_slot',
  'retake_request', 'offering', 'faculty_course', 'course'];
const newTables = [...oldTables, 'teacher', 'slot_teacher'];

// The first groups had other names than the real ones.
const groupNames = [
  { batchNo: 22, section: 'A', names: { A1: 'G1', A2: 'G2' } },
  { batchNo: 22, section: 'B', names: { B1: 'G3', B2: 'G4' } },
  { batchNo: 23, section: 'A', names: { A1: 'A' } },
];

// Stops the update if it was done before, or if a table has data in it.
async function checkOldDatabase(connection) {
  const [done] = await connection.query("SHOW TABLES LIKE 'teacher'");
  if (done.length > 0) {
    throw new Error('this database is already updated');
  }
  for (const table of oldTables) {
    const [rows] = await connection.query(`SELECT 1 FROM ${table} LIMIT 1`);
    if (rows.length > 0) {
      throw new Error(`table ${table} is not empty`);
    }
  }
}

// Makes the routine tables, the triggers and the view again, as written in classora.sql.
async function changeTables(connection) {
  await connection.query('DROP VIEW v_slot');
  for (const table of oldTables) {
    await connection.query(`DROP TABLE ${table}`); // its triggers go too
  }
  for (const statement of readStatements()) {
    const [, type, name] = statement.match(/^CREATE (TABLE|TRIGGER|VIEW) (\w+)/) || [];
    if (type === 'TRIGGER' || type === 'VIEW' || newTables.includes(name)) {
      await connection.query(statement);
    }
  }
}

// Gives the two old CSE batches their real groups and numbers. Students stay in their group.
async function renameGroups(connection) {
  for (const { batchNo, section, names } of groupNames) {
    for (const [oldName, newName] of Object.entries(names)) {
      await connection.execute(
        `UPDATE lab_group g
           JOIN section s ON s.section_id = g.section_id
           JOIN batch b ON b.batch_id = s.batch_id
           JOIN department d ON d.dept_id = b.dept_id
            SET g.group_name = ?
          WHERE d.dept_code = 'CSE' AND b.batch_no = ? AND s.section_name = ? AND g.group_name = ?`,
        [newName, batchNo, section, oldName]);
    }
  }
  const setNumber = `UPDATE batch b JOIN department d ON d.dept_id = b.dept_id
                        SET b.batch_no = ? WHERE d.dept_code = 'CSE' AND b.batch_no = ?`;
  await connection.execute(setNumber, [20, 22]);
  await connection.execute(setNumber, [21, 23]);
  // section A of batch 21 has only one real group
  await connection.execute(
    `DELETE g FROM lab_group g
       JOIN section s ON s.section_id = g.section_id
       JOIN batch b ON b.batch_id = s.batch_id
       JOIN department d ON d.dept_id = b.dept_id
      WHERE d.dept_code = 'CSE' AND b.batch_no = 21 AND g.group_name = 'A2'
        AND NOT EXISTS (SELECT 1 FROM student st WHERE st.group_id = g.group_id)`);
}

async function update() {
  const connection = await connect({ database: process.env.DB_NAME });
  try {
    await checkOldDatabase(connection);
    await changeTables(connection);
    await renameGroups(connection);
    await addAcademicData(connection);
    await addPeriods(connection);
    console.log('The database is updated. All accounts are still there.');
  } finally {
    await connection.end();
  }
}

update().catch((error) => {
  console.error('Update failed:', error.message);
  process.exit(1);
});
