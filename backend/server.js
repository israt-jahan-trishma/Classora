require('dotenv').config();
const path = require('path');
const express = require('express');
const users = require('./users');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;
const frontendFolder = path.join(__dirname, '..', 'frontend');

app.use(express.static(frontendFolder));
app.use(express.json());

app.use('/api/auth', require('./routes/login'));
app.use('/api/auth', require('./routes/register'));

// Any error the routes did not handle comes here.
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request is not correct' });
  }
  console.error(error);
  res.status(500).json({ error: 'Something went wrong' });
});

users.createAdmin();

app.listen(PORT, () => {
  console.log(`Classora is running on http://localhost:${PORT}`);
});
