// GET  /api/routine/semester - the newest semester, to fill the form
// POST /api/routine/upload   - checks or saves the routine from an Excel file
const express = require('express');
const multer = require('multer');
const db = require('../db');
const { requireRole } = require('../auth');
const { ExcelRoutineAdapter, userError } = require('../excel-routine');
const { saveRoutine } = require('../save-routine');

const router = express.Router();
const allowed = requireRole('Admin', 'Faculty');

// the file stays in the memory, at most 2 MB
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } }).single('file');

// Middleware: takes the file out of the request.
function receiveFile(req, res, next) {
  upload(req, res, (error) => {
    if (error) {
      const tooBig = error.code === 'LIMIT_FILE_SIZE';
      return res.status(400).json({ error: tooBig ? 'The file is bigger than 2 MB' : 'The file could not be received' });
    }
    next();
  });
}

// Takes the semester from the form, or throws an error that says what is wrong.
function readSemester(body) {
  const semester = {
    name: String(body.semester_name || '').trim(),
    start: String(body.start_date || ''),
    end: String(body.end_date || ''),
  };
  const isDate = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text));

  if (!semester.name || semester.name.length > 30) {
    throw userError('Write the name of the semester');
  }
  if (!isDate(semester.start) || !isDate(semester.end) || semester.end <= semester.start) {
    throw userError('The semester must end after it starts');
  }
  return semester;
}

router.get('/semester', allowed, async (req, res, next) => {
  try {
    res.json(await db.one('SELECT semester_name, start_date, end_date FROM semester ORDER BY start_date DESC LIMIT 1'));
  } catch (error) {
    next(error);
  }
});

router.post('/upload', allowed, receiveFile, async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!req.file || !/\.xlsx?$/i.test(req.file.originalname)) {
      throw userError('Choose an Excel file (.xlsx)');
    }
    const semester = readSemester(body);
    const routine = new ExcelRoutineAdapter().read(req.file.buffer);
    const result = await saveRoutine(routine, semester, {
      userId: req.user.user_id,
      fileName: req.file.originalname,
      onlyCheck: body.only_check === '1',
    });
    res.json(result);
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
});

module.exports = router;
