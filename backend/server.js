require('dotenv').config();
const path = require('path');
const express = require('express');
const db = require('./db');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;
const frontendFolder = path.join(__dirname, '..', 'frontend');

app.use(express.static(frontendFolder));
app.use(express.json());

app.use('/api', require('./routes/health'));
app.use('/api/auth', require('./routes/options'));
app.use('/api/auth', require('./routes/login'));
app.use('/api/auth', require('./routes/register'));
app.use('/api/admin', require('./routes/dashboard'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/admin', require('./routes/user-list'));
app.use('/api/routine', require('./routes/routine-upload'));
app.use('/api/student', require('./routes/student-routine'));
app.use('/api/student', require('./routes/student-group'));

// Any error the routes did not handle comes here.
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request is not correct' });
  }
  console.error(error);
  res.status(500).json({ error: 'Something went wrong' });
});

// Starts the server only if the database answers.
async function start() {
  try {
    await db.query('SELECT 1');
  } catch (error) {
    console.error('Could not connect to MySQL:', error.message);
    console.error('Check that MySQL is running, .env is right, and "npm run setup" was done.');
    process.exit(1);
  }
  app.listen(PORT, () => {
    console.log(`Classora is running on http://localhost:${PORT}`);
  });
}

start();
