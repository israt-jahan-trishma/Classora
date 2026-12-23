// Starts the Classora web server.
// For now it only sends the files inside public/ to the browser.
require('dotenv').config();
const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
const publicFolder = path.join(__dirname, '..', 'public');

app.use(express.static(publicFolder));

app.listen(PORT, () => {
  console.log(`Classora is running on http://localhost:${PORT}`);
});
