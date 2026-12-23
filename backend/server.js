// Starts the Classora web server.
// For now it only sends the files inside frontend/ to the browser.
require('dotenv').config();
const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
const frontendFolder = path.join(__dirname, '..', 'frontend');

app.use(express.static(frontendFolder));

app.listen(PORT, () => {
  console.log(`Classora is running on http://localhost:${PORT}`);
});
