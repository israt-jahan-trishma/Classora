// Design pattern: Adapter
// The university gives the routine as a table in Excel, but our program needs a list of classes.
// This class reads the table and gives back the list, so no other file has to know Excel.
const XLSX = require('xlsx');

const dayNames = { SUNDAY: 'Sun', MONDAY: 'Mon', TUESDAY: 'Tue', WEDNESDAY: 'Wed', THURSDAY: 'Thu' };
const PERIODS = 9; // the columns B to J

// An error that the user can understand and correct.
function userError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

class ExcelRoutineAdapter {
  // Takes the bytes of the file, returns { newestBatch, teachers, classes, problems }.
  read(buffer) {
    let book;
    try {
      book = XLSX.read(buffer);
    } catch {
      throw userError('This file could not be read as an Excel file');
    }
    const sheet = book.Sheets.ROUTINE;
    if (!sheet || !sheet['!ref']) {
      throw userError('The Excel file has no sheet with the name ROUTINE');
    }

    const result = this.#readClasses(sheet);
    if (result.classes.length === 0) {
      throw userError('No class was found in the ROUTINE sheet');
    }
    return {
      ...result,
      teachers: this.#readTeachers(sheet),
      newestBatch: this.#readNewestBatch(book.Sheets['Batch Info']),
    };
  }

  // Text of one cell. Row and column start from 0.
  #text(sheet, row, column) {
    const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })];
    return cell && cell.v !== undefined ? String(cell.v).trim() : '';
  }

  // A joined cell over 3 columns is a class of 3 periods.
  #width(sheet, row, column) {
    const joined = (sheet['!merges'] || []).find((m) => m.s.r === row && m.s.c === column);
    return joined ? joined.e.c - joined.s.c + 1 : 1;
  }

  // Goes through the sheet row by row. Column A tells the day or the section.
  #readClasses(sheet) {
    const classes = [];
    const problems = [];
    const lastRow = XLSX.utils.decode_range(sheet['!ref']).e.r;
    let day = null;
    let section = '';

    for (let row = 0; row <= lastRow; row++) {
      if (this.#text(sheet, row, 1) === 'Course Teacher Details') {
        break; // the routine is over, the list of teachers starts
      }
      const first = this.#text(sheet, row, 0);
      if (dayNames[first.toUpperCase()]) {
        day = dayNames[first.toUpperCase()];
        continue;
      }
      if (!day || first === 'Batch') {
        continue; // the row with the times
      }
      section = first || section; // the second row of a section has an empty column A

      for (let period = 1; period <= PERIODS; period++) {
        const text = this.#text(sheet, row, period);
        if (text === '') {
          continue;
        }
        const cell = XLSX.utils.encode_cell({ r: row, c: period });
        const found = this.#readCell(text, section);
        if (found.problem) {
          problems.push({ cell, day, section: section.replace('\n', ' '), course: text.split(/\s/)[0], message: found.problem, saved: false });
        } else {
          classes.push({ cell, day, period, periods: this.#width(sheet, row, period), ...found });
        }
      }
    }
    return { classes, problems };
  }

  // Reads one box, for example "CSE-318 (G4)", "FAZ", "LR-407A: HP Lab" in three lines.
  #readCell(text, sectionText) {
    const section = sectionText.match(/^([1-4])-(I{1,2})-([A-Z])$/);
    if (!section) {
      return { problem: 'This class is for another department' };
    }
    const course = text.match(/^([A-Z]+)\s*-\s*(\d+)\s*(?:\((\w+)\))?/i);
    if (!course) {
      return { problem: 'The course code is not complete' };
    }
    const room = this.#readRoom(text);
    if (!room) {
      return { problem: 'The room is missing' };
    }

    const lines = text.split('\n').map((line) => line.trim()).filter((line) => line !== '');
    const teacherLine = lines[1] && !/^(RN|LR)\s*[-:\d]/.test(lines[1]) ? lines[1] : '';
    const group = course[3] || '';
    return {
      level: Number(section[1]),
      term: section[2].length,
      section: section[3],
      course: `${course[1].toUpperCase()}-${course[2]}`,
      group: /^G\d$/.test(group) ? group : null, // (A), (B), (C) mean the whole section
      // TBA means that the teacher is not decided yet
      teachers: teacherLine.split('+').map((name) => name.trim()).filter((name) => name && !name.startsWith('TBA')),
      room: room.number,
      roomType: room.type,
    };
  }

  // "RN: 410" is a classroom, "LR-407A: HP Lab" and "LR: Physics Lab" are labs.
  #readRoom(text) {
    const numbered = text.match(/\b(RN|LR)\s*[-:]?\s*(\d{3}[A-Z]?)/);
    if (numbered) {
      return { number: numbered[2], type: numbered[1] === 'RN' ? 'Theory' : 'Lab' };
    }
    const named = text.match(/\bLR\s*:\s*([A-Za-z ]+)/);
    return named ? { number: named[1].trim().replace('Pyhsics', 'Physics'), type: 'Lab' } : null;
  }

  // The list "Course Teacher Details": department in B, name in C, short form in G.
  #readTeachers(sheet) {
    const teachers = [];
    const lastRow = XLSX.utils.decode_range(sheet['!ref']).e.r;
    let row = 0;
    while (row <= lastRow && this.#text(sheet, row, 1) !== 'Course Teacher Details') {
      row++;
    }
    for (row += 2; this.#text(sheet, row, 6) !== ''; row++) {
      teachers.push({
        initials: this.#text(sheet, row, 6),
        fullName: this.#text(sheet, row, 2),
        dept: this.#text(sheet, row, 1),
      });
    }
    return teachers;
  }

  // The student IDs of level 1 term 1 tell the newest batch: 1124001 is batch 24.
  #readNewestBatch(sheet) {
    const lastRow = sheet && sheet['!ref'] ? XLSX.utils.decode_range(sheet['!ref']).e.r : -1;
    for (let row = 0; row <= lastRow; row++) {
      const id = this.#text(sheet, row, 5).match(/^11(\d\d)\d{3}\b/);
      if (this.#text(sheet, row, 0) === '1-I' && id) {
        return Number(id[1]);
      }
    }
    throw userError('The sheet "Batch Info" does not show the student IDs of 1-I');
  }
}

module.exports = { ExcelRoutineAdapter, userError };
